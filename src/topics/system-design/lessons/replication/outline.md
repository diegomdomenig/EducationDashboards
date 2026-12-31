# Outline: A second copy of the database (`replication`, 4.1)

**Central question:** What do you gain from a second database, and what does it not know yet?

**The argument in one line:** the log that lets one database recover can be replayed on another machine, which gives a faithful copy that is always a little late, and the decision to wait for that copy or not decides whether a confirmed purchase can vanish.

Hard ideas (two only): (1) a follower is the leader's log, replayed late; (2) "confirmed" means something different depending on who had the write when we said yes.

Last checked: 2026-12-31.

## After this lesson the reader can explain
1. How a follower stays in step by replaying the leader's log, and why it is always at some position behind the leader.
2. Why a purchase that was confirmed can disappear when the leader dies, and which setting prevents it at what cost.
3. Why copies kept for reading and copies kept for survival are configured and placed differently.
4. Why ten followers multiply read capacity and leave write capacity where it was.
5. What lag is, how it is measured, and why it is the number to watch.

## Opening
Start on the machine, not on the technique. Balcony has reached its national stage: 56 servers where there were six, a cache, a CDN, and exactly one database. At 20:14 its disk controller fails. Section 2's log would bring every committed order back, but the log is on the same machine. Nothing is wrong with the design of the database: there is only one of it. The site is down until that machine is repaired, and if the disk is gone, so are the orders.

Picks up `cdn`'s last line: every write, and every read that must be fresh, still reaches one database on one machine that can die. The obvious repair is a second machine holding the same data. The question is how it comes to hold the same data, while orders keep arriving.

## Fixed example for 4.1 to 4.4 (use these names and numbers unchanged)
- Machines are **N1, N2, N3** (N4 and N5 join in 4.4). N1 is the leader at the start. Same positions on the page and same colours in all four lessons.
- Buying **seat 14C** is **log entry 512**. The next two orders are 513 and 514.
- The buyer is **Ana** (she) and her friend is **Ben** (he), as in Sections 2 and 3. Use the names in text and on screen in 4.1 to 4.4.
- N2 has replayed entry 512 **80 ms** after N1 commits it. N3 has replayed it after **900 ms** (a slow copy). Illustrative.
- Balcony stage C: 11,500 requests/s at peak need 575 busy cores, so 56 servers of 16 cores at about 65% busy (one clause; `timeouts` works it through). Orders make about 60 row writes/s at peak, which is about 12 orders/s (200,000 orders a day at a fivefold peak, about 5 rows each). Illustrative.
- **Where copying is waited for.** At the end of this lesson Balcony decides to wait for one of its two followers. The figures here, in `consistency` and in `failover` start without waiting, because that is where the faults show, and each says so on the figure.

## Sequence

### 1. Send the log, not the tables
- **Point:** the leader already writes every change, in order, to its log. A second database that starts from the same snapshot and replays the same log arrives at the same contents.
- **Reasoning:** recall in one sentence from `storage-engines` that recovery is replay. Replaying on another machine is the same operation, done continuously. Compare briefly with the alternative of sending each write to both databases from the application: two writes can arrive in different orders or one can fail, and the copies then differ with nobody aware of it (this returns in `event-logs`). One machine decides the order; the others follow it. That is why there is a leader.
- **Names:** leader (takes all writes), follower (replays), replica (any such copy). Say that products also call them primary and standby or read replica.
- **Starting a follower:** take a snapshot (a copy of the whole database as it stood at one log position), copy it across, then replay from that position. One sentence. Name the log position here: the number of the last entry a copy has, which later lessons use to compare copies.
- **Figure 1** here: the log strip with three positions.

### 2. The copy is faithful and late
- **Point:** a follower holds a true past state of the leader. How far in the past is the lag.
- **Reasoning:** an entry has to be sent, received, written and replayed. Under normal conditions this is short: PostgreSQL's manual says typically under one second if the standby keeps up. OpenAI reports lag near zero across nearly 50 replicas. It grows when the leader writes in bursts, when a follower is busy with a long report, or when the network is slow.
- **One odd result only:** Ana buys 14C. Her confirmation page is written by N1. She refreshes at 300 ms, the read goes to N3, and N3 is at entry 511. "You have no tickets." Nothing has been lost and nothing is broken. Do not name the promise that was violated; 4.2 does.
- **Signal:** lag, in seconds and in log entries, is the one number that shows this component failing. A follower whose lag climbs steadily cannot keep up and never will without help.
- **Sources:** https://www.postgresql.org/docs/current/warm-standby.html ; https://openai.com/index/scaling-postgresql/
- **Figure 2** opens here (reading part).

### 3. What "confirmed" was worth
- **Point:** if the leader answers "bought" before any follower has the entry, the promise lasts only as long as the leader does.
- **Reasoning:** walk the timeline. N1 commits 512, tells Ana yes, and dies 10 ms later. N2 is promoted. Its log ends at 511. The seat is free again and Ben can buy it. Ana has a confirmation for a sale that never happened as far as the database knows. This is the mode most databases use by default (PostgreSQL: asynchronous by default).
- **Size of the loss:** roughly lag × order rate. At 12 orders/s, half a second of lag is about 6 confirmed orders. Say in words: small, and each one is a person at the door with no seat.
- **The other mode:** wait until a follower has written the entry to its own disk, then confirm. Now one machine can die without losing the order, *provided the machine that has it is the one promoted*. Promoting N3 instead of N2 loses it again. So the rule has two halves: wait for a copy, and promote a copy that has everything that was confirmed. The figure should make the second half visible.
- **Figure 2** continues (kill the leader in each mode). Check prompt 1 before it.

### 4. The price of waiting
- **Point:** waiting costs at least one round trip on every write, and ties your writes to the health of another machine.
- **Reasoning:** the minimum wait is the round trip (PostgreSQL manual). Within one building this is a fraction of a millisecond; across the United States around 50 ms; between continents up to 400 ms (etcd documentation). So the same setting is nearly free next door and expensive far away.
- **Second cost:** if the only follower you wait for stops, your writes stop. PostgreSQL's manual warns that such commits may never complete. The second machine has made the system *less* available for writes. The usual answer is to wait for any one of two or more followers.
- **Worked numbers (exact, assuming independence):** each follower answers in 2 ms, but 1 time in 100 takes 100 ms. Wait for one named follower: 1% of purchases are slow. Wait for both: 1.99%. Wait for whichever of the two answers first: 0.01%. This is the rare-slowness argument from `latency-throughput`, working for you this time.
- **A distinction in one paragraph, beside Figure 2:** "the follower has it safely on disk" and "the follower shows it to readers" are different moments. The usual synchronous setting guarantees the first, so a read from a follower that was waited for can still be behind. Figure 2 merges sending, storing and showing into one delay; say so here, or the reader will conclude that such a follower is always current.
- **Figure 3.**
- **How to decide:** money and tickets wait for a nearby follower, whichever of two answers first. A page-view count does not wait. PostgreSQL allows the choice per transaction.

### 5. Followers add readers, not writers
- **Point:** every follower repeats every write, so a hundred of them take no write load off the leader.
- **Reasoning:** if writes use 30% of a machine, each follower has 70% left for reads. One machine offers 0.7 machines of reading; five offer 3.5. The leader's writing stays at 30%. When writes reach 100%, the followers have no room for reads either, and adding more changes nothing. (Simplification: replay costs the same as the original write. It is usually somewhat cheaper.)
- **Evidence:** OpenAI serves 800 million users with one writer and nearly 50 replicas, and says plainly that a single-writer setup cannot scale writes. Feeding many followers also costs the leader something, since it streams its log to each.
- **Two jobs, two setups:** copies for reading may lag and should sit near readers. A copy for survival should be nearly current, close enough to wait for, in another building, and not busy with reports. One follower asked to do both jobs does each badly.
- **Figure 4.**

### 6. What a replica will not do
- **Point:** three limits, stated briefly, that lead on.
- One sentence: a replica repeats a mistaken delete within a second, so it is not a backup (`backups-recovery`). One sentence: some databases copy only the storage layer, so readers share one set of data (`choosing-database`). One sentence: something must notice that N1 is dead and promote N2, and this is harder than it sounds (`failover`).
- **Balcony's decision:** N2 and N3 stand in two other buildings nearby, and N1 confirms an order as soon as *either* has stored it. One follower can then stop without stopping sales. If N1 dies, the copy to promote is the one whose log reaches further, since it holds every confirmed order. N2 is kept free of other work; N3 also serves reads and reports, so it is usually the later one. Orders stay on one leader.
- Then the hand-off.

## Figures
1. **Three positions in one log.** *Form: horizontal log strip,* drawn exactly as the strip in `storage-engines` (same cell shape, oldest at the left, same position marker), so that the reader recognises the same object. Entries 505 to 514 as cells; markers under the strip for N1 (514), N2 (513), N3 (508). The reader drags a follower's marker; beside it, "what this copy says about 14C" switches between free and sold as the marker passes 512. *Illustrative.* Notice: a follower is never wrong about the past; it has not reached the present.
2. **SIGNATURE: buy, read, kill.** *Uses the shared MESSAGE STEPPER.* Specification:
   - **Lanes:** horizontal, time running right, stacked in the order Ana, N1 (leader), N2 (follower), N3 (follower). Each database lane shows its log tail (last three entries).
   - **Lane fill (stepper option, used again in 4.2):** each database lane is filled with what that copy says about 14C: grey "free" until entry 512 lands, then coloured "sold". The purchase becomes a ragged frontier at 0, 80 and 900 ms. A read is a pin dropped on a lane, and it takes the colour it lands on. A killed machine's lane is cut off at that moment.
   - **Starting state:** all three logs end at 511; 14C is free everywhere; confirmation mode "right away"; N1 marked leader.
   - **Messages in order:** (a) Ana → N1 "buy 14C"; (b) N1 appends 512; (c) N1 → N2 and N1 → N3 "entry 512"; (d) N1 → Ana "bought", placed according to mode; (e) N2 → N1 and N3 → N1 "have it"; (f) optional read "my tickets?" from Ana to a chosen machine.
   - **Parameters:** N2 delay 80 ms, N3 delay 900 ms (sliders 0 to 5,000 ms; log scale). Confirmation mode (segmented): *right away* / *after any one follower* / *after both*.
   - **Controls:** step, play, reset; "Read my tickets from N1 / N2 / N3" at the current time; "Kill N1" at any step; after a kill, "Promote N2 / Promote N3". The stepper's delay and crash controls are on. Drop and duplicate are hidden here.
   - **Simplification to print:** delay covers sending, writing and replaying as one number.
   - **Readouts:** time until Ana saw "bought"; which logs contain 512; after promotion, a verdict line: "Confirmed and kept", "Confirmed and lost", or "Never confirmed".
   - **Expected results:** *right away*, kill at 10 ms, promote N2: confirmed and lost. *After any one*: confirmation at 80 ms; kill after it, promote N2: kept; promote N3 before 900 ms: lost. With N2 crashed first, confirmation at 900 ms. *After both*: always kept, confirmation at 900 ms; with N3 crashed first, Ana waits for ever.
   - **Notice:** the same crash, at the same instant, is harmless or not depending on who had entry 512 when Ana was told yes, and on who is promoted.
3. **Whom to wait for.** *Form: field of 10,000 dots, one per simulated purchase, sorted into fast and slow.* Distance is fixed: both followers in nearby buildings, answering in 2 ms, and 1 time in 100 in 100 ms. One control: *nobody / N2 by name / either one / both*. Readouts: slow purchases among 10,000, what happens to sales if N2 stops, confirmed orders at risk if the leader dies now (lag × 12/s). *Illustrative model; results computed.* Expected slow purchases: 0, 100, 1, 199. If N2 stops: sales continue, stop, continue, stop. At risk with half a second of lag: 6, then 0 in the other three. Notice: "either one" is the only setting that loses nothing, is hardly ever slow and survives the loss of a follower. What distance does to the delay is in the text here and drawn in `consistency`.
4. **Room for reads.** *Form: row of stacked bars, one per machine.* Sliders: number of followers (0 to 10), write load (0 to 100% of one machine). Each bar splits into "repeating writes" and "room for reads"; two totals under the row, read capacity and write capacity. *Computed from the stated simplification.* Notice: the write total never moves when machines are added.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `snapshot` | Snapshot | A copy of all the data as it stood at one moment. |
| `log-position` | Log position | The number of the last log entry a copy or a reader has reached. Two copies can be compared by it. |
| `replica` | Replica | A copy of a database kept on another machine and updated continuously. |
| `leader` | Leader | The one copy that accepts writes and decides their order. Also called the primary. |
| `follower` | Follower | A copy that replays the leader's log and accepts no writes of its own. |
| `replication-lag` | Replication lag | How far a follower is behind the leader, in time or in log entries. |
| `asynchronous-replication` | Asynchronous replication | Confirming a write before any follower is known to have it. |
| `synchronous-replication` | Synchronous replication | Confirming a write only after one or more followers report that they have stored it. |

## Terms and ideas assumed
Write-ahead log, commit, recovery by replay (`storage-engines`); a copy can be stale (`caching`); rare slowness met often, round trips (`latency-throughput`); transaction (`transactions`); object storage and CDN only as parts of the picture (`stateless-servers`, `cdn`).

## Misconceptions
- "More database copies means the database can handle more of everything." Only reads.
- "Committed means safe." It means safe on the machines that had it when the answer was sent.
- "Synchronous means all copies always agree." It means a named number have the entry on disk. Readers of a follower may still see the old value.

## Check prompts
1. *N1 confirms Ana's purchase at once and dies 10 ms later. N2 takes over. What does Ana have?* A confirmation for a sale the database has never heard of. Entry 512 died with N1.
2. *Writes use 80% of the leader. You add five followers. How much write room have you gained?* None. Each follower also spends about 80% of itself repeating the same writes.

## Self-test questions
1. Why does a follower replay the leader's log instead of receiving writes from the application? *One machine fixes a single order. Two independent streams of writes can be ordered differently or fail separately, and the copies then differ silently.*
2. A site confirms writes before copying them and has 2 seconds of lag at 50 orders a second. What is at stake if the leader dies? *About 100 confirmed orders.*
3. Why can waiting for one follower make a system less available? *If that follower stops, writes stop too. Waiting for any one of several avoids this.*
4. Why is waiting for either of two followers faster than waiting for a particular one? *A slow moment has to hit both at once to be felt.*
5. When is it reasonable not to wait? *When losing the last moments of data is cheap, as with view counts, or when the only follower is so far away that every write would become slow.*
6. A follower's lag rises steadily all day. What does that say? *It replays more slowly than the leader writes, so it will not catch up until load falls or it gets more capacity.*
7. Why not use the reporting follower as the one to promote? *Long reports delay replay, so it is the copy most likely to be behind when it is needed.*

## Contested or unknown
- OpenAI's post does not say in general how replicas are treated when they fall behind. Do not infer it.
- Whether replaying costs as much as the original write depends on the database and workload. The figure's equal cost is a simplification.

## Optional depth
1. **How far has it got: received, stored, shown.** Three moments at which a follower can report, and which failure each one covers (PostgreSQL's `remote_write`, `on`, `remote_apply`).

## Hand-off
Balcony can now lose a machine without losing an order. Yet Ana refreshes the page and her ticket is gone, then back, depending on which copy answered. No copy is broken. So what should a reader be promised? Next: `consistency`, which opens on that refresh.

## Sources
- PostgreSQL documentation, Log-Shipping Standby Servers. PostgreSQL Global Development Group, current. https://www.postgresql.org/docs/current/warm-standby.html. Asynchronous default, "typically under one second", loss window, minimum wait of one round trip, commits that may never complete, waiting for any N.
- Scaling PostgreSQL to power 800 million ChatGPT users. OpenAI, Jan 2026. https://openai.com/index/scaling-postgresql/. One writer, nearly 50 replicas, lag near zero, single writer cannot scale writes, log streamed to every replica.
- etcd performance documentation (v3.5). https://etcd.io/docs/v3.5/op-guide/performance/. Round trips: several hundred microseconds in a data centre, around 50 ms in the US, up to 400 ms between continents.
- Designing Data-Intensive Applications, 2nd ed., replication chapter. Kleppmann and Riccomini, 2026. Background reading. **Not opened for this outline.**
- Pages were read through a summarizing reader. Recheck exact wording before quoting. All other numbers are arithmetic or illustrative.
