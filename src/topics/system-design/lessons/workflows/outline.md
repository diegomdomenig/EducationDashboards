# Outline: Finishing a job that spans systems (`workflows`, 5.5)

**Central question:** How do you complete, or undo, a job that no single transaction covers?

Hard ideas (two only): (1) what cannot be rolled back has to be compensated by a further action, and that decides the order of the steps; (2) progress must be recorded outside the process doing the work, so that any other process can carry on.

## After this lesson the reader can explain
1. Why "halfway" is a normal state of a purchase, and why each such state needs a name, a time limit and a way out.
2. Why a refund is not a rollback, and what else a compensation leaves behind.
3. How to order steps by how hard they are to undo, and where the point lies after which the only way is forward.
4. How recorded progress lets a purchase survive a crash, and why each step still has to be safe to repeat.
5. When to use one coordinator, when a chain of reactions, and when neither is needed.

## Opening
Picks up from `batch-stream`: last night's report counts 100 purchases with a charge and no ticket (illustrative: one in 2,000 of 200,000). Take one. A buyer held seat 14C, paid £60, and the worker stopped before the ticket was made. Each part did its duty: the hold was correct, the charge was made exactly once, the event is in the log. Nobody was responsible for the purchase as a whole. The seat's hold has since run out, so it may be sold to someone else.

## Fixed example (illustrative)
Purchase P-7731, seat 14C, £60. A hold lasts **10 minutes**. Paying extends it once by **2 minutes**. The provider keeps a £1.50 fee on a refunded charge. The lesson starts with the simple list of steps: hold, charge, issue, notify. "Issue" means creating the ticket record. The ticket file and the email are jobs that follow (`queues`). Hold and issue are transactions in Balcony's own orders database, which still contains both orders and seats. The charge belongs to the payment provider and the message to the email sender. Balcony's database cannot include either in a transaction, and this is where the problem comes from. (Not from sharding: orders are not sharded.)

**The states at the end of the lesson.** Show this table after section 3 and use these names in every figure.

| State | What is true | Next step | Longest stay | If it is refused or lasts longer |
|---|---|---|---|---|
| `held` | The seat is kept for this buyer | Wait for payment | The 10-minute hold | Release the seat: `cancelled` |
| `authorizing` | Payment attempt 1 is saved with key `P-7731-auth-1`; the answer is not known | Reserve £60, then mark the seat sold | The end of the extended hold | No answer: ask again with the same key. Card declined: back to `held` for another card, key `-auth-2`. Hold over or lost: `cancelling` |
| `sold` | Seat marked sold and ticket record issued in one transaction; the money is reserved | Take the money, key `P-7731-take` | Minutes (the reservation lasts days) | No answer: ask again with the same key. Definite refusal: `cancelling` |
| `paid` | The money is taken; the jobs for ticket file and email are saved in the same transaction | Do the jobs | One hour | Forward only: repeat, then a person |
| `done` | The buyer has ticket and email | None | | |
| `cancelling` | Undoing has started | Cancel the reservation if there is one, unmark the seat if this purchase still owns it | Minutes | Repeat, then a person |
| `cancelled` | Seat free, no money reserved or taken | None | | |

`pending`, the word from `queues`, is what the buyer sees for `authorizing` and `sold`. Taking the money needs no state of its own, because the transaction that writes `sold` also records that the money is still to be taken.

## Sequence

### 1. Give halfway a name
- **Point:** if a job can stop between steps, each stopping place should be a stored state with a known next step.
- **Reasoning:** a purchase known only from a running program disappears with it. Store it as a row with a state: for the simple list `held`, `charging`, `paid`, `issued`, and on the other side `refunding` and `cancelled`. For each state, ask three things: what happens next, how long may it last, what happens if it lasts longer. The transaction in `transactions` hid the halfway state from everybody. Here others can see it, and a held seat (`queues`) is that visible halfway state: neither free nor sold.
- **A hold is a promise with an end.** Without an expiry, every abandoned checkout would block a seat for ever.

### 2. A refund does not erase a charge
- **Point:** outside your own database, undoing is a new action that moves things back as far as possible.
- **Reasoning:** the provider keeps its processing fee, and the buyer usually sees the credit some 5 to 10 business days later (Stripe; a refund made very soon after the charge may instead make the charge drop off the statement). https://docs.stripe.com/refunds The 1987 paper that introduced sagas already says that a compensating transaction undoes the effects "from a semantic point of view" and does not necessarily restore the earlier state, with an airline seat as its example: cancelling lowers the number of reservations by one and cannot put back the old count, because others booked in the meantime. https://www.cs.cornell.edu/andru/cs711/2002fa/reading/sagas.pdf (check the exact wording against the scan before quoting)
- **Define saga and compensation here:** a sequence of local transactions, each with an action that makes up for it.
- **Compensations can fail too.** A refund that times out is again an unknown (`failover`), so it carries a key and is repeated until it succeeds (`idempotency`), and it can end with a person.
- **Some steps have none.** A sent email can only be followed by an apology.
- **What is lost compared with a transaction:** isolation. Others act on the intermediate state. The hold is Balcony's protection against that, since it tells every other buyer that the seat is spoken for.

### 3. Put the step you cannot undo last
- **Point:** order the steps by the cost of undoing them, and find the one after which you only go forward.
- **Reasoning:** follow "email first" and "charge before the seat is secured" to their losses. Then split the charge: cards allow the money to be reserved first and taken later. Cancelling a reservation costs Balcony no fee, though the buyer's bank may take a while to show the money as free again. (Stripe states the first part. Find a source for the second when writing, or limit the claim to Balcony.) A completed charge has to be refunded. For online card payments the reservation usually lasts seven days (Stripe), ample for a purchase. https://docs.stripe.com/payments/place-a-hold-on-a-payment-method Some payment methods, such as iDEAL and ACH, do not offer it, and then charge and refund is the only way.
- **Two calls, two keys.** Reserving and taking are separate actions, so `P-7731-charge-1` from `idempotency` becomes `P-7731-auth-1` and `P-7731-take`. Only the first is numbered: a buyer may try several cards, and the money is taken once, from the reservation that succeeded.
- **Balcony's order:** hold the seat, reserve £60, mark the seat sold and issue the ticket record (one local transaction, only if the hold is still ours), take the money, notify.
- **What the buyer waits for:** the request stays with the buyer while the money is reserved, normally 100 ms as in `queues`, and marks the seat sold. The page then says "Your payment is approved and we are completing your purchase". A job takes the money, and the page changes to "You have your ticket" when the state is `paid`, normally within a second or two.
- **The point of no return is taking the money.** It is the first step whose undoing costs more than finishing. Before it, a definite refusal leads back: cancel the reservation, unmark the seat, and nobody has paid a fee or been told of a ticket. This holds even when the seat is already marked sold and the provider finally refuses to hand over the reserved money, which is rare. After it only the ticket file and the email are left, so the purchase goes forward until they succeed. The saga paper calls the two directions backward and forward recovery.
- **An unknown answer is neither.** Whichever side of the line it falls on, ask again with the same key until the answer is definite. Only then choose a direction.
- **Figure 1 (signature)** here, after **Check prompt 1**. Then the table of states.

### 4. Who remembers what comes next?
- **Point:** progress has to be recorded outside the worker, after every step, so that a different worker can carry on.
- **Reasoning:** the state row plus a job in the jobs table, both saved in one transaction, already do this. Worker A dies after the reservation was made; the claim expires (`queues`); worker B reads `authorizing, key P-7731-auth-1` and repeats the call with the same key. The rule has two halves: record before going on, and make each step safe to repeat, because a crash can fall between a step and its record.
- **Durable execution** is this rule as a general service. The programmer writes the steps as ordinary code and the service records each step's result. After a crash it starts the code from the beginning and hands it the recorded results until it reaches the first step without one. Temporal's documentation describes this, and the condition it brings: the code must make the same decisions when given the same history, so it may not read the clock or a random number directly. https://docs.temporal.io/workflows It also recommends that the outside steps be idempotent, since failed attempts are repeated. https://docs.temporal.io/activities
- **Cost:** another system to run, and care when changing the code while old purchases are still halfway through it. For five steps, Balcony uses a state column and the jobs table. Many kinds of workflow, long waits, or runs of hours would change that (`design-llm-agent`).
- **Coordinator or chain?** One program that says what comes next (orchestration), or each part reacting to the event before it (choreography). A chain suits independent reactions: search and accounting need no coordinator. It suits a purchase badly, because the order of the steps is written nowhere, no single place knows that a purchase is stuck, and the compensation path is spread over every part. Balcony uses a coordinator for the purchase and events for everything that follows from it.
- **Figure 2** here.

### 5. The hold runs out while the payment is in progress
- **Point:** every time limit can expire during a step, so the last local transaction must check again before it commits.
- **Reasoning:** hold taken at 19:00:00, due to end at 19:10:00. The buyer pays at 19:09:50. The provider takes 20 seconds. At 19:10:05 another buyer sees a free seat and holds it. At 19:10:10 the reservation succeeds. Code that now marks 14C as sold sells it twice. Two measures, each needed: paying extends the hold once, by a limited time, which makes the overlap rare; and "sold" is written only if the hold still belongs to this purchase (the conditional update from `concurrency`), which makes it harmless. If the condition fails, cancel the reservation and tell the buyer. Because the money was only reserved, there is no fee and no refund to wait for.
- **And if the provider never answers?** Unknown again. Ask with the same key until the extended hold runs out, then release the seat, and cancel the reservation as soon as its existence is confirmed. Reconciliation catches what is left.
- **Figure 3** here. **Check prompt 2** before it.

### 6. Stuck work needs an owner
- **Point:** some purchases will fit none of the paths, and somebody has to be told.
- **Reasoning:** at 200,000 a day, one in 2,000 is 100 a day. Unnoticed for a month, that is 3,000 buyers. A sweeper looks for purchases that have been in a state longer than its limit and starts them again. After a few attempts it gives them to a person, with the history of the purchase and the permitted repairs (refund, reissue, release). The signal to watch is the age of the oldest unfinished purchase in each state.
- **When you need none of this:** if every step is in one database, use a transaction. Do not split a transaction in order to have a saga.
- **Figure 4** here.

### 7. Balcony after Section 5
- **Figure 5**, one short paragraph, hand-off.

## Figures
1. **SIGNATURE: who is out of pocket?** *Form: a grid of losses above a track.* The grid is the main view. Rows are four fixed orders, columns are the step that is refused for good (first to fifth). Each cell names the step and the loss, and its colour shows who bears it: the buyer, Balcony or nobody. Selecting a cell plays that run on the track beneath: forward steps left to right, compensations on a line running back, a token for the purchase, and one line each for the buyer, Balcony and the seat.
   - *Controls:* choose a cell (or click a step on the track); a switch, run compensations on / off. No dragging of steps.
   - *Rows and values, compensations off → on:*

   | Order | 1st refused | 2nd | 3rd | 4th | 5th |
   |---|---|---|---|---|---|
   | Charge, then issue (hold, charge, issue, notify) | hold: nothing | charge: seat blocked until the hold ends → released | issue: buyer paid £60, no ticket → refund, Balcony loses £1.50, buyer waits | notify: ticket exists, buyer not told → repeat, then a person | |
   | Email first (hold, email, charge, issue) | hold: nothing | email: seat blocked until the hold ends → released | charge: buyer told of a ticket that does not exist → apology only | issue: paid £60, told, no ticket → refund, £1.50, apology | |
   | Charge before the seat is secured (charge, secure seat, issue, notify) | charge: nothing | seat gone: buyer paid £60, no seat → refund, £1.50, buyer waits | issue: paid £60, no ticket → refund, £1.50, buyer waits | notify: as in the first row | |
   | Balcony's order (hold, reserve, mark sold and issue, take, notify) | hold: nothing | reserve: seat blocked until the hold ends → released | mark sold: £60 stays reserved for days → cancelled, no fee | take: Balcony has given a ticket and has no money → seat unmarked, reservation cancelled, no fee | notify: as in the first row |

   - *Start:* first row, "issue" refused, compensations off. Buyer minus £60, no ticket.
   - *The point of no return* is a line in each row before the first step whose undoing costs more than finishing: before the charge in the first and third rows, before the email in the second, before "take the money" in the fourth. After it, "refused for good" goes to a person, and an unknown answer is always repeated with the same key.
   - *Notice:* with compensations on, the row for Balcony's order holds no fee, no refund and no false message, although each step is as likely to fail as before.
   - Amounts illustrative, waiting time for refunds sourced from Stripe. *Stated simplification:* the compensations themselves succeed.
2. **Carry on where it stopped.** *Form: annotated code beside a growing record.* Left, five plain lines of pseudocode for the purchase. Right, the recorded results. Buttons: run, kill the worker (at any moment, including between a step and its record), start another worker. On restart, recorded lines light up quickly in grey and the first unrecorded one runs for real. Toggles: recording on / off (start on); "reserve without a key" (start off). *Computed:* steps executed for real, and reservations made. Start: worker A killed after reserving and before recording. Notice: recording alone does not prevent a second reservation in that gap; the key does.
3. **The hold expires at 19:10.** Uses the shared **message stepper**. Specification for this lesson:
   - *Lanes:* buyer A; Balcony (the row of seat 14C and its hold, shown as `held by A until 19:10:00`); payment provider; buyer B. A clock along the time axis from 19:09:40 to 19:13:00.
   - *Messages:* A `pay` 19:09:50; Balcony `reserve £60, key P-7731-auth-1`; provider `reserved`, after a delay; B `hold 14C?` at 19:10:05 and again at 19:12:05; Balcony `mark sold`.
   - *Main control:* the provider's delay, 2 to 180 seconds, start 20.
   - *Toggles:* paying extends the hold to 19:12:00 (start off); mark sold only if the hold is still A's (start off). *Fault:* drop the provider's reply.
   - *Starting state:* played to the end with both toggles off: A and B both believe they have 14C.
   - *Results to reproduce:* delay 20, both off = sold twice. Condition only, delay 20 = A's reservation is cancelled, A pays nothing, B keeps the seat. Extension only, delay 20 = A gets the seat and B is refused. Extension only, delay 150 = the hold ended at 19:12:00, B took the seat at 19:12:05, sold twice. Both on = never sold twice at any delay. Reply dropped = Balcony asks again with the same key.
   - *Readouts:* owner of the seat, money reserved for A, what each buyer has been told.
   - *Notice:* the extension makes the conflict rare, and only the condition makes it impossible.
4. **Unfinished purchases by age.** *Form: strip chart.* One row for each of the states `held`, `authorizing`, `sold`, `paid` and `cancelling`, one dot per purchase, age on a logarithmic axis from one second to one week, with the limit for each state as a line that can be moved. *Computed:* how many exceed the limit, how many of these are merely slow, and how many truly stuck ones are still hidden. Generated with a fixed seed, illustrative. Start: limits at the state's longest normal time. Notice: a tight limit alarms on healthy purchases, and a loose one leaves buyers waiting for days.
5. **Balcony map recap for Section 5.** Uses the shared **Balcony map**. Specification:
   - *Starting state:* the map as after Section 4 (balancer, 56 servers drawn as one group, cache, object storage, CDN, orders leader with followers, activity store sharded), greyed, with Section 5's parts in colour: jobs table and outbox *inside* the orders database, workers, purchase coordinator, relay, event log, search index, reporting tables. Outside Balcony's boundary: payment provider, email sender.
   - *Lens for this recap:* what the buyer waits for. The path of one purchase is drawn strongly up to the reply (balancer, server, orders leader, payment provider) and thinly after it.
   - *Interaction:* select a new part to see three lines: what was added, what broke to justify it, what new problem it brought. "Break this" on each part shows the buyer's page and what stops, waits and continues.
   - *Content of the three lines:* jobs table: buyers waited for email / jobs may run twice. Outbox and log: search and orders disagreed / copies are behind. Search index: misspelled names found nothing / a copy that has to be rebuilt. Reporting tables: reports slowed sales / totals change as late data arrives. Coordinator: paid with no ticket / halfway states to watch.
   - *Break results:* workers = seats are still sold and the money reserved; taking it and sending tickets wait. Event log = selling continues, outbox grows. Search index = search fails, purchase by direct link works, rebuild from the log. Email sender = tickets appear on the buyer's page, emails wait. Payment provider = holds are taken and run out, no sales complete. Orders leader = selling stops until failover.
   - *Notice:* of the parts added in this section, none can stop a seat from being sold. The payment provider, outside the boundary, is the one thing after the balancer and the database that every buyer still waits for. That is the opening of `timeouts`.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `workflow` | Workflow | A job of several steps whose progress is stored, so that it can pause, fail and continue. |
| `compensation` | Compensating action | A further action that makes up for an earlier step that cannot be rolled back, such as a refund. |
| `saga` | Saga | A sequence of separate transactions, each with a compensating action, that either completes or is made good. |
| `payment-authorization` | Authorization (of a payment) | A reservation of money on a card, which is later either taken or cancelled. |
| `orchestration` | Orchestration | One coordinator tells each part what to do next. |
| `choreography` | Choreography | Each part reacts to what another part reports, with no central coordinator. |
| `durable-execution` | Durable execution | Running a program so that each completed step is recorded and a new process can continue after a crash. |

A hold on a *seat* is `seat-hold` from `queues`. Never call the reservation of money a hold. "Authorization" is used later for permissions (`login-permissions`). Write "payment authorization" in full at first use, and "reserve the money" in running text.

"Point of no return" is explained in plain words here, and `live-migration` applies the same idea to data. The glossary entry is there.

## Terms and ideas assumed
Rollback, a charge cannot be rolled back (`transactions`); conditional update (`concurrency`); timeout means unknown (`failover`); no shared transaction across shards, two-phase commit in one paragraph (`sharding`); jobs table, claim, seat hold, dead-letter queue (`queues`); idempotency key, numbered payment attempts, reconciliation (`idempotency`); event, outbox (`event-logs`).

## Misconceptions
- "A refund undoes the charge." It is a second movement of money, with its own delay, cost and failures.
- "A workflow engine makes steps run exactly once." It records results. A step that finished just before a crash and was not recorded runs again.

## Check prompts
1. (Before Figure 1) *Which should come first, the email or taking the money?* Taking the money. A charge can be repeated safely or refunded, and an email cannot be withdrawn.
2. (Before Figure 3) *Would a longer hold remove the race between expiry and payment?* No. It makes it rarer and keeps abandoned seats blocked for longer. The check at the moment of sale removes the harm.

## Self-test questions
1. Why can one database transaction not cover a purchase? *The payment provider and the email sender are outside the database and cannot be rolled back with it.*
2. What does a compensation leave behind that a rollback would not? *Fees, delay, and whatever others did or saw in the meantime.*
3. How do you find the point of no return in a list of steps? *It is the first step whose undoing costs more than finishing, here taking the money. Before it, a definite refusal leads back. After it, repeat until done.*
4. Why reserve money before marking the seat sold, and take it afterwards? *A reservation can be cancelled without a fee if the seat is lost. A completed charge would need a refund.*
5. A worker crashes after a step and before recording it. What protects the buyer? *The next worker repeats the step with the same key, so the effect happens once.*
6. Why does a purchase suit a coordinator better than a chain of events? *Someone has to know the order, notice a stuck purchase and run the compensations.*
7. Why must unfinished work have a time limit and an owner? *Some cases match no planned path. Without a limit nobody notices them, and without an owner nobody repairs them.*

## Contested or unknown
- Coordinator or chain of events is an old dispute about coupling. The preference here is for processes with money and compensation, not a general rule.
- How often sagas or durable execution engines are the better choice than a state column and jobs is not measured in any source found. Much of the writing on durable execution comes from companies that sell it, including Temporal; say so in the text.

## Optional depth
1. **Why not a transaction across all of them?** Two-phase commit, recalled from `sharding`: outside providers do not offer it to their customers, and a crashed coordinator would leave seats locked.
2. **Changing the steps while purchases are halfway:** old purchases finish under the old steps, so keep a version with each one.

## Hand-off
Each purchase now finishes or is undone, through a dozen cooperating parts. Any of them can become slow while the others carry on. The provider that answers in 100 ms may one day take ten seconds. Next: `timeouts`.

## Sources
- Sagas. Hector Garcia-Molina and Kenneth Salem, Princeton, SIGMOD 1987. https://www.cs.cornell.edu/andru/cs711/2002fa/reading/sagas.pdf. Compensation, airline example, backward and forward recovery. Read from imperfect scanned text.
- Pattern: Saga. Chris Richardson. https://microservices.io/patterns/data/saga.html. Orchestration, choreography, missing isolation.
- What is Durable Execution. Tom Wheeler, Temporal, 2025. https://temporal.io/blog/what-is-durable-execution. Definition only; it does not explain the mechanism.
- Workflows; Activities. Temporal documentation, read December 2026. https://docs.temporal.io/workflows ; https://docs.temporal.io/activities. Recorded history, replay, same decisions, idempotent steps. (Added.)
- Place a hold on a payment method. Stripe, read December 2026. https://docs.stripe.com/payments/place-a-hold-on-a-payment-method. Seven days for most online card payments; Visa payments started by the merchant are shorter (4 days 18 hours). Methods without this option.
- Refund and cancel payments. Stripe, read December 2026. https://docs.stripe.com/refunds. Fees not returned, 5 to 10 business days, refunds that fail, cancelling before completion at no cost.
- The £1.50 fee, 10-minute hold, 2-minute extension and one-in-2,000 rate are illustrative.
