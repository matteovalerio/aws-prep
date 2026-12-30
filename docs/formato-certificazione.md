# Formato di una certificazione

Una certificazione si importa nel database da un file JSON, senza toccare il
codice. L'app legge ancora i contenuti da `src/certifications/`: passerà al
database con le issue [#12](https://github.com/matteovalerio/aws-prep/issues/12)
e [#15](https://github.com/matteovalerio/aws-prep/issues/15).

## Comandi

```bash
# Scrive in JSON una certificazione di src/certifications/
npm run content:export -- saa-c03 .ignore/saa-c03.json

# Mostra cosa cambierebbe, senza salvare
npm run content:import -- --dry-run .ignore/saa-c03.json

# Importa
npm run content:import -- .ignore/saa-c03.json
```

L'import scrive nel database di `DATABASE_URL`, letto da `.env.local`, e ne mostra
nome e server prima di iniziare. Le tabelle devono esistere già: vedi
[database.md](database.md).

Il repository è pubblico: i file JSON con le domande non vanno nei commit. La
cartella `.ignore/` è esclusa da Git.

## Esempio

```json
{
  "id": "demo-01",
  "code": "DEMO-01",
  "vendor": "Demo",
  "locale": "en",
  "name": "Demo certification",
  "passMark": 70,
  "exam": {
    "questions": 40,
    "minutes": 60,
    "mockLengths": [10, 40],
    "scoringNote": "Scored in percent",
    "facts": "40 questions · 70% to pass"
  },
  "domains": [
    {
      "key": "net",
      "label": "Network",
      "fullName": "Network fundamentals",
      "weight": 100,
      "tint": "#F2CE8A"
    }
  ],
  "tasks": [{ "code": "1.1", "domain": "net", "label": "Routing" }],
  "concepts": [{ "id": "layers", "label": "Layers", "keywords": ["layer"] }],
  "flashcards": [
    { "id": "c0", "category": "Ports", "front": "HTTPS", "back": "443" }
  ],
  "questions": [
    {
      "id": "q1",
      "domain": "net",
      "task": "1.1",
      "level": 1,
      "type": "single-choice",
      "prompt": "Which layer routes packets?",
      "content": {
        "options": [
          { "id": "a", "text": "Network" },
          { "id": "b", "text": "Transport" }
        ]
      },
      "solution": { "correct": ["a"] },
      "explanation": "Routers work at layer 3.",
      "takeaway": "Routing is layer 3.",
      "concepts": ["layers"],
      "translations": {
        "it": {
          "explanation": "I router lavorano al livello 3.",
          "takeaway": "Il routing è al livello 3."
        }
      }
    }
  ]
}
```

## Campi

Tutti i testi sono obbligatori e non vuoti. Un campo sconosciuto è un errore, così
un nome scritto male non passa inosservato. L'ordine degli elenchi è quello in cui
l'app mostrerà settori, temi, concetti e flashcard.

### Certificazione

| Campo | Significato |
| --- | --- |
| `id` | Nome negli indirizzi: minuscole, cifre e trattini. Non va più cambiato |
| `code`, `name`, `vendor` | Codice, nome completo ed ente |
| `locale` | Lingua dell'esame, ad esempio `en` o `pt-BR` |
| `passMark` | Soglia in percentuale, da 1 a 100 |
| `exam` | Numero di domande, minuti, lunghezze delle simulazioni, note su punteggio e formato |
| `domains` | Settori. La somma dei `weight` è 100 e ognuno ha almeno una domanda non ritirata |
| `tasks` | Temi ufficiali, ciascuno nel proprio settore. Facoltativo |
| `concepts` | Argomenti trasversali ai settori. Facoltativo |
| `flashcards` | Facoltativo |

### Domanda

| Campo | Significato |
| --- | --- |
| `id` | Unico nella certificazione, senza `:`, `;` e `.`. Non va più cambiato, perché i progressi si riferiscono a questo. Vale anche per le flashcard |
| `domain`, `task` | Settore e tema. `task` è facoltativo |
| `level` | Difficoltà da 1 a 3 |
| `trial` | `true` se si vede senza account. Predefinito `false` |
| `status` | `published` (predefinito), `draft` o `retired` |
| `type` | `single-choice` o `multiple-choice` |
| `content` | Le opzioni, ciascuna con `id` e `text`. Per `multiple-choice` anche `pick`, quante sceglierne |
| `solution` | `correct`: gli `id` delle opzioni giuste |
| `prompt`, `explanation`, `takeaway` | Testo, spiegazione e regola da ricordare |
| `concepts` | `id` dei concetti collegati. Facoltativo |

### Traduzioni

Ogni elemento può avere `translations`, con una voce per lingua e i campi da
tradurre:

| Elemento | Campi |
| --- | --- |
| Certificazione | `name`, `scoringNote`, `facts` |
| Settore | `label`, `fullName` |
| Tema, concetto | `label` |
| Flashcard | `category`, `front`, `back` |
| Domanda | `explanation`, `takeaway` e, solo insieme, `prompt` e `content` |

Il `content` tradotto può differire dall'originale solo nei `text`: stessi `id`,
nello stesso ordine.

## Cosa fa l'import

Prima controlla tutto il file. Se trova problemi li elenca e non scrive nulla; i
controlli sui collegamenti tra elementi partono quando i singoli campi sono a
posto. Poi scrive tutto insieme: se qualcosa fallisce, il database resta com'era.

Alla fine elenca ciò che ha creato, modificato o eliminato.

Rilanciarlo con lo stesso file non cambia nulla. Con un file modificato:

| Modifica nel file | Effetto |
| --- | --- |
| Testo, opzioni, soluzione o spiegazione di una domanda pubblicata | Nuova versione pubblicata. La precedente viene ritirata e le risposte già date restano collegate a quella |
| Testo o opzioni già tradotti | Come sopra |
| Settore, tema, livello, concetti, spiegazione o regola tradotte | Aggiornati senza creare una versione |
| Domanda con `status: "draft"` | Bozza accanto alla versione pubblicata, che resta visibile |
| Domanda con `status: "retired"` | La versione pubblicata viene ritirata. Le altre modifiche al testo vengono ignorate |
| Domanda, flashcard, concetto o traduzione assente | Resta com'è. Domande, flashcard e concetti assenti vengono elencati; flashcard e concetti finiscono in fondo all'ordine |
| `prompt` e `content` tolti da una traduzione che resta nel file | Nuova versione, senza quei testi tradotti |
| Settore o tema assente | Eliminato. Se serve a una domanda che non è nel file, l'import viene rifiutato |

Per togliere una domanda agli studenti si usa quindi `retired`: cancellarla dal
file non basta.

Una nuova versione contiene solo le traduzioni presenti nel file, perché quelle
della versione precedente possono non corrispondere più al testo.

I valori del file sostituiscono quelli del database, comprese le modifiche fatte
nell'area admin. Fa eccezione una bozza modificata da una persona, anche solo in una
traduzione: se l'import dovesse sovrascriverla, viene rifiutato.
