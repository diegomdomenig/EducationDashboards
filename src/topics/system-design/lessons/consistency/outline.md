# Outline: Consistency: how stale may an answer be? (`consistency`, 4.2)

**Central question:** How out of date may an answer be before it is wrong?

**The argument in one line:** staleness cannot be judged from one answer, only from what someone already knew when they got it, so useful promises rule out particular surprises, each stronger promise costs more waiting, and every feature should buy the cheapest one it can live with.

Hard ideas (two only): (1) a consistency promise is a rule about which *histories* of answers are allowed; (2) stronger promises cost delay even when nothing has failed.

Last checked: 2026-12-31.

## After this lesson the reader can explain
1. Three different surprises that late copies cause, and the promise that rules out each.
2. Why "eventually consistent" says almost nothing about what a user will see in the next second.
3. How a system can let people see their own writes without sending every read to the leader.
4. Why behaving like a single copy costs delay on an ordinary day.
5. How to choose a promise for each operation, and why a stale seat map does not cause a double sale.

## Opening
Begin inside the refresh. 300 ms after buying 14C, Ana looks at "My tickets": none. At 400 ms she reloads: there it is. At 600 ms, once more: gone. She rings Ben, who opens the seat map at 700 ms and sees 14C for sale. Four reads, two followers, no fault anywhere. Every one of those answers was true at some moment.

This continues `replication` exactly: entry 512, N2 at 80 ms, N3 at 900 ms. For this example N1 confirms without waiting for a copy, which keeps the timeline short. Balcony's own rule, waiting until one follower has *stored* the entry, would change nothing here: N3 would still show the old state. "Up to a second late" describes the machines. It does not say which of these four answers is acceptable. The two bad ones Ana got feel like bugs, Ben's perhaps not.

## Sequence

### 1. Every answer was true once
- **Point:** a follower's answer is a correct answer to an earlier question. Whether that matters depends on what the reader already knows.
- **Reasoning:** put the four reads on one timeline. 300 ms at N3 (behind), 400 ms at N2 (has it), 600 ms at N3 (still behind), 700 ms at N3 by Ben. A stranger who opened the site at 600 ms would have seen nothing odd. The trouble comes from a person holding two answers that do not fit together. So a promise has to be about sequences of answers and who received them.
- **Say once, clearly:** this is a different subject from isolation (`concurrency`). Isolation is about transactions overlapping, even on one machine. Consistency here is about copies disagreeing, even with one user. The word is also the C in ACID, with a third meaning; one clause.
- **Figure 1** (signature) in its free mode, no promise chosen.

### 2. Two promises to one person
- **Point:** two weak, cheap promises remove most of what feels broken.
- **Your own writes:** after you change something, your later reads include it. Forbids the 300 ms read. Says nothing about other people.
- **Never backwards:** once you have seen a state, you never see an earlier one. Forbids the 600 ms read. It would allow the 300 ms read, since she had not yet *read* the ticket. That independence is worth stating: neither implies the other.
- **How it is done:** the reply to the purchase carries a position, 512. Her next read carries it along, and a follower answers only if it has reached 512; otherwise it waits, passes the read to another copy, or sends it to the leader. For "never backwards", carry the highest position seen. Simpler versions: send a person's reads to the leader for a few seconds after they write; keep one person on one follower (which breaks when that follower is replaced).
- **Failure of the simple version:** the position lives in one browser. Buy on the laptop, look on the phone, and the promise is gone unless the position is kept with the account.
- Sources: Jepsen on read-your-writes and monotonic reads; Vogels 2008.
- **Figure 2** (the position travels with the reader).

### 3. Behaving like one copy
- **Point:** Ben's read at 700 ms breaks neither promise, since he wrote nothing and had seen nothing. Only a promise about everyone forbids it.
- **The promise:** all operations behave as if they were done one at a time on a single copy, in an order that respects real time: if one ends before another begins, it comes first. "Real time" means the clock on the wall. A phone call between two people is outside the system, and the system still has to respect it. Name: linearizable. State its scope: one item at a time (Jepsen). It does not make several writes into one transaction.
- **Two consequences, both needed:** (a) once a write is finished, every later read by anyone sees it. (b) While a write is still in progress a read may return the old or the new value, but once anyone has been given the new one, no later read by anyone may return the old. The second is "never backwards" again, for everybody at once and not for one person.
- **How it is done:** ask the leader. It applies operations one at a time, so its answers already come in one order. A follower can also serve such a read if it first asks the leader for its latest position and waits until it has replayed that far; the question still costs a trip. The other direction, making the writer wait for all copies, needs more care than it seems. If each copy shows the new value as soon as it arrives, Ana can read it on N2 before the write is confirmed and Ben can then read the old value on N3, which breaks (b). The copies must also hold back the new value until all of them have it. Either way somebody waits, the reader or the writer.
- **A gap left open deliberately:** reading from the leader is enough only if the machine you ask still *is* the leader. One sentence; it is the hand-off.
- **Cause before effect, one paragraph:** an organizer posts "Doors now 19:00", then replies to a question with "see the update above". A reader who gets the reply without the update is confused. A promise in between orders things that depend on each other and leaves unrelated things alone.
- Return to **Figure 1**, now choosing promises. Check prompt 1 before it.

### 4. "Eventually" leaves out the interesting part
- **Point:** eventual consistency promises only that copies agree once writes stop, given enough time.
- **Reasoning:** it gives no bound on how long, no protection against going backwards, and on a busy item writes never stop. It is a true statement about the machines and a poor description for a designer. In practice the time is often short; the useful questions are how late it gets on the worst day and what a person sees meanwhile.
- **So write down:** a number for tolerated staleness and the promises needed on top. "The seat map may be 5 seconds old and never goes backwards" can be tested. "Eventually consistent" cannot. The 5 seconds cover every copy on the way: the edge copy (2 seconds, from `cdn`), the cache and the follower's lag. It is Balcony's chosen setting, inside the one minute that `requirements` allows at most.

### 5. The price is paid every day
- **Point:** stronger promises cost delay with every machine healthy.
- **Reasoning:** to behave like one copy, somebody must hear from somewhere else before answering. With a follower next to the reader (1 ms) and the leader across the country (50 ms round trip, etcd page), a leader read costs 50 times a local one. Abadi (2012) made this point against the habit of explaining all weak consistency by network failures: even in normal operation a replicated system trades delay against consistency. What happens when the network splits comes in `consensus`.
- **Price tag:** DynamoDB offers both kinds per read, and an eventually consistent read costs half as much as a strongly consistent one. The weaker is the default.
- **Figure 3.**

### 6. Choose for each operation
- **Point:** a system does not have "a" consistency level. Each operation gets the weakest promise it can live with.
- **Balcony, worked through:**

| Operation | Promise | Why |
|---|---|---|
| Deciding who gets 14C | One copy | The invariant. Decided on the leader by the constraint from 2.5 |
| "My tickets" after buying | Your own writes | A missing ticket causes a second purchase or a support call |
| Seat map while browsing | Never backwards, at most 5 seconds old | Seats that flicker look broken; being late is harmless, since the purchase checks again |
| Organizer edits an event page | Your own writes | Otherwise they edit twice |
| Number of people viewing | Eventual | Nobody can notice |

- **The central example:** a stale map shows 14C free. Ben clicks. The purchase runs on the leader, which refuses. The stale read cost a moment of disappointment and no double sale. Rule: *show from any copy, decide on the leader.* The error would be to let the stale read make the decision, which is the check-then-act fault from `concurrency` with a longer gap.
- **When not to bother:** if one leader handles the reads comfortably, read from it and skip this whole lesson. Rough condition: no followers used for reading, no problem.
- **Figure 4.**

## Figures
1. **SIGNATURE: which histories are allowed?** *Uses the shared MESSAGE STEPPER.* Specification:
   - **Lanes:** horizontal, time running right: Ana, Ben, N1 (leader), N2, N3. Machines as in 4.1, with the same lane fill: grey "free" until 512 lands, then coloured "sold". Reads are pins, and the story is which pins fall on the wrong side of the ragged frontier. Where 4.1 stressed the lane cut off by a crash, no machine fails here.
   - **Printed on the figure:** "Copying is not waited for in this example."
   - **Starting state:** logs end at 511. Ana buys 14C at t = 0; N1 appends 512 and confirms at once. N2 shows it at 80 ms, N3 at 900 ms.
   - **Reads, preset and draggable in time and to another machine:** R1 Ana, 300 ms, N3. R2 Ana, 400 ms, N2. R3 Ana, 600 ms, N3. R4 Ben, 700 ms, N3, preceded by a dashed line "phone call" from Ana at 650 ms.
   - **Main control (segmented):** No promise / Your own writes / Never backwards / One copy. "Your own writes" and "Never backwards" can be on together.
   - **How a promise is enforced in the model (selector under the figure):** *wait at that copy* or *ask the leader* (50 ms round trip). Under a personal promise the follower compares its position with the one the reader carries. Under *One copy* the reader may carry nothing, as Ben does, so the follower first asks the leader for its latest position (50 ms, drawn as a small extra message) and then waits until it has replayed that far. The pin slides right to the moment at which it can be answered.
   - **Stepper controls shown:** delay per follower, crash of N2 or N3. Drop and duplicate hidden.
   - **Readouts per read:** the answer ("sold to you", "no tickets", "free"), a mark if the chosen promise forbids it, and the added delay needed to give an allowed answer.
   - **Expected results:** No promise: R1, R3, R4 all return the old state. Your own writes: R1 waits 600 ms and R3 waits 300 ms (or 50 ms each at the leader); R4 unchanged. Never backwards alone: R1 still stale, R3 waits 300 ms. One copy, waiting at the copy: R1 600 ms, R3 300 ms, R4 200 ms, each with the 50 ms question inside the wait, and all correct. R2 now pays 50 ms too, although its answer was already right: N2 could not know that. One copy, asking the leader: 50 ms each.
   - **Notice:** each promise removes a different read. Only the strongest helps Ben, and it charges every reader.
   - *Illustrative timings; verdicts computed from the definitions.*
2. **The position travels with the reader.** *Form: three vertical gauges.* N1, N2, N3 as gauges of replayed position; Ana's ticket stub reads "512". Drag N3's gauge from 505 to 515 and watch the read be accepted, held or passed on. A toggle moves the stub from "this browser" to "this account" while a second device asks. *Illustrative.* Notice: the check is one comparison of two numbers.
3. **The daily price.** *Form: map-like distance strip with bars.* This is the section's one figure about who pays for distance. Reader next to a follower, leader at a chosen distance (same building, across the US, another continent). For each promise, the typical delay of a read and of a write. Toggle who pays: *readers go to the leader* or *writers wait for all copies* (label on the figure: "and copies hold back the new value until all have it"). *Round trips from the etcd page; the sums are computed; no failure is simulated and the title says so.* Notice: the cost does not go away, it changes hands.
4. **Show from any copy, decide on the leader.** *Form: one purchase path over a small hall, simulated.* Specification:
   - **Drawing:** the hall as the leader knows it and, beside it, the same hall as buyers see it on the map. Buyers pick a seat that looks free on the map and press Buy.
   - **Model:** 200 seats; 20 buyers a second for 15 seconds, each choosing at random among the seats that look free; the map shows the hall as it was some seconds ago. Seeded.
   - **Controls:** age of the map, 0 to 10 s (default 5); switch for where the decision is made, *on the leader* (default) or *from the map*.
   - **Readouts:** seats sold once, buyers refused after choosing, seats sold twice.
   - **Expected:** on the leader: none sold twice at any age, and refusals rise with the age. From the map: nobody is refused while a seat looks free, and seats sold twice rise with the age.
   - *Illustrative, computed in the browser.* Notice: the age of the map decides how many people are disappointed. Where the decision is made decides whether anyone is cheated.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `consistency` | Consistency (of copies) | Which out-of-date or mismatched answers a system with several copies is allowed to give. |
| `read-your-writes` | Read your own writes | The promise that after you change something, your later reads include that change. |
| `monotonic-reads` | Monotonic reads | The promise that once you have seen a state, you are never shown an earlier one. |
| `linearizability` | Linearizable | Behaving as if all operations were done one at a time on a single copy, in an order that respects real time. Once anyone has seen a new value, nobody later sees the old one. |
| `eventual-consistency` | Eventual consistency | The promise that all copies will agree if writes stop, with no limit on how long that takes. |
| `causal-consistency` | Causal consistency | The promise that nobody sees an effect before the thing it depends on. |

## Terms and ideas assumed
Leader, follower, lag, log position (`replication`); isolation, checking and then acting, uniqueness constraint (`concurrency`); invariant (`requirements`); tolerated staleness per use (`caching`).

## Misconceptions
- "Consistent or not" is a yes-or-no property of a database. It is a choice among promises, made per operation.
- "Eventually consistent means a second or two." It states no time.
- "A stale seat map will sell a seat twice." Only if the sale trusts the map.

## Check prompts
1. *Ben has bought nothing and never opened the page before. Which promise, made to him alone, would have shown him 14C as sold?* None. Both personal promises concern what he himself did or saw. Only a promise about everybody helps.
2. *"My tickets" is served by a follower that is 5 seconds behind. Is that acceptable?* For a ticket bought last week, yes. For one bought 2 seconds ago, no. The age of the copy alone does not settle it.

## Self-test questions
1. Give a history that respects "your own writes" but goes backwards. *You read a friend's new post from one copy, then reload from a slower copy and it is gone. You wrote nothing, so the first promise is silent.*
2. How can a follower tell whether it may answer you? *Compare the log position you carry with the position it has replayed.*
3. Why does pinning each user to one follower give "never backwards", and when does it fail? *One copy only moves forward. It fails when that follower is removed and the user lands on one that is further behind.*
4. Why is "eventually consistent" a weak requirement to write down? *It has no time limit and allows any surprise in the meantime, so nothing observable can violate it.*
5. Why does the strongest promise cost delay when nothing is broken? *Someone has to hear from another machine before answering. A follower that is in fact up to date still has to ask, because it cannot know that it is.*
6. A page shows a seat as free and the purchase is refused. Is this a consistency bug? *It is the intended design: display from a cheap copy, decide on the leader.*
7. How do isolation and consistency of copies differ? *Isolation governs overlapping transactions and matters on one machine. Consistency of copies governs what readers of different machines may see and matters even with one transaction.*

## Contested or unknown
- Names vary. "Strong consistency" in product documents may mean slightly different things; check what is promised and for which reads.
- There is little public measurement of how often users notice stale reads. The table rests on judgement.

## Optional depth
1. **Between the promises:** a short map of where the three taught here sit among the many named models, with a link to the Jepsen map. No further definitions.

## Hand-off
"Ask the leader" was the answer whenever the strongest promise was needed. It assumes that everyone, including the leader, knows who leads. At 03:12 N1 stops answering. It may be dead, or slow, or fine and unreachable. Next: `failover`, which opens on that silence.

## Sources
- Consistency Models. Jepsen (Kingsbury). https://jepsen.io/consistency/models ; pages opened: /linearizable, /read-your-writes, /monotonic-reads. Definitions (operations take place in some order consistent with their real-time order); scope of one object; linearizability cannot be fully available in a network split. The two consequences in section 3 are reasoning from the definition.
- Eventually Consistent, Revisited. Vogels, 2008. https://www.allthingsdistributed.com/2008/12/eventually_consistent.html. Definition of eventual consistency and the personal promises; causal consistency.
- Consistency Tradeoffs in Modern Distributed Database System Design. Abadi, 2012. https://www.cs.umd.edu/~abadi/papers/abadi-pacelc.pdf. Delay against consistency in normal operation (read in full text). The name PACELC may be given in the source note; it is not needed in the lesson.
- DynamoDB read consistency. AWS. https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/HowItWorks.ReadConsistency.html. Eventually consistent by default, half the cost of strongly consistent.
- etcd performance documentation. https://etcd.io/docs/v3.5/op-guide/performance/. Round trips by distance.
- Timings of the example are illustrative.
