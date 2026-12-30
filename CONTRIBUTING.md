# Contribuire

## Stile del codice

Regole e formattazione sono gestite da [Biome](https://biomejs.dev), configurato
in `biome.json`. `npm run lint` fallisce anche se un file non è formattato:
`npm run format` lo sistema.

Installa l'[estensione di Biome](https://biomejs.dev/guides/editors/first-party-extensions/)
per il tuo editor e attiva la formattazione al salvataggio.

Il commit che ha riformattato tutto il codice è elencato in
`.git-blame-ignore-revs`. GitHub lo ignora da solo; in locale serve un comando,
una volta sola:

```bash
git config blame.ignoreRevsFile .git-blame-ignore-revs
```

## Skill per Claude Code

In `.claude/skills/` ci sono due skill condivise. Si usano a lavoro completato,
prima della PR, in quest'ordine:

1. `/desloppify` ripulisce il codice senza cambiarne il comportamento. È una
   copia da [matteovalerio/skills](https://github.com/matteovalerio/skills): si
   modifica lì, poi si ricopia qui.
2. `/review-progetto` cerca errori e violazioni delle regole del progetto, e
   prova le pagine modificate nel browser. Segnala senza correggere. Va lanciata
   in una sessione nuova, diversa da quella che ha scritto il codice.

Le prove nel browser usano [Playwright](https://playwright.dev). Se manca, la
review lo scrive nell'esito.

## Flusso dei branch

| Branch | A cosa serve |
| --- | --- |
| `main` | Produzione. Ogni merge avvia il deploy su Vercel. |
| `development` | Integrazione. Qui si raccoglie il lavoro finito, in attesa del rilascio. |
| `feature/*`, `fix/*` | Lavoro su una singola issue, a partire da `development`. |

### Lavorare su una issue

1. Scegli una issue. Se ha l'etichetta `decisione`, aspetta che la scelta sia
   scritta nella issue prima di scrivere codice.
2. Parti da `development` aggiornato:

   ```bash
   git fetch origin
   git switch -c feature/nome-breve origin/development
   ```

3. Prima di aprire la PR controlla che passino `npm run lint`,
   `npm run typecheck`, `npm test` e `npm run build`.
4. Apri la PR verso `development` e collega la issue nella descrizione. GitHub
   propone `main` come destinazione: va cambiata a mano.

Le parole chiave come `Closes #12` chiudono la issue solo quando la modifica
arriva su `main`, cioè al rilascio.

### Rilasciare in produzione

1. Apri una PR da `development` a `main`.
2. Uniscila con **Create a merge commit**. Squash e rebase riscrivono i commit
   e fanno risultare divergenti i due branch anche quando i file sono uguali.

### Correzioni urgenti

Se la produzione è rotta, crea `fix/*` da `main` e apri la PR verso `main`.
Subito dopo il merge, riporta `main` in `development` con un merge.
