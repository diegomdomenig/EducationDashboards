# Outline: Caching: a copy that can be wrong (`caching`, 3.4)

**Central question:** What do you gain by answering from a copy, and what do you now owe?

Hard ideas (two only): (1) staleness must be chosen for each use, and even careful invalidation has a race; (2) a system comes to depend on its hit rate.

## After this lesson the reader can explain
1. Why a small cache can answer most reads, and when it cannot.
2. How allowed staleness and hit rate are traded against each other.
3. Which Balcony reads may come from a cache, and why the purchase must still be decided by the database before the buyer is told.
4. How an old value can be written back after it was deleted, and how a cache can refuse it.
5. Why a better hit rate makes losing the cache more dangerous.

## Opening
At peak, 1,150 times a second, a Balcony server asks the database for an event's listing: name, date, venue, and how many seats are left. For the most popular event the first three have been the same since Tuesday. The database looks them up again each time, among the purchases that only it can handle. Six servers made this worse: more of them can ask at once. Keeping the answer somewhere closer is easy. The rest of the lesson is about its last part, the number that changes with every sale. (One cacheable event lookup per request is an illustrative simplification used throughout.)

## Sequence

### 1. First ask whether the query needs an index
- **Point:** a cache hides a slow query; it does not mend it.
- **Reasoning:** if the lookup reads the whole table, an index (2.2) fixes every read, with an exact copy that the database maintains. A cache leaves the slow query to run on each miss, at the worst moment. Cache when the query is already good and is repeated far more often than its answer changes, or when the answer is expensive to compute. Short section.

### 2. A few events receive most of the traffic
- **Point:** uneven popularity is why a small cache works.
- **Reasoning:** define cache, hit, miss and hit rate, and how a cache fills: look in the cache; on a miss, ask the database and store the answer. Suppose 10,000 events with popularity falling by rank (1 / rank^0.8, illustrative). Holding the 1,000 most popular, 10% of events, answers 57% of lookups. With a steeper fall (1 / rank) it is 76%. If all events were equally popular it would be 10%. When the cache is full something must be thrown out, usually what was used longest ago (eviction).
- **Evidence:** Breslau and others (1999) found web page requests follow such a falling curve, with an exponent that varies between traces.
- **Counter-case:** answers that are different for each user or used once do not repeat, so they do not cache well. Nor does "no such event", unless that answer is stored too: otherwise repeated requests for a missing item go to the database every time. One sentence.

### 3. How old an answer may be sets how often it can be reused
- **Point:** staleness buys hit rate.
- **Expiry:** each stored answer gets a time after which it is fetched again (time to live). The most popular event is looked up about 40 times a second. With a 10 s expiry it is fetched once and reused about 400 times: 99.75% hits. An event looked up once a minute gets about 14%. Over the whole catalogue (1 / rank^0.8, 1,150 lookups/s, room for everything), expiry of 10 s, 1 min, 5 min and 1 h gives 67%, 89%, 97% and 99.8%. Every step up is bought with older answers.
- **The events that make the cache work are the ones it gets wrong.** Popular events are also the ones that sell. At Balcony's peak of about 1.2 orders a second, spread by the same popularity, a 60 s expiry makes about 7% of all "seats left" answers wrong, and 65% of those for the most popular event. At 10 s it is under 2% and 19%. At 5 min, 18% and 93%. (Calculated for this outline; illustrative.) Whether that matters depends on what the reader does with the number, which is the next section.
- **Invalidation:** delete the stored answer when the data changes. Answers can then live long and still be fresh, provided every place that writes remembers to delete, and the delete arrives. Use expiry as well, as a limit on the damage when one is missed.
- **Where the copy lives:** inside each server it is fastest, but six servers hold six copies that disagree, and each sees a sixth of the lookups. With a one-minute expiry the hit rate drops from 89% to 67%. Deleting means telling all six. A shared in-memory store (one separate service holding values by key in memory, used by all servers) has one copy to delete, at the price of a network trip and one more thing to run. Say here that this store is reused for counters and logins later (`overload`, `login-permissions`).
- **The debt from 3.2, the session read on every request.** The session row stays in the database, and the shared store holds a copy, so nearly all of those 1,150 reads a second end in memory. A logout deletes both. Some sites keep sessions only in the store. It is then no longer a cache but the one record, and everyone is logged out when it empties.
- **Figure 1 (signature).**

### 4. The listing may be old, the purchase may not
- **Point:** decide by what the reader does with the answer.
- **The agent's proposal (constructed, labelled):** "Checkout is slow because every purchase updates the seat's row and waits for its lock. Seat availability is already cached for 30 seconds, so checkout can read it there. Save the purchase as a single insert into a new table, `confirmed_orders`, and answer the buyer at once. A scheduled job issues the tickets every minute." It sounds like a simplification, and it does not say that a guard was removed.
- **Follow 14C.** At 12:00:00 the cache stores "14C free". At 12:00:05 Ana buys it. At 12:00:20 Ben's checkout reads "free" from the cache, saves his order and tells him the seat is his. `concurrency` left two guards: the conditional update, which answers "just taken", and the rule of one ticket per seat underneath. The first is no longer asked. The second sits on the tickets, so it refuses Ben's ticket a minute after he was told yes. If the new job also sends out confirmations in place of rows in `tickets`, the second guard is gone too, and 14C is sold twice.
- **Name the flaw:** a copy that is allowed to be old decides a promise that allows no error, and the database is asked only after the buyer has been answered. The check in `concurrency` was out of date by milliseconds; this one can be by 30 seconds.
- **Repair:** checkout may read the cache to save a hopeless attempt, as long as the conditional update still decides before the buyer is told. A stale seat map then costs a "just taken", which is a nuisance and not a broken promise.
- **Ages for Balcony, in one sentence:** the seat map may be 30 s old here (within the minute that `requirements` allowed), a description some minutes, a displayed price a minute with the charged price read fresh, and the seat at purchase not at all.
- **Figure 2.** Check prompt 1 before it.

### 5. An old value can be written back after the delete
- **Point:** deleting on every write is still not enough.
- **Race, step by step:** (1) server A misses on event 7's page data and reads "date: Friday" from the database. (2) A pauses. (3) The organizer changes the date to Saturday; server B updates the database and deletes the cached copy (nothing is there). (4) A stores "Friday". The cache is now wrong until it expires, and no further delete is coming. It is the interleaving problem of `concurrency`, across two systems with no shared transaction.
- **Remedies:** expiry bounds the error. A version check refuses it: on a miss the cache hands out a one-time permit for that key, a delete cancels the permit, and a store with a cancelled permit is rejected. Facebook published this in 2013.
- Why delete and not write the new value: two writers can arrive in the wrong order, while deleting twice does no harm. Facebook gives the second reason.
- **Figure 3.**

### 6. When a popular answer expires, everyone asks at once
- **Point:** the miss is most costly on the busiest key.
- **Reasoning:** 40 lookups a second for the most popular event, and a database query that takes 200 ms. In the 200 ms after expiry, about 8 requests miss and send the same query (rate × time). If the database is slow and takes 2 s, it is 80, which slows it more. Remedy: let one request refill while the others wait for its answer or use the old one. This is called request merging or coalescing.
- **Real anchors:** Discord's data service queries the database once when several users ask for the same row, and returns the result to all. OpenAI (2026) describes a lock on each missing key, so that one reader fetches it from PostgreSQL and refills the cache while the others wait. Facebook: for a set of keys prone to this, its permits cut the peak database rate from 17,000 to 1,300 queries per second.
- One sentence: many keys filled at the same moment expire together, so vary the expiry a little.

### 7. The better the cache, the harder the fall
- **Point:** the database now needs the cache.
- **Numbers:** 1,150 lookups/s. At 95% hits the database gets 58 per second; at 99%, 12. That is a fivefold saving from four percentage points: watch the miss rate, since that is what the database sees.
- **How the dependence forms:** before the cache, this database answered all 1,150 lookups. The cache freed that capacity, and over the following months other work took it: organizers' reports, more seat checks, new features. Nobody decided to depend on the cache. Now there is room for about 300 event lookups a second (illustrative). The store restarts empty. The database gets 1,150/s, a hundred times the usual number and almost four times the room left. Queries slow down, so the cache refills slowly.
- **Evidence:** AWS's article calls such a service addicted to its cache. OpenAI says its caching layer serves most reads, and that a burst of misses can overload PostgreSQL. Facebook reports that bringing up a cluster with an empty cache took days, and a few hours when it could fill from a warm cluster.
- **What to do:** know the rate the database can survive; limit how many misses may go through at once; refill before taking traffic; keep more than one cache node; test with the cache off. Why recovery can fail entirely is `retry-storms`.
- **Signal to watch:** hit rate, or better, misses per second.
- **When not to cache:** rare repetition, answers that must be exact, or a database that is comfortable already.
- **Figure 4.** Hand-off.

## Figures

1. **SIGNATURE: what a cache saves and what it gets wrong.** *Form: live simulation with one large view.*
   - **Main view:** a field of 10,000 events ordered by popularity (a 100 × 100 grid, most popular top left). Each cached item is that event's "seats left" label. A cell is empty (not cached), filled (the copy is right) or marked wrong (the cached label differs from the database). Lookups light up cells; misses flash.
   - **Side view:** two numbers with short histories: database lookups per second and share of answers that were wrong.
   - **Starting state:** 1,150 lookups/s, exponent 0.8, room for all 10,000 events, expiry 60 s, no invalidation, warm (prefilled), paused. Labels change with sales, 1.2 per second in total, spread over events in proportion to popularity (illustrative).
   - **Controls:** expiry 1 s to 1 h (log scale, main control); room for events 100 to 10,000; popularity: equal / uneven / very uneven (exponent 0, 0.8, 1); switch "delete on change"; button "empty the cache"; play, pause, reset.
   - **Readouts:** hit rate; database lookups/s; wrong answers, all events; wrong answers, most popular event.
   - **Check values** (exponent 0.8, room for everything, long run, calculated):

     | Expiry | Hit rate | Database lookups/s | Wrong, all events | Wrong, most popular event |
     |---|---|---|---|---|
     | 10 s | 67% | 377 | 1.7% | 19% |
     | 60 s | 89% | 126 | 7% | 65% |
     | 5 min | 97% | 31 | 18% | 93% |

     Hit rates at the same expiries for exponent 1: 77%, 91%, 97%; for equal popularity: 54%, 87%, 97%. Unlimited time and limited room, keeping the most popular: 1,000 events gives 57% (0.8), 76% (1), 10% (equal). A policy that evicts the least recently used will score somewhat lower than these.
   - *Computed:* simulated in the browser, or calculated for long expiries that cannot be watched. Illustrative.
   - **Notice:** raise the expiry and the hit rate climbs while the top left corner turns wrong first. Those popular events are the ones that make the cache work. "Delete on change" separates the two effects.

2. **One proposal, one seat, two buyers.** *Form: annotated proposal text beside a two-buyer timeline.* The proposal's sentences are selectable; each highlights the step it causes. The timeline shows what the database knows, what the cache says about 14C and what each buyer has been told, from 12:00:00 to 12:01:00, when the scheduled job issues tickets. Ana buys at 12:00:05. *Reader changes:* time of Ben's purchase (6 to 40 s after the cache was filled); two guards as switches, "conditional update before answering" and "one ticket per seat, enforced by the database".
   - **Outcomes to compute.** First guard on: Ben is told "taken" before any confirmation, whatever the second. First off, second on: Ben is confirmed, then his ticket is refused at 12:01. Both off: 14C is sold twice. If Ben comes after 12:00:30 the cached copy has expired, the fresh one says "sold", and he is told so.
   - **Starting state:** Ben at 20 s, first guard off, second on (the proposal as written): "confirmed, then broken".
   - *Illustrative, computed from the rules.* *Notice:* a shorter expiry only narrows the window. The cached read becomes harmless when the database decides before the buyer is answered.

3. **The write that arrives too late.** *Form: stepped sequence, three lanes* (server A, server B, cache and database values). The site's `Stepper`; this is not one of the shared message-stepper uses. Six steps as in section 5. Switch: plain store / permit checked. *Notice:* after the last step nobody is due to correct the value. Illustrative.

4. **The database's view of the hit rate.** *Form: line chart with event.* Event lookups per second reaching the database over 10 minutes, with a line at 300 labelled "room left for event lookups: 300/s". At minute 3 the cache is emptied. *Reader changes:* hit rate before the event 80 to 99.5%, and "let at most 200 misses per second through". Start 99%. *Computed:* the event itself (1,150 against 11.5) is exact; the refill curve comes from a simple model (each event cached after its first successful lookup, answers above the limit fail); label it illustrative and keep retries out. *Notice:* before the event a better rate looks safer. The jump is larger the better it was.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `cache` | Cache | A store of copies of answers, kept to avoid fetching or computing them again. |
| `hit-rate` | Hit rate | The share of lookups answered from the cache. The rest are misses. |
| `ttl` | Expiry (time to live) | How long a stored answer may be used before it must be fetched again. |
| `invalidation` | Invalidation | Removing or marking a stored answer because the original has changed. |
| `eviction` | Eviction | Throwing out stored answers to make room. |
| `shared-memory-store` | Shared in-memory store | A separate service that keeps values in memory by key, used by all servers. |
| `request-coalescing` | Request merging (coalescing) | Letting one request fetch an answer and giving the result to all who asked meanwhile. |

"Stale" is used in `requirements` and `concurrency` first, so it is not owned here.

## Terms and ideas assumed
Index as an exact copy (`indexes`); check-then-act, interleaving, conditional update, uniqueness rule on tickets (`concurrency`); six servers behind a balancer (`load-balancing`); session rows, a scheduled job (`stateless-servers`); requests in progress = rate × time (`latency-throughput`); past full, queues grow (`queueing`). `latency-throughput`, `stateless-servers` and `queueing` are outside the listed dependencies but come earlier in the course.

## Misconceptions
- "A cache is a free speed-up." It adds wrong answers to manage and a failure the database cannot absorb.
- "Going from 95% to 99% is a small gain." It cuts the database's load to a fifth.
- "Deleting on every write keeps the cache right."

## Check prompts
1. *The cache said "14C free" and is 20 seconds old. What may the site do with that?* Show it on the map. It must not confirm a purchase on it.
2. *A cache answers 99% of lookups. It is emptied. How much does the database's load grow?* A hundredfold.

## Self-test questions
1. Why can a cache that holds a tenth of the items answer over half of the lookups? *Popularity is uneven, so a few items receive most requests.*
2. What do you give up by raising the expiry from one minute to one hour? *Freshness: wrong answers can last up to an hour. In return far fewer lookups reach the database.*
3. Every write deletes the cached copy. How can an old value still end up in the cache? *A reader fetched it before the change and stored it after the delete.*
4. Why does a popular key cause trouble at the moment it expires? *All requests arriving during the refill miss, and each sends the same query unless they are merged.*
5. Why is a cache inside each server less effective than a shared one of the same expiry? *Each sees only its share of lookups and must fetch each item itself. The copies can also disagree.*
6. How do you decide whether a read may use a cache? *By what happens if the answer is old. If a promise that must never break depends on it, let the source decide before anyone is told yes.*
7. A team wants to cache a slow query. What should be checked first? *Whether an index would make it fast, since misses still run it.*

## Contested or unknown
- Popularity curves vary by site. The exponent 0.8 is an assumption, and the 1999 study concerns web proxies.
- Whether to run a separate cache at all is a judgement. Databases keep recently used pages in memory themselves, so the gain may be smaller than expected for simple lookups.

## Optional depth
1. **Why expiry gives this hit rate.** For an item asked for at random at rate r with expiry T, each fetch serves rT further lookups on average, so the hit rate is rT / (1 + rT).

## Hand-off
The copies now sit beside Balcony's servers, a millisecond from the program that needs them. A visitor in Sydney is 17,000 km from those servers and gains almost nothing. Next: `cdn`.

## Sources
- Scaling Memcache at Facebook. Nishtala and others, NSDI 2013. https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf. Delete instead of update, one-time permits (the paper calls them leases; the lesson does not, since `failover` owns that word), 17K/s to 1.3K/s, cold cluster in hours instead of days. Checked in the paper's text.
- Caching challenges and strategies. Jas Chhabra and Matt Brinkley, AWS, 2019. https://builder.aws.com/content/3K9TeXp6strMiJ4vhakpRD7BQWO/caching-challenges-and-strategies (redirected). Addiction, local and shared caches, coalescing, testing with the cache off. The page as opened named only the first author; confirm the second.
- How Discord Stores Trillions of Messages. Bo Ingram, 2023. https://discord.com/blog/how-discord-stores-trillions-of-messages. Merging requests.
- Scaling PostgreSQL to power 800 million ChatGPT users (title to confirm). OpenAI, January 2026. https://openai.com/index/scaling-postgresql/. Caching layer for most reads, miss bursts, one reader per missing key.
- Web Caching and Zipf-like Distributions. Breslau, Cao, Fan, Phillips, Shenker, 1999. https://pages.cs.wisc.edu/~cao/papers/zipf-implications.html. Abstract only was opened: uneven popularity, exponent varies. No exponent value verified.
- Hit rates and wrong-answer shares were calculated for this outline and should be recomputed by the figure code.
