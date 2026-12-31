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
| Connessione al database (#7) | `src/server/db/client.ts` | Test su PGlite |
| Tabelle (#8, #10, #13) | `src/server/db/schema/` | Test su PGlite |
| Migrazioni generate (#7) | `drizzle/` | I test le applicano da zero |
| Accesso e ruoli (#10) | `src/server/auth/` | Test su PGlite, con invio email simulato |
| Query e operazioni di un'area (#12, #13) | `src/server/<area>/` | Test su PGlite |
| Endpoint | `src/app/api/` | Test che chiamano direttamente `GET`, `POST`… |
| Calcoli e regole senza database | `src/lib/` | Test unitari |
| Formato JSON di una certificazione (#9) | `src/lib/certification-file/` | Test unitari |
| Import dei contenuti (#9) | `src/server/content/` | Test su PGlite |
| Componenti della nuova interfaccia (#20) | `src/ui/` | Nel browser, dalla pagina `/ui` |
| Lingue e testi dell'interfaccia (#21) | `src/i18n/` | Test unitari, e nel browser |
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

Vitest non riconosce `server-only`: un alias in `vitest.config.mts` lo sostituisce
con un file vuoto.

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

In `route.ts` questi passi sono `requireUser` o `requireAdmin`, `readJson` e la
funzione dell'area, dentro `apiRoute`, che prepara anche le risposte di errore. Un
esempio è `src/app/api/preferences/route.ts`; l'accesso è descritto in
[accesso.md](accesso.md).

Gli errori hanno sempre questa forma, con un codice stabile che l'interfaccia
traduce:

```json
{ "error": "invalid_input", "issues": [{ "path": "length", "code": "too_big" }] }
```

`issues` c'è per i dati non validi e, negli altri casi, solo quando serve distinguere due
errori con lo stesso codice.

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

Comandi, ambiente locale e collegamento a Neon sono in [database.md](database.md).

Lo schema è diviso per area, un file ciascuna:

| File | Contiene |
| --- | --- |
| `content.ts` | Certificazioni, settori, temi, domande, flashcard, traduzioni |
| `account.ts` | Utenti, sessioni di accesso, ruoli, preferenze |
| `study.ts` | Sessioni di studio, risposte, progressi, segnalazioni |

- Le funzioni ricevono il database come parametro, così i test passano il loro.
  Il parametro ha il tipo generico `Database`, definito in
  `src/server/db/types.ts`, mai quello di un driver come `NodePgDatabase`.
- Le operazioni che scrivono su più tabelle usano una transazione.
- Una migrazione già in `development` non si modifica: se ne aggiunge un'altra.
- Una migrazione che cancella dati va dichiarata nella PR.

### Domande e altri contenuti

- **Lingue.** Ogni tabella ha i testi nella lingua dell'esame,
  `certification.locale`. Le altre lingue sono righe nelle tabelle
  `*_translation`: se la riga manca si mostra l'originale. Per le domande si può
  tradurre anche solo la spiegazione.
- **Versioni.** `question` contiene ciò che non dipende dal testo: settore, tema,
  difficoltà, domanda di prova. Testo, opzioni e soluzione stanno in
  `question_version`. Le risposte degli studenti si collegano alla versione.
- **Stato.** Ogni versione è una bozza, pubblicata o ritirata. Una domanda ha al
  massimo una versione pubblicata e una bozza, quindi si può preparare una
  correzione mentre gli studenti vedono ancora il testo attuale. Per pubblicarla,
  nella stessa transazione, prima si ritira la versione precedente e poi si
  pubblica la nuova. Una domanda senza versione pubblicata non si
  mostra agli studenti.
- **Una versione pubblicata non si modifica**, tranne lo stato: anche per un refuso
  se ne crea un'altra. Il database non lo impedisce, quindi devono rispettarlo
  l'import e l'editor. Dopo si possono aggiungere traduzioni e correggere quelle di
  spiegazione e regola; cambiare testo o opzioni già tradotti richiede una nuova
  versione.
- **Import.** Passa da `parseCertificationFile` e `importCertification`, usate dal
  comando e in futuro dall'area admin. Formato ed effetti sono in
  [formato-certificazione.md](formato-certificazione.md). `updated_by` vuoto indica
  una modifica dell'import: l'editor deve sempre scrivere l'utente, altrimenti
  l'import può sovrascrivere la sua bozza.
- **Opzioni tradotte.** Prima di salvarle, import ed editor controllano che abbiano
  gli stessi `id` dell'originale: il database non lo fa.
- **Controlli.** Il database rifiuta riferimenti e valori sbagliati, il tipo di
  domanda controlla opzioni e soluzione, `src/lib/validate.ts` ciò che riguarda
  l'intera certificazione, come la somma dei pesi.

### Cambiare database

Il resto dell'app non deve sapere quale database c'è sotto:

- Il driver è `pg`, quello standard di Postgres,
  [consigliato da Neon su Vercel](https://neon.com/docs/guides/vercel-connection-methods).
  Funziona con qualsiasi Postgres, anche locale.
- Il driver si importa solo in `src/server/db/client.ts`, che crea la connessione,
  e in `scripts/migrate.mjs`. L'indirizzo arriva da `DATABASE_URL`.
- Nell'app Drizzle si importa solo in `src/server`. Le funzioni restituiscono tipi di
  `src/types` o `src/lib`, non tipi di Drizzle.
- Codice, schema e migrazioni non usano funzioni esclusive di Neon. Le copie del
  database per le anteprime restano nella configurazione, fuori dall'app.
- Gli errori del database, ad esempio un valore duplicato, si riconoscono solo in
  `src/server/db/`, perché i codici cambiano da un database all'altro.

| | Altro servizio Postgres | MySQL o SQLite |
| --- | --- | --- |
| Interfaccia, API, `src/lib` | Uguali | Uguali |
| `client.ts` e `scripts/migrate.mjs` | Uguali: cambia `DATABASE_URL`, e va tolta `DATABASE_URL_UNPOOLED` se il nuovo servizio non la usa | Da cambiare |
| Schema e `types.ts` | Uguali | Da riscrivere |
| Query in `src/server/<area>/` | Uguali | Da rivedere. In MySQL mancano `returning` e `onConflictDoUpdate` |
| Migrazioni | Le stesse | Da rigenerare da zero |
| Better Auth | Uguale | Cambia `provider` e si rigenerano le sue tabelle |
| Test | Uguali, su PGlite | Stessi casi, su un altro database di prova |
| Dati esistenti | Esportazione e importazione di Postgres | Conversione con uno script |

Il progetto usa Postgres: non si scrive codice in più per supportare altri motori.

### Due PR con migrazioni

La seconda PR rigenera la propria dopo il merge della prima:

1. Unisci `origin/development` nel tuo branch e risolvi i conflitti nello schema.
2. Riporta `drizzle/` alla versione di `origin/development` e cancella i file che
   la tua migrazione aveva aggiunto.
3. Rigenera la migrazione, rileggi l'SQL e lancia i test.
4. Ricrea i database che avevano già la versione precedente: quello locale e, se
   la PR ha un'anteprima, il branch `preview/<branch>` su Neon.

L'SQL scritto a mano, ad esempio per spostare dati, non viene rigenerato: mettilo
da parte prima del passo 2 e riportalo in una nuova migrazione.

## Tipi di domanda

Ogni domanda dichiara il proprio tipo. Ogni tipo ha un file in
`src/lib/question-types/` (scelta singola e multipla condividono `choice.ts`) che
definisce:

- lo schema [Zod](https://zod.dev) di contenuto e soluzione, e quello della risposta;
- la **correzione**: un punteggio da 0 a 1, anche parziale, o `null` se la risposta è da
  valutare;
- gli elementi scelti in una risposta, per le statistiche di ogni opzione;
- la **versione per lo studente**, cioè la domanda senza soluzione né
  spiegazione. Le API delle sessioni inviano solo questa. Gli `id` originali non
  arrivano al browser, perché nelle domande scritte finora la risposta giusta è
  sempre la prima, con `id` «a»: ogni sessione li sostituisce con la posizione in cui
  mostra le opzioni.

La soluzione indica opzioni o elementi tramite il loro `id`, mai la posizione: così
vale anche con l'ordine mescolato e nelle traduzioni, che usano gli stessi `id`. Nel
contenuto i testi da tradurre stanno sempre in un campo `text`: tutto il resto deve
essere uguale in ogni lingua. Ciò
che lo studente deve sapere prima di rispondere, come il numero di opzioni da
scegliere, sta nel contenuto.

Il resto del codice passa dall'elenco dei tipi e non controlla mai un tipo
specifico. Aggiungerne uno richiede un file, una riga nell'elenco e
tre componenti, senza modificare le tabelle: quello con cui si risponde, da elencare in
`src/app/(app)/question/AnswerField.tsx`, quello che mostra la correzione, in
`AnswerReview.tsx`, e quello con cui si propone la risposta giusta in una segnalazione,
in `ProposedAnswer.tsx`.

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
- Passare da un gruppo all'altro ricarica la pagina, perché cambia il layout
  principale.
- Gli indirizzi inesistenti mostrano `src/app/global-not-found.tsx`, che Next.js
  usa fuori da ogni layout. Finché c'è la vecchia interfaccia ne riprende
  l'aspetto. Dipende da `experimental.globalNotFound` in `next.config.ts`.

### Indirizzi e navigazione

Finché c'è la vecchia interfaccia, le schermate nuove stanno sotto `/app`:

| Sezione | Fino a #15 | Dopo #15 |
| --- | --- | --- |
| Oggi | `/app/<certificazione>` | `/<certificazione>` |
| Studia | `/app/<certificazione>/study` | `/<certificazione>/study` |
| Simulazione | `/app/<certificazione>/exam` | `/<certificazione>/exam` |
| Progressi | `/app/<certificazione>/progress` | `/<certificazione>/progress` |
| Profilo | `/app/<certificazione>/profile` | `/<certificazione>/profile` |

- `/app` apre Oggi con la certificazione dell'account, poi quella scelta in questo
  browser (cookie `certprep_certification`), poi la prima dell'elenco.
- La certificazione sta nell'indirizzo: si può ricaricare, condividere o aprirne due
  in schede diverse. Le parole dell'indirizzo sono in inglese in ogni lingua.
- Le sezioni sono elencate in `src/app/(app)/app/sections.ts`. I link si creano con
  `sectionPath`, mai scrivendo l'indirizzo a mano.
- Una schermata interna, come le flashcard, va sotto la sua sezione
  (`study/flashcards`), così la barra la evidenzia. Il layout ha già `<main>`.
- Una schermata senza intestazione, come la simulazione in corso, sta in
  `src/app/(app)/(fullscreen)/app/`: l'indirizzo è lo stesso, ma non passa dal layout
  delle sezioni. Deve avere il proprio `<main>` e un modo per uscire.
- La simulazione usa `exam` per la scelta, `exam/<sessione>/run` per la prova in corso e
  `exam/<sessione>` per il risultato. Chi apre l'indirizzo sbagliato per lo stato della
  prova viene portato a quello giusto.
- Un allenamento, di qualunque tipo, è in `study/<sessione>/run` e il suo risultato in
  `study/<sessione>`. Lo si avvia con `useStartPractice`.
- Le flashcard sono in `study/flashcards`, senza intestazione, e le regole da ricordare in
  `study/rules`. Se la certificazione non è nel database, portano a Studia.
- Le schermate di accesso stanno fuori da `/app`, in `src/app/(app)/sign-in/`: il loro
  indirizzo è già quello definitivo. Come richiedere l'accesso in una pagina è scritto in
  [accesso.md](accesso.md#schermate).
- Oggi e Progressi leggono i dati dal browser e non dalla pagina (`ProgressLoader`): solo il
  browser conosce il fuso orario, che decide a quale giorno appartiene una risposta.
- Cosa proporre in Oggi lo decide `suggestToday` in `src/lib/study/suggestion.ts`, dalla fase
  del piano e dalle risposte. I componenti sono in `src/app/(app)/today/`.
- L'elenco delle certificazioni viene da `src/certifications/registry.ts`, come nella
  vecchia interfaccia. Passerà al database quando le domande saranno importate in
  produzione.

Passaggio agli indirizzi definitivi, con #15:

1. togliere `src/app/(legacy)/` e spostare il contenuto di `src/app/(app)/app/` in
   `src/app/(app)/`, e quello di `src/app/(app)/(fullscreen)/app/` in
   `src/app/(app)/(fullscreen)/`. Se due layout restano allo stesso livello, quello delle
   sezioni va in un gruppo suo;
2. svuotare `BASE_PATH` in `sections.ts` e correggere il link a `/app` in
   `not-found.tsx`;
3. in `next.config.ts` reindirizzare `/app` e `/app/...` agli stessi indirizzi senza
   `/app`, e le vecchie pagine senza un equivalente: `practice`, `flashcards` e `cram`
   a `study`, `results` a `progress`, `sync` a `profile`, `session` a Oggi;
4. togliere `robots: { index: false }` da `layout.tsx`.

All'indirizzo `/` andrà la pagina pubblica di
[#39](https://github.com/matteovalerio/aws-prep/issues/39): la scelta della
certificazione che oggi fa `/app` (`route.ts`) servirà lì, per chi è già entrato.

### Stili della nuova interfaccia

- Il tema è in `src/app/(app)/app.css`: colori, testi, angoli e larghezze del
  mockup, con nomi che dicono a cosa servono. Le classi predefinite di Tailwind
  per colori, testi, angoli e ombre, come `bg-blue-500` o `text-sm`, non
  esistono: se manca un valore si aggiunge al tema, mai nel componente
  (`bg-[#1F55D1]`).
- Ogni colore ha due valori, `light-dark(chiaro, scuro)`, quindi nei componenti
  non servono varianti per il tema scuro.
- Gli elementi ripetuti sono componenti in `src/ui/`. La pagina `/ui` li mostra
  tutti, per controllarli nei due temi.
- Tailwind legge solo `src/app/(app)/` e `src/ui/`: una classe usata altrove non
  viene generata.
- La scelta del tema è salvata nel browser (`src/ui/theme.ts`), con gli stessi
  valori della preferenza dell'account. Va salvata anche lì, con
  `PATCH /api/preferences`, con la schermata Profilo.

### Testi e lingue della nuova interfaccia

I testi stanno in `src/i18n/messages/`, un file per lingua, letti con
[next-intl](https://next-intl.dev). Nei componenti non se ne scrivono, nemmeno
quelli per gli screen reader, i titoli delle pagine e gli errori.

```tsx
const t = useTranslations("UiPage"); // in una funzione async: await getTranslations(…)
<h1>{t("title")}</h1>
```

- Ogni componente o pagina ha la propria sezione nel file, con il suo nome.
- Date, numeri e plurali si formattano nel testo, così seguono la lingua:
  `Data dell'esame: {date, date, long}`, `{count, plural, one {# domanda} other {# domande}}`.
- La lingua è la prima disponibile tra: preferenza dell'account, scelta fatta in
  questo browser (cookie `certprep_locale`), lingue del browser, inglese.
  `LanguageSelect` la salva nel browser e, dopo l'accesso, anche nell'account.
- Il fuso orario è UTC: va bene per i giorni senza ora, come la data d'esame. Il
  momento in cui è successo qualcosa si mostra con `LocalDate`, che usa il fuso del
  browser: il server non lo conosce.
- Le pagine e i layout leggono l'utente con `getPageUser`, gli endpoint e le
  Server Action con `requireUser` o `getCurrentUser`: una pagina non può
  rinnovare il cookie di accesso.

Per aggiungere una lingua:

1. crea `src/i18n/messages/<lingua>.json` con gli stessi testi di `en.json`;
2. aggiungi la lingua a `LOCALES` in `src/i18n/locales.ts`.

I test controllano che ogni file abbia tutti i testi e gli stessi valori tra
parentesi graffe.

## Test

- Le query si provano su [PGlite](https://pglite.dev), un Postgres in memoria: ogni
  file di test crea il proprio database e applica le migrazioni. Non servono
  account, rete o Docker.
- PGlite usa una sola connessione: ciò che dipende da richieste contemporanee va
  provato anche su un database Neon di prova.
- Ogni endpoint ha almeno un test per i dati non validi, uno per chi non ha fatto
  l'accesso e, se riguarda dati personali o admin, uno per l'utente sbagliato.
