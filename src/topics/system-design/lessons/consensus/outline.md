# Outline: Agreeing when some machines are missing (`consensus`, 4.4)

**Central question:** How can a group make one decision when any member may vanish?

**The argument in one line:** two majorities of the same group always share a member, so if every decision needs a majority then no two decisions can contradict each other, and the price is a round trip per decision and silence from any side that lacks a majority.

Hard ideas (two only): (1) the overlap of majorities; (2) the side without a majority must refuse, which is all that CAP says.

Last checked: 2026-12-31.

## After this lesson the reader can explain
1. Why requiring a majority makes two leaders with the same number impossible, without anyone knowing who is alive.
2. How an old leader finds out it is old, and why it can no longer confirm anything.
3. Why groups have three or five members, and why four is no better than three.
4. What CAP says, when it applies, and why "pick two of three" misreads it.
5. What agreement costs, what to use it for, and what it does not protect against.

## Opening
Start with the smallest attempt and break it. One referee hands out leadership numbers: 7 to N1, 8 to N2. It works until the referee goes quiet. Add a second referee as a spare. Now the cable between the two is cut, each thinks the other is dead, and each hands out number 9. Two leaders, both with a valid number. Adding a spare brought back the fault that fencing was meant to remove.

Continues `failover`'s last question. State the requirement precisely: at most one holder of each number, even while members crash, freeze or lose contact, and without anyone being able to tell which of those has happened.

## Sequence

### 1. Any two majorities share a member
- **Point:** with five members and a rule that three must agree, two groups of three cannot be disjoint.
- **Reasoning:** 3 + 3 = 6 is more than 5, so someone is in both. If each member votes at most once for a given number, that shared member has voted for only one candidate, so the other lacks a majority. Nobody needed to know who was dead. The argument counts votes *received* and ignores silence. This is the whole idea; let it stand alone before any protocol.
- **Two referees fail** because 1 of 2 is no majority and 2 of 2 stops when either fails.
- **Figure 1** (overlap picker).

### 2. Numbers that retire old leaders
- **Point:** each election uses a new, higher number, and any member that hears a higher number drops the old one.
- **Walk through:** N1 leads five machines in term 7 and freezes. N3 hears nothing, moves to term 8, votes for itself and asks the rest. N2 and N4 agree. Three votes: N3 leads term 8. N1 wakes and sends its next entry with 7. N2 answers that it has seen 8. N1 steps down.
- **Closes the gap from 4.3:** N1 could still write on its own disk. But to *confirm* a write it needs three machines, and at least one of any three has seen term 8. So it can no longer tell a buyer yes.
- **False alarms are now harmless to correctness.** Replacing a live leader costs a short interruption and cannot create a second truth. In Raft's published test, five servers with 150 to 155 ms election timeouts had a median of 287 ms without a leader. The paper recommends 150 to 300 ms.
- **Figure 2** (signature). Check prompt 1 before it.

### 3. Agree on a log and you can agree on anything
- **Point:** the same rule applied to each entry of a list gives every member the same list in the same order.
- **Reasoning:** an entry counts once the current leader has it stored by a majority. Could a new leader lack it? Its voters are a majority, so at least one of them has the entry, and members refuse to vote for a candidate whose log is behind their own. So it survives every change of leader. Then anything that can be written as "apply these changes in order" is agreed: who leads, which configuration is current, or a whole database.
- **Link to 4.1:** this is replication by log again, with "wait for any two of four followers" and a safe way to change the leader. Name it consensus, and Raft and Paxos as the well-known methods. No message details.

### 4. The smaller side must stop
- **Point:** when the network splits 3 and 2, the three can go on and the two must refuse. That refusal is what buys safety.
- **Reasoning:** the two cannot tell whether the other three are dead or carrying on. If they accepted a sale of 14C, the three might sell it too. They can refuse, or answer from what they have and risk being wrong. There is no third choice.
- **CAP, corrected:** Consistency (behaving like one copy), Availability (every working machine answers), Partition (the network splits). "Pick two of three" suggests one could give up partitions. Networks break whether or not you choose it. The real statement: *while* the network is split, each operation either waits or risks being wrong. When it is whole, CAP asks nothing, and the daily trade is the one with delay from `consistency`.
- **How often?** Google (2017) reports that the network contributed less than 10% of Spanner's already rare outages. It chooses consistency during a split and still exceeded 99.999% availability in internal use. So the choice matters in principle and is met rarely by an operator with a very good private network. Say that others may see splits more often.
- **Choose per feature:** buying waits; the event page may answer from an old copy with a note.
- **Figure 3.**

### 5. What it costs, and what to spend it on
- **Point:** each decision needs a round trip to a majority, so distance sets the speed, and more members do not make it faster.
- **Sizes:** three survive one loss, five survive two. Four need three votes and still survive only one, so even sizes add cost and no safety. etcd's FAQ advises no more than seven.
- **Delay:** the leader waits for the *nearest* majority. One slow member is not felt (Raft: a minority of slow servers need not affect performance). Same area about 1 ms, across the US about 50 ms.
- **A round trip is not a limit on the number of writes.** Many entries travel together, so throughput can be high while each single decision still takes a round trip.
- **Use:** small, vital facts: who leads, who owns which shard, which configuration is current. Use a proven service or a database that contains one. Do not write your own. Do not send the activity stream through it.
- **Not needed when** a single machine and a constraint can decide (`concurrency`), or when a person can perform a rare failover.
- **Figure 4.**

### 6. Two limits: no leader, and a bad decision
- **Databases without a leader, one paragraph:** the overlap also works directly on data. Keep N = 3 copies, write to W = 2, read from R = 2; since 2 + 2 > 3, each read meets at least one copy with the latest finished write. Dynamo's paper gives (3, 2, 2) as the common setting. This alone does not settle two writes at the same moment: there is no order to appeal to, and such systems fall back on rules like last write wins (`failover`).
- **Agreement is not wisdom:** GitHub's tool in 2018 (4.3) reached agreement by Raft. The West Coast and a public-cloud site in the East formed a proper majority and promoted databases in the West. It behaved as configured. The result was a layout the applications could not work with, because each query now crossed the country. GitHub's remedy was to stop promotion across regions. The protocol guarantees *one* answer. Which answers are acceptable has to be decided by people beforehand.

### 7. What Balcony runs
- **Point:** Balcony's orders sit on three machines in three buildings, and two of the three must store each order before it is confirmed. The same two of three elect the leader.
- **Reasoning:** `replication` had already decided to wait for either follower. With N1's own copy that makes two of three, a majority, so the overlap argument applies: any two machines that elect a new leader include one that holds every confirmed order. One machine or one building can be lost. A lone N1, cut off from the others, cannot confirm a sale, and the other two carry on. If two are lost, sales stop until one returns. N4 and N5 belong to this lesson's figure only.
- **What it does not cover:** anything all three share. That is taken up in `redundancy`.
- Then the hand-off.

## Figures
1. **Try to find two that do not touch.** *Form: small geometric set picker.* Five machines in a ring. The reader taps three for group one (outlined) and three for group two (filled); shared machines light up. Stepper for group size 2 to 7 and for votes needed. *Computed.* When votes needed is not a majority, disjoint groups become possible and the readout says "two decisions possible". Notice: the shared member appears however you choose.
2. **SIGNATURE: try to make two leaders.** *Uses the shared MESSAGE STEPPER with five machine lanes.* Specification:
   - **Lanes:** horizontal, time running right: Ana, N1, N2, N3, N4, N5, Ben. The lanes are the main view on every screen size; there is no ring. Because the lanes are stacked in order, the cut 2/3 is a shaded band between N2 and N3, and messages stop at it.
   - **Each machine's lane shows:** current term, role (leader, candidate, follower) as the lane's fill, whom it voted for in that term, and the last three log entries. An entry is solid once it is committed under the full rule (stored by a majority under the current leader's term, or before such an entry) and hollow until then. A solid entry never disappears.
   - **Starting state:** N1 leads term 7. All logs end at 512 (solid).
   - **Time:** the view jumps from one event to the next. The regular "still here" messages from a leader are not drawn; only their absence is, as a gap that ends in "nothing heard, starts an election". Events that are drawn: a request, an entry sent, stored or refused, a vote asked for, given or refused, a change of term or role, a confirmation.
   - **Main action:** *Cut {N1, N2} from {N3, N4, N5}*, and *mend*. **Second action:** *pause N1*, and *resume*. "Ana buys 14C" goes to the leader on her side of the cut, "Ben buys 14C" to the leader on his; without a cut both reach the current leader. **Under "more":** crash two, crash three, one slow machine, duplicate a message (harmless).
   - **Parameters:** message delay 10 ms (slow machine 200 ms); election timeout random per machine between 150 and 300 ms; seeded, so a run can be repeated.
   - **Readouts:** leaders at this moment, with terms; "Can confirm a purchase: yes/no" for each; count of confirmed sales of 14C (never above 1); time without a leader able to confirm.
   - **Expected:** *Cut 2/3:* N1 still calls itself leader of 7, and its entry for Ana stays hollow. N3, N4 or N5 wins 8 and sells to Ben. On mending, N1 sees 8, steps down, and its hollow entry is removed. *Pause N1:* new leader in 8; N1 steps down on waking. *Crash two:* continues, after an election if N1 was one of them. *Crash three:* nobody can confirm.
   - **What the shared component must support for this figure:** seven lanes of which five are machines; a cut between two groups of lanes; pause and resume of one lane; state shown inside a lane (term, vote, entries); events worked out by a separate set of election and log rules from a seed, which the stepper then plays. Timers are never animated. The builder should confirm this list before the lesson is written.
   - **Notice:** you can get two machines that *believe* they lead. You cannot get two that can confirm.
   - **Simplification to print:** membership is fixed; vote and log rules as in Raft, details omitted. *Simulated in the browser.*
3. **During the split: answer or refuse?** *Form: divided venue page.* One Balcony page drawn twice, for a visitor on the three-side and on the two-side. It takes the promises from `consistency` as given and asks only what happens to them now. For each feature (seat map, buy, my tickets, event text, viewer count) on the two-side, choose *answer from what we have* or *refuse*. The page renders the result: possible harm ("14C sold twice", "text 40 s old", nothing) or the refusal message. A switch mends the network, and all choices vanish. *Illustrative.* Notice: with the network whole there is nothing to choose.
4. **Speed against surviving the loss of a place.** *Form: map-like placement with a race of replies.* Place 3, 5 or 7 members in separate buildings of the leader's area (1 ms), across the US (50 ms) and on another continent (400 ms, the upper figure on the etcd page). Shows replies arriving, the moment the majority is reached, and two answers: does it survive the loss of one building, and of the whole area? *Round trips sourced except 1 ms, which is illustrative; results computed.* Presets: *Balcony*, three members in three nearby buildings: 1 ms per decision, survives a building, and losing the area stops everything. *Five, three of them nearby:* the same speed and the same weakness to losing the area. *Two nearby, two across the US, one abroad:* 50 ms, and it survives the area. Notice: speed and surviving the loss of a place pull against each other.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `quorum` | Quorum | The number of members that must take part for a decision to count, usually a majority. |
| `consensus` | Consensus | Getting a group of machines to settle on one decision that stands, though some may be slow or missing. |
| `leadership-term` | Term | A rising number for each period of leadership. A machine that sees a higher one abandons the lower. |
| `agreed-log` | Agreed log | A list of entries that a majority has stored in the same order under one leader at a time, so every member can reach the same state. |
| `cap` | CAP | The observation that while a network is split, a system must either refuse some requests or risk giving answers that disagree. |

## Terms and ideas assumed
Fencing number, lease, network split, two leaders, last write wins (`failover`); behaving like one copy (`consistency`); log replay, waiting for followers (`replication`); constraint (`concurrency`); round trips (`latency-throughput`).

## Misconceptions
- "CAP means pick two of three." It is a choice forced only during a split, made per operation.
- "More members make it faster or safer without limit." More members mean more replies to wait for, and an even count adds nothing.
- "With consensus, failover cannot go wrong." It cannot produce two leaders that both confirm. It can choose a bad one, as GitHub found.

## Check prompts
1. *Five machines split into two and three. The old leader is among the two. Can it still sell 14C?* It can accept the request, and it can never confirm it: it reaches only two of the three votes it needs.
2. *You go from three members to four. What have you gained?* Nothing in safety. A majority of four is three, so you still survive only one loss, and every decision waits for one more reply.

## Self-test questions
1. Why does a majority work where "all" and "any one" do not? *All stops with the first failure. Any one allows two separate decisions. A majority tolerates failures and still overlaps with every other majority.*
2. How does a leader that was paused learn that it was replaced? *It must hear from a majority to confirm anything, and at least one of them knows the higher term.*
3. Why does an entry stored by a majority survive the loss of the leader? *Any new leader needs votes from a majority, which includes someone holding the entry, and that member rejects a candidate whose log is behind.*
4. A colleague says "we chose C and A". What is wrong? *Networks split whether or not you plan for it, so the real question is what each operation does then.*
5. Why not send every page view through a consensus group? *Each entry costs a round trip and storage on a majority, and losing a few views harms nobody.*
6. Reading 2 of 3 copies and writing 2 of 3 always overlap. What problem is left? *Two simultaneous writes have no agreed order, so some rule must still choose between them.*
7. What did agreement fail to protect GitHub from in 2018? *From a valid decision that was unsuitable: leaders placed too far from the applications.*

## Contested or unknown
- How often networks split varies by operator, and public data is thin. The Spanner figure is one company's statement about its own private network.
- Whether to run several members across regions is a judgement about cost and delay, taken up in `redundancy`.

## Optional depth
1. **Reads need care too.** A leader that has been replaced may still answer a read from its old copy. To behave like one copy it must first confirm with a majority that it still leads, or rely on a lease and bounded clock error.
2. **An old entry on a majority may still go.** In Raft, an entry left over from an earlier term does not count merely because a majority now holds it: a later leader could still overwrite it. It becomes safe when the current leader has committed an entry of its own term after it, which is why a new leader's first act is often to commit an empty entry.

## Hand-off
Leadership is now safe, and every write still goes through one leader. Balcony's orders, 60 row writes a second, hardly touch it. The new stream of seat-map activity is about 17,000 records a second on average, and nothing in the last four lessons makes room for it, since copies add no write capacity. Next: `sharding`.

## Sources
- In Search of an Understandable Consensus Algorithm (extended version). Ongaro and Ousterhout, 2014. https://raft.github.io/raft.pdf (site: https://raft.github.io/). Read in full text. Five servers tolerate two failures; one leader per term; stale leaders step down; vote refused if the candidate's log is behind; 150 to 300 ms; 287 ms median with 5 ms of randomness; slow minority; superseded leader may return stale reads.
- etcd FAQ (v3.5). https://etcd.io/docs/v3.5/faq/. Odd sizes, failure table, no more than seven, cost of crossing data centres.
- etcd performance (v3.5 docs). https://etcd.io/docs/v3.5/op-guide/performance/. Round trips by distance; entries sent together in batches.
- Inside Cloud Spanner and the CAP Theorem. Brewer, Google, 2017. https://cloud.google.com/blog/products/databases/inside-cloud-spanner-and-the-cap-theorem. Technically CP; more than five nines; network under 10% of outages. The page as read did not state the year; confirm it.
- GitHub 2018, as in `failover`. Raft-based tool, which sites formed the quorum, "behaved as configured", unsuitable layouts, no promotion across regions afterwards.
- Dynamo, 2007, as in `failover`. R + W > N and the (3, 2, 2) setting.
- Leader election in distributed systems, AWS (address in `failover`). Background.
