# Regole di architettura

Dove mettere il codice di database, account e API, e come provarlo. La struttura
attuale è nel [README](../README.md), il flusso di lavoro in
[CONTRIBUTING.md](../CONTRIBUTING.md). Le cartelle indicate qui nascono con le
issue che le usano.

## Strumenti

Scelti da Matte il 30 dicembre 2026.

| Per | Strumento | Issue |
| --- | --- | --- |
| Database e query | Neon (Postgres) con Drizzle | [#7](https://github.com/matteovalerio/aws-prep/issues/7) |
| Accesso | Better Auth, con link via email | [#10](https://github.com/matteovalerio/aws-prep/issues/10) |
| Traduzioni dell'interfaccia | next-intl | [#21](https://github.com/matteovalerio/aws-prep/issues/21) |

## Dove va il codice

| Cosa | Dove | Come si prova |
| --- | --- | --- |
| Connessione al database (#7) | `src/server/db/` | Test su PGlite |
| Tabelle (#8, #10, #13) | `src/server/db/schema/` | Test su PGlite |
| Migrazioni generate (#7) | `drizzle/` | I test le applicano da zero |
| Accesso e ruoli (#10) | `src/server/auth/` | Test su PGlite, con invio email simulato |
| Query e operazioni di un'area (#12, #13) | `src/server/<area>/` | Test su PGlite |
| Endpoint | `src/app/api/` | Test che chiamano direttamente `GET`, `POST`… |
| Calcoli e regole senza database | `src/lib/` | Test unitari |
| Tipi di domanda (#8, #13) | `src/lib/question-types/` | Test unitari |

I test stanno in una cartella `__tests__` accanto al codice che provano.

## Confini

- `src/lib` contiene logica pura: riceve dati e restituisce dati, senza database,
  rete o variabili d'ambiente. `storage.ts` e `sync-key.ts` usano il
  `localStorage` e sono eccezioni della vecchia interfaccia, da non imitare.
- Database, accesso e chiavi segrete stanno solo in `src/server`. `src/lib` non
  importa mai da `src/server`.
- I file di `src/server` che toccano database, accesso o segreti iniziano con
  `import "server-only"`: se un componente client li importa, anche
  indirettamente, la build fallisce.
- Una pagina server legge i dati chiamando le funzioni di `src/server`, non le
  API dell'app. Le API servono al codice del browser.
- Al browser arrivano solo i campi che servono alla schermata, mai la riga intera
  del database.

Vitest non riconosce `server-only` e i test si fermano. Con #7 va installato il
pacchetto e aggiunto in `vitest.config.mts` un alias verso il percorso del suo
file `empty.js`.

## API

Ogni endpoint fa questi passi, in quest'ordine:

1. **Utente e ruolo**, letti dalla sessione sul server. Nascondere un pulsante o
   proteggere solo la pagina, il layout o `proxy.ts` non basta.
2. **Dati in ingresso**: parametri, query e corpo passano da uno schema, con un
   limite di dimensione. Ciò che il browser dichiara su utente, ruolo, punteggio
   o tempo non fa fede.
3. **Operazione**, in una funzione di `src/server/<area>/` che riceve l'id
   dell'utente e lavora solo sui suoi dati. `route.ts` resta sottile.

Le stesse regole valgono per le Server Action, che si possono chiamare anche
dall'esterno.

Gli errori hanno sempre questa forma, con un codice stabile che l'interfaccia
traduce:

```json
{ "error": "invalid_input", "issues": [{ "path": "length", "code": "too_big" }] }
```

`issues` c'è solo per i dati non validi.

| Stato | `error` | Quando |
| --- | --- | --- |
| 400 | `invalid_input` | Dati mancanti o non validi |
| 401 | `unauthenticated` | Accesso non fatto |
| 403 | `forbidden` | Ruolo non sufficiente |
| 404 | `not_found` | Non esiste, oppure è di un altro utente |
| 409 | `conflict` | Lo stato non lo permette, ad esempio una sessione già conclusa |
| 413 | `payload_too_large` | Corpo oltre il limite |
| 429 | `rate_limited` | Troppe richieste |
| 500 | `internal_error` | Errore imprevisto: i dettagli vanno nei log, non nella risposta |

Fanno eccezione gli endpoint gestiti da Better Auth e `/api/sync`, che resta
com'è finché
[#11](https://github.com/matteovalerio/aws-prep/issues/11) non decide quando
spegnerlo.

## Database

Lo schema è diviso per area, un file ciascuna:

| File | Contiene |
| --- | --- |
| `content.ts` | Certificazioni, settori, temi, domande, flashcard, traduzioni |
| `account.ts` | Utenti, sessioni di accesso, ruoli, preferenze |
| `study.ts` | Sessioni di studio, risposte, progressi |

- Le funzioni ricevono il database come parametro, così i test passano il loro.
- Le operazioni che scrivono su più tabelle usano una transazione. Con Neon serve
  il driver WebSocket, perché quello HTTP
  [non gestisce le transazioni interattive](https://orm.drizzle.team/docs/connect-neon).
- Una migrazione già in `development` non si modifica: se ne aggiunge un'altra.
- Una migrazione che cancella dati va dichiarata nella PR.

### Due PR con migrazioni

La seconda PR rigenera la propria dopo il merge della prima:

1. Unisci `origin/development` nel tuo branch e risolvi i conflitti nello schema.
2. Riporta `drizzle/` alla versione di `origin/development` e cancella i file che
   la tua migrazione aveva aggiunto.
3. Rigenera la migrazione, rileggi l'SQL e lancia i test.
4. Ricrea il database locale, se avevi già applicato la versione precedente.

L'SQL scritto a mano, ad esempio per spostare dati, non viene rigenerato: mettilo
da parte prima del passo 2 e riportalo in una nuova migrazione.

## Tipi di domanda

Ogni domanda dichiara il proprio tipo. Ogni tipo ha un file in
`src/lib/question-types/` che definisce:

- lo schema di contenuto, soluzione e risposta;
- la **correzione**: da soluzione e risposta a un punteggio, anche parziale, o
  allo stato «da valutare»;
- la **versione per lo studente**, cioè la domanda senza soluzione né
  spiegazione. Le API delle sessioni inviano solo questa.

Il resto del codice passa dall'elenco dei tipi e non controlla mai un tipo
specifico. Aggiungerne uno richiede un file, una riga nell'elenco e il
componente che lo mostra, senza modificare le tabelle.

## Vecchia e nuova interfaccia

Fino a [#15](https://github.com/matteovalerio/aws-prep/issues/15) convivono in due
gruppi di route, ciascuno con il proprio layout principale:

| Gruppo | Contiene | Stili |
| --- | --- | --- |
| `src/app/(legacy)/` | Le pagine attuali, agli stessi indirizzi | `globals.css` |
| `src/app/(app)/` | Le schermate nuove | Tailwind CSS |

- Nessuno dei due gruppi importa componenti o stili dall'altro. In comune hanno
  `src/lib` e `src/types`.
- Le funzioni nuove vanno solo nella nuova interfaccia; nella vecchia si
  correggono gli errori.
- La separazione si fa con
  [#20](https://github.com/matteovalerio/aws-prep/issues/20), gli indirizzi nuovi
  si scelgono in [#22](https://github.com/matteovalerio/aws-prep/issues/22).

## Test

- Le query si provano su [PGlite](https://pglite.dev), un Postgres in memoria: ogni
  file di test crea il proprio database e applica le migrazioni. Non servono
  account, rete o Docker.
- PGlite usa una sola connessione: ciò che dipende da richieste contemporanee va
  provato anche su un database Neon di prova.
- Ogni endpoint ha almeno un test per i dati non validi, uno per chi non ha fatto
  l'accesso e, se riguarda dati personali o admin, uno per l'utente sbagliato.
