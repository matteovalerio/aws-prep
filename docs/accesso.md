# Accesso e ruoli

Si entra con un link ricevuto via email, senza password, gestito da
[Better Auth](https://better-auth.com). Il primo accesso crea l'account. Il link
vale 15 minuti e una volta sola. La sessione dura 7 giorni e si rinnova con le
chiamate alle API e le Server Action; aprire una pagina da solo non la rinnova.

Le schermate arrivano con
[#39](https://github.com/matteovalerio/aws-prep/issues/39). Il servizio che invia le
email è ancora da scegliere: fino ad allora in produzione la richiesta del link
risponde 503.

## Provare in locale

1. Prepara il database come in [database.md](database.md#in-locale).
2. Aggiungi `BETTER_AUTH_SECRET` a `.env.local`, con il risultato di
   `openssl rand -base64 32`.
3. Avvia `npm run dev` e chiedi un link:

   ```bash
   curl -X POST http://localhost:3000/api/auth/sign-in/magic-link \
     -H 'content-type: application/json' \
     -d '{"email":"nome@example.com","callbackURL":"/"}'
   ```

4. Il link compare nel terminale di `npm run dev`: aprilo nel browser.
   `http://localhost:3000/api/preferences` ora mostra le tue preferenze.

## Ruoli

Ogni account nasce `student`. Un admin si nomina solo dal database, dopo il suo primo
accesso, con l'email in minuscolo:

```sql
update "user" set role = 'admin' where email = 'nome@example.com';
```

Il cambio vale dalla richiesta successiva. Nessun endpoint accetta il ruolo.

Sul server si usano le funzioni di `src/server/auth/current-user.ts`:

| Funzione | Senza accesso | Studente | Admin |
| --- | --- | --- | --- |
| `getCurrentUser` | `null` | utente | utente |
| `getPageUser`, per pagine e layout | `null` | utente | utente |
| `requireUser` | 401 | utente | utente |
| `requireAdmin` | 401 | 403 | utente |

## Preferenze

`GET /api/preferences` le legge, `PATCH` cambia solo i campi inviati:

```json
{
  "locale": "it",
  "theme": "dark",
  "activeCertificationId": "saa-c03",
  "examDates": { "saa-c03": "2027-01-21" }
}
```

- `locale` è `null` finché l'utente non sceglie: vale la lingua del browser.
- `theme` è `system`, `light` o `dark`.
- C'è una data d'esame per certificazione; `null` la toglie.
- La certificazione deve esistere nel database, quindi va prima importata
  ([#9](https://github.com/matteovalerio/aws-prep/issues/9)).

## Su Vercel

In **Settings → Environment Variables** aggiungi `BETTER_AUTH_SECRET`, con un valore
diverso per **Production** e **Preview**. Senza, l'app funziona ma l'accesso risponde
500. Cambiarlo scollega tutti gli utenti.

Per provare l'accesso in un'anteprima aggiungi `EMAIL_DELIVERY=log` solo per
**Preview**: i link compaiono nei log del deploy. Chi legge quei log può entrare come
qualsiasi utente, quindi non va mai usato in produzione.

Gli indirizzi ammessi vengono dalle variabili di Vercel: da ogni altro indirizzo
l'accesso risponde 500. Con un dominio proprio
([#46](https://github.com/matteovalerio/aws-prep/issues/46)) imposta in **Production**
`BETTER_AUTH_URL` con l'indirizzo principale e reindirizza lì gli altri, compreso
quello con o senza `www`. Serve anche su un altro hosting.

## Collegare il servizio email

Va cambiata solo `sendSignInLink` in `src/server/auth/sign-in-link.ts`, che riceve
indirizzo e link.

Alcuni programmi di posta aprono i link in anticipo per controllarli, e così li
consumano. Conviene che l'email porti a una pagina con un pulsante, che poi apre il
link vero.
