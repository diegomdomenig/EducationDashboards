# Outline: Why a system slows down before it is full (`queueing`, 3.1)

**Central question:** Why does a system that was fine at 70% busy become unusable a little later, before it is full?

Hard ideas (two only): (1) with uneven arrivals, delay rises sharply as the idle share shrinks; (2) many workers sharing one queue meet the sharp rise later, and have less room for error once there.

## After this lesson the reader can explain
1. Why requests wait even when a server is idle 30% of the time.
2. Why average time follows 1 / (1 - utilization) in the simplest model, and what that means for the last few percent.
3. Why 16 workers with one queue stay fast at 90% busy while a single worker does not, why the larger group is nearer to trouble than it looks, and where a queue for one worker remains inside a large system.
4. What headroom buys, and why a percentage of "busy" means nothing until you know the number of workers and the period it was averaged over.
5. Why enlarging the busiest part moves the queue and does not remove it.

## Opening
`concurrency` ended with Balcony correct, part of the price being waiting, and then the site becoming popular. Pick that up with the smallest possible case. Take one server process on one core of Balcony's machine, which finishes one request before it starts the next. At 50 ms per request it can finish 20 a second. In March it receives 14 a second and answers in 167 ms on average. In June it receives 19 a second, about a third more, and answers in a full second. Nothing broke, no code changed, and the process still has idle moments. (Illustrative; computed from the model in section 2.) State the question: where did the extra 830 ms come from?

## Corrections from the simulator
These replace any different number below.
- The engine gives 148.5 ms (4 workers) and 68.5 ms (16 workers) at 90% busy. Take displayed values from the engine, so that text and figure round the same way.

## Sequence

### 1. A worker that is idle a third of the time still has a queue
- **Point:** spare capacity on average does not mean a free worker when you arrive.
- **Reasoning:** define worker (something that takes one request and finishes it before starting the next; here a server process, one per core) and utilization (share of time it is busy): 14 per second × 0.05 s = 0.7. If requests came exactly every 71 ms and each took exactly 50 ms, nobody would wait, right up to 20 per second. Visitors do not coordinate. Some gaps are 5 ms and some 300 ms. Two requests close together overlap, so one waits. The idle time that comes later cannot be used to serve it earlier: capacity cannot be stored. That asymmetry is the cause of all queueing here.
- **Numbers at the same 70% (exact, one worker, mean 50 ms):** even arrivals and equal jobs 50 ms; random arrivals and equal jobs 108 ms; random arrivals and random job sizes 167 ms; the last case arriving in groups of five 500 ms.
- **Figure 1.** Check prompt 1 goes before it.

### 2. Halve the idle time and the delay doubles
- **Point:** average time = time for the work itself / (1 - utilization).
- **Reasoning:** say what the model is: one worker, one queue without a limit, arrivals independent of each other, job sizes random (exponential). Show $T = \dfrac{S}{1-\rho}$ and read it out: the time a request takes is the time for its own work divided by the share of time the worker is idle. At 70% the idle share is 0.3, giving 167 ms. At 90%, 500 ms. At 95%, 1 s. At 99%, 5 s. Each halving of the idle share doubles the time. Then the intuition for the shape: a queue shrinks only during spare capacity, so what matters is the spare capacity left, and going from 95% to 99% removes four fifths of it.
- **Link to 1.2:** requests in progress = rate × time: 18 per second × 0.5 s = 9 requests inside at 90%.
- **The slow few:** in this model the 99th percentile is about 4.6 times the mean, so 2.3 s at 90%. Averages understate it, as `latency-throughput` said.
- **Source for the model and the number in progress, ρ/(1-ρ):** Brooker 2021. His page prints one denominator as "1-p"; the examples confirm 1-ρ.
- **Figure 2 (signature)** starts here, set to one worker.

### 3. One slow job makes many people wait
- **Point:** uneven job sizes lengthen the queue at the same utilization.
- **Reasoning:** at 90% busy, equal 50 ms jobs average 275 ms. If nine in ten jobs take 10 ms and one in ten takes 410 ms (the mean is still 50 ms), the average is about 1.6 s. Quick requests stand behind the long one. Practical consequence: one report export that shares workers with page views harms page views although the utilization graph is unchanged. Separating slow work is taken up in `queues` and `timeouts`; one sentence.
- **Condition:** this holds because each worker finishes what it started. A core that switches rapidly between several jobs protects short jobs from long ones. It gives no protection from too much total work: the rise in section 2 remains.
- Short section. It is a consequence of idea 1.

### 4. Sharing one queue among many workers delays the sharp rise
- **Point:** with more workers on one queue, someone is nearly always about to become free.
- **Reasoning:** at 90% busy with one worker, a new arrival finds it busy 90% of the time. With 16 workers all 16 must be busy, which happens 59% of the time. A worker then comes free about every 3 ms (50 / 16), but there is usually a line ahead. Those who wait at all wait 31 ms on average, against 500 ms with one worker. Give the results and no formula: at 90%: 500 ms, 69 ms, 51 ms for 1, 16 and 96 workers. At 99%: 5 s, 348 ms, 96 ms.
- **Consequence for the title question:** "70% busy" is slow for one worker (167 ms) and invisible for 16 (51 ms). A utilization figure on its own cannot say whether a system is fine.
- Say what "one queue" requires: any free worker can take the next request. Cores in one machine roughly satisfy that. Separate machines do not by themselves; `load-balancing` picks this up.
- **Where one-worker queues remain:** a large system still contains places where only one thing can happen at a time: a row that every purchase must lock, a program that does one thing at a time, a log written in order. Take the `places_left` row of a standing show (`transactions`). If each purchase holds its lock for 50 ms on average, at most 20 purchases a second can pass, however many cores the servers have. At 18 a second the row is 90% busy and a purchase already spends about 500 ms on it, waiting included, by the one-worker formula. So look for the resource with the fewest workers as well as the busiest one.
- **Figure 2** again: the reader raises the number of workers, and the curves already seen stay on the plot for comparison.

### 5. The larger group gives less warning
- **Point:** the curve stays flat for longer, so less growth is left when it starts to rise.
- **Worked numbers (exact):** ask when average time reaches 75 ms, one and a half times the work itself. One worker gets there at 33% busy, 16 workers at 92%, 96 workers at 98%. Load can then still grow by 200%, 9% and 2% before arrivals exceed capacity. A team watching response time sees nothing wrong until almost nothing is left. So watch utilization as well as delay, and decide the ceiling in advance.
- **Figure 3.**

### 6. Headroom is capacity bought for the moments you did not predict
- **Point:** headroom is a deliberate cost, chosen for uncertainty as well as for queueing.
- **Reasoning with stage B:** 1,150 requests per second at peak × 50 ms = 57.5, about 58 busy cores. With 64 cores the model still predicts about 52 ms on average, at 90% busy. A 12% error in the traffic estimate puts it over capacity. About 90 cores gives 65% busy. Hence honest wording: for a pool this large the margin does little for the average wait. It is there because the estimate may be wrong, because arrivals bunch, and because a machine may be missing. For the one-worker places of section 4, the margin is what keeps the wait short.
- **Averages over time hide the same thing:** Gregg says utilization beyond about 70% can begin to be a problem, and that a 70% average can hide short bursts at 100%. He reports a customer whose five-minute averages never passed 80% while the processors hit 100% for seconds at a time. https://www.brendangregg.com/usemethod.html
- 65-70% is a rule of thumb, not a law. State when less is fine: work nobody is waiting for can run at nearly 100%.

### 7. Fix one queue and the next one appears, and past full there is no steady state
- **Point:** the limit belongs to the busiest resource, and a queue without a limit turns too much work into delay for everybody.
- **Bottleneck moves (exact in the model, parameters illustrative):** each request needs a server core (16 cores, 50 ms, so at most 320/s) and then the database (8 workers, 20 ms, at most 400/s). At 300/s requests wait 36 ms for a core and 4 ms for the database. Double the cores and traffic grows to 380/s: the wait for a core vanishes and the wait for the database becomes 42 ms, at 95% busy. The new ceiling is 400, not 640.
- **Past full:** one worker, 22 arrivals per second against 20 completions. The queue grows by 2 every second. After ten minutes 1,200 requests wait, and a newcomer waits a minute. Everyone suffers equally, and no request is refused. When load returns to 14/s the queue drains at 6/s and takes another 200 s. This assumes that visitors wait patiently. Real ones reload the page, so a slow system creates load of its own; `retry-storms` follows that. Whether to refuse some requests is `overload`. One sentence each.
- **Figures 4 and 5.**

## Figures

1. **The same 70%, four arrival patterns.** *Form: aligned timeline strips.* Four rows, 3 seconds each. Each row has arrival ticks above and the worker's busy blocks below, with waiting time drawn as a thin tail before each block. Rows: even and equal; random arrivals, equal jobs; random arrivals, random jobs; the same in groups of five. At the right, long-run average time: 50, 108, 167, 500 ms. *Reader changes:* a "new random draw" button, and hover on a job shows arrival, wait and work. *Computed:* strips are simulated with a fixed seed, right-hand averages are calculated from the model. Label strips illustrative. *Notice:* idle gaps and waiting requests occur in the same row.

2. **SIGNATURE: live queue. Uses the shared queue simulator.** Specification for what it must show here:
   - **Layout, two coordinated views.** Left: arrivals entering from the left as small dots, one queue, a block of workers (a grid, one cell each, filling as the job progresses), dots leaving on the right. Right: average time in system against utilization, 0 to 100%, vertical axis 0 to 1,000 ms with values above it shown as an arrow with a number. The curve for the chosen worker count is drawn in colour, with a marker at the current load. Curves for worker counts chosen earlier stay as grey lines, each labelled with its count and carrying its own small marker at the same load. A short tick on every curve shows where it crosses 75 ms, which prepares Figure 3.
   - **Points left by the run:** each completed 60 simulated seconds leaves one point on the plot at its load and measured average, so running the queue at several loads draws the rise beside the calculated curve. Reset clears the points and the grey curves.
   - **Starting state:** 1 worker, 70% busy (14 requests/s), arrivals random (independent, Poisson), job sizes random (exponential, mean 50 ms), each job run to completion, queue without limit, first in first out, prefilled from a steady state, paused until the reader presses play. No grey curves yet. Fixed seed.
   - **Controls:** utilization slider 10% to 99% in steps of 1 (main control), workers 1 / 4 / 16 / 96, play, pause, reset. Load is set as a percentage of capacity, so changing workers keeps utilization the same and scales the arrival rate (14, 56, 224, 1,344 per second at 70%).
   - **Time scale:** slow motion, with the factor printed on the figure ("1 second here is 10 seconds on screen"). Choose the factor per worker count so that motion is legible.
   - **Readouts:** arrivals per second, capacity per second, requests waiting now, requests in progress, average time over the last 60 simulated seconds, calculated long-run average, calculated 99th percentile.
   - **Values it must reproduce (calculated average, ms):**

     | Workers | 50% | 70% | 80% | 90% | 95% | 99% |
     |---|---|---|---|---|---|---|
     | 1 | 100 | 167 | 250 | 500 | 1,000 | 5,000 |
     | 4 | 54 | 68 | 87 | 149 | 273 | 1,272 |
     | 16 | 50 | 51 | 55 | 69 | 99 | 348 |
     | 96 | 50 | 50 | 50 | 51 | 55 | 96 |

   - **Warning for the builder:** close to full, a simulated queue takes very long to settle (one worker at 99%: many minutes of simulated time). The simulated and calculated averages will differ there. Show both and label them. Never adjust the simulation to agree.
   - **Notice:** with one worker, moving from 70% to 95% adds 25 points of load and multiplies time by six. Then switch to 16 workers at the same 95% and compare the two markers: 1,000 ms and 99 ms.
   - *Illustrative:* "Simulated in your browser; calculated averages from the standard model (random arrivals, exponential job sizes)."

3. **How much growth is left when it first feels slow.** *Form: static-looking horizontal range chart with one slider.* Rows for 1, 4, 16 and 96 workers on a 0-100% utilization axis. On each a mark where average time reaches the threshold, and the bar from there to 100% labelled with the remaining growth in load. At the starting threshold 75 ms: 33% (+200%), 75% (+34%), 92% (+9%), 98% (+2%). *Reader changes:* the threshold, 60 to 200 ms. *Computed.* *Notice:* larger groups get later warnings and shorter ones.

4. **Two resources in a row.** *Form: two connected queues with a stacked bar of where a request's time goes.* Not the shared simulator: a calculated diagram, no moving dots. *Reader changes:* server cores 16 / 32, database workers 8 / 16, traffic 100 to 700 per second. Start: 16 cores, 8 database workers, 300/s. *Computed* from the standard model; capacities illustrative. Readout: ceiling of the whole system (320, 400, 640...) and which part sets it. Above the ceiling, show "never settles" and no number. *Notice:* after doubling the cores the ceiling is 400.

5. **A queue with no limit during ten bad minutes.** *Form: area chart over time.* Arrivals (14/s, then 22/s for 10 minutes, then 14/s) as a line over the capacity line of 20/s; below it the queue length, which peaks at 1,200 and needs 200 s to empty. *Reader changes:* overload rate 18 to 30/s. *Computed* by simple accounting that ignores randomness; say so. *Notice:* waiting continues after the overload ends. Below 20/s this simple chart shows no queue, although Figure 2 shows one; the caption says which effect each figure isolates.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `worker` | Worker | Something that takes one piece of work and finishes it before starting the next, such as a server process. |
| `utilization` | Utilization | The share of time a resource is busy, or the share of its capacity in use. |
| `waiting-queue` | Queue (waiting line) | Work that has arrived and is waiting for a free worker. |
| `headroom` | Headroom | Capacity kept unused on purpose, to absorb uneven arrivals, wrong estimates and lost machines. |

Left to others: the queue as a component between programs (`queues`), bounded queues and refusing work (`overload`).

## Terms and ideas assumed
Latency, throughput, percentile, bottleneck, requests in progress = rate × time (`latency-throughput`); average and peak, processor time per request (`estimating-load`); holding a lock while others wait, `places_left` (`transactions`, `concurrency`), recalled in half a sentence. The curriculum lists the first two as dependencies.

## Misconceptions
- "How busy a server is tells you, on its own, whether it is fine." It depends on the number of workers, how uneven the work is and the averaging period.
- "Below 100% nobody waits." True only for perfectly even work.
- "Bigger groups are safer at high utilization." They are faster at high utilization and closer to the edge.

## Check prompts
1. *A core is idle 30% of the time. Can a request still find a queue?* Yes. Idle time in one second cannot serve a request that arrived in another.
2. *One worker goes from 90% to 95% busy. What happens to the average time?* It doubles, from 500 ms to 1 s, because the idle share halves.

## Self-test questions
1. Why does a server with spare capacity on average still make requests wait? *Arrivals bunch and jobs vary. Unused time cannot be saved for later.*
2. In the one-worker model, what does going from 80% to 90% busy do to average time, and why? *It doubles. Time is the work divided by the idle share, and that falls from 20% to 10%.*
3. Two systems are both 90% busy with 50 ms requests. One averages 500 ms and the other 51 ms. How? *The first has one worker. The second has many workers sharing one queue, so one of them comes free every moment.*
4. Why is a flat response-time graph weak evidence of safety for a large group of workers? *With 96 workers, time barely moves until about 98% busy, when only about 2% growth is left.*
5. A five-minute average shows 70% processor use, yet users report pauses. How can both be true? *The average can contain seconds at 100%, during which a queue forms.*
6. A site has hundreds of idle cores, yet purchases for one show take half a second. What should be checked? *Whether they all need something that only one can hold at a time, such as a lock on one row. That is a queue with one worker, whatever the number of cores.*
7. Why can waiting continue after a traffic peak has passed? *The backlog drains only with the spare capacity left over from normal traffic.*

## Contested or unknown
- 65%, 70% or 80% as a target are habits, not derived results. The right figure depends on workers, variability and what a slow minute costs.
- Real traffic is not independent: page loads send groups of requests, and slow systems make users retry or leave. The model leaves this out. Real job sizes are often more uneven than exponential, which makes waiting longer.
- Real servers mix the two ways of working: a process may finish one request at a time while the operating system shares cores among processes. The model takes one process per core.

## Optional depth
1. **How variability enters.** For one worker, waiting = ρ/(1-ρ) × S × (1 + C²)/2, where C² measures how uneven job sizes are: 0 for equal jobs, 1 for exponential, 5.76 for the 10 ms / 410 ms mix. (Pollaczek-Khinchine formula. Textbook result, no page opened.)
2. **Order of service.** Serving the newest first gives most people a shorter wait and a few a very long one. Points to Rose 2024 and to `overload`.

## Hand-off
Stage B needs about 58 busy cores at peak, or about 90 with headroom. Balcony has one machine. Buy a bigger one, or a second one? Next: `stateless-servers`.

## Sources
- Latency Sneaks Up On You. Marc Brooker, 2021. https://brooker.co.za/blog/2021/08/05/utilization.html. One-worker model, ρ/(1-ρ), high percentiles as an early sign of overload. (Title from memory; confirm on the page.)
- Queueing: An interactive study of queueing strategies. Sam Rose, 2024. https://encore.dev/blog/queueing. Queues smooth bursts; first-in-first-out serves requests already abandoned.
- The USE Method. Brendan Gregg. https://www.brendangregg.com/usemethod.html. Utilization, saturation, 70% remark, averages hiding bursts.
- All times were calculated for this outline from the standard one-worker and many-worker models (M/M/1, M/M/c, M/G/1, batch arrivals). Figure code should recompute them.
