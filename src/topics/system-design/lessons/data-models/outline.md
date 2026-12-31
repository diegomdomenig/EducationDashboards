# Outline: Choosing the shape of the data (`data-models`, 2.1)

**Central question:** How should facts be arranged so that the important questions are easy and contradictions are hard?

**Last checked:** 2026-12-31

**The argument in one line:** a fact written in many places can disagree with itself, so store it once unless reading together or keeping history gives a reason to copy it, and give the database the rules that must hold whatever program writes.

Hard ideas (two only): (1) copying a fact buys easy reads and pays with possible contradictions; (2) a constraint moves an invariant from every program into the one place all writes pass through.

## After this lesson the reader can explain
1. Why the same facts can be stored as linked tables or as nested documents, and which reads and changes each makes cheap.
2. How to count the contradictions a design makes possible, by counting the places one fact is written.
3. Why "the price now" and "the price paid" are two facts, so storing both is not duplication.
4. What a database constraint guarantees that a check in the application cannot, and which rules it cannot express.

## Opening
Start on a concrete contradiction. Varley Hall moves its public entrance from Mill Lane to Station Road. The event page shows the new address. The confirmation page of a ticket bought last week still shows the old one, and on Friday part of the audience stands at a locked door. No program has a bug: each reads the address from a different place where it was written. Why were there several, and how could anyone tell from the data which one is right?

Pick-up from `requirements`: that lesson ended on Balcony's strictest promise, one seat and one buyer, and said it is a promise about data, which first needs a shape in which it can be stated. Before any promise can be kept, someone has to decide what is written down, and where.

## Shared data for Section 2 (use these names and numbers unchanged in 2.1 to 2.5; all illustrative)

Stage A: 20 venues, 1,000 orders a day (curriculum). Added here for the section:
- 250 events per venue a year, so 5,000 events a year. 500 seats per venue, so 2.5 million seat rows a year.
- The typical order is for **two seats**, so 2,000 tickets a day, 365,000 orders and 730,000 tickets a year. An order for two seats writes **five rows**: one order, two tickets, two seat rows marked sold. (This agrees with the curriculum's "200,000 orders a day, about 60 row writes/s at peak": 200,000 / 86,400 × 5 × 5 ≈ 58.)

| Table | Columns | Identified by |
|---|---|---|
| `venues` | id, name, city, entrance (the address to go to) | id |
| `events` | id, venue_id, title, starts_at, places_left (used only by standing shows, which have no seats) | id |
| `event_seats` | event_id, seat, price_now, status (free or sold) | event_id + seat |
| `buyers` | id, email | id |
| `orders` | id, buyer_id, created_at | id |
| `tickets` | id, order_id, event_id, seat, price_paid, refunded_at | id |

- Main event: "Friday at Varley Hall", in Leeds, Friday 12 June 2026. Its event id is 812 (used by `concurrency`). Seat **14C** (with 14D beside it), price £60. Buyers in examples: **Ana** and **Ben**.
- `event_seats.status` is a deliberate copy: it could be worked out from `tickets`. It is kept because the seat map reads it constantly. Section 4 below says so, 2.4 shows the two disagreeing after a crash, and 2.5 uses the same row to decide a race.
- **Balcony does not yet have a constraint that says "one unrefunded ticket per seat".** Section 5 names the gap; 2.5 closes it. Do not add it earlier, or the race in 2.5 cannot happen.

## Sequence

### 1. Write down the things and how they relate
- **Point:** a data model says which things exist, what identifies each, and how they refer to each other.
- **Reasoning:** Figure 1 carries the tables, rows, keys and references. The text needs one short paragraph: each kind of thing gets a table, each instance a row, each row a key that never changes, and a relationship is stored as the other row's key. One venue has many events; one order has many tickets.
- **The point that is easy to miss:** what is Balcony selling? A physical chair is there every night. The thing sold is the chair *at one event*, so what identifies it is event plus seat: event Friday, seat 14C, £60, free. Identify it by the chair alone and Friday's sale would block Saturday's.
- **Why this choice deserves care:** the shape is the hardest part of a system to change later. A function can be rewritten in an afternoon. A new shape means converting every old row and changing every program that reads them, while the site keeps running. `live-migration` is about doing that. One short paragraph.
- **Figure 1** (small, static).

### 2. A fact stored once cannot disagree with itself
- **Point:** each extra place a fact is written is one more chance of contradiction.
- **Reasoning:** if the entrance is stored only in `venues`, moving it changes one row and every reader sees it. If each event and each order carries its own copy, the change has to find them all: 1 venue + 250 events + 18,250 orders (365,000 / 20) = 18,501 records for one year. Copies for shows already over do no harm if they stay old, but the program making the change has to know that rule too. Any missed copy for a coming show is a contradiction, and nothing in the data says which copy is right. The price of the single copy is that reading an order must follow references (a join): order, two tickets, event, venue = 5 rows instead of 1 document.
- **Example/number:** computed from the shared data above.

### 3. Tables or documents: what is read and changed together?
- **Point:** neither shape is better in general. The deciding question is which facts are read together and which change together.
- **Reasoning:** a document keeps a thing and its parts in one nested record. That fits when the parts belong to one parent, are read as a whole and change with it. It fits badly when a part is shared by many parents or grows without limit. MongoDB's own guidance: "data that's accessed together should be stored together" (https://www.mongodb.com/docs/manual/data-modeling/); refer instead of nesting when the nested side is numerous or grows without bounds, or when copied data is updated often (https://www.mongodb.com/docs/manual/data-modeling/concepts/embedding-vs-references/). Apply to Balcony, easy cases first: the contact details and layout notes of a venue nest happily. The venue inside an order does not, because venues are shared. The seats of an event are the real trade: nested in the event, all 500 arrive in one read when somebody opens the seat map, and each sale then changes a record that every other buyer of that event needs too. One sentence: relational databases can also hold a nested document in a column, and document databases can hold references, so this is a choice for each fact and not one choice for the system.
- **Figure 2 (signature).** Check prompt 1 before it.

### 4. Two facts can look like one: the price now and the price paid
- **Point:** copying is right when the copy records a different fact, namely what was true at a moment.
- **Reasoning:** Balcony raises Friday's price from £60 to £65. If tickets refer to the seat's price, last week's receipts and refunds change too. "Price of 14C now" may be overwritten; "price Ana paid" must never be. So `price_paid` belongs on the ticket. The same test applies when Varley Hall is renamed Varley Rooms. Should last week's receipt show the old name? The entrance had to follow the present, because people walk to it. The name on a receipt may rightly record the past. That is a question about the business, answered by naming the fact precisely. Then the wider choice: overwrite (small, simple, the past is gone) or append a new row per change (the past can be asked about, and the data grows). The refund does this: `refunded_at` is filled in and the ticket row stays.
- The other good reason to copy: a read so frequent that working it out each time costs too much. That is `event_seats.status`. A copy made for this reason needs a named owner and a way to keep it right. (First quiet use of "which copy is the truth?"; do not develop it. `indexes` and `caching` do.)
- **Figure 3.**

### 5. Give the rules to the database
- **Point:** an invariant checked in application code holds only for the programs that remember to check it.
- **Reasoning:** data outlives code. The website, the organizer's import script, a support engineer typing a correction and next year's rewrite all write to the same tables. A constraint is checked by the database on every write, whoever sends it. Four kinds, one line each, by the bad row they refuse: a missing value, a value out of range, a reference to a row that does not exist, a second row with the same key. Source: https://www.postgresql.org/docs/current/ddl-constraints.html
- **Cost and limits:** a refused write is an error that somebody must handle; adding a constraint to a table with bad rows fails until they are repaired; some rules do not fit. PostgreSQL's per-row check cannot look at other rows (same source), so "at most four tickets per buyer for one event" cannot be written as one. That rule needs another method (`concurrency`).
- **A different gap, left open on purpose:** Balcony's most important rule is one ticket per seat, and this one a database *can* enforce. The plain form, "no two tickets for the same event and seat", would also forbid reselling a refunded seat, because the refunded ticket stays as history. It takes a form of uniqueness that counts only unrefunded tickets, which Balcony has not added yet. For now the application checks. State plainly that the gap is Balcony's and not a limit of databases, and link forward to `concurrency`.
- **Figure 4.** Check prompt 2 before it.

### 6. Other shapes, and what to choose first
- **Point:** the remaining shapes are answers to particular questions. For a system like Balcony, tables are a sound starting point.
- **Reasoning:** key-value: one key, one opaque value, fast and with no questions about the inside (a login session). Graph: things and links, when the question is about paths of unknown length (who can reach whom). One paragraph. When the main questions are not known yet, tables leave most open, because rows can be joined in ways nobody planned. If one whole object is always read and written alone, a document saves work. Which product: `choosing-database`. One sentence: large files such as posters do not belong in rows; the database keeps the file's name and `stateless-servers` says where the file goes.
- Then the hand-off.

## Figures
Forms: small annotated structure (1), operable comparison with counts (2), timeline (3), gate with attempted rows (4).

1. **One sale, six tables.** *Static, compact.* The sentence "Ana bought 14C and 14D for Friday at Varley Hall" above the actual rows it touches, with key values visible and a line from each reference to the row it names. 14C highlighted; it stays that color through Section 2. *Illustrative.* Notice: references are ordinary values.
2. **SIGNATURE: The same facts in two shapes.** Left, tables: rows with thin reference lines. Right, documents as nested cards: an order document containing its tickets, the event title and the venue's entrance; an event document containing its 500 seats and the venue's entrance. The same fact has the same color on both sides, so the entrance appears once on the left and many times on the right. Draw a representative dozen records large, and behind them a dense field of small marks for the rest (18,501 marks for the documents holding this venue's entrance; canvas).
   - *Control:* an action, `Segmented`: "Load Ana's order", "Open the seat map", "Sell 14C", "Move the entrance". One play button.
   - *What happens:* touched records light up in order. Opening the seat map lights 500 seat rows on the left and one document on the right. Selling 14C lights one small row on the left; on the right the whole event document lights, with "every other buyer of this event needs this record" beside it. Moving the entrance lights one mark on the left; on the right a sweep passes over all 18,501, with a "stop half way" button that leaves old and new addresses side by side in two colors.
   - *Readouts:* records read, records changed, places this fact is written. Values: load order 5 rows against 1 document; seat map 500 rows against 1 document; sell 14C changes 1 seat row against 1 document holding 500 seats (the new order and tickets cost both shapes about the same and are left out); move the entrance 1 against 18,501. The order's copy is labelled "meant to show the current entrance".
   - *Computed* from the shared data; *illustrative* label. Stated simplification: a document is read and rewritten whole. Initial state: "Move the entrance" selected, half finished, contradiction visible.
   - Notice: documents win the two reads and lose the two changes.
3. **Two prices, one seat.** *Timeline.* Horizontal time with the price of 14C stepping from £60 to £65, a sale on 5 June and a refund on 9 June. Toggle: ticket refers to the current price, or keeps the price paid. Drag the date of the price change. The receipt and refund amount below update. *Computed, illustrative.* Notice: with a reference, a refund of a £60 ticket pays out £65.
4. **Bad rows at the door.** *Attempt and response.* Six incoming rows from three writers (website, import script, support engineer): a ticket for an event that does not exist, a negative price, an order with no buyer, a second `event_seats` row for 14C, a second unrefunded ticket for 14C, and one valid row. Toggles: "website checks", "database constraints". Each row lands or is refused with its reason. *Computed* by evaluating the rules. Notice: website checks stop only the website's rows, and the second ticket for 14C still gets in, because no constraint Balcony has so far mentions it.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `data-model` | Data model | The choice of which things are recorded, what identifies each one and how they refer to each other. |
| `row` | Row | One record in a table, such as one seat at one event. |
| `primary-key` | Primary key | The value, or combination of values, that identifies one row and no other. |
| `foreign-key` | Foreign key | A column holding the key of a row in another table, which the database can check exists. |
| `join` | Join | Combining rows from several tables by matching the keys that refer to each other. |
| `document` | Document | A record that holds a thing and its parts nested together, read and written as a unit. |
| `denormalization` | Denormalization | Storing a fact in more than one place on purpose, to make reading it cheaper. |
| `database-constraint` | Constraint (in a database) | A rule the database checks on every write, whichever program sends it, refusing writes that break it. |

The key `constraint` belongs to `requirements` (a limit the design must accept, such as budget or law). Mark the difference in one clause at first use here.

## Terms and ideas assumed
Database, server (`request-path`); invariant, what may be stale (`requirements`); Balcony stage A (`estimating-load`).

## Misconceptions
- "Any duplication is a mistake." A copy that records what was true at a moment is a separate fact. A copy made for speed is a trade.
- "Documents have no schema, so there is nothing to design." The structure still exists, in every program that reads it.
- "The application validates the data, so constraints are redundant." Only until a second program writes, or two requests overlap.

## Check prompts
1. *Orders carry a copy of the venue's entrance. The entrance moves and the update stops half way. What does the data say the entrance is?* Both addresses, and nothing in the data says which is right.
2. *The website refuses negative prices. Can the database still contain one?* Yes. An import script or a manual correction does not pass through the website's code.

## Self-test questions
1. How do you decide whether to nest one record inside another? *Ask whether they are read together, change together and belong to one parent. Shared or endlessly growing parts are better referenced.*
2. Why should a ticket store the price paid when the seat already has a price? *They are different facts. One changes with the market, the other records a past event.*
3. A shop stores the customer's address on each order as well as on the account. Mistake or not? *Not if it means "where this order was sent". It is a mistake if it is meant to follow the current address.*
4. What does a database constraint guarantee that application code cannot? *That every write is checked, including writes from programs that do not know the rule.*
5. "At most four tickets per buyer" cannot be a per-row check, while "one unrefunded ticket per seat" can be a constraint. What is the difference? *The first needs a count over other rows. The second is a form of uniqueness, which the database can check directly.*
6. A count of tickets sold is stored on each event. What has been gained, and what is now owed? *Reads no longer count rows. Every sale and refund must also update the count, or it becomes false.*
7. An event document holds all its seats. When does that help and when does it hurt? *Opening the seat map takes one read. Every sale changes the one record that all other buyers of the event also need.*

## Contested or unknown
- How far to go in storing facts once is a matter of judgement. Most real systems keep some copies for speed.
- Keeping every change as history is standard for money and disputed elsewhere: it answers later questions, costs space and conflicts with requests to delete personal data (link forward to `event-logs`).

## Optional depth
1. **Surrogate or natural keys:** a meaningless id against a real-world value such as an email. Real-world values change.

## Hand-off
The shape is right. Ask it a simple question: which events are in Leeds on Friday? The database knows Leeds has four venues and that about 14 events fall on that day across the country, but nothing tells it where those rows are. It reads every row. Next: `indexes`.

## Sources
- Constraints. PostgreSQL 19 documentation. https://www.postgresql.org/docs/current/ddl-constraints.html. What each constraint refuses, limits of per-row checks.
- Data modeling. MongoDB manual. https://www.mongodb.com/docs/manual/data-modeling/ . The "accessed together" principle.
- Embedding versus references. MongoDB manual. https://www.mongodb.com/docs/manual/data-modeling/concepts/embedding-vs-references/ . When to nest, when to refer, duplicated data. The often-quoted 16 MB document limit is not on this page; do not use it without another source.
- Designing Data-Intensive Applications, 2nd ed. Kleppmann and Riccomini, 2026. https://martin.kleppmann.com/2026/03/24/designing-data-intensive-applications-2e.html. Background; the announcement was opened, the book was not.
- All Balcony figures are invented and computed for this outline.
