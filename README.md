# Exam readiness console

Web app per prepararsi agli esami di certificazione: domande a scenario pesate
come l'esame reale, simulazioni a tempo, revisione degli errori, flashcard con
ripetizione spaziata e un piano di studio calcolato dalla data d'esame.

Oggi contiene **AWS Solutions Architect Associate (SAA-C03)**, 253 domande.
L'app è generica: ogni certificazione è un pacchetto di dati autonomo, con i
propri domini, pesi, formato d'esame e banca domande.

Next.js (App Router) · React · TypeScript · Vitest. I progressi sono separati
per certificazione e si sincronizzano tra i dispositivi tramite una chiave di
sync, senza account (storage: Upstash Redis).

## Comandi

Richiede Node >= 22.9 (vedi `.nvmrc`).

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
npm test           # test unitari + validazione di ogni certificazione
npm run lint       # regole e formattazione (Biome), senza modificare i file
npm run format     # formatta i file
npm run typecheck
npm run db:generate   # crea una migrazione dalle modifiche allo schema
npm run db:migrate    # applica le migrazioni al database in DATABASE_URL
npm run content:export  # scrive una certificazione in JSON
npm run content:import  # importa una certificazione da JSON nel database
```

Per proporre modifiche, vedi il flusso dei branch in
[CONTRIBUTING.md](CONTRIBUTING.md). Per sapere dove mettere il codice di
database, account e API, vedi le
[regole di architettura](docs/architettura.md). Per il database, vedi
[docs/database.md](docs/database.md). Per account e ruoli, vedi
[docs/accesso.md](docs/accesso.md). Per importare domande, vedi il
[formato di una certificazione](docs/formato-certificazione.md). Per le sessioni di
studio, vedi [docs/sessioni.md](docs/sessioni.md).

## Struttura

```
src/
  app/                      route (App Router)
    (legacy)/               interfaccia attuale
      page.tsx              elenco delle certificazioni
      [cert]/               console di una certificazione
        page.tsx            home: piano, prontezza, modalità
        practice/ exam/     configurazione di pratica e simulazione
        session/ results/   domande e risultato
        flashcards/ cram/ sync/
    (app)/                  interfaccia nuova, con Tailwind CSS
      app/[cert]/           Oggi, Studia, Simulazione, Progressi, Profilo (sotto /app)
    global-not-found.tsx    pagina 404
  certifications/
    registry.ts             unico punto che elenca le certificazioni
    saa-c03/                meta, domini, formato d'esame, domande, task, card, concetti
  ui/                       componenti e tema dell'interfaccia nuova
  i18n/                     lingue e testi dell'interfaccia nuova (next-intl)
  components/               UI attuale (nessun dato di certificazione cablato)
  app/api/sync/[cert]/      endpoint di sync
  app/api/auth/[...all]/    endpoint di Better Auth: link via email, uscita
  app/api/preferences/      preferenze dell'account
  app/api/active-certification/  certificazione che apre /app
  app/api/study-sessions/   sessioni di studio: domande una alla volta, senza soluzione
  lib/                      logica pura e testata: sessioni, SRS, piano, progressi, unione, codice di trasferimento
  server/                   storage del sync (Upstash Redis, o memoria in sviluppo)
    content/                import di una certificazione nel database
    api.ts                  formato comune di risposte ed errori delle API
    auth/                   accesso, utente corrente e ruoli
    account/                preferenze dell'utente
    study/                  sessioni di studio e risposte
    db/                     connessione a Postgres, tabelle, database di test
  state/                    context React: certificazione, progressi, sessione, sync remoto
  types/                    modello dei dati
```

Flusso dei dati: `registry` → `CertProvider` (carica il pacchetto on demand e
costruisce gli indici) → `ProgressProvider` (progressi salvati + valori derivati)
→ `SessionProvider` (sessione in corso) → pagine.

## Aggiungere una certificazione

1. Crea `src/certifications/<id>/` con:
   - `meta.ts`: `id` (slug usato in URL e storage: non cambiarlo più), `code`, `name`, `vendor`, `locale` (lingua dell'esame);
   - `index.ts`: `export default` di un oggetto `Certification` (vedi `src/types`).
2. Aggiungi una riga in `src/certifications/registry.ts`:
   ```ts
   { meta: az900, load: () => import("./az-900") },
   ```
3. `npm test`: ogni certificazione registrata viene validata in automatico.

Cosa definisce un pacchetto:

| Campo | Significato |
| --- | --- |
| `domains` | Settori dell'esame, in qualsiasi numero: `key`, etichette, `weight` (la somma deve fare 100), `tint` |
| `passMark` | Soglia di riferimento per la pratica, in % |
| `exam` | `questions`, `minutes`, `mockLengths`, più i testi su punteggio e formato |
| `questions` | `id`, `d` (dominio), `lvl` 1-3, `q`, `o` (opzioni), `a` (indici corretti), `e` (spiegazione), `k` (regola), `multi` se a risposta multipla |
| `taskLabels` / `tasks` | Task statement ufficiali e mappa domanda → task |
| `cards` | Flashcard curate |
| `concepts` | Concetti trasversali con parole chiave; `conceptSnapshot` è opzionale |

Grafico a settori, simulazioni pesate, tempo per domanda, piano di studio e
testi dell'interfaccia derivano tutti da questi campi. La banca domande di ogni
certificazione è un chunk separato, scaricato solo quando la si apre.

## Progressi e sincronizzazione

L'app lavora sempre su una copia locale (`localStorage`), quindi funziona anche
offline. Con il sync attivo, la copia locale viene unita a quella sul server
dopo ogni risposta, all'apertura e quando la scheda torna in primo piano.

- **Chiave di sync**: dalla pagina *Sync* si attiva il sync, che genera una
  chiave segreta casuale (256 bit). Sugli altri dispositivi si incolla la stessa
  chiave una volta sola. La chiave vale per tutte le certificazioni ed è l'unica
  credenziale: chi la possiede legge e modifica quei progressi. Il server ne
  conserva solo l'hash.
- **Unione**: `PUT /api/sync/<cert>` riceve i progressi del dispositivo e
  restituisce l'unione con quelli salvati. L'unione è convergente, quindi i
  dispositivi possono sincronizzarsi in qualsiasi ordine. Reset e "Replace"
  aprono una nuova generazione che sostituisce le precedenti ovunque.
- **Backup manuale**: il codice di trasferimento copia-incolla resta
  disponibile. I codici esportati dalla console originale a file singolo sono
  ancora accettati per SAA-C03.

### Configurazione su Vercel

1. Nel progetto Vercel: **Storage → Upstash → Redis** (piano gratuito) e
   collega il database al progetto. Le variabili `KV_REST_API_URL` e
   `KV_REST_API_TOKEN` vengono impostate in automatico.
2. Fai un nuovo deploy.

In alternativa crea il database su upstash.com e imposta
`UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN` (vedi `.env.example`).
Senza queste variabili l'app funziona comunque, ma la pagina Sync segnala che
il sync non è disponibile e i progressi restano nel browser. In `npm run dev`
il server usa uno storage in memoria, perso al riavvio.

Non c'è rate limiting sull'endpoint: le richieste sono limitate a 512 KB e i
profili scadono dopo 400 giorni senza sincronizzazioni.
