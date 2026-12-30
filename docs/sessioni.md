# Sessioni di studio

Il server sceglie le domande e le manda una alla volta, senza soluzione né
spiegazione. Tutte le richieste valgono solo per chi ha fatto l'accesso e solo per
le proprie sessioni. Formato degli errori: [regole di architettura](architettura.md#api).

L'app attuale non le usa ancora: lo faranno le schermate nuove. Correzione,
spiegazione e risultato arrivano con
[#13](https://github.com/matteovalerio/aws-prep/issues/13), i limiti di richieste con
[#14](https://github.com/matteovalerio/aws-prep/issues/14).

## Endpoint

| Richiesta | Cosa fa |
| --- | --- |
| `POST /api/study-sessions` | Inizia una sessione |
| `GET /api/study-sessions/current?certificationId=saa-c03` | La sessione da riprendere, o `null` |
| `GET /api/study-sessions/{id}` | Stato della sessione |
| `GET /api/study-sessions/{id}/questions/{position}` | Una domanda; la prima è la 1 |
| `PATCH /api/study-sessions/{id}/questions/{position}` | Salva `answer`, `flagged` o entrambi |
| `POST /api/study-sessions/{id}/end` | Conclude: `{ "action": "submit" }` o `"quit"` |

Lo stato contiene `secondsLeft`, calcolato dal server, e per ogni domanda solo se ha
una risposta e se è segnata come dubbia. I tipi sono in `src/lib/study/session.ts`.

## Tipi di sessione

Ogni richiesta ha `kind`, `certificationId` e i campi indicati.

| `kind` | Campi | Domande |
| --- | --- | --- |
| `practice` | `length`, `domains`, `tasks` | Allenamento libero. Senza settori o temi li comprende tutti |
| `coverage` | `task` | Quelle che mancano per vedere il 70% di un tema, almeno 5, partendo dalle mai viste |
| `concept` | `concept`, `length` | Un argomento trasversale |
| `mistakes` | `length` facoltativo | Quelle sbagliate e non ancora indovinate due volte di fila |
| `intro` | nessuno | Le 10 del primo accesso, divise tra i settori come nell'esame |
| `exam` | `length`, tra quelle della certificazione | Simulazione, divisa tra i settori come nell'esame |

Dove non è indicato altro vengono prima gli errori da ripassare, poi le domande viste
meno volte. `exam` e `intro` escludono le domande di prova senza account. Se un
settore ha meno domande del necessario la sessione è più corta: la sua parte non
passa agli altri.

## Regole

- Per ogni certificazione si può avere **una sola sessione aperta**. Con una già
  aperta, iniziarne un'altra dà 409: va ripresa o conclusa.
- **Allenamento** (tutti i tipi tranne `exam`): una domanda si può aprire solo dopo
  aver risposto alle precedenti, e la risposta è definitiva. Rimandare la stessa
  risposta non è un errore. Uscire conserva le risposte date; senza risposte la
  sessione è `abandoned`.
- **Simulazione**: ci si muove liberamente e si può cambiare o togliere (`null`) la
  risposta fino alla consegna. Uscire la scarta. Allo scadere del tempo vale come
  consegnata, anche a browser chiuso, e le domande senza risposta contano come
  sbagliate.
- Una sessione conclusa non mostra più le domande: danno 409.
- Le risposte restano legate alla versione della domanda vista e agli `id` originali
  delle opzioni.
