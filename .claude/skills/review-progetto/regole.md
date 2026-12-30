# Regole del progetto

"Vale da" evita falsi allarmi: una regola che dipende da una base non ancora costruita si
applica solo quando quella base è nel repository. "Subito" vale per ogni modifica nuova.
Il codice vecchio non toccato dal diff non si segnala.

## S · Protezione delle domande e sicurezza

| Regola | Gravità | Vale da |
| --- | --- | --- |
| **S1** Nessuna risposta del server contiene soluzione, spiegazione o regola di una domanda non ancora risposta. In una simulazione, nemmeno l'esito, fino alla consegna. | grave | API delle sessioni (#12) |
| **S2** Domande, opzioni e soluzioni non entrano nel codice inviato al browser: niente import della banca da un componente client. Eccezioni: le 5 domande di prova (#39) e la vecchia interfaccia finché esiste (#15). | grave | API delle sessioni (#12) |
| **S3** Correzione, punteggio e tempo della simulazione li decide il server; ciò che dichiara il client non fa fede. | grave | API delle risposte (#13) |
| **S4** Ogni endpoint o server action controlla sul server chi è l'utente, il ruolo per le funzioni admin e che i dati richiesti siano suoi. Nascondere un pulsante non basta. | grave | account (#10) |
| **S5** I dati in arrivo sono validati e limitati in dimensione prima dell'uso. | grave | subito |
| **S6** Gli endpoint che servono domande, flashcard o segnalazioni hanno un limite di richieste. | grave | limiti (#14) |

## G · Più certificazioni

| Regola | Gravità | Vale da |
| --- | --- | --- |
| **G1** Settori, percentuali, soglia, numero di domande, durata e nome dell'esame vengono dai dati della certificazione, mai scritti in componenti o logica. Vale anche per ciò che il codice dà per scontato: quanti colori servono, come sono fatti i codici dei temi. | grave | subito |
| **G2** Nessun ramo di codice per una singola certificazione (`if (cert === "saa-c03")`). Le importazioni di vecchi formati sono ammesse se lo spiegano. | grave | subito |
| **G3** Il layout resta leggibile con più settori, temi o opzioni di oggi. | suggerimento | subito |
| **G4** Gli id di certificazioni e domande già pubblicati non cambiano: i progressi salvati dipendono da quelli. | grave | subito |

## L · Lingue

| Regola | Gravità | Vale da |
| --- | --- | --- |
| **L1** I testi dell'interfaccia stanno nei file di traduzione, presenti sia in italiano sia in inglese, comprese etichette per screen reader ed errori. | grave | traduzioni (#21) |
| **L2** Domande e opzioni restano nella lingua dell'esame; spiegazioni, regole e flashcard seguono la preferenza, con ritorno all'originale se la traduzione manca. | grave | lingua delle spiegazioni (#42) |
| **L3** Nessun codice che presuma due sole lingue. | suggerimento | subito |
| **L4** Date e numeri seguono lingua e fuso orario dell'utente. | suggerimento | subito |

## U · Interfaccia

| Regola | Gravità | Vale da |
| --- | --- | --- |
| **U1** Ogni schermata nuova funziona in tema chiaro e scuro. I colori vengono dal tema, mai valori diretti, nemmeno `bg-[#…]`. | grave | tema (#20) |
| **U2** Nessuna funzione esistente sparisce senza che la issue lo chieda. | grave | subito |
| **U3** Si usa da tastiera, i controlli hanno un nome leggibile e il colore non è l'unico segnale. | suggerimento | subito |
| **U4** Caricamento, errore e assenza di dati hanno un messaggio comprensibile a chi apre l'app per la prima volta. | suggerimento | subito |

## D · Dati degli studenti e contenuti

| Regola | Gravità | Vale da |
| --- | --- | --- |
| **D1** I progressi salvati prima della modifica restano leggibili: campi nuovi facoltativi o migrati, in `localStorage`, nel sync e nei codici di trasferimento. | grave | subito |
| **D2** L'unione dei progressi tra dispositivi dà lo stesso risultato in qualunque ordine e non perde risposte, anche quando solo una delle due copie ha i campi facoltativi. | grave | subito |
| **D3** Una migrazione del database non cancella dati senza un passaggio dichiarato nella PR. | grave | Postgres (#7) |
| **D4** Le risposte già date restano legate alla versione della domanda vista dallo studente. | grave | schema dati (#8) |

## P · Lavoro in comune

| Regola | Gravità | Vale da |
| --- | --- | --- |
| **P1** Il diff non annulla modifiche già presenti in `development`, per esempio dopo un conflitto risolto male. | grave | subito |
| **P2** La modifica soddisfa i criteri di accettazione della issue; quelli mancanti si elencano. | suggerimento | subito |
| **P3** La logica nuova in `src/lib` o sul server ha un test che fallirebbe se fosse sbagliata. | suggerimento | subito |
| **P4** Se la issue ha l'etichetta `decisione`, la scelta di Matte è scritta nella issue. | suggerimento | subito |
