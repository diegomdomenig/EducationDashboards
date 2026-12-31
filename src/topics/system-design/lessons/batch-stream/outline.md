# Outline: Batch or stream: when to compute the totals (`batch-stream`, 5.4)

**Central question:** When should you recompute everything, and when update as events arrive?

One hard idea: an event has two times, when it happened and when it arrived, so a total by the first is never certainly complete. Keep this the lightest lesson of the section.

## After this lesson the reader can explain
1. Why a report should not run against the database that sells tickets, and how much less an analytical database reads for it.
2. What a batch job gives (a fixed input, a result that can be computed again) and what it costs (age).
3. Why totals must be grouped by when things happened, and why nobody can know for certain that all of an hour's events have arrived.
4. How a cut-off trades delay against wrong totals, and what to do with events that miss it.
5. How to decide how fresh a number has to be, by asking what somebody would do differently.

## Opening
Picks up from `event-logs`: organizers want totals from the log. Two requests arrive on one morning. A venue manager wants to know at 19:50 how many people came in during the last ten minutes, and whether the rate is still rising. Above 400 in ten minutes the doors cannot cope, and a second entrance has to open (illustrative). The accountant wants last month's sales by show, correct to the penny, and does not mind waiting until tomorrow. Both are "count the events". Building either one the way that suits the other fails: the accountant's method answers the manager after the show has begun, and the manager's method gives the accountant a number that was never checked.

## Fixed examples (all illustrative)
**Sales.** 200,000 orders a day, 6 million in a 30-day month. At about 5 KB per order with all its rows (the 1 GB a day from `sharding`), a month is about 30 GB.

**Scans.** One show with 1,500 ticket scans between 19:00 and 20:00, in ten-minute windows:

| Window | True | Of which door C | Shown at 19:55 | Shown at 20:15 | Next day 09:05 |
|---|---|---|---|---|---|
| 19:00 | 60 | 12 | 60 | 60 | 60 |
| 19:10 | 120 | 24 | 120 | 120 | 120 |
| 19:20 | 240 | 48 | 240 | 240 | 240 |
| 19:30 | 420 | 84 | 336 | 420 | 420 |
| 19:40 | 480 | 96 | 384 | 480 | 480 |
| 19:50 | 180 | 36 | still filling | 168 | 180 |

Door C handles a fifth of the scans. Its scanner loses signal at 19:30, keeps scanning, and sends all 216 stored scans at 20:12. One handheld with 12 scans from the last window is switched off and sends them at 09:00 the next morning. All other scans arrive within seconds. The last three columns assume that late scans amend the totals. A window that closes and drops late scans can stay lower (section 5). In truth both 19:30 and 19:40 pass the manager's 400. At 19:55 neither appears to.

## Sequence

### 1. Reports do not belong on the database that sells tickets
- **Point:** a report reads many rows and few columns, the opposite of a purchase, so give it its own copy in a suitable layout.
- **Reasoning:** recall the analytical database from `choosing-database` in a sentence and give the arithmetic. Summing a month on the leader reads about 30 GB beside the buyers' queries, and pushes the pages they need out of memory. A follower (`replication`) moves the load and still reads whole rows. Stored by column, the same question touches only show id and price: about 16 bytes × 6 million = 96 MB, some 300 times less, before compression.
- **How it is filled:** the report is one more reader of the event log.
- **Figure 1** here. Keep this section short.

### 2. Batch: compute it all again
- **Point:** a batch job takes an input that no longer changes and writes a complete result. That makes it easy to trust and easy to repeat.
- **Reasoning:** each night, read yesterday's events and *replace* yesterday's totals. Because it replaces and does not add, running it twice is harmless (`idempotency`), and a crash is cured by starting again. The same property lets very large jobs run on many machines: Google's MapReduce (2004) hid the splitting, scheduling and failed machines from the programmer, for jobs of many terabytes on thousands of machines. https://research.google/pubs/mapreduce-simplified-data-processing-on-large-clusters/
- **Cost:** the result is as old as the last run. Running more often costs more than it first seems. Recomputing *today's* total reads all of today's orders so far, about 100,000 on average. Every hour that is 2.5 million rows a day, and every minute 144 million, to follow 200,000 new ones. Once a day it reads those 200,000, exactly as many as a method that handles each order once, and nothing has to run in between.
- **Figure 2** here.

### 3. Stream: add each event as it comes
- **Point:** a stream computation keeps a running result and never finishes.
- **Reasoning:** the count for the current ten minutes goes up by one with each scan. Work is proportional to new events, and the answer is seconds old. In return the program holds state that has to survive a crash together with its position in the log. It must also recognize a scan delivered twice. And it is asked for "the total for 19:40 to 19:50" without ever being told that the window has ended. That last demand is the hard one.
- **Check prompt 1** here.

### 4. Two clocks
- **Point:** to say when people came, group by when the scan happened and not by when it arrived. (Arrival time is right for questions about the system itself, such as messages received per minute.)
- **Reasoning:** at 20:12 door C sends 216 scans. Counted by arrival, the 20:10 window shows a rush of 216 people at a show that began at 20:00, and the 19:40 window stays at 384 for ever, below the 400 that mattered. Counted by the time stamped at the door, every scan lands in its true window, and history changes: the 19:40 total goes from 384 to 480 after it was shown. So the right grouping gives numbers that move. (A single running total of people inside would hide all this, since it is the same under both clocks. The question about the *rate* is what needs the time of each scan.)
- **This is general.** The Dataflow paper (Google, 2015) uses a phone taken out of coverage while its owner watches videos: the system has no practical way of knowing when the data will come. https://www.vldb.org/pvldb/vol8/p1792-Akidau.pdf Many people have seen the effect in web statistics: Google Analytics says processing can take 24 to 48 hours and that reports may change in that time. https://support.google.com/analytics/answer/11198161
- **A caution:** the time of the event comes from a device clock, which can be wrong (`failover`). Record both times.
- **Figure 3 (signature)** here.

### 5. How long to wait for stragglers
- **Point:** at some moment you act as if a window were complete. That moment is a choice between lateness and error, and no choice removes both.
- **Reasoning, on the 19:40 window:** close it five minutes after it ends (19:55) and it reads 384, which is 20% short and on the wrong side of 400. Wait 25 minutes (20:15) and it is right, and too late to open another entrance. The same 25 minutes fail the 19:30 window, which then closes at 20:05, seven minutes before door C reconnects, and stays at 336 of 420. It would have needed 32. For the 19:50 window even an hour misses 12 scans, and only waiting until morning finds them. A nightly job is not exempt: run at 01:00, it misses the same 12.
- **Watermark:** the system's running estimate, "I have probably seen everything up to this time". The paper names both ways it goes wrong: too fast, and late data arrives behind it; too slow, and one delayed item holds everything back.
- **So separate showing from closing.** Show a provisional number early, correct it as scans come in, and decide what happens after the final cut-off: ignore the late event, amend the total or record a separate correction. The manager gets "at least 384 and rising, door C silent since 19:30", which is enough to open the entrance. Knowing which *source* is silent helps more than a longer wait.
- **The signal to watch:** how far the watermark trails the clock.

### 6. Correcting last week, and choosing
- **Point:** either method can repair a mistake if the raw events were kept. Freshness should be paid for only where it changes a decision.
- **Repair:** last week's totals counted refunds as sales. Batch: fix the code, rerun seven days, replace seven results one after another. Stream: replay into a second table and switch, as `event-logs` showed (one sentence, within the same limit on how far back the log goes). The difference is what readers see meanwhile: a week that is partly repaired, or the old numbers until all the new ones are ready.
- **Choosing:** ask what somebody will do differently with a number that is a minute old. A venue opens a door: stream. An accountant pays an invoice: batch. A dashboard that is looked at on Mondays: batch, however modern a stream would look.
- **For Balcony:** sales reports nightly. Arrivals live, with one definition of the total: the number is marked provisional, late scans amend it, and it is declared final at noon the next day. There is no second program that replaces it overnight.
- **Why only one definition:** two programs for one number must agree, and they drift. The Dataflow paper reports a team whose fast approximate results were corrected nightly by a batch job: its customers stopped trusting the fast numbers, and it rebuilt the system so that the fast path was right. Running one definition in both modes was a motive for that work.
- **Figure 4** here.

### 7. The purchase nobody finished
Hand-off.

## Figures
1. **What a report has to read.** *Form: grid of cells, rows as orders and columns as fields.* Toggle row layout and column layout; pick a question (monthly total by show, one full order). *Computed:* bytes read, from 5 KB per order and 8 bytes for each of the two needed fields. Start: monthly total, row layout, 30 GB. Notice: the winner reverses for "one full order". Sizes illustrative.
2. **The price of freshness.** *Form: log-scale line chart with a slider.* Horizontal: refresh interval, from one day to one minute. Vertical: rows read per day. Main line: recomputing today's total, 100,000 × (n + 1) rows for n refreshes a day with sales spread evenly (200,000 daily, 2.5 million hourly, 144 million each minute). Flat line: updating with each order (200,000). Thin grey line, labelled "naive: the whole month each time": 6 million, 144 million, 8.6 billion. *Computed.* Start: hourly. Notice: at a daily interval the two methods read the same, which is why nightly jobs are common. The gap opens as the interval shrinks. A label on the flat line states that it needs a process running all the time.
3. **SIGNATURE: when it happened, when we heard.** *Form: time-against-time plane.* Horizontal axis: time of the scan, 19:00 to 20:00. Vertical axis: time of arrival, 19:00 to 20:30, with a break and a strip for 09:00 the next day. Each of the 1,500 scans is a small dot. Most lie on the diagonal. Door C forms a horizontal line of dots at 20:12, the handheld a short one in the strip above. Under the plane, sharing the horizontal axis, six bars show the totals by window, with the true total as an outline and a line at 400, "open a second entrance".
   - *Main control:* a draggable horizontal line, "now", which reveals the dots below it and fills the bars. *Second control:* the wait before a window closes, 0 to 60 minutes, drawn as a sloping band above the diagonal; dots that arrive above the band are marked late. *Toggle:* group by time of scan / by time of arrival. *Toggle:* late scans are dropped / amend the total.
   - *Computed:* bars, scans missed, share wrong, and delay of each window, from the table above. Dot positions within a window are generated with a fixed seed.
   - *Start:* now = 19:55, wait = 5 minutes, grouped by time of scan, late scans dropped. The 19:40 bar shows 384 of 480, under the line it should have crossed.
   - *Notice:* lengthening the wait to 25 minutes completes that bar, leaves the 19:30 bar short, and delays the first three windows by 25 minutes although they were complete at once. (The reader must move "now" past 20:15 to see it.) Grouped by arrival, a false rush appears at 20:10. (Extend the bars' axis to 20:20 in this mode.)
   - Illustrative data. Build as SVG or canvas, with the sweep of "now" animated once on pressing play. Colour door C and the handheld, and keep other dots grey.
4. **Repairing last week.** *Form: two stepped lanes side by side.* Seven day-blocks with wrong totals. Left, a batch rerun replaces the blocks one by one. Right, a replay fills a second row of blocks while the old row stays in use, then a switch. One stepper drives both. *Computed:* the weekly sum a reader sees at each step in each lane, against the true sum. Start: step 4 of 7, where the left sum mixes repaired and wrong days and the right one is still wrong throughout. Notice: the left lane gives a sum in between that was never true, and the right lane changes once. Illustrative numbers.

Do not use the shared simulators here. The preceding lesson's signature shows positions in one log. This one shows two times, so do not draw the log strip again.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `batch-job` | Batch job | A computation over an input that no longer changes, which ends with a complete result and can be run again. |
| `stream-processing` | Stream processing | A computation that updates its result with each arriving event and never ends. |
| `time-window` | Window | A stretch of time over which events are grouped into one total. |
| `event-time` | Event time | When something happened. |
| `arrival-time` | Arrival time | When the system heard of it. Called processing time in much of the literature. |
| `watermark` | Watermark | A running estimate of the time up to which all events have probably arrived. |

Storage by column is part of `analytical-database` (`choosing-database`), and replay is `event-replay` (`event-logs`). Reuse both terms.

## Terms and ideas assumed
Pages and memory (`storage-engines`); follower, lag (`replication`); analytical database, stored by column (`choosing-database`); machine clocks disagree (`failover`); idempotent (`idempotency`); event, log, position, replay, retention (`event-logs`).

## Misconceptions
- "Real time is better." It costs a program that never stops and numbers that change. It pays only when somebody acts on them.
- "If we wait long enough, the total is final." There is no length of time that guarantees it.

## Check prompts
1. (End of section 3) *A stream program crashes and restarts. It saved its total but not its position in the log. What goes wrong?* It reads some scans again and counts them twice. Total and position have to be saved together.
2. (Before Figure 3) *At 20:12 a door sends 216 scans made between 19:30 and 20:00. What should the chart for 20:10 show?* Nothing new. Those people entered earlier, so earlier totals should change.

## Self-test questions
1. Why does a nightly job that replaces yesterday's totals survive a crash easily? *It can be run again from the same input and gives the same result.*
2. Why is a count by arrival time misleading? *It shows when messages came, so a repaired connection looks like a rush of people.*
3. What does a watermark claim, and why can it be wrong? *That everything up to a certain time has arrived. It is an estimate, since a silent device cannot announce what it still holds.*
4. How do you choose the cut-off? *By comparing the harm of a late answer with the harm of an incomplete one, for the decision being made.*
5. Recomputing today's total once a day reads no more than updating it with every order. Why does recomputing every minute read so much more? *Each run reads the whole day so far again, so the same orders are read hundreds of times.*
6. A dashboard is refreshed every second and read once a week. What would you change? *Compute it nightly. The freshness costs a permanent process and changes no decision.*
7. What must be true for a bug in past totals to be repaired by either method? *The raw events still exist.*

## Contested or unknown
- Whether separate batch systems are still needed. The Dataflow authors reserve "batch" and "stream" for kinds of engine and describe the computation in one model. In practice many organizations still run both.
- How complete is complete enough is a business judgement with no general number.

## Optional depth
1. **Correcting a number somebody already used:** replace the total, or send the old value as a subtraction and the new one as an addition, and why sums further down the line need the second.

## Hand-off
Readers can compute how many purchases happened, and even how many have a charge and no ticket. None of them makes such a purchase finish. Next: `workflows`.

## Sources
- The Dataflow Model. Akidau et al., PVLDB 8, 2015. Abstract: https://research.google/pubs/the-dataflow-model-a-practical-approach-to-balancing-correctness-latency-and-cost-in-massive-scale-unbounded-out-of-order-data-processing/ ; paper: https://www.vldb.org/pvldb/vol8/p1792-Akidau.pdf. Text read for: two times (1.3), offline phone (footnote 6), watermark too fast and too slow (2.3), the team whose customers lost trust (3.3).
- The world beyond batch: Streaming 101. Tyler Akidau, 2015. https://www.oreilly.com/radar/the-world-beyond-batch-streaming-101/. Readable introduction to the two times. (Added.)
- MapReduce. Dean and Ghemawat, OSDI 2004. https://research.google/pubs/mapreduce-simplified-data-processing-on-large-clusters/. Batch on many machines. Only the abstract was read.
- Data freshness, Google Analytics help, read December 2026. https://support.google.com/analytics/answer/11198161. 24 to 48 hours, reports may change.
- All scan and size figures are illustrative and were made for this outline. No sourced figure for the saving from column storage is used, so label the 300-fold example as arithmetic.
