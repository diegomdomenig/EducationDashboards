# Outline: Hot spots: one busy shard, ninety-nine idle (`hot-spots`, 4.6)

**Central question:** Why can one shard melt while the others sit idle, and why does adding shards not help?

**The argument in one line:** shards divide keys, not traffic, so more shards relieve a shard with many busy keys and do nothing for one busy key; a hot key needs its reads merged or its writes divided, and some writes cannot be divided because they are one decision.

Hard ideas (two only): (1) how to add a shard while moving little data; (2) a hot key calls for opposite remedies for reads and for writes.

Last checked: 2026-12-31.

## After this lesson the reader can explain
1. Why an average over shards hides the failure, and what to measure instead.
2. Why adding an eleventh shard can move 91% of the data or 9%, depending on how keys are placed.
3. How to tell a hot shard from a hot key, and why only the first is helped by more shards.
4. Which remedies suit hot reads, which suit hot writes, and what splitting a counter costs.
5. Why seat 14C is contested whether or not the data is sharded.

## Opening
Open on a contradiction in a dashboard. Work done across 100 activity shards: 5% of what they can do. Records refused: over 200,000 a second. Both are right. Shard 37 is offered about 250,000 records a second and can take about 20,000. The other 99 are offered under 900 each. Shard 37 holds one event on one day, the on-sale of the very famous artist.

Follows `sharding`: the key is event and day, the records are divided well, and somebody has already ordered another machine.

## Fixed numbers for this lesson (illustrative)
- 100 activity shards, each one leader machine with its followers. Daily peak of 87,000/s: about 870/s each. **The ordinary unevenness from `sharding` is flattened here** (there the busiest shard had 5,000 to 6,000/s), so that the famous event is the only thing that stands out. Say so in one clause. The on-sale crowd, if let in all at once, adds up to 250,000/s, all for one (event, day).
- One shard can take 20,000 records/s. This is an **assumed** capacity for this lesson, chosen to leave room for followers and for reads. It is not a measured limit, and the argument does not depend on its exact value.
- Average *offered* load: (87,000 + 250,000) / 100 = 3,370/s, 17% of a shard. Average work *done*: (99 × 870 + 20,000) / 100 = 1,061/s, about 5%, because shard 37 cannot do more than 20,000.
- Say early that in the real plan the burst is also buffered, and that the waiting room (`overload`) caps it. This lesson asks what the *placement* can do.

## Sequence

### 1. The average is about no shard at all
- **Point:** a sharded store fails at its busiest shard, so that is the number to watch.
- **Reasoning:** popularity is uneven: a few events, users or channels get most of the attention. A good hash spreads *keys* evenly. It cannot spread the traffic *within* a key. Name it: skew.
- **It spreads sideways:** questions that have nothing to do with the famous event but live on shard 37 wait too. (Question A: waiting reaches those who share the machine.)
- **Signal:** load of the busiest shard divided by the average; and the top few keys on it.
- **Figure 1** (signature), first state only.

### 2. Adding a shard moves data, sometimes nearly all of it
- **Point:** the remedy everyone reaches for has its own cost, set by the placement rule.
- **Reasoning:** the simplest rule is hash(key) mod N. Go from 10 to 11 and a key stays only if both remainders agree, about 1 time in 11. So 10/11, or 91%, must move, while the store is under load. Only 1/11, or 9%, *needs* to move: the share the new shard should hold.
- **The main method, many small fixed pieces:** divide the keys once into, say, 1,024 pieces that never change, and record in a small table which shard holds which piece. A new shard takes over whole pieces, about 1/11 of them, and the rest stay. Name partition here: the small piece that moves as a whole. A shard holds many. The table also lets you move a *chosen* piece, which a formula cannot. The number of pieces is hard to change later. Redis Cluster has 16,384 of them. Notion put 480 on 32 databases, since 480 divides evenly in many ways (Notion calls them logical shards).
- **The other method, in one paragraph:** consistent hashing. Shards and keys are placed on a ring, and each key belongs to the next shard round, so a newcomer takes a stretch from its neighbour and nothing else moves. Dynamo's paper describes it and gives each machine many small positions, so that the stretches even out. No table of pieces is needed, and there is less control over what goes where.
- **Figure 2.** Check prompt 1.

### 3. It helped shard 38 and not shard 37
- **Point:** adding machines separates busy keys from each other. It does not divide one key.
- **Reasoning:** with 200 shards the average falls by half, and the artist's event and day still hash to one place: 250,000/s, still 12 times too much. If the shard were hot because ten popular events met there, moving five of them would cure it. Two different illnesses with the same symptom: a hot shard and a hot key. To tell them apart, look at the share of the top key.
- **Evidence:** DynamoDB splits a busy partition automatically by observed traffic, and its authors say that a partition whose traffic goes to a single item, or is read in key order, does not benefit, so the system detects this and does not split. AWS documents a maximum per partition of 3,000 read and 1,000 write units a second, and a single item cannot exceed it however large the table.
- Back to **Figure 1**: "200 shards". Check prompt 2 before it.

### 4. Two hot spots you can see in the key
- **Point:** some heat can be read off the key before any traffic arrives, and changing the placement cures it.
- **Time first, one short paragraph:** with range placement and a key that begins with the time, every new record goes to the last range. Google's Spanner guide warns about exactly this and suggests putting another column first, adding a hashed prefix, or using random ids. This is the cost of the time-first ids mentioned in `sharding`: good for one machine's index, bad as a key in range placement. (With hash placement the problem disappears, along with cheap scans by time.)
- **One large customer, one short paragraph:** a venue chain with a third of all events. Place its partitions on shards of their own, so that its bad day is its own. The table of partitions makes this possible. It returns as isolation in `redundancy`.
- **Figure 3** (small).

### 5. Hot reads: answer once, many times
- **Point:** reads of the same thing can share an answer.
- **Real case:** Discord grouped messages by channel and time period. When something brings many people to one channel at once, their simultaneous *reads* can overload one partition. Discord says that this frequently affected latency across the whole cluster. The remedy was to merge identical requests: one query, one answer for everyone waiting (recalled from `caching`).
- **At Balcony:** the event page shows "people looking at this event now". 2,000 visitors' pages ask for it each second (illustrative). One query a second can serve them all. A cached answer or more followers also work. Price: a copy that is a little late, already understood.
- Keep it short, since the reader has it.

### 6. Hot writes: divide now, add up later
- **Point:** two writes cannot share an answer, since each carries something new. What can be shared is the place, if the writes do not need to know about each other.
- **Activity records:** give the famous event 25 parts for that day, choosing one at random for each batch. Each part receives 10,000/s, on 25 different shards. With the ordinary 870 that makes 10,870, about 54% of a shard. The live screen must now ask 25 shards where it asked 1. Do it only for events known to be huge; for a jazz evening it would be pure cost.
- **A counter, "times this page was opened":** 8,300 arrivals a second each add 1 to one row. If each update holds the row for 5 ms, that row takes 200 a second. Split into 64 rows, each gets about 130 a second, 65% of what it can take (`queueing` explains the spare third). The total is the sum of 64 rows, or one stored sum refreshed each second. Firestore documents this pattern: writing capacity grows with the number of parts, and so does the cost of reading.
- **Other tools, one sentence each:** collect many small changes and write once (batch); if the order matters, put them in one line and accept its speed (serialize).
- **Condition:** splitting is safe because adding up does not care about order. Rough rule: split when parts can be summed or merged later and nobody needs the exact total at the moment of writing.
- **Figure 4.**
- **The central distinction in one table** (the last row leads into the next section):

| What is hot | How to tell | Remedy | Price |
|---|---|---|---|
| A shard with many busy keys | No single key makes most of its load | Move some partitions, or add shards | Copying data while under load |
| One key, read by many | One key dominates, and the requests are identical | Merge, cache, more followers | Answers a little late |
| One key, writes that add up | One key dominates, and order does not matter | Split it into parts, add up later | Every full read visits all parts |
| One key, a single decision | Each request depends on the result of the one before | None by layout | People have to be refused |

### 7. Seat 14C
- **Point:** some contention is the problem itself, and no layout removes it.
- **Reasoning:** thousands want one row. Put it on its own machine: still one row, still one decision at a time. Splitting it into parts would be selling it several times. The number of useful writes is one. All others are refusals. So the levers are different: make the decision short (no card call inside the transaction, from `transactions`), make refusal cheap (a conditional update that fails at once, no waiting line for a lock), and reduce how many arrive (`overload`).
- **Half-way case:** general admission, "500 left". The stock can be divided into ten allotments of 50 to spread load. Near the end some allotments are empty while others have tickets, so someone is told "sold out" too early, or must look around. The invariant limits how far a number can be split.
- **Say outright:** 14C was a contested row when Balcony had one database and it is a contested row now.

## Figures
1. **SIGNATURE: the on-sale opens.** *Form: 100 thin columns in one row under a capacity line, seen flat from the front, animated.* Specification:
   - **Link to `sharding`:** the figure starts as that lesson's 10 × 10 field and unrolls once into a single row, shard 1 to 100. A label says what changed: "height now shows load, not stored data".
   - **Axis:** linear, 0 to 25,000 records/s, and it stays fixed. The capacity line, "what one shard can take", stands at 20,000, four fifths of the height. Ordinary columns are low but visible at 870. The column of shard 37 breaks through the line and leaves the top of the figure, labelled with its value. A button, *show its full height*, shrinks the axis to 0 to 260,000 for as long as it is held, and the capacity line drops to 8% of the height.
   - **Starting state:** ordinary peak, all columns near 870. Player: "Open the on-sale". Over 5 seconds (standing for a minute) shard 37 climbs to 250,870. The average readout goes from 870 to 3,370 offered.
   - **Main control, remedies (one at a time):** *Do nothing / 200 shards / Merge identical reads / Split into 25 parts*. A toggle chooses what the crowd is doing: *writing records* or *reading "people looking now"* (2,000 identical reads a second against an illustrative capacity of 500/s for such reads; the axis changes to 0 to 625 reads/s, so the line stays at the same height).
   - **How the remedies look:** *200 shards* halves every ordinary column and doubles their number, and the tall one stays outside the figure. *Split* turns it into 25 columns of 10,870, a little over half the capacity line, and nothing leaves the figure any more.
   - **Readouts:** busiest shard as a multiple of capacity; average offered load; shards one reader must ask; requests refused each second.
   - **Expected, writing:** do nothing 12.5×, 200 shards 12.5× (others halve), merge 12.5×, split 0.54× and the live screen asks 25. **Expected, reading:** do nothing 4×, 200 shards 4×, merge near 0, split 4× on each of 25 shards, since every read now asks all the parts.
   - **Implementation note:** place the 25 parts on 25 different shards. Random placement would put them on about 22 and overload some; mention this in the figure's note.
   - **Notice:** more shards lower the average and leave the tall column. Each working remedy works for only one kind of traffic.
   - *All illustrative; computed.*
2. **From ten to eleven.** *Form: keys as coloured dots flowing between columns.* 330 keys in 10 columns. Press "add a shard". Segmented: *mod N / fixed partitions / ring*. Moving dots travel; the rest stay grey. In partition mode the dots are visibly bundled and move bundle by bundle. In ring mode the columns are joined by a small ring that shows each shard's stretches (100 positions each). Readout: share moved, and the busiest column after the move. *Computed in the browser.* Expected near 91%, 9%, 9%. Notice: only one of the three rules moves data that did not need to move.
3. **Where the next record goes.** *Form: number line of key ranges.* Ten ranges and a stream of new records. Choose the key's first part: *time*, *event*, *random*. Records land. *Illustrative.* Notice: time first sends every new record to the last range, although old data is spread evenly.
4. **A counter in pieces.** *Form: line of small tally rows feeding a total; beside it a compact chart of write room against number of parts.* Sliders: parts (1 to 128), arrivals/s (default 8,300), refresh of the stored total (each read / 1 s / 10 s). Readouts: load per part against 200/s, rows read per second for 50 screens, age of the total. *Illustrative, computed.* Expected: 1 part 42× over; 42 parts exactly full, so queues; 64 parts 65%. Notice: beyond the point where writes fit, more parts only make reading dearer.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `skew` | Skew | Uneven popularity: a few keys receive much of the traffic. |
| `hot-shard` | Hot shard | A shard that receives more work than it can do while others have room. |
| `hot-key` | Hot key | A single key with more traffic than one shard can serve. Adding shards does not divide it. |
| `partition` | Partition | A small, fixed piece of the data that is moved between machines as a whole. |
| `rebalancing` | Rebalancing | Moving data between shards when machines are added, removed or overloaded. |
| `consistent-hashing` | Consistent hashing | A placement rule under which adding a machine moves only about the share of keys it will hold. |
| `contention` | Contention | Many requests wanting to change the same row, so that they have to take turns. |
| `split-counter` | Split counter | A count kept in several rows so that writes do not queue for one, and added up when read. |

`concurrency` teaches the race for one row without listing "contention" as a term, so it is defined here. `sharding` uses the plain words "many people on the same few rows".

## Terms and ideas assumed
Shard, shard key, hash and range placement, asking every shard (`sharding`); merging requests, hit rate, uneven popularity (`caching`); locks, conditional update, constraint (`concurrency`); short transactions (`transactions`); headroom (`queueing`).

## Misconceptions
- "More shards cure a hot spot." Only if the heat comes from many keys.
- "A good hash prevents hot spots." It spreads keys, and popularity belongs to keys.
- "Sharding would solve the fight over 14C." There is one seat and one decision.

## Check prompts
1. *Keys are placed by hash mod 10. You add an eleventh shard. Roughly how much data moves?* About 91%. A key stays only if its remainder is the same for 10 and for 11.
2. *The famous event's shard is 12 times over its limit. You double the number of shards. What is it now?* Still 12 times over. The event and day is one key and lives in one place.

## Self-test questions
1. How do you tell a hot shard from a hot key? *Look at the share of its busiest key. If one key makes most of the load, moving other keys away will not help.*
2. Why can identical reads be merged and writes not? *Reads want the same answer. Each write carries different information.*
3. What makes a counter suitable for splitting? *Additions can be done in any order and summed later, and the total may be slightly old.*
4. What do you pay for splitting a key into 25 parts? *Every read of the whole must visit 25 places and wait for the slowest.*
5. Why use far more partitions than machines? *Machines can be added by moving whole partitions, and a busy one can be placed alone.*
6. Why is a key that begins with the time risky under range placement? *All new records belong to the last range, so one shard takes every write.*
7. What helps with thousands of buyers for one seat? *A short decision, a cheap refusal and fewer arrivals. Splitting the seat would mean selling it more than once.*

## Contested or unknown
- Whether to choose ring or fixed parts is partly taste; both are in wide use.
- Some databases now split and move busy ranges by themselves. This helps hot shards and leaves hot keys, as DynamoDB's authors state.

## Hand-off
Each remedy fitted one pattern of use, and several of them are built into one database and missing from another. Balcony by now has orders that must stay whole, a stream that had to be split, and posters in a store of their own. Which facts about a piece of work should decide where its data lives? Next: `choosing-database`.

## Sources
- How Discord stores trillions of messages. 2023. https://discord.com/blog/how-discord-stores-trillions-of-messages. Partition by channel and time window; hot partitions from many concurrent reads; latency affected across the whole cluster; one query for identical requests.
- Dynamo, 2007. https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf. Read in full text. Arrival or departure of a node affects only its neighbours; virtual nodes; equal-sized partitions.
- Amazon DynamoDB: A Scalable, Predictably Performant, and Fully Managed NoSQL Database Service. Elhemali et al., 2022. https://www.usenix.org/conference/atc22/presentation/elhemali (text read from the PDF). Hot partitions; splitting by traffic; single item or sequential access does not benefit.
- DynamoDB burst and adaptive capacity. AWS. https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/burst-adaptive-capacity.html. 3,000 read and 1,000 write units per partition, also for a single isolated item.
- Redis cluster specification. https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/. 16,384 slots.
- Notion, as in `sharding`. 480 logical shards on 32 databases.
- Distributed counters. Google Firestore. https://firebase.google.com/docs/firestore/solutions/counters. Write capacity and read cost both grow with parts.
- Spanner schema design. Google. https://docs.cloud.google.com/spanner/docs/schema-design. Keys that rise with time; remedies.
- DynamoDB write sharding. AWS. https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-sharding.html. Adding a suffix, and reading all suffixes back.
- 91% and 9% were checked by a short calculation with 100,000 hashed keys (90.9%) and by the 10/11 argument.
