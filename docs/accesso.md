# Accesso e ruoli

Si entra con un link ricevuto via email, senza password, gestito da
[Better Auth](https://better-auth.com). Il primo accesso crea l'account. Il link
vale 15 minuti e una volta sola. La sessione dura 7 giorni e si rinnova con le
chiamate alle API e le Server Action; aprire una pagina da solo non la rinnova.

Finché il servizio email non è collegato, in produzione la richiesta del link risponde
503 e la schermata invita a riprovare più tardi.

## Schermate

| Indirizzo | Cosa mostra |
| --- | --- |
| `/sign-in` | Richiesta del link, poi «Controlla la posta». Con `error` nell'indirizzo dice che il link non vale più |
| `/sign-in/confirm` | Il pulsante «Entra»: è la pagina a cui porta l'email |

- L'email non contiene il link che fa entrare, ma quello della pagina con il pulsante:
  alcuni programmi di posta aprono i link in anticipo per controllarli, e così li
  consumerebbero.
- Una pagina che richiede l'accesso chiama `requirePageUser` con il proprio indirizzo:
  chi non è entrato va su `/sign-in` e poi torna lì. L'indirizzo passa in `next`, che
  accetta solo pagine dell'app (`src/lib/sign-in-paths.ts`).
- Se l'accesso scade mentre una pagina è aperta, l'errore contiene un link che apre
  `/sign-in` in un'altra scheda, così ciò che è sullo schermo non si perde. Il testo usa
  `t.rich` con `signInAgain`. Manca ancora nella simulazione, dove l'errore parla solo di
  connessione; le risposte restano nella pagina.
- Si esce da Profilo.

## Provare in locale

1. Prepara il database come in [database.md](database.md#in-locale).
2. Aggiungi `BETTER_AUTH_SECRET` a `.env.local`, con il risultato di
   `openssl rand -base64 32`.
3. Avvia `npm run dev`, apri `http://localhost:3000/sign-in` e chiedi un link.
4. Il link compare nel terminale di `npm run dev`: aprilo nel browser.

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

Le email partono da [Resend](https://resend.com), chiamato solo in `src/server/email.ts`:
per cambiare servizio si modifica quel file. Il testo è in
`src/server/auth/sign-in-email.ts`, nella lingua di chi chiede il link.

1. Aggiungi il dominio su Resend, scegliendo la regione **Ireland**, e inserisci i record
   DNS che indica. Senza un dominio verificato Resend scrive
   [solo all'indirizzo del proprio account](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain).
2. Crea una chiave API con il solo permesso di invio.
3. Su Vercel, in **Production**, aggiungi `RESEND_API_KEY` con la chiave ed `EMAIL_FROM`
   con il mittente, ad esempio `Nome app <accesso@example.com>`.
4. Fai un nuovo deploy, chiedi un link da `/sign-in` e controlla che non finisca nello
   spam.

Lascia spento il tracciamento dei clic: farebbe passare il link di accesso da un altro
indirizzo.
