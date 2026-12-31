# Outline: Testing whether a design does what it claims (`verifying-designs`, 8.3)

**Central question:** How do you know that the built system has the properties its design promises?

Hard ideas (two only): (1) a promise becomes a check that runs all the time; (2) the failure is caused on purpose, because waiting for it to occur by chance proves little.

Show "last checked: 31 December 2026" on the lesson. Numbers and the names P1, P2 and C3 come from the shared sheet in `explaining-design/outline.md`. Use them unchanged. P3 is written here, in section 4.

## After this lesson the reader can explain
1. How to turn each promise in a design into something that can be observed to be false.
2. Why a race can pass every ordinary test, and how to make it happen every time.
3. Why a load test whose users wait for replies hides overload.
4. How crashing, delaying or repeating each step shows whether a workflow really finishes, and can reveal a promise nobody wrote.
5. What ordinary tests, running checks, load tests, restore drills and model checking each cannot show.

## Opening
Begin with a green result. Balcony's on-sale has been built. The team runs its tests: 212 pass, none fail (illustrative). Yet the program differs from the document in two places. The document takes a seat in one conditional update; the program reads whether the seat is free and then writes. The document has a uniqueness constraint beneath that; it was never added. Either one alone would have stopped the race from 2.5. With both missing, a seat can be sold twice, and nothing has reported the difference. Every test passes, since every test uses one buyer. 8.2 ended by asking how anyone would know whether the promises hold. A passing test suite is not yet an answer: nothing in it could have failed for the reason that matters.

## Sequence

### 1. A promise you cannot see broken is not yet testable
- **Point:** restate each claim as an observation that would refute it.
- **Reasoning:** go through the three claims. P1, "a seat is sold at most once": look for two valid tickets for one seat. P2, "no money kept, or left reserved, without a ticket": look for a charge or a reservation older than 15 minutes with no ticket and no refund or cancellation (15 minutes is the 12-minute hold plus a margin, assumed). C3, "the rest stays usable": 99% of admitted requests answered within 1 second at 100 admissions a second. "The system is robust" yields no such observation, so it was never a claim.
- The curriculum's example, "tickets sold never exceed seats", is weaker than P1. A seat sold twice while another stays empty keeps the total correct. Use this to show that the choice of observation matters.
- A payment with no ticket is covered. A ticket with no payment is not, and the reader can see this in figure 1. Leave it as an observation; section 4 returns to it.
- **Figure 1.** Check prompt 1 before it.

### 2. Let the check run all the time
- **Point:** the observation can run continuously, in tests and in production, against real data.
- **Reasoning:** an ordinary test checks the cases its author thought of. A running check looks at whatever happened, so it also covers cases nobody thought of. Every few seconds one query looks for a seat with two valid tickets and another for old payments with no outcome. This is the reconciliation of 5.2 extended to the other promises.
- **Limits:** the check reports the breach after the fact, and the constraint prevents it, so keep both. It must read the leader or one consistent snapshot, or lag will produce false alarms (4.1). It sees only what is recorded: a charge that Balcony never recorded appears only in the provider's list. And the check itself can stop. GitLab's backup jobs failed in January 2017, and the failure emails were rejected by the receiving mail servers, so nobody knew. https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/ . A check should therefore report success regularly, and its silence should raise an alarm.

### 3. Make the two buyers meet
- **Point:** do not wait for the bad order to occur. Arrange it.
- **Reasoning with numbers:** the race in 2.5 went wrong in 18 of the 20 orders the reader could try. That sounds easy to catch. Yet if check and insert are 5 ms apart and two buyers of one seat arrive at random within one second, the steps overlap about 1 time in 100 (calculated: 1 − 0.995² ≈ 1.0%). A test that tries once passes 99 times in 100. Hold both buyers after their check and release them together, and the failure happens every time. With the conditional update or the constraint in place, the same arrangement gives one sale and one refusal.
- **Real anchor:** Jepsen tests real databases by running many overlapping operations, usually while causing faults, and checking the recorded history against the promise. In 2020 it found that PostgreSQL 12.3's strictest isolation level allowed an anomaly it is meant to exclude, on one healthy machine. The code concerned had been essentially unchanged since 2011. https://jepsen.io/analyses/postgresql-12.3 . Jepsen says of its own method that it cannot prove correctness, only find errors. https://jepsen.io/analyses . Mention that a patch was committed at the time of the report.
- **Figure 2 (signature).**

### 4. Stop the work at every step
- **Point:** for a job of several steps, list the steps and cause a crash, a delay and a duplicate at each.
- **Reasoning:** the purchase has five steps: hold, reserve the money, mark sold, take the money, notify. For each, repeat the request and delay the reply (a reply that is lost is a delay that never ends). Crashes need more care, because the position matters. Reserving, taking and notifying act outside Balcony's database, so each has two: before the outside effect, and after it but before the record. Hold and mark sold act and record in one transaction, so each has only one: before the commit. A crash after the commit is the same as a crash before the next step.

| Step | Repeated | Delayed or lost reply | Crash positions |
|---|---|---|---|
| Hold | 1 | 1 | 1 |
| Reserve the money | 1 | 1 | 2 |
| Mark sold | 1 | 1 | 1 |
| Take the money | 1 | 1 | 2 |
| Notify | 1 | 1 | 2 |

- That makes 18 cases, few enough to run all of them. The missing second position is what a transaction buys (2.4).
- **First revealing case:** a crash after the provider has reserved £60 and before Balcony has recorded it. If the restarted worker sends a new key, £120 is reserved for one ticket and nobody will cancel the first £60. P1 is still satisfied. Only P2, checked against the provider's list, exposes it.
- **Second revealing case:** a crash after "mark sold" and before the money is taken. If nothing resumes the purchase, the buyer has a ticket and has paid nothing, and neither P1 nor P2 objects. Trying every step has found a promise that nobody wrote down. Write it now: **P3. No ticket stays unpaid without someone being told.** Its observation is a valid ticket older than 15 minutes with no completed payment and no alert raised. Switch on the fourth check in figure 1 and the case that slipped through is caught.
- After each case the question is the same: do P1, P2 and P3 hold once the system has settled? "Settled" needs a time limit, here 15 minutes.
- **A restore drill is the same idea** applied to data: cause the loss somewhere safe and time the return (6.5).
- **Where to cause faults:** first in a copy of the system. In production only with a small group, a stop button and a known way back (6.7). AWS reports that 733 fault-injection experiments were run to prepare Amazon.com for Prime Day 2024. https://aws.amazon.com/blogs/aws/how-aws-powered-prime-day-2024-for-record-breaking-sales/
- **Figure 3.**

### 5. A polite load test never finds the overload
- **Point:** a test whose simulated users wait for replies sends less when the system slows. Real crowds do not.
- **Reasoning with numbers:** 16 workers, 50 ms per request, so at most 320 requests/s. Send 240/s, 75% busy. For 20 seconds something makes each request take 200 ms, so capacity falls to 80/s. Twelve users who wait for each reply now send 60/s: no queue forms and 99% of replies arrive within about 0.4 s. At a fixed 240/s, 160 requests a second are left over, 3,200 wait by the end, and the queue takes another 40 seconds to clear. The worst wait is about 13 s and about 60% of all requests take over a second (simulated; the exact share varies from run to run).
- k6's documentation gives the small version. A request takes about 6 s. One waiting user completes 10 in a minute; starting one each second completes 60, and response time no longer affects the load. It notes that some literature calls the hidden effect coordinated omission. https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/
- **Fair use of the waiting kind:** some real systems do have a fixed set of callers that wait, such as 12 workers reading a queue. Match the test to the source of the load. Balcony's public arrivals do not wait for one another.
- **What to look for:** raise the rate in steps until delay turns upward, and note what filled first. Then go past it and come back, because a system that stays slow afterwards has the loop of 6.2. For the on-sale, run the test with one building switched off, so that 56 servers and 896 cores remain, on top of the usual peak traffic, and keep each rate for longer than one 5-minute visit. Give the test more seats than it can sell; otherwise the sale ends after 400 s and the load never builds up. Admit 100 people a second, then 200, then 321. By the estimate, checkout should fill first, just above 100, and the 896 cores at 321. Delay on the servers will rise well before that. If something else fills first, the estimate was wrong and the test has earned its cost. (With all 84 servers the cores would fill at about 769.)
- **Figure 4.**

### 6. What each kind of evidence leaves open
- **Point:** each method answers one question. Together they still do not prove the system correct.
- **Reasoning:** present the comparison as a body table against the promises of this design, with one sentence of reason beside each method. "Restore" means that lost orders can be brought back.

| Method | P1 | P2 | P3 | C3 | Restore | What it leaves open |
|---|---|---|---|---|---|---|
| Ordinary tests | By luck | By luck | By luck | No | No | Chosen cases, in one order |
| Forced race | Yes | No | No | No | No | Only the meeting you arranged |
| Faults at each step | In part | Yes | Yes | No | No | Only the faults you listed |
| Load test | By luck | By luck | By luck | Yes | No | The traffic you imagined, on data that may be unlike the real data |
| Running check | After the fact | After the fact | After the fact | After the fact | No | What could happen but has not yet |
| Restore drill | No | No | No | No | Yes | This backup, today |
| Checking a model | In the design | In the design | In the design | No | No | Whether the code matches the design |

- Each cell can be traced to something shown earlier in the lesson. No row is full, and no promise should rely on one method.
- **One paragraph on checking a model:** write the design as states and allowed steps, and let a program explore every order of them within set limits. Amazon engineers found a bug in DynamoDB this way that needed at least 35 steps to appear and had passed design reviews, code reviews and testing. Asked how they know that the code matches the checked design, the authors answer: "we do not know". So a model check covers an order nobody thought of, and it is silent about the opening of this lesson, where the code differed from the design. https://lamport.azurewebsites.net/tla/amazon-excerpt.html
- **Choosing:** start from the promise whose breach costs most and is hardest to undo (8.1). For Balcony: force the race, crash around the payment, then test the load.

## Figures
1. **Which check notices?** *Form: a small seat map (60 seats) beside three checks.* The reader causes one of five events: a seat sold twice; a seat sold twice while another sale is lost; a payment with no ticket; a ticket with no payment; a normal sale. Three checks light up or stay quiet: "tickets ≤ seats", "no seat has two valid tickets", "no payment without a ticket after 15 minutes". A switch adds a fourth check, "no unpaid ticket after 15 minutes" (P3), off at the start. Initial state: one seat sold twice with 12 of 60 sold, so the first check is quiet. *Illustrative, computed from the small data set.* Notice: the total is right while one seat has two owners, and none of the three finds a ticket without a payment. Section 4 refers back to the switch.
2. **SIGNATURE: the race that passes every test.** *Form: live simulation with a results wall.*
   - Main view: a wall of 400 small cells, each one run of "two buyers, one seat". A run fills its cell quietly if one ticket results and strongly if two do. Above it, one enlarged run on a millisecond ruler with two lanes, each showing check and insert, with the 5 ms gap shaded.
   - Main control, "how the buyers meet": *one buyer at a time* (0 of 400 fail), *random within a second* (about 4 of 400 fail), *held after the check and released together* (400 of 400 fail).
   - Second control: what protects the seat: nothing (check, then insert), the conditional update, or the constraint. With either protection no cell fails, and the losing buyer sees "already sold".
   - Readouts: runs, double sales found, "would one run have shown it?" with the probability.
   - Controls: run, step one, reset. Initial state: random mode finished, no protection, a wall of quiet cells with a few strong ones, and the enlarged run set to one that failed.
   - *Computed:* arrival times uniform in one second, gap 5 ms, a double sale when the arrival times differ by less than 5 ms. Seeded. Exact chance 0.9975%.
   - Notice: the defect is present in every cell. Only the way of testing differs.
   - It differs from the dragging figure in `concurrency`, where the reader finds a bad order by hand. Here the question is how likely a test is to find it.
3. **Crash it at every step.** *Form: shared **message stepper**.*
   - **Participants:** worker, orders database, payment provider, email sender. A second worker appears after a crash.
   - **Messages in order:** (1) worker to database: hold 14C for P-7731 if it is free; (2) worker to database: record "authorizing" with key `P-7731-auth`; (3) worker to provider: reserve £60 with that key; (4) provider to worker: reserved; (5) worker to database: record "reserved"; (6) worker to database: mark 14C sold if the hold is still P-7731's, and issue the ticket, one transaction; (7) worker to provider: take the £60, key `P-7731-take`; (8) provider to worker: taken; (9) worker to database: record "paid" and add the email job, one transaction; (10) worker to email sender: send the confirmation; (11) email sender to worker: accepted; (12) worker to database: record the email job as done.
   - **Steps and faults:** hold is 1, reserve 2 to 5, mark sold 6, take 7 to 9, notify 10 to 12. "Repeated" sends 1, 3, 6, 7 or 10 twice. "Delayed or lost reply" acts on 4, 8 or 11, or on the database's confirmation of 1 or 6.
   - **Crash positions, eight:** before 1 commits; between 2 and 3; between 4 and 5; before 6 commits; between 6 and 7; between 8 and 9; between 9 and 10; between 11 and 12. Label them "before the outside effect", "after it, before the record", or "before the commit".
   - **Controls:** drop, delay, duplicate on the messages above; crash at any of the eight positions. Preset buttons: "reserved, not recorded" (between 4 and 5, initial), "sold, not yet paid" (between 6 and 7), "reply 8 lost", "message 3 sent twice". Two switches: "restarted worker reuses the key" (default off, which sends a new key) and "unfinished purchases are resumed" (default on; off leaves a ticket unpaid after "sold, not yet paid").
   - **Readouts:** what the database believes, what the provider has done (money reserved, taken and cancelled), and P1, P2 and P3 as holding, broken or not yet settled (15 minutes). P3 carries the label "not in the document". A tally of the 18 cases, laid out as the table in section 4, marks those tried.
   - **Starting state:** the preset has played to the end with a new key. Provider: £120 reserved in total, of which £60 taken and £60 still reserved. Database: one payment, one ticket. P1 and P3 hold, P2 is broken.
   - **Notice:** the seat is correct and the money is not, and the reused key fixes it. After "sold, not yet paid" with resuming off, P1 and P2 hold and Balcony has given a ticket away; only P3 objects. An email can still go out twice after a crash between 11 and 12, which breaks none of the three promises. `idempotency` asks how the key works; this asks whether every step has been tried.
   - *Illustrative.*
4. **Two load tests, one system.** *Form: shared **queue simulator**, two runs on one time axis.*
   - **Parameters:** 16 workers; mean job 50 ms, exponential; one shared queue without limit; a slow period from second 15 to 35 in which jobs take four times as long; 90 seconds in total; seeded, same slow period in both runs.
   - **Run A, "each user waits":** 12 users, no pause between a reply and the next request (about 240/s when healthy). **Run B, "fixed rate":** random arrivals at 240/s.
   - **Main control:** which test drives the system (A, B or both; initial both, finished). Second: slow factor 1 to 6, default 4. Play, pause, reset.
   - **Main plot:** time each request took, by the second it was sent. Beneath: requests sent per second in each run.
   - **Readouts per run:** requests sent, median, 99th percentile, share over 1 s, longest queue. Fix one seed and print that run's results. Expect roughly: A 18,000 sent, median 37 ms, 99th about 0.4 s, almost none over 1 s. B 21,600 sent, median about 3 s, 99th about 13 s, about 60% over 1 s. Single runs differ by a few points, so the text says "about 60%".
   - **Notice:** A's sending rate drops at second 15, exactly when the trouble starts.
   - **The component needs:** a mode with a fixed number of waiting users, a timed change of job length, and two runs overlaid.
   - *Simulated in the browser.*

## Terms introduced here
| key | term | definition |
|---|---|---|
| `invariant-check` | Running check | A query that looks continuously for evidence that a promise has been broken. |
| `fault-injection` | Fault injection | Causing a crash, delay, loss or duplicate on purpose to see whether the promises still hold. |
| `load-test` | Load test | Sending artificial traffic to find where delay rises and what fills first. |
| `open-closed-load` | Fixed-rate and waiting load | Fixed-rate (open) load arrives whether or not earlier requests were answered. Waiting (closed) load sends the next request only after a reply. |
| `coordinated-omission` | Coordinated omission | The slow moments missing from a load test because its simulated users were waiting and sent nothing. |
| `model-checking` | Model checking | Having a program explore every order of steps allowed by a small model of the design. |

## Terms and ideas assumed
Percentiles (`latency-throughput`); busy level and the sharp rise (`queueing`); check then act, interleaving, uniqueness constraint (`concurrency`); lag (`replication`); idempotency key, reconciliation, unknown outcome (`idempotency`); workflow states (`workflows`); self-sustaining failure (`retry-storms`); restore drill (`backups-recovery`); targets and alerts (`reliability-targets`); small group first (`safe-releases`); the on-sale design (`explaining-design`); choosing by cost of undoing (`comparing-options`).

## Misconceptions
- "The tests pass, so the design holds." They show the chosen cases in the order they ran.
- "The load test was fine at 12 users." It measured how fast 12 patient users can go.
- "A running check makes the constraint unnecessary." It finds the breach after a buyer has been harmed.

## Check prompts
1. *A sale ends with 20,000 tickets for 20,000 seats. Has any seat been sold twice?* It is possible. One seat may have two tickets while another has none.
2. *During a test, response time rises and the number of requests sent per second falls. What should you suspect?* That the simulated users wait for replies, so the test is easing the load just when it matters.

## Self-test questions
1. What makes "the system is highly reliable" untestable? *No observation would show it to be false. A share of requests over a period would.*
2. Why run an invariant check in production if the database enforces the invariant? *The constraint may be missing, removed or narrower than the promise, and other promises have no constraint.*
3. A race shows up once in a hundred attempts. How do you test the fix? *Hold both sides at the critical point and release them together, before and after the fix.*
4. Why is a crash between "provider reserved the money" and "reservation recorded" so useful to cause? *The effect has happened and the record has not, so the restarted worker must act without knowing.*
5. When is a load test with waiting users the right one? *When the real callers are a fixed number that wait, such as workers taking jobs.*
6. A model checker finds no fault in the design. What remains unknown? *Whether the code matches the model, and anything the model left out, such as load.*
7. Why should a check report when it succeeds? *A check that has stopped looks the same as one that finds nothing.*

## Contested or unknown
- How much fault testing in production is worth its risk is disputed. It depends on being able to stop quickly.
- No source here measures how many defects each method finds on ordinary business systems. The comparison in section 6 is reasoned, not measured. Say so beside the table.

## Optional depth
1. **Why the overlap is 1 in 100:** two arrival times uniform in one second lie within 5 ms with probability 1 − (1 − 0.005)² ≈ 0.01.
2. **The backlog by hand:** 240 in, 80 out for 20 s leaves 3,200; at 320 out and 240 in it clears in 40 s.

## Hand-off
P3 was missing from a document that people had written and reviewed with care. It came to light only because every step was tried. Until then no check looked for it, since each check begins with a promise someone wrote down. More and more often the first draft of a design comes from an agent. It is fluent and complete in appearance, and some promises are not in it. Next: `reviewing-agent-designs`.

## Sources
- Open and closed models. Grafana k6 documentation. https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/ . The two kinds of load, 10 against 60 iterations, coordinated omission.
- Jepsen analyses. Kyle Kingsbury and Jepsen, 2016 to 2026. https://jepsen.io/analyses . Method and its limit.
- PostgreSQL 12.3. Jepsen, 2020. https://jepsen.io/analyses/postgresql-12.3 . A strict level that was not strict.
- How Amazon Web Services Uses Formal Methods, abridged. Newcombe and others, 2015. https://lamport.azurewebsites.net/tla/amazon-excerpt.html . The 35-step bug; the gap between design and code.
- How AWS powered Prime Day 2024 for record-breaking sales. AWS News Blog, 13 August 2024. https://aws.amazon.com/blogs/aws/how-aws-powered-prime-day-2024-for-record-breaking-sales/ . 733 experiments with AWS Fault Injection Service. The company's own account.
- Systems Correctness Practices at Amazon Web Services. Marc Brooker and Ankush Desai, CACM, 2025. https://cacm.acm.org/practice/systems-correctness-practices-at-amazon-web-services . Further reading; it refused access (error 403) and was not read, so take no claim from it.
- Postmortem of database outage of January 31. GitLab, 2017. https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/ . Failure emails that never arrived.

**Not verified.** The numbers in section 5 and figure 4 come from a small simulation of the stated model and must be recomputed by the figure.
