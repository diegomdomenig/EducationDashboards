# Outline: Slow or dead? Losing the leader (`failover`, 4.3)

**Central question:** Why can no machine know for certain that another has failed?

**The argument in one line:** silence looks the same whether a machine is dead, slow or cut off, so any automatic replacement will sometimes replace a leader that is still working, and the design has to stay safe when that happens instead of trying to guess better.

Hard ideas (two only): (1) the ambiguity of silence; (2) fencing: let the receiver refuse an outdated leader, because the leader itself cannot know.

Last checked: 2026-12-31.

## After this lesson the reader can explain
1. Why a missing reply means "unknown", and why no choice of waiting time removes the doubt.
2. The trade between replacing a live leader too eagerly and leaving users waiting for a dead one.
3. How two leaders come to exist, and what it costs to join their histories again.
4. Why "keep the newest version" silently discards data and depends on clocks that disagree.
5. How a rising number, checked by whoever receives the write, stops a leader that does not know it was replaced.

## Opening
03:12. N2 has heard nothing from N1 for ten seconds. Write down what N2 knows: the time of the last message. Then list what could be true: N1 has lost power; N1 is frozen while its memory is cleaned up and will continue in two seconds; N1 is healthy and serving customers, and only the cable between them is cut. In the first case N2 should take over now. In the third, taking over creates the disaster. The evidence is identical.

Picks up `consistency`: the strongest promise was "ask the leader", which assumes everyone agrees who that is.

## Sequence

### 1. Silence has three explanations
- **Point:** a timeout is a decision to stop waiting. It is not information about the other side.
- **Reasoning:** a machine learns about another only through messages. A lost request, a lost reply, a slow machine and a dead one all produce the same observation. Refer in one sentence to the lost reply in `request-path`: the seat may have been sold though no answer came. Asking again does not help if the question is lost too. Asking a third machine improves the guess and does not settle it, since the third machine has its own cables.
- **Correct the wrong idea directly:** "it timed out, so it failed" is an assumption. A timed-out write may have happened. This matters again for payments (`idempotency`).
- **Real pauses are long:** Kleppmann cites a GitHub incident in which packets were delayed in the network for about 90 seconds. Programs also freeze for clean-up of memory.
- **Figure 1** (the dial) belongs at the end of section 2.

### 2. Every waiting time is wrong for some case
- **Point:** a short limit replaces healthy leaders; a long limit leaves everyone waiting for a dead one.
- **Worked numbers (illustrative model):** silences longer than *t* seconds happen 100/*t* times a month. A limit of 1 s means about 100 false replacements a month and 1 s of waiting when the leader is really dead. 10 s: about 10 and 10 s. 60 s: fewer than 2 and a full minute down. No setting gives zero of both.
- **Consequence:** false alarms can be made rare, never impossible. So the useful question is what happens after a false alarm.
- **Figure 1.**

### 3. Promotion, and the orders left behind
- **Point:** replacing the leader takes three steps (decide, promote, redirect), and each can strand writes.
- **Reasoning:** choose the follower with the longest log, let it accept writes, and send clients to it. From `replication`: entries that never reached it are missing. If the old leader comes back it holds entries nobody else has. They cannot simply be replayed, because the new leader has sold other things since, perhaps the same seats.
- **Name:** failover. Say that many teams let a person make this decision when the data matters more than a few minutes, and that this is a legitimate design.

### 4. Forty-three seconds at GitHub
- **Point:** a false alarm of this kind, at a large company, cost a day.
- **Told in a few sentences:** define region here (a group of data centres in one area). On 21 October 2018, maintenance cut the link between GitHub's network hub and its main data centre on the US East Coast. It was back in 43 seconds. In that time an automatic tool had promoted databases on the West Coast. The East held several seconds of writes that never reached the West; the West then accepted writes for nearly 40 minutes. On one of the busiest clusters, 954 writes were in the uncopied window. Neither side contained the other, so neither could be dropped. GitHub put the integrity of the data ahead of a faster recovery: 24 hours and 11 minutes of degraded service.
- **What to take from it:** nothing was destroyed by the network. The damage came from two places each believing it held the truth. Name: two leaders at once, or split brain. (Question B's claim here: after a bad failover there can be two truths.)
- **What would have happened to a leader that waits?** Balcony confirms an order only after one of two followers has stored it (`replication`). In the figure both followers are on the far side, so the old leader stops confirming at second 0, and whatever it writes alone was never promised to anyone. No second truth appears; its own customers wait instead. This works because two of the three machines must hold each order. Why two of three is the right number is the subject of `consensus`.
- Leave for `consensus`: that the tool itself used an agreement protocol.
- Source: https://blog.github.com/news-insights/company-news/oct21-post-incident-analysis/
- **Figure 2** (signature). Check prompt 1 before it.

### 5. Joining two histories
- **Point:** once both sides have changed the same thing, no rule recovers what both people meant.
- **Reasoning, one block:** an organizer changed the door time on one side; a colleague changed it on the other. The common rule is "last write wins": keep the one with the later timestamp. It always yields an answer, tells nobody, and throws one edit away. It also trusts clocks. If the first machine's clock runs 3 seconds fast, an edit made at 10:00:05 is stamped :08 and beats one truly made at :07. The older edit wins.
- **Evidence it is common:** Cassandra documents last write wins and tells operators to keep clocks synchronized. Amazon's Dynamo paper describes applications that merge shopping carts instead, with the known flaw that deleted items can come back.
- **Alternatives in one sentence each:** merge by meaning, keep both and ask a person (returns in `design-file-storage`), or prevent the second history from existing.
- For 14C there is no merge: two people hold the seat. Prevention is the only good answer. That motivates section 6.
- **Figure 3.**

### 6. Let the receiver say no
- **Point:** an old leader cannot be relied on to stop itself, so whatever receives its writes must be able to refuse them.
- **The arrangement, stated first:** take a leader whose data sits on a shared storage service that several database machines can reach. That service keeps raw blocks. It knows nothing about seats, so the uniqueness constraint from `concurrency` cannot help there: the leader enforces the constraint, and N1 checked it before it slept.
- **Reasoning:** first the plausible repair. Give the leader permission that expires (a lease) and let it check before each write. N1 checks: valid, and 14C is free. N1 freezes for 20 seconds. Its permission runs out, N2 becomes leader and sells 14C to Ben. N1 wakes on the very next instruction and writes Ana's sale over it. The check was correct and is now old: check-then-act again, across machines. No amount of checking on N1 closes the gap.
- **Fix:** each leadership carries a number that only rises. N1 led with **7**, N2 leads with **8**. Every write carries the number. The storage remembers the highest it has seen and refuses anything lower. N1's late write arrives with 7, storage has seen 8, refused. Name: fencing.
- **What it requires:** the receiver takes part. A storage service that ignores the number gives no protection (Kleppmann).
- **The same thing in Balcony's arrangement:** each machine has its own disk, so the receivers are the followers. N1 wakes, writes Ana's sale to its own disk and sends the entry with number 7. N2 and N3 have seen 8 and refuse it. N1 can still write to *its own* disk, so refusing is not enough by itself: N1 must also wait for a follower before telling Ana yes. Since both refuse, it never can.
- **Second case, two sentences:** in October 2025 a delayed AWS worker applied an old DNS plan over a newer one, because the check that its plan was newer had been made at the start and had gone stale. That is the fault fencing is meant to stop. (`retry-storms` tells the rest.) https://aws.amazon.com/message/101925/
- **Figure 4** (shared stepper).

### 7. Who hands out the numbers?
- Hand-off paragraph only.

## Figures
1. **The waiting-time dial.** *Form: one curve with a movable vertical line and a strip of one month beneath.* Slider: timeout from 1 to 120 s (log). Curve: silences longer than *t* per month, 100/*t*. Strip: a simulated month with false replacements marked, plus one real death showing the length of its outage. *Illustrative model, computed.* Notice: moving the line trades one kind of harm for the other; no position has neither.
2. **SIGNATURE: a 43-second break.** *Form: two parallel log rails joined by a link that breaks (custom).* Specification:
   - **Drawing:** time runs left to right from −10 s to 120 s. Top rail: East, N1, leader at the start. Bottom rail: West, N2 and N3 as followers. (For this figure only, as at GitHub: Balcony's own N2 and N3 stand in nearby buildings.) Between them, thin strands carry entries down. From 0 to 43 s the strands are cut and the gap is shaded. Entries are the cells of the log strip used since `storage-engines`, drawn small: shared ones in neutral grey, East-only in one series colour, West-only in another, and entries that were never confirmed as hollow outlines. After a promotion the two rails visibly diverge like a fork.
   - **Main control:** failover timeout, 5 to 90 s, default 10.
   - **Second control:** what really happened: *the link broke for 43 s* / *N1 died at 0*.
   - **Third control:** copying: *not waited for* (default, printed on the figure) / *wait for one follower*.
   - **Model:** 2 writes/s arrive from customers near each side. Customers near East always reach N1 while it lives. Customers near West need a leader they can reach. A promoted N2 has N3 beside it as a follower.
   - **Readouts at 43 s:** confirmed entries only East has, confirmed entries only West has, seconds during which each side's customers could not buy.
   - **Expected (link broke, not waited for):** timeout 10 s: East-only 86, West-only 66, West customers blocked 10 s. Timeout 60 s: no promotion, no fork, West customers blocked 43 s.
   - **Expected (link broke, wait for one follower):** timeout 10 s: East-only 0, West-only 66, East customers blocked 43 s, West customers 10 s. East's unconfirmed entries are hollow and can be dropped. Timeout 60 s: nobody can buy for 43 s, no fork.
   - **Expected (N1 died), either rule:** timeout 10 s: everybody blocked 10 s, no fork. Timeout 60 s: blocked 60 s. The rule changes one thing: entries sent just before the death may be missing if copying was not waited for (`replication`).
   - **After the link returns, if both sides hold confirmed entries the other lacks:** choose *keep East*, *keep West*, *stop and reconcile by hand*. Each shows how many confirmed purchases are thrown away, or that purchases stay paused while people work.
   - **Notice:** the timeout that is right for one cause is harmful for the other, and you must set it before knowing the cause. Waiting for a follower removes the fork at every timeout, and the price moves to customers who cannot buy.
   - *Label:* a simplification of the GitHub case. The 43 seconds are real; rates and counts are illustrative. In reality the cut lay between GitHub's East Coast network hub and its main East Coast data centre, not between the coasts. Link the report.
3. **The older edit wins.** *Form: two clock faces over a timeline.* Edits at true times 10:00:05 (N1) and 10:00:07 (N2). Slider: N1's clock error, −5 to +5 s, default +3. Shows both stamps, the winner, and the discarded text greyed with "nobody is told". *Illustrative, computed.* Notice: above +2 s the older edit wins.
4. **A leader that slept.** *Uses the shared MESSAGE STEPPER.* Specification:
   - **Lanes:** horizontal, time running right: N1 (leader, number 7), Referee (grants leadership; drawn as a plain box labelled "for now, assume this exists"), N2, Shared storage (label: "keeps blocks, knows nothing about seats").
   - **Starting state:** N1 holds leadership 7 with a 10 s lease; Storage has highest number seen = 7; seat 14C free.
   - **Steps:** (a) N1 checks its lease (valid, 2 s left) and the seat (free). (b) N1 pauses for 20 s (crash control used as *pause and resume*). (c) Lease expires. (d) Referee grants 8 to N2. (e) N2 → Storage "sell 14C to Ben, 8": accepted, highest = 8. (f) N1 resumes, → Storage "sell 14C to Ana, 7".
   - **Parameters:** pause length 0 to 30 s, default 20; lease 10 s.
   - **Controls:** fencing on/off (main control); step, play, reset; delay on N1's write, so that the same result is seen with a slow network in place of a pause. Drop and duplicate hidden.
   - **Readouts:** Storage's highest number, the owner of 14C, what Ana and Ben were told.
   - **Expected:** off: Ana's sale overwrites Ben's, and both were told yes. On: "7 is lower than 8, refused"; Ana is told no.
   - **Notice:** N1 did nothing wrong at any step it could see. The decision is made where the write lands.
   - *Illustrative.*

## Terms introduced here
| key | term | definition |
|---|---|---|
| `timeout` | Timeout | The moment a waiter gives up. It says nothing about whether the work happened. |
| `failover` | Failover | Replacing a leader that seems to have failed by promoting a follower. |
| `region` | Region | A group of data centres in one geographic area. |
| `network-split` | Network split | A break in the network that leaves machines running but unable to reach each other. Also called a partition. |
| `split-brain` | Two leaders (split brain) | Two machines accepting writes at once, each believing that it leads. |
| `last-write-wins` | Last write wins | Settling a conflict by keeping the version with the latest timestamp and discarding the other. |
| `lease` | Lease | Permission that expires by itself unless it is renewed. |
| `fencing` | Fencing | Giving each leadership a rising number and having the receiver of writes refuse lower ones. |

`request-path` does not list `timeout` among its terms, so it is defined here and `timeouts` reuses it. Use "network split" in prose throughout, because "partition" means a piece of data from `hot-spots` onward.

## Terms and ideas assumed
Leader, follower, log position, asynchronous copying, uncopied writes (`replication`); behaving like one copy (`consistency`); check then act (`concurrency`); the lost reply (`request-path`).

## Misconceptions
- "A timeout means it failed." It means unknown.
- "Better monitoring would tell slow from dead." More observers lower the error rate and never bring it to zero.
- "The old leader will notice." It may be paused between noticing and writing.

## Check prompts
1. *The link between two sites breaks for 43 seconds and the replacement tool waits 10. How many leaders are there at second 20?* Two. The old one never failed and has not been told.
2. *N1 checks its lease before every write. Is that enough?* No. It can be paused after the check and before the write.

## Self-test questions
1. Why can a machine not find out that another is dead by sending more messages? *Every unanswered message has the same three explanations as the first.*
2. When is a long timeout the better choice? *When a false replacement is expensive, for instance if writes can be stranded, and short outages are tolerable.*
3. Why could GitHub not drop one side's writes after 43 seconds? *Each side had confirmed writes the other lacked, so either choice would lose users' data.*
4. What two things are wrong with last write wins? *It discards a real change without telling anyone, and "last" is judged by clocks that may disagree.*
5. Why must the receiver check the leadership number? *The sender may be paused or cut off and cannot know that its number is out of date.*
6. A design uses a lock service that hands out leases but its storage accepts any write. What can still go wrong? *A holder that paused past its lease can still write, over the new holder's work.*
7. Why might a team keep a person in the loop for failover? *A person can check whether the old leader is really stopped, trading minutes of downtime for a lower risk of two histories.*

## Contested or unknown
- How far to automate failover is a matter of judgement. Automatic is faster; manual avoids some false alarms and is slow at night.
- Kleppmann's article is one side of a debate about a particular Redis locking algorithm, whose author replied. The part used here, that a paused holder defeats a lease alone, does not depend on that debate.
- GitHub's report does not give the timeout its tool used. Do not state one.

## Optional depth
1. **Why not trust clocks more?** Machine clocks drift and are corrected in jumps. Measuring a duration on one machine is far safer than comparing times across two, which is why leases use elapsed time.

## Hand-off
Fencing works if there is one source of rising numbers that everyone accepts and that never gives the same number to two machines. A single referee would do, until the referee goes silent, and then we are back at 03:12. How can several machines, any of which may vanish, act as one referee? Next: `consensus`.

## Sources
- October 21 post-incident analysis. GitHub, 2018. https://blog.github.com/news-insights/company-news/oct21-post-incident-analysis/. 43 seconds; 24 h 11 min; several seconds of writes in the East not copied; nearly 40 minutes of writes in the West; 954 writes on one of the busiest clusters; integrity ahead of usability and recovery time.
- How to do distributed locking. Kleppmann, 2016. https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html. Paused lease holder, fencing token (its example uses 33 and 34), storage must check, 90-second packet delay, clocks that jump.
- Summary of the DynamoDB service disruption in us-east-1. AWS, 2025. https://aws.amazon.com/message/101925/. Stale check and older plan overwriting a newer one.
- Leader election in distributed systems. Brooker, AWS Builders' Library. Now redirects to https://builder.aws.com/content/3Ev0vH0hfkcUizISUWYTvHibtcp/leader-election-in-distributed-systems. Leases rest on local elapsed time; pauses between checking and acting. It does not use the word fencing.
- Dynamo: Amazon's Highly Available Key-value Store. DeCandia et al., 2007. https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf. Last write wins against merging by the application; deleted items can resurface.
- Cassandra documentation, Dynamo architecture. https://cassandra.apache.org/doc/latest/cassandra/architecture/dynamo.html. Last write wins and the need for synchronized clocks.
