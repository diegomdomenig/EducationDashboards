# Outline: Sharding: dividing data that one machine cannot hold (`sharding`, 4.5)

**Central question:** When does data have to be split, how do you choose the split, and what stops working afterwards?

**The argument in one line:** splitting is forced only by a lasting write rate or size that one leader cannot hold; once forced, one choice (the key) decides which questions stay cheap; and everything the database used to guarantee across all rows now holds only inside a shard.

Hard ideas (two only): (1) the shard key; (2) the guarantees lost across shards. The test in section 1 is arithmetic, not a third idea.

Last checked: 2026-12-31.

## After this lesson the reader can explain
1. How to test whether data needs splitting, and why Balcony's orders fail that test at national scale while its activity stream passes.
2. What to try before splitting, and why each is easier to undo.
3. How a shard key turns some questions into one-shard questions and the rest into questions for every shard.
4. Which guarantees disappear between shards, and why the key should be chosen around the invariant.
5. Why two-phase commit is possible and usually avoided.

## Opening
Two requests arrive in the same week. The orders team, nervous about the national launch, asks for the orders database to be split across ten machines. The organizers' team wants to record every seat-map view for a year. Both say "one database will not be enough". One is wrong by a factor of several hundred. A few minutes of multiplication shows which.

Picks up `consensus`: leadership is safe, and every write still passes through one leader.

## Shared numbers for 4.5 to 4.7
- **Orders:** about 60 row writes/s at peak, roughly 1 GB a day (365 GB a year). Illustrative, from the running example.
- **Activity:** 1.5 billion records of 500 bytes a day: about 17,000/s on average, 87,000/s at the daily peak, 750 GB a day, roughly 270 TB a year before indexes. Browsers send the records in batches to a **collector**, a small separate service that only receives and stores them (introduce it in this clause). Balcony keeps one year so that organizers can compare an event with last year's. Illustrative.
- **Rough ceiling for small transactions on one relational leader:** 20,000 to 105,000 row writes/s. *Derivation:* PostgresBench (ClickHouse, a vendor that sells one of the products tested) ran PostgreSQL's standard pgbench transaction on 16-core machines with about 500 GB of data. Results ran from 5,092 transactions/s (Amazon RDS) to 26,328 (ClickHouse's own service on local disks). Each transaction updates three rows and inserts one, so multiply by four. Single machine, no follower, 256 clients. Call it rough: bigger machines go higher, extra indexes and waiting for followers go lower. **It resembles orders and does not resemble activity,** which only adds rows and adds them in batches, so activity's real ceiling is much higher. Apply the range to orders only.
- **Rough limits on size for one leader:** a soft band from 10 TB to 100 TB, judged by how long one copy takes. At 1 GB/s (an illustrative round number), 10 TB take about 3 hours, 100 TB more than a day, 270 TB about 3 days. Above the band stands one hard number: Amazon Aurora, one of the largest managed databases with a single writer, stops at 256 TiB, about 281 TB.
- **Shards:** Balcony uses **100 shards** for activity: about 2.7 TB each for a year, about 170 records/s each on average and 870/s at peak *if* spread evenly. The number comes from size: 2.7 TB can be copied in under an hour.
- **What "shard" means in this course:** one leader machine with its followers. A machine that leads one shard may also hold follower copies of others.
- **Uneven popularity:** 2,000 events with a Zipf-like spread, exponent 0.8. The most popular event then draws about 5.4% of the traffic, about 4,700 records/s at the daily peak. As an extreme and simple case, the figures let the same event stay as popular for the whole year. Illustrative; no famous artist yet.

## Sequence

### 1. Do the sums first
- **Point:** a split is justified by sustained writes or retained size, and by little else.
- **Orders:** 60 against a ceiling of at least 20,000: about 0.3%. Ten years of orders is under 4 TB. No split. Reads do not count here, since followers and caches add read capacity.
- **The on-sale is not a reason:** 500,000 people want 20,000 seats, so the number of *successful* writes stays small. The pressure is many people on the same few rows. Dividing data does not divide one row (developed in `hot-spots`, which names this contention; use plain words here).
- **Activity, honestly:** the write rate alone does not decide it. 87,000 records/s at the peak is a lot, but appended in batches it may be within reach of one strong machine. The size cannot be argued away. 270 TB a year, before indexes, already fills the largest managed single-writer option, with no room for growth. Every follower is another copy of all of it, and replacing a lost machine means about 3 days of copying at 1 GB/s, during which one more loss is much more dangerous.
- **Trouble starts earlier than the hard limit:** Figma's stated triggers were tables of several terabytes and billions of rows, reliability trouble while the database cleaned up old row versions (vacuum), and the approaching maximum of disk operations on its managed service.
- **An aside at most:** PostgreSQL's limit of 32 TB is for one table. One database may hold many tables, so that number by itself does not force a second machine.
- **Retention is a decision, so say it:** keep 30 days and the size is 22.5 TB, inside the soft band and a borderline case for one large machine. The year is what forces the split.
- **Not a reason either:** the on-sale burst of up to 250,000/s. A burst can be buffered.
- **Figure 1.** Check prompt 1 before it.

### 2. Everything cheaper than a split
- **Point:** there is a ladder of remedies, each cheaper than sharding, and most of them easier to undo.
- **In order:** remove wasted queries and unused indexes; a bigger machine; delete or archive old rows; send writes in batches, or buffer the ones that can wait; move whole tables that nothing else joins into their own database.
- **Evidence:** Figma moved groups of tables apart first and called it relatively easy and very impactful, and sharded only when single tables held several terabytes and billions of rows. OpenAI moved write-heavy work that could be split to other systems and left its primary whole, since splitting existing workloads would mean changing hundreds of application endpoints over months or even years.
- **The counter-case, for balance:** Notion says it sharded later than it should have. By then the database was so strained that migration options were limited. So watch the trend, and begin while there is still room.
- For Balcony's activity: it goes to its own store at once (nothing joins to it in a purchase), batches are already used, and a year of it is still too big. Now split.
- **Figure 2.**
- Name shard and sharding here.

### 3. One choice decides which questions are cheap
- **Point:** each record goes to the shard its key names. A question that includes the key goes to one shard. Any other question goes to all of them.
- **Placement, short:** ranges (keys in order, neighbours together, easy to scan, and new keys pile up at one end) or hashes (keys scattered evenly, neighbours lost). Figma chose hashing for even spread and accepted poorer range scans.
- **Work through activity.** Three real questions: (Q1) the organizer's live screen, "this event, last five minutes", asked constantly; (Q2) the bot check, "this visitor across all events today"; (Q3) "this event over the last 30 days".
  - **By visitor:** evenly spread. Q2 touches 1 shard, Q1 touches all 100.
  - **By date:** Q1 touches 1. All of today's records, 87,000/s at peak, go to one shard, and 99 rest. Splitting has bought no write capacity.
  - **By event:** Q1 and Q3 touch 1, which looks best of all. The cost is in the pieces. All records with one key stay together, so the most popular event is a single piece of up to 14.7 TB, more than five average shards, and nothing can divide it.
  - **By event and day together, hashed:** Q1 touches 1 (2 around midnight). The same event is now 365 pieces of about 41 GB, scattered over the shards. Q3 needs 30 pieces, on about 26 different shards. Q2 still touches 100. There is a second gain: a day that is older than a year can be dropped a whole piece at a time, without searching for single rows. Balcony chooses this. Discord groups its messages in the same way, by channel and a fixed window of time.
  - **What the day does not do:** today's records of a live event still go to one shard, exactly as when the key is the event alone. The day divides an event's past and not its present. `hot-spots` is about that.
- **Why touching all shards hurts:** besides the work, the answer waits for the slowest. If each shard is slow 1% of the time, 63% of questions to all 100 meet at least one slow shard (`latency-throughput`).
- **So:** list the frequent questions and choose the key they share. No key serves all of them. The rest get a second copy arranged differently, or patience.
- **Figure 3** (signature).

### 4. What the database no longer promises
- **Point:** joins, uniqueness and all-or-nothing hold inside one shard and stop at its edge.
- **Use orders "if we had to":**
  - *By buyer:* "my orders" is easy. "Seat 14C is sold once" is not: Ana's and Ben's orders live on different shards, and no single database sees both. Both are told yes. The constraint from `concurrency` is gone.
  - *By event:* the seat rule survives, because every claim on 14C lands on the same shard. "My orders" asks all shards. A basket with two events spans two shards.
  - *By order number:* even, and both are lost.
- **Conclusion:** put the invariant inside one shard and let the rest suffer. This is a better rule than "choose what spreads best".
- **Evidence:** at Figma, foreign keys and globally unique indexes could no longer be enforced by PostgreSQL, and it chose not to support atomic transactions across shards; product code handles the failures. It grouped tables that share a key so joins inside the group still work. Sharding the first table took about nine months.
- **Unique ids, one paragraph:** a central counter would be a single leader again. Machines can each draw a 122-bit random number (UUID version 4), with collisions so unlikely that they are ignored. Version 7 puts the time first, which keeps an index tidy, and matters again in the next lesson.
- **Figure 4.** Check prompt 2 before it.

### 5. Can one transaction cover two shards?
- **Point:** yes, by asking all shards to promise first, and the price is that a crash at the wrong moment leaves them all waiting.
- **One paragraph, as the curriculum fixes:** a coordinator asks each shard to prepare. A shard that says yes gives up the right to change its mind and keeps its locks. If all say yes the coordinator says commit. If the coordinator dies in between, the shards can neither commit nor abort. PostgreSQL's manual warns that a prepared transaction keeps its locks and says that the command is not meant for applications. Name: two-phase commit. One sentence: some databases do this for you, with an agreed log so that the coordinator survives, and each such commit costs extra round trips.
- When the parts are not even databases (a payment provider), this is unavailable. That is `workflows`.

### 6. A shard is a small database that also needs everything from before
- **Point:** 100 shards are 100 leaders, each with followers and an agreed way to replace it: 300 copies of 2.7 TB, 810 TB in all. The map of which shard lives where is now a small, vital fact, which is what `consensus` is for.
- **Balcony after this lesson:** orders whole; activity in its own store, 100 shards by event and day.
- **Signal to watch:** load and size of the busiest shard, never the average. That leads out.

## Figures
1. **Does it outgrow one leader?** *Form: a two-axis field, log-log, sustained row writes/s across, retained size up.* A region labelled "one leader" that fades out upward from 10 TB to 100 TB, the band labelled "hard to copy, restore and clean up", with a thin line at 281 TB, "largest managed single writer (Aurora)". To the right it fades from 20,000 to 105,000 writes/s, labelled "small transactions; batches go higher". Three marks: orders, tickets, activity. Sliders for the selected mark: write rate, record size, retention (1 day to 10 years). *Write ceiling derived from the cited benchmark and labelled rough; the size band is a judgement from copying time; positions computed.* Expected: orders deep inside even with ten years kept; activity above the band at one year, inside it at 30 days. A faded mark shows the on-sale burst with the note "lasts minutes: buffer it". Notice: retention moves activity more than anything else.
2. **Everything short of a split.** *Form: two thick pressure bars, "writes" and "size", each pushing against a limit line.* It starts with activity kept for a year on one machine: 87,000 records/s arriving one by one, 270 TB. Remedies are laid on one at a time or together: *send in batches of 100* (870 transactions/s, though every record still has to be stored), *a machine twice as large* (both limit lines move out twofold, illustrative), *delete after 30 days* (22.5 TB). Limit lines: 105,000 writes/s and 100 TB. Beside each remedy, how it is undone: change a setting; move back in a night; nothing brings deleted rows back. *Computed; limits rough.* Expected: batches settle the writes; the larger machine leaves 270 TB against 200; only deletion brings the size under, and the comparison with last year goes with it. Notice: what remains after every remedy is a wish, a year of history, and that wish is what the split pays for.
3. **SIGNATURE: one key, a hundred shards.** *Form: 10 × 10 field of shards as vessels, custom, animated.* Specification:
   - **Main view:** each shard is a cell filled to the height of its **stored** records, with small particles entering for writes. The largest piece that cannot be divided is drawn inside its cell as one solid block. The busiest shard is outlined. Use one hue for stored data and the accent for shards touched by a query.
   - **Only control besides the queries:** key for activity: *visitor / date / event / event and day*. Default: event.
   - **Query buttons:** Q1 live screen, Q2 bot check, Q3 30 days of one event. Pressing one sends lines from a query point to the shards it must ask; replies return at slightly different times, and the answer appears when the last arrives.
   - **Readouts:** shards touched; chance of meeting at least one slow shard, 1 − 0.99^k; writes/s on the busiest shard at the daily peak; fullest shard; largest piece that cannot be divided.
   - **Expected** (a year stored; popularity as in the shared numbers; hashed keys can collide, so values marked "about" depend on the seed; dates are dealt out in turn, which is why 30 dates meet 30 shards while 30 hashed pieces meet about 26):

   | Key | Q1 | Q2 | Q3 | Busiest shard at peak | Fullest shard | Largest piece |
   |---|---|---|---|---|---|---|
   | visitor | 100 | 1 | 100 | about 870/s | about 2.7 TB | a few MB |
   | date | 1 | 1 | 30 | 87,000/s | 3 TB (four dates) | 750 GB |
   | event | 1 | 100 | 1 | 5,000 to 7,000/s | 16 TB or more | 14.7 TB |
   | event and day | 1 | 100 | about 26 | 5,000 to 6,000/s | about 3 TB | 41 GB |

   - **Notice:** no key lights one shard for everything. Date looks best for reads until you see where the writes go, and event looks best until you see what one shard has to hold. The last two rows are equally busy at the peak: the day helps with size, not with a live event.
   - *Volumes illustrative, counts computed.* On narrow screens, 10 × 10 remains, with controls stacked.
4. **What the edge cuts.** *Form: annotated table fragment torn along a shard line.* Rows of orders, seats and buyers, with the cut placed *by buyer / by event / by order number*. Rules drawn as threads between rows ("unique seat", "order belongs to buyer", "both tickets or neither"); threads crossing the cut snap and are listed as "now your program's job". One button, *Ana and Ben buy 14C*: by event, both requests reach one shard and the second is refused; by buyer or by order number, they reach two shards and both are told yes. *Illustrative.* Notice: the choice of key is a choice of which threads survive.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `shard` | Shard | One of the pieces into which data is divided, holding its own rows and having its own leader and followers. |
| `sharding` | Sharding | Dividing one set of data over several databases so that each holds and writes only a part. |
| `shard-key` | Shard key | The value in each record that decides which shard it belongs to. |
| `range-hash-placement` | Range and hash placement | Two ways of assigning keys: in sorted stretches, which keeps neighbours together, or by a scrambled value, which spreads them evenly. |
| `scatter-gather` | Asking every shard | Sending a question to all shards and combining the replies. Also called scatter-gather. |
| `two-phase-commit` | Two-phase commit | A way to commit on several databases together: all promise first, then all are told to commit. |

## Terms and ideas assumed
Estimates (`estimating-load`); rare slowness and fan-out (`latency-throughput`); joins and constraints (`data-models`); all-or-nothing (`transactions`); the race for 14C (`concurrency`); followers add no write capacity (`replication`); agreed small facts (`consensus`).

## Misconceptions
- "A serious system shards its main database." OpenAI's main database is not sharded, with limits the company states openly (`replication`).
- "The on-sale will need sharding." It needs protection for a few fought-over rows and a buffer for activity.
- "A good key is one that spreads data evenly." Even spread is necessary, and useless if the invariant is cut.

## Check prompts
1. *At the on-sale, 500,000 people try to buy in a minute. Should orders be split?* No. At most 20,000 seats can be sold, and the crowd fights over the same rows, which a split leaves on one machine.
2. *Orders are split by buyer. Two people buy seat 14C at once. Who stops the second?* Nobody. Each shard sees one valid order.

## Self-test questions
1. Which two measurements justify a split, and why not reads? *Sustained writes and retained size. Reads can be served by followers and caches.*
2. Why is date a poor key for a busy stream? *All current writes go to today's shard, so capacity does not grow.*
3. Name a question that becomes expensive when activity is keyed by event and day. *Everything one visitor did, since their records lie on many shards.*
4. Why does asking 100 shards feel slow when each is usually fast? *The answer waits for the slowest, and with 1% slow replies most such questions meet one.*
5. What should decide the key for data with a strict rule? *The rule: all rows it concerns should share a shard so the database can still enforce it.*
6. Why do teams avoid two-phase commit? *After promising, a shard must hold locks until it hears the outcome, so one crash can block all of them.*
7. Why might waiting too long to shard be a mistake? *The move itself needs spare capacity, and a strained database limits how it can be done.*

## Contested or unknown
- The ceiling is one vendor's benchmark with a mix that differs from Balcony's. It supports an order of magnitude only.
- Databases that shard automatically keep improving. Figma (2024) judged a switch too risky on its timeline and noted that such stores have matured. New projects may reasonably decide otherwise.

## Optional depth
1. **Behave as if split, before splitting.** Let the software route every question by the shard key while the data still sits on one machine, so mistakes can be undone by configuration (Figma). The mechanics of moving belong to `live-migration`.

## Hand-off
The records are divided into a hundred tidy parts. Then a very famous artist's page opens, and nearly everyone looks at the same event on the same day. One shard receives almost everything. The obvious remedy is shard number 101. Next: `hot-spots`.

## Sources
- How Figma's databases team lived to tell the scale. Figma, March 2024. https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/. Order of steps, triggers (table sizes, vacuum, disk operations limit of the managed service), nine months, hashing, groups of tables with a shared key, lost foreign keys and unique indexes, no atomic cross-shard transactions.
- Herding elephants: Lessons learned from sharding Postgres at Notion. Notion, 2021 (confirm title and year). https://www.notion.com/blog/sharding-postgres-at-notion. Workspace as key, sharded later than ideal.
- Scaling PostgreSQL. OpenAI, 2026. https://openai.com/index/scaling-postgresql/. Unsharded primary, moved write-heavy work, hundreds of endpoints, months or years.
- PostgresBench. ClickHouse. https://clickhouse.com/blog/postgresbench. Source of the rough ceiling. Vendor benchmark; say so.
- pgbench documentation. https://www.postgresql.org/docs/current/pgbench.html. Three updates, one select, one insert per transaction.
- Quotas and constraints for Amazon Aurora. AWS. https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/CHAP_Limits.html. Largest cluster volume 256 TiB in recent versions, 128 TiB in older ones.
- PostgreSQL limits. https://www.postgresql.org/docs/current/limits.html. 32 TB per table with default block size; database size unlimited. Needed only for the aside.
- PREPARE TRANSACTION. https://www.postgresql.org/docs/current/sql-prepare-transaction.html. Locks held; not for applications.
- RFC 9562, UUIDs. 2024. https://www.rfc-editor.org/rfc/rfc9562.html. Version 4 random, version 7 time first.
- Discord, trillions of messages. 2023. https://discord.com/blog/how-discord-stores-trillions-of-messages. Key of channel plus a fixed time window.
- 1 GB/s copying speed is an illustrative round number.
