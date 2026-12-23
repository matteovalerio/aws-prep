# Contribuire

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
