# Database

Postgres con [Drizzle](https://orm.drizzle.team). In produzione è
[Neon](https://neon.com), in locale va bene qualsiasi Postgres. Dove mettere
tabelle e query è scritto nelle [regole di architettura](architettura.md#database).

Finché nessuna funzione usa il database, l'app parte e si compila anche senza.

## In locale

1. Avvia un Postgres, ad esempio con Docker:

   ```bash
   docker run --name certprep-db -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:18
   ```

   In alternativa crea un branch di sviluppo nel progetto Neon. Non usare mai
   l'indirizzo della produzione.

2. Scrivi l'indirizzo in `.env.local`, che Git ignora:

   ```
   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/postgres
   ```

3. Applica le migrazioni con `npm run db:migrate`. Ripeti il comando quando ne
   arrivano di nuove.

4. Se ti servono le domande, importale come descritto in
   [formato-certificazione.md](formato-certificazione.md#comandi).

Per ripartire da zero elimina il container con `docker rm -f certprep-db` e
ripeti i passi 1, 3 e 4.

## Cambiare le tabelle

1. Modifica i file in `src/server/db/schema/`. Un file nuovo va esportato da
   `index.ts`.
2. `npm run db:generate` confronta lo schema con le migrazioni esistenti e scrive
   l'SQL in `drizzle/`. Non serve un database.
3. Rileggi l'SQL, poi `npm run db:migrate` e `npm test`.
4. Nel commit includi lo schema e tutta la cartella `drizzle/`.

## Nei test

`createTestDatabase()` crea un Postgres in memoria con tutte le migrazioni
applicate. Ogni chiamata restituisce un database separato e non legge
`DATABASE_URL`.

## Su Vercel

`vercel.json` fa eseguire `scripts/vercel-build.sh`, che applica le migrazioni e
poi compila l'app. Se una migrazione fallisce, il deploy si ferma e resta online
la versione precedente. Senza `DATABASE_URL` le migrazioni vengono saltate.

Le migrazioni arrivano sul database mentre è ancora online la versione
precedente dell'app: per togliere o rinominare una colonna servono due rilasci,
prima il codice che non la usa più, poi la migrazione.

### Collegare Neon

Si fa una volta sola, dal pannello Vercel:

1. Installa [Neon dal Marketplace](https://vercel.com/marketplace/neon). Lascia
   spento **Auth**, perché l'accesso lo gestirà Better Auth, e non scegliere
   **OIDC tokens**, che
   [non permette le migrazioni durante la build](https://neon.com/docs/guides/vercel-managed-integration#oidc-token-authentication-beta).
2. Collega il database al progetto per **Production** e **Preview**. In **Create
   database branch for deployment** seleziona **Preview** e lascia spento
   **Production**. Non impostare **Connection Name**.

Il passo 2 è ciò che separa le anteprime dalla produzione: ogni branch Git riceve
una copia del database. **Senza, le anteprime applicherebbero le proprie migrazioni
al database di produzione.** La copia parte dai dati di produzione, quindi quando ci
saranno utenti veri conterrà anche i loro.

Il piano gratuito ammette
[10 branch per progetto](https://neon.com/docs/introduction/plans), compreso quello
principale. Quelli delle anteprime restano finché Vercel conserva i relativi
deploy, [6 mesi se non si cambia](https://neon.com/docs/guides/vercel-managed-integration#automatic-branch-cleanup):
conviene ridurre la durata o eliminarli a mano.
