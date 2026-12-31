# Outline: Event logs: telling many systems about one order (`event-logs`, 5.3)

**Central question:** How do several systems learn of one order without coming to disagree?

Hard ideas (two only): (1) writing to two systems separately leaves them different for good, and the cure is one write that is forwarded; (2) a log that keeps its entries lets any copy be rebuilt by reading again.

## After this lesson the reader can explain
1. Why writing to two systems in turn ends in a permanent mismatch, even when nothing crashes.
2. How an outbox turns two writes into one, and what it still leaves to the readers.
3. How a log differs from a queue: who decides when an entry disappears, and who remembers the position.
4. What order a partitioned log guarantees, and how the choice of key decides it.
5. How to rebuild a lost copy by replay, what limits it, and which readers must never replay blindly.

## Opening
Picks up from `idempotency`: one worker can now repeat its job safely, but a sale has to reach three more systems. Search must stop offering a show that has sold out, the venue wants an email about each order, and accounting must add the order to what the venue is owed. Open on the result: a small gig sold its last ticket on Tuesday. On Friday the search page still says "1 left". Nobody got an error. Every server is healthy, and no further sale will ever come to correct the number.

## Fixed example
Show S-58, a gig with 300 places. Order 9004 buys the last one. Three readers: **search** (keeps "places left" for each show), **email** (tells the venue about each order; the buyer's own confirmation stays a job in the jobs table), **accounting** (sums what each venue is owed). Search is a separate search engine, because buyers misspell artists' names and the database's word index, which `choosing-database` found sufficient until a limit was named, misses them in this example. `comparing-options` weighs that choice. The index from words to rows comes from `indexes`.

Volumes (illustrative, from stage C): 200,000 orders a day, about three events each (placed, paid, ticket issued), so 600,000 events a day: 7 a second on average, 35 at peak. A year is 219 million. Ticket scans at the doors go into a log of their own in the same way; `batch-stream` uses them.

## Sequence

### 1. Two writes, and nothing to keep them together
- **Point:** two systems without a shared transaction cannot be updated together by writing to each in turn.
- **Reasoning, the crash:** in `queues` the search update was a job, a few seconds late. Show an agent's proposal (constructed, labelled): "When an order is placed, save it, then update the search index directly, so results are always fresh." It passes every test in which nothing goes wrong. The crash between two systems is known from `queues`, so give it two sentences: the order is saved and search is never told, or, with the writes swapped, search says "sold out" with a place unsold. Nothing records that a step is owed.
- **No crash is needed.** This is the new part and gets the space. Two healthy servers each write to both systems. A sale sets "0 left" and a refund a moment later sets "1 left". The database applies sale, then refund, while search receives them the other way round. Both servers report success, and search stays at 0 with a place for sale. Exchange the two and it stays at "1 left" with none, as in the opening. Kleppmann (2015) stresses that no error is raised and that the difference does not resolve itself. https://martin.kleppmann.com/2015/05/27/logs-for-data-infrastructure.html
- **The flaw in one line:** the proposal has no single place that decides the order of changes, and none that remembers what is still owed. The next two sections supply both.
- **Figure 1** here, first half.

### 2. Write once, then forward
- **Point:** save the fact "this happened" in the same transaction as the order, and let a separate process forward it until it succeeds.
- **Reasoning:** the jobs table from `queues` already did this for one worker. An outbox is the same idea with a different content: a job says what to do, an event says what happened, and does not name who should react. A relay reads new rows and sends them on, in one order for each show. It has to track which rows it has sent and not only the last number it saw, or it can miss one (optional depth 1). If it crashes after sending and before marking the row, it sends again, so delivery is at least once and every reader applies `idempotency`: it stores the event's id together with its own change. The pattern's own description lists both the repeated publishing and the risk that a developer forgets to write the event. https://microservices.io/patterns/data/transactional-outbox.html
- **The alternative, one paragraph: read the database's own log** (the write-ahead log from `storage-engines`), known as change data capture. No code can forget, since every change is there. The cost: readers see changed rows, so the inside of the database becomes something others depend on. A stopped reader also makes the database keep old log and catalog rows. That can fill the disk, and in extreme cases PostgreSQL stops to protect itself. https://www.postgresql.org/docs/current/logicaldecoding-explanation.html The two combine: write an outbox table, forward it by reading the log. https://debezium.io/blog/2019/02/19/reliable-microservices-data-exchange-with-the-outbox-pattern/
- **What is gained and what is not:** the systems now agree *eventually*. Search is behind by the forwarding delay. A page that must be exact, such as checkout, still asks the orders database.
- Return to **Figure 1** with the outbox on.

### 3. A queue forgets, a log keeps
- **Point:** with several readers, make the entry outlive its first reading and let each reader remember its own place.
- **Reasoning:** with a queue, the first reader to finish removes the item. Giving each reader its own queue works, and a fourth reader added next year finds nothing from before. In an event log, entries stay in order for a set time, and a reader's whole progress is its position (from `replication`), one number per partition, also called its offset. Kafka's documentation describes it as a single integer, which a reader can also deliberately move back. https://kafka.apache.org/42/design/design/ Consequences: search can stop for an hour without email noticing, and adding a reader needs no change to the producer.
- **Why it is called a log:** the same object as in `storage-engines`, an append-only ordered list of changes, now shared between systems. Jay Kreps (2013) argues exactly this, and that it replaces a custom connection between each pair of systems by one connection per system. https://www.linkedin.com/blog/engineering/distributed-systems/log-what-every-software-engineer-should-know-about-real-time-datas-unifying
- **Signal:** how far each reader is behind, in time. One stopped reader is invisible in every other measure.
- **Figure 2 (signature)** here.

### 4. In order, but only within one partition
- **Point:** a log is divided like any large data set, and order holds inside a partition only. The key decides what stays in order.
- **Reasoning:** (partitions as in `hot-spots`, keys as in `sharding`.) Use the order id as key and "paid" always comes before "refunded" for one order, while two orders for one show may be seen in either order, so "places left" can end wrong. Use the show id and every event of S-58 stays in sequence, including all events of each of its orders. The coarser key keeps more in order and puts more load in one lane: the famous on-sale goes entirely into one partition (`hot-spots`). Balcony takes the show id for the order log. Even the on-sale, 50 purchases a second with three events each, is 150 a second, which one partition handles easily. The seat-map activity stream, up to 250,000 records a second, would need a different choice.
- **Kreps states the limit plainly:** each partition is totally ordered and there is no global order between partitions.
- **A blocked entry:** if one event cannot be processed, a reader must either stop there (keeping order) or set it aside (losing it).
- **Figure 3** here.

### 5. Rebuild by reading again
- **Point:** a copy that is only a function of the log can be thrown away and made again.
- **Reasoning:** the search index is deleted by mistake. Set its reader's position to the start, read everything, and the index returns. The same act adds a reader for a purpose nobody had thought of, or repairs a bug: correct the code, build a second index beside the first, switch when it has caught up. Kleppmann (2015) calls such a copy "just a cached subset of the log". https://www.confluent.io/blog/turning-the-database-inside-out-with-apache-samza/ (`storage-engines` replayed a log to recover one database. Here other systems replay it, on purpose. Say so in a clause.)
- **How long:** a year of Balcony's order events at 10,000 a second (illustrative) is 219 million ÷ 10,000, about six hours. A reader that was down for two hours at the average rate has 50,000 events to read, about five seconds.
- **How far back:** Kafka's default is to delete after 168 hours, seven days. https://kafka.apache.org/42/configuration/broker-configs/ To go further, start from a snapshot of the orders database and read the log from that moment, or keep the log longer. One sentence: a log can also keep only the latest entry for each key, which rebuilds the present state and not the history (optional depth 2).
- **Who must not replay:** search and accounting keep state and can be rebuilt. Email acts on the world, and replaying a year would send venues 73 million old notices. Separate the readers that build copies from those that act, and let the second kind skip what they have already done.
- **Which copy is the truth?** In Balcony the orders database remains the truth and the log carries it outward. If the log holds the full history, it can be the truth and every other store can be rebuilt from it. That is a decision, not a consequence of using a log.
- **Figure 4** here. **Check prompt 2** before it.

### 6. What a permanent record costs, and when to do without
- **Point:** a log is a further system and a record that is hard to change. Many products need neither.
- **Deletion:** a customer asks to be forgotten and their name is in events written for years, and in every copy. The simplest answer is given when the event is designed: put the customer's id in the event and keep the name and address in one table that can be deleted.
- **When a jobs table is enough:** one or two readers, owned by the same team, with no need to read old entries again. Balcony at stage B. At stage C it has several readers and an activity stream that already needs buffering, so the log is justified, and not by the 35 order events a second.
- **The larger commitment (one paragraph):** storing *only* events and deriving all state from them (event sourcing). It gives a full history and the past state at any moment. Every query then needs a derived copy, old events must stay readable by new code for as long as they exist, and replay must not call outside systems again, a problem Fowler described in 2005. https://martinfowler.com/eaaDev/EventSourcing.html Suited to domains where the history is the product, such as accounts.
- One sentence: other teams now depend on the shape of these events, which is a contract (`api-design`).

### 7. Everybody can read what happened
Hand-off.

## Figures
1. **An agent's proposal, and its repair.** Uses the shared **message stepper**. Specification for this lesson:
   - *Lanes:* server 1; server 2; orders database (orders, and an outbox when enabled); relay (when enabled); search index. Beside the database and beside search, a large value: "places left for S-58".
   - *Scenarios (two equal buttons):* "a refund and a sale cross" (start) and "one sale, one crash". *Crossing:* one place left has just been sold and is refunded by server 1 (1 left), then sold again to order 9004 by server 2 (0 left). *Crash:* server 1 sells the last place as order 9004.
   - *Starting state:* crossing, mode "two writes", played to the end. Server 1's message to search was delayed and arrived last. Database 0, search 1, no error on either server, verdict "They will differ until somebody notices".
   - *Main control (segmented):* database then search / search then database / outbox.
   - *Fault controls:* delay a message; crash a server between its steps; crash the relay after sending and before marking. Buttons: step, restart the crashed part, reset.
   - *Results to reproduce:* two writes + crossing = 0 and 1, with no crash. Database first + crash = 0 and 1, unchanged by a restart. Search first + crash = 1 and 0. Outbox + crossing = same order on both sides, 0 and 0. Outbox + server crash before the commit = neither changed; after the commit = search corrected once the relay runs. Outbox + relay crash = the event arrives twice, and search ignores the second by its id.
   - *Notice:* nothing failed in the first scene. With the outbox, the database decides the order and holds the debt, so a restart repairs it.
2. **SIGNATURE: one log, three readers.** *Form: spatial.* A long horizontal strip of small cells, one per event, coloured by type (sale, refund), growing at the right. Cell shape, direction and position markers are those of the log strips in `storage-engines` and `replication`, so that the reader recognizes the same object. Three markers hang below it for search, email and accounting, each with a thin line back to its position and its result: places left for four shows, notices sent, amount owed. *Reader controls:* play and pause; per reader, stop and resume, and drag the marker back; "delete the search index"; "add a reader" (sales by town, starting at the first entry). *Computed:* 240 generated events, each reader's state being an exact fold over the entries it has read, with reading speed ten times the arrival speed. Readouts: how far each reader is behind, in events and minutes. *Start:* paused at event 160, search stopped at 120, the others up to date. *Notice:* moving one marker affects nobody else; a deleted index returns with identical numbers; dragging email back raises "sent twice" unless "skip ids already handled" is on (off at the start). Events illustrative, simulated in the browser. Build notes: canvas or SVG strip at full width, the current window enlarged, older cells compressed to thin lines so that the length of the history is visible. This is the only figure in the section where the past stays on screen.
3. **What stays in order.** *Form: sorting board.* Eight events laid into three lanes by a chosen key (none, order id, show id). Show S-58: 9004 sold (0 left), 9004 refunded (1 left), 9005 sold (0 left), 9005 refunded (1 left), 9008 sold (0 left), 9008 ticket issued. Show S-61: 9006 sold (41 left), 9006 ticket issued. Below, one possible reading sequence, reshuffled by a button within what the lanes allow. *Computed:* violations ("refunded before sold", "search ends with the wrong number of places") and a bar per lane for its load. *Results to reproduce:* no key: both violations are possible. Order id: the first is impossible, the second possible, lanes nearly even (4, 2 and 2 with orders 9004 and 9006 in one lane). Show id: neither is possible, and one lane carries six of the eight. Start: no key. Notice: the coarser key keeps more in order and puts more load in one lane. That is the price to weigh, and there is no loss of order in return.
4. **How far back can you go?** *Form: timeline of one year.* Three settings for what is kept: 7 days / everything / a snapshot plus 7 days. *Computed:* which of three wishes succeed (repair Tuesday's bug, rebuild search, total sales per month last year) and storage at 1 KB per event (illustrative): 4.2 GB for 7 days, 219 GB for the year. Start: 7 days (sourced default). Notice: a snapshot plus a short log rebuilds the present and cannot answer the question about history.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `event-record` | Event (in a log) | A stored statement that something happened, written once and not changed afterwards. |
| `dual-write` | Two-writes problem | Updating two systems one after the other without a shared transaction, so a crash or a crossing leaves them different. |
| `outbox` | Outbox | A table in the same database as the data, where events are saved in the same transaction and later forwarded. |
| `change-data-capture` | Change data capture | Learning what changed by reading a database's own log. |
| `event-log` | Event log | An ordered, append-only record of events that keeps its entries after they are read. |
| `event-replay` | Replaying events | Reading old entries again to rebuild a copy, repair it or create a new one. |
| `event-sourcing` | Event sourcing | Storing only the events as the truth and deriving all current state from them. |

Position belongs to `replication` (`log-position`). Reuse it and add the word "offset". A snapshot is likewise a term of an earlier lesson.

Wording: in this lesson call a concert a "show" or "gig" everywhere, since "event" is now a log entry, and say once that an event record is not a concert. "Event id" means the id of a log entry, "show id" the id of a concert. The third reader is "accounting", since "accounts" later means user accounts.

## Terms and ideas assumed
Search index from words to rows (`indexes`); write-ahead log, recovery by replay (`storage-engines`); keys (`sharding`); partition, hot partition (`hot-spots`); position in a log, snapshot, lag (`replication`); eventual consistency (`consistency`); derived data, system of record, search engine (`choosing-database`); producer, worker, at-least-once, jobs table (`queues`); idempotent, recording an id with the effect (`idempotency`).

## Misconceptions
- "If both writes succeed in testing, the systems will stay in step." They drift through crashes and crossings, silently.
- "A log gives one order for everything." Only within a partition.

## Check prompts
1. (Section 1) *Would saving to search first, then to the database, fix the proposal?* No. Two servers can still cross, and a crash now leaves search claiming a sale that never happened.
2. (Before Figure 4) *The search index is lost, and the log keeps seven days. Can it be rebuilt?* Not from the log alone. Copy the current orders first, then read the log from the moment of that copy.

## Self-test questions
1. Two servers save every change to the database and then to search. Nothing crashes. How can the two still end up different? *Their messages can arrive at search in another order than the database applied them, and nobody gets an error.*
2. What does an outbox make atomic, and what does it not? *The order and the fact that an event must be sent. Sending may still happen twice, so readers must recognize repeats.*
3. A job says "send the email". An event says "order paid". Why does the difference matter? *The producer of an event need not know its readers, so readers can be added without changing it.*
4. Why can one stopped reader be hard to notice? *The others continue normally. Only its own distance behind the end of the log shows it.*
5. Balcony keys its order log by show and not by order. What does it gain and what does it risk? *All sales and refunds of a show stay in order, so "places left" ends right. A very popular show puts its whole load in one partition.*
6. Why is it safe to rebuild a search index by replay and unsafe to replay an email sender? *The index is a state computed from entries. Emails act outside and would be sent again.*
7. When is a jobs table enough? *When one or two readers in the same team need each item once and nobody needs old ones.*

## Contested or unknown
- Whether the log or the database should be the primary truth. Kreps and Kleppmann argue for the log's central place. Most applications keep a database as the truth and derive the log from it, as Balcony does. No measured comparison was found.
- Outbox or change data capture: a matter of who should own the shape of the event.
- Whether deleting a person's data by discarding an encryption key satisfies a given law is a legal question this lesson cannot settle.

## Optional depth
1. **Why a relay can skip a row:** numbers are handed out before transactions commit, so row 1001 may become visible before row 1000. A relay that remembers "last number seen" misses 1000. Remedies: mark rows as sent, or read the database's log. (Reasoned from how sequences and commits work; find a source to cite when writing.)
2. **Keeping only the latest entry for each key (log compaction):** what it can rebuild, how a marker removes a key after some delay, and that it is a different process from the compaction of `storage-engines`, which merges a store's own files.

## Hand-off
Any system can now read what happened. Organizers want totals from it: how fast the crowd is arriving tonight, and how much last month brought in. Next: `batch-stream`.

## Sources
- Using logs to build a solid data infrastructure (or: why dual writes are a bad idea). Martin Kleppmann, 2015. https://martin.kleppmann.com/2015/05/27/logs-for-data-infrastructure.html. Crossing writes, partial failure. (Added; not in the curriculum's list.)
- Pattern: Transactional outbox. Chris Richardson. https://microservices.io/patterns/data/transactional-outbox.html. Outbox, relay, duplicates.
- The Log. Jay Kreps, LinkedIn, 2013. https://www.linkedin.com/blog/engineering/distributed-systems/log-what-every-software-engineer-should-know-about-real-time-datas-unifying. Definition, positions, order within a partition, one connection per system. Its scale figure (over 60 billion messages a day at LinkedIn in 2013) is optional.
- Turning the database inside out. Martin Kleppmann, 2015. https://www.confluent.io/blog/turning-the-database-inside-out-with-apache-samza/. Derived copies and rebuilding.
- Apache Kafka 4.2 documentation, design and broker settings. https://kafka.apache.org/42/design/design/ ; https://kafka.apache.org/42/configuration/broker-configs/. Position as one integer, rewinding, compaction, delete markers, 168 hours.
- PostgreSQL, logical decoding concepts. https://www.postgresql.org/docs/current/logicaldecoding-explanation.html. Repeated changes after a crash, retained log.
- Reliable Microservices Data Exchange With the Outbox Pattern. Gunnar Morling, Debezium, 2019. https://debezium.io/blog/2019/02/19/reliable-microservices-data-exchange-with-the-outbox-pattern/. Combining the two.
- Event Sourcing. Martin Fowler, 2005. https://martinfowler.com/eaaDev/EventSourcing.html. Definition, replay and outside systems.
