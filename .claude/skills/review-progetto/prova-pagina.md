# Prova della pagina

Il codice dice cosa dovrebbe succedere, la pagina dice cosa succede. Questa prova si fa ogni
volta che la modifica cambia ciò che lo studente o l'admin vede o può fare: componenti,
stili, testi, ma anche logica il cui risultato finisce sullo schermo.

## 1. Scrivi prima cosa ti aspetti

Per ogni interazione toccata dalla modifica scrivi una riga, **prima** di aprire la pagina:
`azione → cosa deve cambiare e cosa deve restare uguale`. Le attese vengono, in ordine, da
criteri di accettazione della issue, mockup collegato, testi della pagina, comportamento
prima della modifica. Non ricavarle dal codice nuovo: confermeresti anche i suoi errori.
Se l'attesa non è scritta da nessuna parte, segnalalo tra le cose non controllate.

Copri almeno:
- il percorso principale, con il mouse;
- lo stesso percorso da tastiera (Tab, Invio, Esc, scorciatoie della pagina), con il focus visibile;
- un'uscita o un annullamento a metà;
- uno stato limite che la modifica può raggiungere: nessun dato, un solo elemento, errore.

## 2. Apri la pagina

- Avvia l'app del branch in locale, su una porta libera, con `npm run build` e poi
  `SYNC_STORE=memory npx next start -p <porta>`. Evita `next dev`: crea un file `AGENTS.md`
  nel repository.
- Alla fine ferma il server e i suoi processi figli, solo quelli avviati da te, e controlla
  con `git status` di non aver lasciato file.
- Mai provare su produzione, su un database condiviso o con dati di utenti veri.
- Usa Playwright con un profilo del browser vuoto. Se servono progressi o un account, creane di finti.
- Script e screenshot vanno in una cartella temporanea fuori dal repository. Gli strumenti
  di modifica dei file sono disattivati: crea lo script dal terminale.
- Se l'app o il browser non partono, non dedurre il risultato dal codice: scrivilo tra le
  cose non controllate.

## 3. Screenshot prima, azione, screenshot dopo

Per ogni riga di attesa:
1. screenshot **prima**;
2. una sola azione, con un selettore preciso: ruolo e nome esatto, per esempio
   `getByRole("button", { name: "Check", exact: true })`. Senza `exact` trova anche una
   risposta che contiene "check";
3. attendi la fine del cambiamento, poi screenshot **dopo**;
4. apri e guarda entrambe le immagini, poi confrontale con l'attesa scritta. Controlla anche
   ciò che non doveva cambiare: testi tagliati, elementi sovrapposti, contrasto;
5. se l'azione salva qualcosa, controlla anche il dato salvato.

Leggi anche gli errori nella console del browser.

Gli scenari indipendenti possono girare in parallelo, ognuno in un contesto separato del
browser (`browser.newContext()`), così non condividono i progressi salvati.

Se non cambia nulla, controlla prima di aver colpito l'elemento giusto: può essere sbagliata
la prova, non la pagina. Ripeti con un selettore più preciso prima di segnalare.

## 4. Varianti

Ripeti lo screenshot finale di ogni schermata toccata, senza rifare tutte le interazioni:
- larghezza da telefono (390 px) e da computer;
- tema chiaro e scuro, quando esiste la base (#20);
- italiano e inglese, quando esiste la base (#21).

## 5. Esito

Ogni prova si riporta con azione, atteso, osservato, esito e i due screenshot.

Se una prova fallisce, controlla se falliva anche prima della modifica, nel codice di
partenza o ripetendola su quella versione. Se sì, e la modifica non la peggiora, va tra i
problemi già presenti. Altrimenti è un problema della modifica: **grave** se la funzione dà
un risultato sbagliato o non si può usare, suggerimento se è solo un difetto visivo che non impedisce l'uso.
