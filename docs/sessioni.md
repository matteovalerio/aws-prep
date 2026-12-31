# Sessioni di studio

Il server sceglie le domande, le manda una alla volta senza soluzione né spiegazione,
corregge le risposte e ne ricava risultati e progressi. Tutte le richieste valgono solo per chi ha fatto l'accesso e solo per
le proprie sessioni. Formato degli errori: [regole di architettura](architettura.md#api).

Le usano le schermate nuove; dal browser si chiamano con
`src/app/(app)/study-api.ts`. A parte quello delle segnalazioni, i limiti di richieste
arrivano con
[#14](https://github.com/matteovalerio/aws-prep/issues/14).

## Endpoint

| Richiesta | Cosa fa |
| --- | --- |
| `POST /api/study-sessions` | Inizia una sessione |
| `GET /api/study-sessions?certificationId=saa-c03` | Tutte le sessioni concluse, dalla più recente |
| `GET /api/study-sessions/current?certificationId=saa-c03` | La sessione da riprendere, o `null` |
| `GET /api/study-sessions/{id}` | Stato della sessione |
| `GET /api/study-sessions/{id}/questions/{position}` | Una domanda; la prima è la 1 |
| `PATCH /api/study-sessions/{id}/questions/{position}` | Salva `answer`, `flagged` o entrambi |
| `POST /api/study-sessions/{id}/questions/{position}/reports` | Segnala un problema nella domanda |
| `POST /api/study-sessions/{id}/end` | Conclude: `{ "action": "submit" }` o `"quit"` |
| `GET /api/study-sessions/{id}/result` | Punteggio di una sessione conclusa, per settore e domanda per domanda |
| `GET /api/progress?certificationId=saa-c03&timeZone=Europe/Rome` | Preparazione, temi, attività e piano |
| `GET /api/flashcards?certificationId=saa-c03&ahead=true` | Le prossime flashcard da ripassare. `ahead` è facoltativo |
| `POST /api/flashcards/ratings` | Salva la valutazione di una flashcard |
| `GET /api/rules?certificationId=saa-c03&search=sqs&domain=secure` | Regole da ricordare. `search` e `domain` sono facoltativi |
| `GET /api/admin/question-stats?certificationId=saa-c03&questionId=s1` | Solo admin: risposte a una domanda, opzione per opzione |

Lo stato contiene `secondsLeft`, calcolato dal server, e per ogni domanda solo se ha
una risposta, se è segnata come dubbia e com'è andata (`right`, `null` finché lo studente
non può saperlo). I tipi sono in `src/lib/study/`: `session.ts`,
`results.ts`, `progress.ts`, `flashcards.ts`, `rules.ts`, `question-stats.ts` e
`question-reports.ts`.

## Tipi di sessione

Ogni richiesta ha `kind`, `certificationId` e i campi indicati.

| `kind` | Campi | Domande |
| --- | --- | --- |
| `practice` | `length`, `domains`, `tasks` | Allenamento libero. Senza settori o temi li comprende tutti |
| `coverage` | `task` | Quelle che mancano per vedere il 70% di un tema, almeno 5, partendo dalle mai viste |
| `concept` | `concept`, `length` | Un argomento trasversale |
| `mistakes` | `length` e `session` facoltativi | Quelle sbagliate e non ancora indovinate due volte di fila. Con `session`, l'id di una sessione conclusa, quelle sbagliate lì |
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
- Le domande di una sessione conclusa si possono rivedere con la correzione, ma non si
  cambiano più. Quelle mai raggiunte in un allenamento e quelle di una simulazione
  abbandonata restano nascoste: danno 409.
- Le risposte restano legate alla versione della domanda vista e agli `id` originali
  delle opzioni.

## Correzione

Ogni domanda ha un campo `outcome` con `grading`, `score`, `solution`, `explanation` e
`takeaway`. È `null` finché lo studente non può conoscerlo:

- in **allenamento** arriva insieme alla risposta salvata, e di nuovo se si riapre la
  domanda;
- in **simulazione** solo dopo la consegna. Il punteggio viene salvato subito, perché la
  prova può scadere a browser chiuso, ma nessuna risposta lo contiene.

`score` va da 0 a 1 ed è il tipo di domanda a deciderlo: la scelta singola e quella
multipla danno 0 o 1. Una risposta da valutare ha `grading` `pending` e `score` `null`:
non entra nelle percentuali, né conta come giusta o sbagliata finché non ha un
punteggio. Un punteggio parziale conta nella percentuale della sessione, ma la domanda
resta tra gli errori da ripassare.

Di ogni risposta si salvano anche data e ora e i secondi passati da quando la domanda è
stata aperta. Li misura il server: ricaricare la pagina fa ripartire il conto, e in una
simulazione si sommano le volte in cui si cambia risposta.

## Segnalazioni

Lo studente può segnalare ogni domanda che può aprire, prima o dopo aver risposto e anche
rivedendo una sessione conclusa:

```json
{
  "reason": "wrong_solution",
  "proposedAnswer": ["2"],
  "details": "Vedi https://docs.example.com",
  "notify": true
}
```

| `reason` | Problema |
| --- | --- |
| `ambiguous_question` | La domanda è ambigua o si presta a più risposte |
| `wrong_solution` | La risposta indicata come corretta è sbagliata |
| `wrong_explanation` | La spiegazione è inesatta o incompleta |
| `outdated` | L'informazione è superata |
| `typo_or_translation` | Errore di battitura o traduzione |

- `proposedAnswer`, facoltativo, è la risposta giusta secondo lo studente, nella stessa
  forma di `answer`: vale quindi per ogni tipo di domanda.
- `details`, facoltativo, ha al massimo 2000 caratteri.
- `notify` chiede di essere avvisati quando la segnalazione è stata valutata.
- La segnalazione resta legata alla versione della domanda vista. Risposta, risultato e
  progressi non cambiano.
- Ripetere una segnalazione con lo stesso motivo, finché la prima non è chiusa, dà 409 con
  `already_reported` in `issues`: se succede dopo un errore di rete, la prima era
  arrivata. Il 409 senza `issues` indica invece una domanda che non si può aprire.
- Ogni studente può inviarne 10 in un'ora, poi riceve 429.

Una segnalazione nasce `open`; gli stati `in_review` e `closed` e la risposta allo studente
li scriverà l'area admin
([#18](https://github.com/matteovalerio/aws-prep/issues/18)).

## Progressi

Si ricalcolano a ogni richiesta dalle risposte delle sessioni concluse, comprese le
domande lasciate in bianco in una simulazione. Le formule sono quelle dell'app attuale,
e un test controlla che i due risultati coincidano.

- Contano solo le domande pubblicate. Sessioni e attività giornaliera comprendono anche
  quelle ritirate.
- `timeZone` è il fuso del browser: decide che giorno è oggi, a quale giorno appartiene
  una risposta e quanti giorni mancano all'esame.
- Il piano c'è solo con una data d'esame e parte da quando è stata scelta. Risalvare la
  stessa data non lo fa ripartire. `examDay` è la data, `daysLeft` è negativo se la data è passata.
- Settori, temi e argomenti sono indicati con la loro chiave: i nomi nella lingua giusta
  li aggiunge la schermata.
- `dueCards` è il numero di flashcard da ripassare adesso, comprese quelle nuove. C'è
  anche senza una data d'esame.

## Flashcard

Il mazzo contiene le flashcard della certificazione (`source: "flashcard"`) e una carta
per ogni domanda pubblicata sbagliata almeno una volta (`source: "question"`). La carta
di una domanda entra nel mazzo quando la sessione è conclusa e ci resta anche dopo
averla indovinata. Le domande della sessione aperta non hanno la carta: conterrebbe la
risposta.

`GET /api/flashcards` restituisce al massimo 20 carte: prima quelle scadute, da quella
che aspetta da più tempo, poi le nuove in ordine casuale, infine quelle ancora al primo
livello. Finito un gruppo si richiede il successivo. Una carta al primo livello scade
appena valutata, quindi torna finché non riceve `good` o `easy`: solo allora l'elenco
può restare vuoto. `due` e `total` contano tutto il mazzo,
`nextDueAt` dice quando scade la prossima. Con `ahead=true` arrivano anche le carte non
ancora scadute, a partire da quella vista da più tempo: l'elenco non si svuota mai.

Per valutare una carta:

```json
{
  "certificationId": "saa-c03",
  "card": { "source": "question", "id": "s1" },
  "rating": "good"
}
```

`rating` è `again`, `hard`, `good` o `easy`. La risposta contiene il nuovo livello
(`box`) e la scadenza (`dueAt`), calcolati con `src/lib/srs.ts` come nell'app attuale.
Ogni richiesta è un ripasso in più. Per poterla ripetere senza contarla due volte, per
esempio se la risposta si è persa, si aggiunge `reps`, il numero di ripassi della carta
mostrata (0 se è nuova): se nel frattempo è aumentato, la carta resta com'è. Una carta che
non è nel mazzo dà 404.

## Regole da ricordare

Una riga per ogni regola diversa delle domande pubblicate, nell'ordine di settori e
temi. `search` cerca nella regola e, solo per le domande già affrontate in sessioni
concluse, anche nel loro testo, che non viene inviato. Le domande della sessione aperta
sono escluse: incollarne il testo darebbe un indizio sulla risposta.
