# Outline: Answer now, finish later (`queues`, 5.1)

**Central question:** What can you promise a user when the work has only been accepted?

Hard ideas (two only): (1) accepted is a different promise from done, and it must be saved as firmly as the order itself; (2) a queue moves work in time and adds no capacity.

## After this lesson the reader can explain
1. Which steps of a purchase must finish before the reply, which may follow it, and what the page may honestly say in each case.
2. Why the first queue should usually be a table in the existing database, and which named reasons justify a separate queue.
3. How a worker claims a job, why a claim has to expire, and why that makes every job run *at least* once.
4. How to work out the backlog and the drain time from arrival rate, worker count and burst length, and why a queue cannot help when arrivals exceed capacity for good.
5. Why the age of the oldest job is the signal to watch, better than the number of jobs, and why it keeps rising after a burst has ended.

## Opening
Picks up from `choosing-database`: Balcony's data is placed, yet a purchase also charges a card, makes a ticket, sends an email and updates the search index, and the buyer waits for all of it. Open on one slow evening: the email provider takes 20 seconds to answer. The seat is sold, the order is saved, and the buyer is looking at a spinner because of an email. Some refresh, some pay again. Then add up a normal purchase (illustrative): save the order 20 ms, charge the card 100 ms, make the ticket file 500 ms, send the email 300 ms, update search 80 ms. That is 1.0 s on a good day, of which Balcony's own promise about the seat takes 20 ms, and every outside step can take far longer. (The 100 ms for the provider is the normal value that `timeouts` starts from.)

## Shared facts for this lesson (all illustrative, derived from stage C)
- 200,000 orders a day is 2.3 a second on average and about 12 a second at the fivefold evening peak.
- The job used throughout: make one ticket file, 500 ms of a worker's time. One worker does 2 a second. The email is a separate job.
- The hour shown lies inside the evening peak, so 12 jobs a second arrive throughout. The burst: an on-sale sells 20,000 seats at 50 a second for 400 seconds, one ticket job per seat. Together 62 a second. (The same 50 a second is used in `timeouts`, `overload` and `explaining-design`.)

| Workers | Capacity /s | Backlog at the end of the burst | Wait ahead of the last job then | Time to drain afterwards |
|---|---|---|---|---|
| 6 | 12 | 20,000 | 28 min | not while the evening peak lasts |
| 10 | 20 | 16,800 | 14 min | 35 min |
| 15 | 30 | 12,800 | 7.1 min | 11.9 min |
| 20 | 40 | 8,800 | 3.7 min | 5.2 min |
| 31 | 62 | 0 | 0 | 0 |

Calculated with steady flows: backlog = (62 - capacity) × 400, wait = backlog ÷ capacity, drain time = backlog ÷ (capacity - 12). The live figure uses random arrivals and will differ a little.

- A case in which arrivals exceed capacity for good: a later Balcony whose *average* has grown to 12 a second, still with 5 workers (10 a second). The backlog grows by 2 a second: 7,200 after an hour with the oldest job 10 minutes old, 172,800 after a day with the oldest 4 hours old.

## Sequence

### 1. The seat is sold long before the email is sent
- **Point:** divide the purchase by asking what the reply claims. A step belongs before the reply only if the reply would be false without it.
- **Reasoning:** "Your seat is held" needs the order row and the seat row committed. "You have paid" needs the provider's answer. "Your ticket has been emailed" is needed by nobody at that moment. Taking a step out of the request also takes its failure out of the request: a dead email provider no longer stops sales. The price is a new state between nothing and done, which the page has to show.
- **Decision used for the rest of the section:** a seat's status gains a third value, `held`, beside free and sold (`data-models`). When the buyer presses Pay, one transaction saves the order as `pending` together with a payment job. The request then tries the payment itself, outside the transaction (`transactions`), and normally has the answer in 100 ms: "You have paid" after 120 ms. If the request ends without an answer, because the server restarted or the connection broke, the page says "We have your seat and are confirming your payment", and a worker finishes the saved payment job. The ticket file, the email and the search update always follow the reply.
- **The compromise, stated openly:** moving the payment behind the reply too would answer in 20 ms and leave every buyer with "confirming". Balcony keeps one outside call in the request because its answer is what the buyer is waiting for. (Author: do not set or discuss a limit on that wait. Its absence is the opening of `timeouts`.)
- **An honest "pending" needs three things:** what has been secured, when to expect the rest, and a page the buyer can return to. It must also be able to end badly ("the payment failed, the seat was released").
- **Figure 1** here.

### 2. The first queue is a table
- **Point:** the job must be saved in the same transaction as the order, and the simplest way is a row in the same database.
- **Reasoning:** hold the work in the server's memory and a restart loses it. Send it to a separate queue after the commit and a crash between the two loses it, with an order nobody will finish. A `jobs` row written in the order's transaction is there exactly when the order is. Name producer, queue and worker here, on this example. While the request tries the payment itself, it holds the claim on the payment job, so no worker starts the same payment beside it.
- **How several workers share the table:** each asks for one waiting row and marks it as claimed. Without care they all lock the same first row and queue behind it (from `concurrency`). PostgreSQL offers "skip rows that somebody else has locked", which its documentation recommends for "multiple consumers accessing a queue-like table" and for little else, since it gives an inconsistent view. https://www.postgresql.org/docs/current/sql-select.html
- **Evidence that a relational database can be a queue:** 37signals reports about 20 million jobs a day for its email service HEY, with 800 workers, on a queue stored in a relational database (September 2024). That is about 100 times Balcony's 200,000 orders. https://dev.37signals.com/solid-queue-v1-0/ They keep it in a database separate from the application's, so the case does not show how far a table *inside* the orders database goes. The separation has a cost: a job is no longer saved in the same transaction as the application's data.
- **When to leave the table,** each with a sign: throughput (claiming jobs has become a large part of the database's work); isolation (a flood of jobs slows down buyers); many independent readers, or a long history to read again (`event-logs`). Without one of these, stay.

### 3. A worker can die holding a job
- **Point:** the queue cannot tell a dead worker from a slow one, so it hands the job out again, and some jobs run twice.
- **Reasoning:** delete the job when it is claimed and a crash loses it. Delete it only when the worker reports success (acknowledgement) and a crash leaves it claimed for ever, unless the claim expires. This is the ambiguity of silence from `failover`, now between a queue and a worker. So the choice is between losing some jobs and repeating some, and for tickets repeating is better. This is at-least-once delivery.
- **Choosing the expiry:** too short and slow jobs run twice at once, too long and a crashed job waits. Amazon SQS, as an example of the category, defaults to 30 seconds, allows up to 12 hours, and says that delivery may repeat even inside the window. https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html A long job can extend its claim while it is alive.
- **Jobs that always fail:** one malformed address fails, returns, and fails again for ever, taking worker time each round. After a set number of attempts, move it aside to a dead-letter queue and alert a person. AWS teams alarm on *any* message there, because it means a bug. https://builder.aws.com/content/3EuRcgkTP1MI0c7zM8W6HL3WIqA/avoiding-insurmountable-queue-backlogs How often and how fast to retry is `retry-storms`; say so in a clause.
- **A slow provider holds workers too.** Moving the email out of the request protected the buyer. If all jobs share one queue, it has not protected the tickets: with the email provider at 20 seconds, each email job keeps a worker for 20 seconds, and ten workers finish half a job a second between them. So give each outside provider its own queue and its own workers. A dead email provider then delays only emails. `timeouts` applies the same reasoning to requests.
- **Figure 2** after the paragraph on choosing the expiry.

### 4. What a burst does to the queue
- **Point:** a queue turns a burst into a delay, and the delay can be calculated.
- **Reasoning:** work through the 10-worker row: 62 a second arrive, 20 leave, so the backlog grows by 42 a second and reaches 16,800 after 400 seconds. After the burst only 8 a second are spare, so draining takes 35 minutes. The last buyer of the on-sale waits 14 minutes for a ticket file, which is acceptable for a show next month and not for one starting in five minutes.
- **The spare capacity sets the recovery.** AWS gives the same sum: after an hour-long outage, clearing the backlog within another hour needs double the system's capacity for that hour. (AWS link above.)
- **Two different times, to keep apart.** *Backlog ÷ rate* is a forecast: how long a job joining now will wait. *Age of the oldest job* is what has already happened. When the burst ends, ten workers have served 8,000 of the 24,800 jobs that arrived, so the next in line came 129 seconds into the burst and is 4.5 minutes old, while the last one to join faces 14 minutes. The age therefore goes on rising after the burst has stopped, to 14 minutes, 14 minutes later. An alarm that is still getting worse does not mean that the burst continues.
- **Signal:** the age of the oldest waiting job. A count means nothing without a rate: 16,800 jobs is 14 minutes at 20 a second and 4.5 at 62. Age is what the customer experiences, and it also rises when workers have stopped altogether, when a forecast from the usual rate would look normal.
- **Figure 3 (signature)** here. **Check prompt 2** before it.

### 5. A queue adds no capacity
- **Point:** if arrivals exceed capacity for good, the backlog grows until something else breaks. The queue only delays the moment and hides it.
- **Reasoning:** the same jobs still need the same worker time. `queueing` showed waiting inside a request, where it is visible as a slow page. Here the page stays fast while the promise behind it gets older. Use the grown Balcony with 5 workers: each hour the oldest job is another 10 minutes old, and no page is slow. Fred Hebert's argument (2014): queues absorb temporary overload, and used against lasting overload they make failures rarer and larger. https://ferd.ca/queues-don-t-fix-overload.html
- **What follows:** size workers for the busiest period you must keep up with, plus room to recover. Decide the greatest age the promise allows, and what happens beyond it. Refusing work is `overload`.
- **Also when not to use one:** when the user needs the answer to continue (is the seat free?), when the work is short and reliable, or when nobody will look at the failures.
- Return to Figure 3 with its second preset.

### 6. The job that ran twice
Hand-off only.

## Figures
1. **What the buyer can be told.** *Form: horizontal time bars split by one draggable line.* The five steps with their durations. The reader drags each step before or after the reply. *Computed:* reply time, and the sentence the page may show, chosen by rule from what is before the line (seat committed, payment known, ticket exists). A failure switch ("email provider down") shows whether the purchase fails or finishes later. Durations illustrative. Start: everything before the reply, 1.0 s. Notice: with the payment before the line the reply takes 120 ms and says "you have paid"; with it behind, 20 ms and "seat held, payment being confirmed". The choice is between sentences as well as speeds.
2. **Two workers, one jobs table.** *Form: animated table with a claim clock per row.* Five rows (`waiting`, `claimed by W1 until 12:00:30`, `done`, `failed 5 times`). Buttons: claim, finish, crash W1, make W1 slow. Slider: claim length 5 to 120 s, start 30. *Computed:* a small deterministic state machine; counters for "jobs run twice" and "longest time a crashed job waited". Start: W1 has claimed job 3, W2 job 4. Notice: a crashed worker and a slow worker look the same to the table, and no claim length removes both costs.
3. **SIGNATURE: a burst meets a queue.** Uses the shared **queue simulator**, in a view that draws the backlog over time as a mountain. Specification for this lesson:
   - *Mode:* one queue served in order of arrival, N workers, fixed job time 500 ms, random (Poisson) arrivals with a fixed seed. The hour is simulated ahead of display and replayed in about 40 s. The backlog is drawn as a filled mountain whose colour shows the age of the jobs in it. One mark stands for 100 jobs and the legend says so.
   - *Starting state:* preset "on-sale", 10 workers, 12 arrivals/s throughout, 50/s more from minute 5 for 400 seconds. The full hour is already drawn, with the run for 20 workers as a second, overlaid outline. The time cursor stands at the end of the burst (11 min 40 s).
   - *Main control:* workers, 4 to 40, start 10. *Secondary:* burst size 0 to 40,000 jobs, start 20,000, always spread over 400 seconds; draggable time cursor; play, pause, reset. *Presets:* "on-sale" and "average above capacity" (5 workers, a steady 12/s, no burst, queue empty at the start).
   - *Readouts at the cursor:* age of the oldest waiting job (largest), backlog, wait ahead of a job joining now. *Readouts for the hour:* highest age reached, time to drain after the burst. Drain reads "not while 12/s arrive" when capacity is at or below 12/s.
   - *Second view on the same time axis:* age of the oldest job against time, with a movable line for "greatest age we promise" (start 5 minutes). It reports how many jobs broke the promise.
   - *Values to reproduce, within random variation:* 10 workers: backlog 16,800 at the cursor, oldest 4.5 minutes, joining now 14 minutes, highest age 14 minutes at about minute 26, empty at about minute 47. 20 workers: 8,800, highest age 3.7 minutes, drained 5.2 minutes after the burst. Second preset: 7,200 waiting and 10 minutes of age after the hour, both still rising.
   - *Notice:* from 10 to 20 workers, capacity doubles while drain time falls almost sevenfold, because the backlog is about half as large and only the capacity above 12/s drains it. The age keeps climbing after the burst has stopped.
   - *Stated simplification:* all jobs are the same length, and workers never fail.
   - *Differs from `queueing`:* there the control is load and the output is delay in steady state. Here the load changes with time and the output is backlog and recovery.

**Body table, not a figure (section 2): is the table still enough?** Four rows (throughput, isolation, independent readers, reading old items again) with the sign that you have reached it, and what a separate queue costs in return (saving job and order together, one more system to run). Reasoning, no numbers.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `job-queue` | Queue (of jobs) | A stored list of work that has been accepted and not yet finished. |
| `jobs-table` | Jobs table | A queue kept as rows in the application's own database, so a job can be saved in the same transaction as the data it concerns. |
| `producer` | Producer | The program that puts work into a queue. |
| `background-worker` | Worker (background) | A program that takes jobs from a queue and does them, outside any user's request. |
| `backlog` | Backlog | The work that has been accepted and is still waiting. |
| `drain-time` | Drain time | How long the backlog takes to disappear: its size divided by the capacity left over after new arrivals. |
| `acknowledgement` | Acknowledgement | The worker's report that a job is finished, after which the queue may forget it. |
| `job-claim` | Claim | A worker's temporary, expiring right to one job. |
| `at-least-once` | At-least-once delivery | A promise that no message is lost, at the price that some arrive more than once. |
| `dead-letter-queue` | Dead-letter queue | The place where jobs go after failing too many times, for a person to examine. |
| `seat-hold` | Hold (on a seat) | A temporary reservation that ends by itself unless the purchase completes. |

How long a hold lasts and what happens when it runs out belong to `workflows`. This worker is a program; the workers of `queueing` were anything that serves a queue. Say so in one clause.

## Terms and ideas assumed
Transaction, and why a card call stays outside it (`transactions`); seat status (`data-models`); row locks and waiting (`concurrency`); utilization, headroom, waiting (`queueing`); a timeout means unknown (`failover`); peak and average load (`estimating-load`).

## Misconceptions
- "A queue fixes overload." It fixes a temporary excess. Section 5 and the 5-worker preset.
- "Accepted means it will happen." Only if the job is saved with the order, claimed with an expiry, and watched for failure.

## Check prompts
1. (After section 2) *The server commits the order and then sends the payment job to a separate queue. It crashes between the two. What does the buyer have?* A saved order that no worker knows about: no payment, no ticket, and nothing that will ever notice.
2. (Before Figure 3) *On an evening with 12 jobs a second, a burst adds 50 a second for 400 seconds. Ten workers can do 20 a second. How does the drain time change with 20 workers?* The spare capacity after the burst goes from 8 to 28 a second, and the backlog left behind falls from 16,800 to 8,800. Drain time falls from 35 minutes to about 5, and not by half.

## Self-test questions
1. Which steps must finish before the reply? *Those without which the sentence shown to the user would be false.*
2. Why save the job in the same transaction as the order? *Otherwise a crash between the two leaves an order without its job, or a job without its order.*
3. Why must a claim expire, and what does that cost? *A dead worker never reports back, so its job must become available again. A slow worker looks the same, so some jobs run twice.*
4. Two queues hold 10,000 jobs each. Why might only one be a problem? *The count says nothing without the rate. The age of the oldest job shows how late the promise is.*
5. A queue's backlog is a little larger every week. What does room for a longer queue do? *It postpones the failure and makes it larger. Arrivals exceed capacity for good, so only more capacity or less work helps.*
6. When is a separate queue worth running? *When job traffic burdens the main database or must be isolated from it, or when many readers or a long history are needed.*
7. A burst ended five minutes ago and the oldest job is still getting older. Is something wrong? *Not necessarily. The workers are now reaching jobs that joined when the queue was longest. The age falls once those are done.*

## Contested or unknown
- How far a table inside the application's own database can serve as a queue depends on the workload and the tuning. No general limit was found.
- Whether newest-first is fairer than oldest-first during recovery. AWS describes setting old messages aside so that fresh ones are served first. It suits work that loses value with age and not tickets.

## Optional depth
1. **Fresh work first:** why a long backlog can be worth sidelining, with the AWS practice, and why it breaks any expectation of order.

## Hand-off
A server is restarted in the middle of a purchase, so its payment job goes to a worker. The worker calls the payment provider, £60 is taken for seat 14C, and the worker dies before saying so. The claim expires and a second worker picks up the same job: charge £60. Next: `idempotency`.

## Sources
- Queues Don't Fix Overload. Fred Hebert, 2014. https://ferd.ca/queues-don-t-fix-overload.html. Temporary against lasting overload.
- Avoiding insurmountable queue backlogs. David Yanacek, AWS, 2019. https://builder.aws.com/content/3EuRcgkTP1MI0c7zM8W6HL3WIqA/avoiding-insurmountable-queue-backlogs (the older Builders' Library address redirects here). Age as a measure, recovery capacity, dead-letter alarms, sidelining. The page shows only the first name; the surname comes from the linked profile name.
- Amazon SQS visibility timeout. AWS documentation, read December 2026. https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html. 30 s default, 12 h maximum, at-least-once.
- PostgreSQL documentation, SELECT, locking clause. https://www.postgresql.org/docs/current/sql-select.html. Skipping locked rows.
- Solid Queue 1.0 released. Rosa Gutiérrez, 37signals, 2024. https://dev.37signals.com/solid-queue-v1-0/. 20 million jobs a day, 800 workers, separate database. The page does not name the database product.
- Step durations, the 500 ms job, the burst and the grown Balcony are illustrative. The table was calculated for this outline.
