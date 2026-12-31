# Outline: Indexes: paying on write to save on read (`indexes`, 2.2)

**Central question:** How does a database find one row in a hundred million without reading them all?

**Last checked:** 2026-12-31

**The argument in one line:** an index is a second, sorted copy of some columns that the database keeps exact, so finding is cheap when the question matches the sort order, and every write pays for every copy.

Hard ideas (two only): (1) an index helps exactly those questions whose answers lie next to each other in its order; (2) each index is work added to every write.

## After this lesson the reader can explain
1. Why reading 5 pages can replace reading 2.5 million.
2. Why an index on (buyer, time) answers different questions from one on (time, buyer).
3. What an index costs on each insert, and when it is not worth having.
4. How one query per item in a list makes a page slow even when each query is fast.
5. Why finding a word inside a text, or places near a point, needs a different kind of index.

## Opening
`data-models` ended on "events in Leeds on Friday", which reads every event. With 5,000 events that takes less than a millisecond and nobody notices. The same fault sits behind a page that gets a little slower each day. Ana opens her order, and the database looks for the tickets that carry her order's id. Nothing tells it where they are, so it reads every ticket ever sold. After a year that is 730,000 tickets. At 40 rows to a page it is 18,250 pages, about 150 MB, and at 2 GB/s about 75 ms of reading to find two rows, on every view of every order (arithmetic, illustrative disk speed). The code is correct, the answer is correct, and next year it takes twice as long.

One clause: a table of this size usually sits in memory, so the cost is then processor time instead of disk time, and it still grows with the table.

State the general form: with a hundred million rows of 200 bytes the table is 20 GB, and one lookup by reading everything takes about 10 seconds.

## Sequence

### 1. Without help, every question reads everything
- **Point:** a table is stored in no order that helps a question, so the database has to look at all of it.
- **Reasoning:** storage is read in pages of fixed size, not in rows. PostgreSQL uses 8,192-byte pages (https://www.postgresql.org/docs/current/wal-reliability.html). At 200 bytes a row, 40 rows fit, so 100 million rows need 2.5 million pages. Cost grows in step with the table. Pages are the unit counted from here on. A scan is not always wrong: if most rows are wanted, reading straight through is the cheapest way.
- **Example:** the numbers above.

### 2. A sorted copy, in a tree with few levels
- **Point:** keep the searched column in sorted order, each entry pointing to its row, and searching replaces reading.
- **Reasoning (one paragraph, the reader knows search trees):** binary search over 100 million entries takes 27 steps, and if each step were a separate read that would still be slow. So each node fills a whole page and holds hundreds of entries. With 300 entries per page, four levels cover 300⁴ = 8.1 billion entries. A lookup in 100 million rows reads 4 index pages and 1 table page: 5 instead of 2.5 million. At about 16 microseconds per random SSD read (https://colin-scott.github.io/personal_website/research/interactive_latency.html, value used for 2014 onward) that is under 0.1 ms. The top levels are few pages and normally sit in memory.
- **Published check:** MySQL's InnoDB uses 16 KB pages; Dicken's worked example has 682 entries per page and three levels holding over 300 million (https://planetscale.com/blog/btrees-and-database-indexes).
- **Say what it is:** the index is a copy of facts that are already in the table. Unlike the copies in `data-models`, the database updates it in the same write, so it is never out of date.
- **Why nobody had indexed the tickets:** the primary key gets an index automatically, and so does any uniqueness constraint, because checking for a duplicate is itself a search (https://www.postgresql.org/docs/current/ddl-constraints.html). A foreign key does not get one in PostgreSQL (same page). `tickets.order_id` refers to an order, the database checks that the order exists, and finding the tickets of an order is still a full scan. Add the index and the opening's 18,250 pages become about 4.
- **Figure 1 (signature).**

### 3. The order of the columns decides which questions get easier
- **Point:** an index on two columns is sorted by the first, and by the second only among equal firsts.
- **Reasoning:** sort Balcony's 365,000 orders of a year by (buyer, time) and each buyer's orders lie together, oldest to newest. "Ana's orders in June" is one short stretch. "All orders in the last hour" is scattered, one here and one there, through the runs of 100,000 buyers. Sort by (time, buyer) and the last hour becomes one stretch, while Ana's orders in June now require reading all of June and discarding everybody else. Rule: columns compared for equality first, then the one compared by range. The exact rule: equality on the leading columns plus a range on the next one limit the part that is read; later conditions only filter (https://www.postgresql.org/docs/current/indexes-multicolumn.html).
- **Numbers (illustrative, recompute in Figure 2):** at 300 entries per index page the index has 1,217 leaf pages. With (buyer, time), Ana's June orders are on 1 page, and the last hour's 42 orders need all 1,217. With (time, buyer), the last hour is on 1 or 2 pages, and Ana's June orders need about 100 pages, since June holds about 30,000 orders.
- **Back to Leeds:** Leeds has four venues, so with an index on (venue, date) "events in Leeds on Friday" is four short searches, one per venue. City is stored on the venue and needs no copy on the event.
- **The seat map was lucky:** it reads 500 seats out of 2.5 million rows a year and has been fast from the first day, because `event_seats` is identified by (event, seat). Its automatic index already puts one event's seats side by side. Had the key been declared as (seat, event), it would forbid the same duplicates, and one event's seats would lie in hundreds of separate places.
- **Honest nuance:** the four searches for Leeds show a way round a missing first column: search once for each of its values. Since version 18, PostgreSQL can do this by itself (a skip scan) when that column has few distinct values. "Everything on Friday 12 June" over 20 venues is then about 20 short searches. Over 100,000 buyers the same trick is worse than reading everything. So "useless without the first column" is too strong; "useful only if that column has few values" is right. (https://www.postgresql.org/docs/18/release-18.html and the multicolumn page.)
- **Figure 2.** Check prompt 1 before it.

### 4. Every index is paid for on every write
- **Point:** a new row must be placed in the table and in each index, at a different position in each.
- **Reasoning:** the table can take the row wherever there is room. An index cannot: the entry has one correct place, so the right page must be found, read if it is not in memory, changed and later written. Five indexes mean about six pages touched for one insert. Updating a column that is in an index costs too. In PostgreSQL an update that changes no indexed column can sometimes avoid index work, given room on the same page (https://www.postgresql.org/docs/current/storage-hot.html).
- **Published result:** in Winand's insert test, adding the first index raised the time by about a factor of a hundred, and each further one added more (https://use-the-index-luke.com/sql/dml/insert). Say that the factor depends on machine and table; the direction does not. A table with no index at all is rarely useful, so the practical comparison is one index against five.
- **Balcony:** 5 row writes per order and 1,000 orders a day. Here writes are so few that a useful index is nearly free. For a stream with thousands of writes a second the same index is a real cost.
- **Figure 3.** Check prompt 2.

### 5. When an index does not help
- **Point:** an index pays only if it narrows the search a lot.
- **Reasoning, three cases:** (a) the question matches many rows, for example "all free seats" when 71% are free: following pointers to rows all over the table costs more than reading straight through; (b) the column is wrapped or matched in the middle, so sort order is useless: "title starts with Jazz" can use it, "title contains Jazz" cannot (https://www.postgresql.org/docs/current/indexes-types.html); (c) the table is small.
- **Who decides:** the planner, one paragraph. For each query it estimates how many rows will match, from a sample of the data, and picks the cheapest plan. The statistics are "always approximate even when freshly updated" (https://www.postgresql.org/docs/current/planner-stats.html). So a query can turn slow with no change to the code, because the data changed or the estimate did. The operational signal: watch the slowest queries and the plans they used.
- 71%: 730,000 tickets against 2.5 million seats sold in a year leaves about 71% free.

### 6. Fifty fast queries make one slow page
- **Point:** an index makes a query fast. It does nothing about asking too many.
- **Reasoning:** the listing page fetches 50 events, then the venue name for each in a loop: 51 queries. Each is a round trip. At 0.5 ms within one building (interactive latency page above) that is about 25 ms of waiting for a page whose data one joined query returns in a single trip. It hides well, because each query looks fast in isolation and with three test events the page is fast. It usually comes from libraries that fetch related rows when they are first touched. Winand: the number of round trips matters more to response time than the amount of data (https://use-the-index-luke.com/sql/join/nested-loops-join-n1-problem).
- `request-path` already showed 20 calls against 1. Refer to it in a clause and spend the space on why the fault hides.
- **Figure 4.**

### 7. Questions that one sorted order cannot answer
- **Point:** some questions have no useful sort order, so they need another structure.
- **Words:** one paragraph. "Events whose description mentions jazz": turn the text around and keep, for each word, the list of rows containing it. Show it inline in two lines (illustrative): event 31, "Late jazz by the river"; event 58, "Jazz for children", gives *jazz* → 31, 58; *river* → 31; *children* → 58. PostgreSQL calls its version an inverted index (https://www.postgresql.org/docs/current/textsearch-indexes.html). It is again a copy, costlier to maintain, since one new description adds an entry for every word. Search engines are built around this structure; they return in `choosing-database`.
- **Places:** two sentences. "Near me" asks about two directions at once, and one sorted order cannot keep neighbours in both together. Databases use a separate kind of index for places (https://www.postgresql.org/docs/current/indexes-types.html).
- Then the hand-off.

## Figures
Forms: spatial descent beside a scan (1), field of index pages that rearranges (2), stacked bars that respond to choices (3), growing query log (4).

1. **SIGNATURE: Five pages out of 2.5 million.** *Canvas, animated search.* The table is a large field of tiny page marks, each standing for a group of pages. Above it sits the tree: one root page, a second level, a third, then a wide row of leaf pages, drawn at widths that show how fast it spreads. A lookup lights one page per level and drops to one mark in the field; the zoomed page at each level shows its key ranges and the one chosen. Time is slowed so that the descent can be followed (label the factor). The scan starts at the same moment, and both freeze when the lookup ends.
   - *Controls:* number of rows (1,000 to 1 billion, log slider); a key to look up, or "random key"; play; "let the scan finish", which runs on at a much faster rate, labelled with its factor.
   - *Readouts:* pages read by each at the freeze and in total, estimated time for each, levels.
   - *Computed:* 200-byte rows, 8,192-byte pages, 40 rows per page, 300 entries per index page; levels = repeated division by 300, rounded up; time = pages × 16 µs for the tree and bytes ÷ 2 GB/s for the scan. At 100 million: 333,334 leaf pages, 1,112, 4 and 1, so 4 levels, about 2.7 GB of index beside a 20 GB table; 5 pages against 2,500,000; about 0.08 ms against about 10 s, so at the freeze the scan has read about 20 pages. At 1,000 rows the scan is 25 pages. *Sizes and speeds illustrative.*
   - Initial state: 100 million rows, frozen at the end of a lookup, with the scan at about 20 of 2,500,000 pages.
   - Notice: rows grow a thousandfold and the lookup gains one or two pages.
2. **Two orders of the same 365,000 orders.** *Field of index pages.* Each of the 1,217 leaf pages is one cell, laid out in reading order (canvas, wraps to the width). Toggle (buyer, time) or (time, buyer): the cells holding Ana's orders and the last hour's orders move to their new places. Pick a question: "Ana's orders in June", "all of Ana's orders", "orders in the last hour". Pages containing matches are saturated; pages read only to be discarded are tinted grey; pages not touched stay pale. Readouts: pages read, orders wanted, separate stretches. *Computed* from seeded data: 1,000 orders a day for 365 days, 100,000 buyers, Ana with 6 orders, 2 of them in June. *Illustrative.* Initial state: (buyer, time) with "orders in the last hour", so the whole field is read. Notice: a good order turns the answer into one stretch.
3. **What each index costs and saves.** *Bars.* Toggle five candidate indexes on `tickets`: id (always on), order_id, (event_id, seat), refunded_at, price_paid. Left: pages read for three real questions (tickets of an order, tickets of an event for the door list, refunds this week). Right: pages changed per insert. *Computed* with the model table page + one leaf page per index; page splits ignored and stated. Notice: price_paid adds a write and helps none of the questions.
4. **Every line is fast.** *A query log that grows.* The log of one view of the listing page: one query for the list, then one per event for its venue's name, each line showing about 0.5 ms. Slider: events on the page, 3 to 50. Below, the lines laid end to end as one bar of waiting. Toggle "ask once, with a join": the log shrinks to a single line. *Computed:* (events + 1) × 0.5 ms, so 2 ms at 3 events and 25.5 ms at 50; one trip with the join. *Log illustrative.* Initial state: 3 events, as in a test. Notice: no line ever looks slow, and a test with three events shows nothing wrong.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `page` | Page | The fixed-size block, often 8 or 16 KB, in which a database reads and writes storage. |
| `full-scan` | Full scan | Answering a query by reading every row of a table. |
| `index` | Index | A sorted copy of chosen columns, each entry pointing to its row, which the database updates with every write. |
| `b-tree` | B-tree | A search tree whose nodes each fill a page and hold hundreds of entries, so that few levels cover many rows. |
| `composite-index` | Combined index | One index over several columns, sorted by the first, then by the second among equal firsts. |
| `query-planner` | Query planner | The part of a database that chooses how to run a query, using estimates of how many rows will match. |
| `n-plus-one` | One query per item | Fetching a list with one query and then running another for each item in it (also called N+1). |
| `inverted-index` | Inverted index | An index from each word to the rows that contain it. |

## Terms and ideas assumed
Row, primary key, foreign key, join, constraint, shared Balcony data (`data-models`); round trip (`request-path`); orders of magnitude for memory, disk and network (`latency-throughput`); working to a factor of ten (`estimating-load`).

## Misconceptions
- "Slow query, so add an index." First ask whether the question matches a sort order and whether it narrows the search.
- "An index on (a, b) serves questions about b as well." Only by reading most of it, or in the special case of few distinct values of a.
- "Indexes are free because storage is cheap." The cost is work on every write.

## Check prompts
1. *An index on orders is sorted by buyer, then time. Which does it answer quickly: "Ana's orders in June" or "all orders in the last hour"?* The first. Her entries lie together; the last hour's are scattered through every buyer's run.
2. *A table has five indexes. Roughly how many pages does one insert change?* About six: the table and one place in each index.

## Self-test questions
1. Why does a table a thousand times larger add only a page or two to a lookup? *Each level multiplies the reach by hundreds, so levels grow with the logarithm.*
2. A query that was fast last month is slow today and no code changed. Name two possible causes. *The table grew and the query scans it, or the planner's estimates changed and it picked another plan.*
3. When is reading the whole table the right plan? *When the table is small or a large share of the rows is wanted.*
4. An index on orders is sorted by time, then buyer. Why is it a poor choice for "this buyer's orders, newest first", and what would be better? *One buyer's orders are spread over the whole index. Buyer first, then time, puts them in one stretch, already in order.*
5. Why does an index on event title not help to find titles containing "jazz"? *The order depends on how titles begin. Matches are scattered.*
6. A page makes 51 queries, each taking under a millisecond. Why is it slow? *The round trips add up; an index cannot remove them.*
7. How does an index differ from the copied entrance address in the previous lesson? *Both are copies. The database updates the index within the same write, so it cannot disagree.*

## Contested or unknown
- The cost of an extra index varies widely with hardware, memory and the order of inserted keys. The factor of a hundred is one author's test.
- Whether a combined index can serve questions that omit its first column now depends on the database and version.

## Optional depth
1. **Why random keys cost more than increasing ones:** increasing keys always fill the last page; random ones touch pages everywhere (Dicken).
2. **An index that holds the whole answer:** if every requested column is in the index, the table need not be read.

## Hand-off
The order page is fast, and the index on `order_id` that made it so is one more thing to write. One new ticket now changes the table and two indexes, on different pages in different parts of the disk, and a disk cannot write them all at one instant. If the power fails after the first, an index points at a row that is not there, or a row exists that no index can find. The buyer may already have been told "saved". Next: `storage-engines`.

(With an index on `order_id`, a ticket insert changes three pages: table, primary key, `order_id`. `storage-engines` uses exactly these three.)

## Sources
- Use The Index, Luke. Winand. https://use-the-index-luke.com/ . Inserts: /sql/dml/insert ; column order: /sql/where-clause/the-equals-operator/concatenated-keys ; one query per item: /sql/join/nested-loops-join-n1-problem. The chart's other bars were not read as exact values.
- B-trees and database indexes. Dicken, PlanetScale, 2024. https://planetscale.com/blog/btrees-and-database-indexes. Page size, 682 entries, three levels. (The page writes "8 bits" where its arithmetic needs 8 bytes.)
- PostgreSQL 19 documentation: multicolumn indexes, index types, text search indexes, planner statistics, heap-only updates, constraints (URLs above).
- PostgreSQL 18 release notes, 2025. https://www.postgresql.org/docs/18/release-18.html. Skip scan.
- Interactive latency. Scott. https://colin-scott.github.io/personal_website/research/interactive_latency.html. 16 µs SSD read, 0.5 ms round trip in one datacentre. Partly extrapolated; orders of magnitude only.
