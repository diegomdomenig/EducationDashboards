# Outline: Retry storms: why a system stays down after the cause is gone (`retry-storms`, 6.2)

**Central question:** Why can trying again keep a system broken after the original fault is fixed?

Hard ideas (two only): (1) retries multiply, through layers and in time; (2) a trigger starts a failure and a separate loop sustains it.

## After this lesson the reader can explain
1. How three attempts at each of three layers become 27 calls, and why the fault decides when that happens.
2. What random waits fix, what they do not fix, and what a retry budget adds.
3. Why a system can do full-speed work and complete nothing useful.
4. Why a system can be stable at one load, and at a higher load be one short spike away from an outage that does not end.
5. Why recovery needs less load than normal, or a break in the loop, and why "the cause is fixed" is not enough.

## Opening
A thirty-second spike hits Balcony's search. The spike ends. Traffic is back to an ordinary 140 requests a second, on servers built for 200. Ten minutes later search is still answering nobody, every worker is busy, and there is no fault left to find. Then connect to 6.1, which ended with every cut-off caller asking again: here too each call was cut off after one second, exactly as it should be, and each cut-off call was tried again. The lesson takes that habit apart first on the payment call, where 6.1 left it, and then on search, where it does the lasting damage. (Search answers from its own index on its own few servers, so it makes a small, clean model.)

## Corrections from the simulator
These replace any different number below.
- A 2-second spike stayed down in 9 of 10 runs. Do not write that it goes either way.

## Sequence

### 1. One click, twenty-seven calls
- **Point:** retries at several layers multiply. They do it only when something is already wrong.
- **Reasoning:** an agent's proposal (constructed, labelled): "To make checkout robust, allow up to three attempts in the browser, in the server and in the payment client library." Each line is reasonable. Together, a provider that fails every call receives 3 × 3 × 3 = 27 calls for one click. At 50 purchases/s (from `timeouts`) that is up to 1,350 calls/s. While all is well the same code sends exactly 50, so no ordinary test shows it.
- **The key does not help here:** the idempotency key makes 27 calls charge once. It does nothing about the cost of answering 27 calls. Harmless for the money is a different property from harmless for the load.
- **Evidence:** Amazon gives a five-layer stack with three tries at each layer: 243 times the load on the database. https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter . (The article says "retries"; 3^5 = 243 counts three attempts per layer. Say "attempts".)
- **First repair:** retry at one layer, usually the one that knows whether the job is still wanted, and let the others report failure at once.
- **When a retry is right:** a rare, random, brief fault. If one call in 1,000 is lost, one more attempt turns 0.1% failures into 0.0001% at 0.1% extra load. The trouble is that the caller cannot tell this case from an overloaded service.
- **Figure 1.**

### 2. Everyone tries again at the same moment
- **Point:** waits must grow and be random; and a budget must cap the total, since waiting only postpones.
- **Reasoning, waits:** 1,000 calls fail together. Fixed waits bring back 1,000 together. Growing waits (1 s, 2 s, 4 s) space the waves out and keep them waves. A random wait between zero and the growing limit spreads them. Rule in words: wait a random time between zero and a limit that doubles with each attempt, up to a cap. In Brooker's simulation of 100 clients competing for one database row, adding randomness cut the number of calls by more than half (2015). https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/
- **Reasoning, budget:** if new work keeps arriving, delayed retries only arrive later; the long-run rate is still up to three times normal. A budget ties retries to successes: each success earns a tenth of a retry, so ten successes pay for one. When most calls succeed, nearly all failures may be retried. When everything fails, the extra load is about 10%. Google's per-client budget: growth close to 3 times falls to 1.1 times. https://sre.google/sre-book/handling-overload/ ; Brooker's comparison https://brooker.co.za/blog/2022/02/28/retries.html
- **Its cost:** during a partial fault, some calls that a retry would have saved now fail. And a budget kept by each caller works poorly when there are very many callers with little traffic each, such as browsers (Brooker's own caveat).
- **Figure 2.**

### 3. Full speed, no result
- **Point:** throughput can stay at the maximum while useful work falls to zero.
- **Reasoning:** Balcony's search, as a model: 10 workers, 50 ms per request, so 200/s at most. Ordinary load 140/s, which is 70% busy, average time 54 ms. Callers give up after 1 s and may make three attempts. The spike raises load to 300/s for 30 s. The queue passes 200 waiting requests in 2 s. From then on every request at the front has already waited longer than a second. Its caller has gone and sent another. The server cannot know, and serves it anyway. All 200 answers each second go to nobody.
- Name goodput: answers that arrive while someone still wants them.
- **Without retries** the same spike leaves a queue of 3,000 that drains at 60/s, and service returns about 47 s after the spike ends. That is the ordinary cost of a spike.

### 4. The spike ends and the failure does not
- **Point:** the trigger and the loop are different things. The loop keeps itself going, at normal load.
- **Reasoning:** after the spike, 140 people a second make three attempts each: 420/s against 200/s. The queue grows, so waits stay above a second, so calls are cut off, so they are repeated. Remove the cause of the first overload and every arrow in this circle is still there. The name: metastable failure (Bronson and others, 2021). https://sigops.org/s/conferences/hotos/2021/papers/hotos21-s11-bronson.pdf
- **Three zones of load:** if every request makes three attempts, the service can carry 200 / 3 ≈ 67/s. Below 67/s any spike heals by itself. Between 67 and 200/s it works perfectly until something pushes it over. At 140/s, in this model, a spike of 3 seconds is enough, one of 1 second is not, and one of 2 seconds goes either way. Above 200/s it is plainly overloaded. The paper's own idealized numbers have the same shape: a database good for 300 queries/s, one retry each, safe below 150, lost at 280 after a 10-second network fault, because 560/s then arrive.
- **Running in the middle zone is normal and deliberate:** it is what high utilization means. The lesson is to know it, and to know the loop.
- **Figure 3** (signature) here, and used through section 5.

### 5. What gets it back
- **Point:** break the loop, or bring the load below what the broken state can carry. Below normal, not back to normal.
- **Evidence from the model** (action taken 60 s after the spike ends, queue then about 32,600; calculated with steady flows and agreeing with seeded random runs):
  - Double the workers (400/s): never recovers, because 420/s arrive. Triple them (600/s): about 3 minutes.
  - Allow one attempt only: about 9 minutes.
  - Cut load to 60/s, below the 67/s of section 4: recovers, but takes 27 to 29 minutes to work off the queue.
  - Empty the queue and hold load to 60/s for 20 seconds: works, and normal service is back within about 20 seconds.
- **Two near misses, in one line of text:** cutting load to 100/s never recovers, being above 67. Emptying the queue and changing nothing else fails, because the callers just dropped learn at once and come back together.
- **So:** throw away old work and let new work in slowly. Google's advice for a service that keeps crashing is to admit perhaps 1% of traffic, then raise it. (Cascading failures chapter, above.)
- Check prompt 2 before the list.

### 6. The same loop without a retry in the code
- **Point:** look for anything that makes a struggling system do more work per result.
- **Emptied cache:** recall from `caching` that emptying a cache with 99% hits multiplies database load by 100. Now add the loop: the database is too slow to answer, so the answer never reaches the cache, so the next request misses as well. The paper's example: a 90% hit rate lets a 300/s database serve 3,000/s, and above 300/s the site depends on the cache staying full.
- **Reconnections:** Discord, 25 March 2026: about 17% of sessions stopped at once, and the devices reconnecting overloaded other parts. One sentence; the story is in `design-chat`. https://discord.com/blog/behind-the-scenes-of-the-3-25-26-voice-outage
- **How common:** a study of public incident reports found 22 such failures at 11 organizations, with retries sustaining more than half of them, and counted at least 4 of 15 major AWS outages in a decade. The authors judged from reports, which are often thin. https://www.usenix.org/conference/osdi22/presentation/huang-lexiang

### 7. Twelve hours after the DNS record came back
- **Point:** a real chain with both ideas in it. This is the one place the incident is told whole.
- **AWS us-east-1, 19-20 October 2025, times PDT** (https://aws.amazon.com/message/101925/):
  - 11:48 PM. Two workers update the DNS records of the DynamoDB database service. One, delayed, applies an old plan over a new one; a cleanup then deletes the old plan, and with it every address of the service. (Why the check failed: `failover`.)
  - 2:25 AM. The records are restored by hand; by 2:40 clients can connect again. The trigger is gone after about three hours.
  - The system that manages the physical hosts of EC2 needs DynamoDB to renew a lease on each host, and many have lapsed. With so many to renew, attempts time out before finishing and are queued again. AWS's words: it "had entered a state of congestive collapse".
  - 4:14 AM. With no established procedure for this, engineers throttle incoming work and restart selected management hosts, which empties their queues. By 5:28 all leases are back.
  - A backlog of network configuration follows, normal by 10:36 AM. Load balancer health checks fail for new machines whose network is not ready (`load-balancing`). All services recover by 2:20 PM. (Redshift clusters finished later, 4:05 AM on 21 October. Mention only if "all" is claimed.)
- **Read it with the model:** trigger three hours, tail almost twelve more. Recovery came from less load and emptied queues.
- **GitHub, 17 August 2026**, two sentences: a component failed to scale with a new traffic peak; errors set off "a client-side retry loop that increased traffic during recovery", which had to be contained before traffic could be restored. GitHub's follow-up lists retry limits, retry budgets and variable timeouts. https://blog.github.com/news-insights/company-news/the-august-17-outage-and-the-work-ahead/
- **Signal to watch:** attempts per original request. Normal is about 1.0.
- **Figure 4.**

## Figures
1. **The agent's robust checkout.** *Form: branching tree that grows.* One click at the top; browser, server, client library, provider below. Controls: attempts at each layer (1 to 3); provider healthy or failing. Computed: calls reaching the provider for one click, and at 50 clicks/s. Start: 3, 3, 3 and failing, so 27 leaves are visible. Notice: healthy gives one line whatever the settings; one layer of three gives 3. The proposal text sits above, labelled as constructed.
2. **A thousand callers come back.** *Form: stacked arrival histogram over time.* A network fault of half a second cuts off 1,000 calls at time 0 and is then over. Base layer: 100 new requests/s. On top: retries arriving per 100 ms. Dashed line: capacity 200/s, which is 20 per bar. Attempts above capacity fail and count as failures again, up to 3 attempts. Switch: try again at once, growing waits (1 s, 2 s), growing random waits, and the last with a 10% budget. *Simulated in the browser, seeded; illustrative.* Notice: growing waits alone keep the spikes; randomness flattens them, yet the first random second still brings 1,000 retries, five times capacity. Only the budget keeps the total under the line, and it does so by giving up on most of the 1,000. The caption admits both.
3. **SIGNATURE. The outage that outlives its cause.** *Uses the shared QUEUE SIMULATOR.* *Form: long-running simulation with a timeline.*
   - *View, two coordinated parts:* (a) the path. X: people asking per second (first attempts only). Y: useful answers per second. A point leaves a trail. It climbs the diagonal to 140, the spike carries it past 200, it falls to the floor, and when demand returns to 140 it stays on the floor. The healthy resting point and the collapsed one stand above each other at the same load. The floor is drawn as a line that ends between 60 and 70/s, computed from the model. (b) a time strip: attempts arriving (grey), capacity line, useful answers (saturated), the spike as a shaded band.
   - *Time axis:* opens at 5 minutes and extends as the run goes on. "Fast-forward" runs until "recovered after ..." or "not recovering" (the queue is still growing after 5 more minutes). Compute the run ahead and replay it; do not animate each job.
   - *Starting state:* already run to 60 s after the spike, paused, so both resting points are visible. 10 workers, 50 ms mean service (exponential), 140/s random arrivals, spike to 300/s from 60 s to 90 s, callers give up after 1 s, up to 3 attempts with no wait, served in arrival order, no queue limit, server unaware of abandoned callers.
   - *Controls:* main control, five rescues: "2× workers", "3× workers", "one attempt only", "load to 60/s", "empty the queue and hold load to 60/s for 20 s". "Do nothing" is the default. Second: ordinary load (40 to 180/s). Under settings: attempts, spike length (1 to 60 s). Play, fast-forward, reset.
   - *Rule for an emptied queue:* dropped callers get an immediate error and use their next attempt at once, if they have one.
   - *Readouts:* attempts per original request, useful answers/s, queue, seconds until recovery or "not recovering".
   - *Expected values* (random runs blur thresholds): as in section 5. With one attempt from the start, recovery about 45 s after the spike. At a base load of 60/s it recovers with three attempts, after about 16 minutes; at 70/s it does not.
   - *Notice:* one load has two resting points. Each rescue is a path back or a failed attempt at one, and workers are 100% busy on the floor.
   - *Stated simplification:* each abandoned request costs as much as a wanted one; retries are immediate, the worst case.
4. **Three hours of cause, twelve of loop.** *Form: annotated timeline from sourced times.* Lanes: DNS, database, host leases, network, load balancers. Trigger and loop in two colours. Tapping an event shows one sentence from the report. *Sourced.* Notice: how early the first lane ends.

Neighbours: `timeouts` shows workers over one minute with two classes; `overload` shows a bounded queue and then people at a door.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `retry-amplification` | Retry amplification | The multiplication of load when failed calls are repeated, especially by several layers at once. |
| `backoff` | Backoff | Waiting longer before each further attempt. |
| `jitter` | Jitter | A random part added to a wait so that many callers do not act at the same moment. |
| `retry-budget` | Retry budget | A cap that ties the number of retries to the number of successes, such as one retry for every ten. |
| `goodput` | Goodput | Results that still have someone waiting for them, as opposed to all work done. |
| `metastable-failure` | Metastable failure | A failure that a temporary trigger starts and a loop inside the system sustains after the trigger is gone. |

## Terms and ideas assumed
Utilization and queues (`queueing`); search index (`event-logs`); hit rate and emptied cache (`caching`); idempotency key (`idempotency`); time limits, deadline, the four layers (`timeouts`); fencing case (`failover`).

## Misconceptions
- "Retries make a system more reliable." They help with rare random faults and deepen overload.
- "Remove the cause and the outage ends." The loop does not need the cause.
- "Growing random waits solve it." They remove the waves. The total stays the same unless something caps it.

## Check prompts
1. *All three layers allow three attempts and the provider is healthy. How many calls does one click cause?* One. The multiplication is invisible until the day it matters.
2. *The service is collapsed at 140 requests/s with room for 200. You double the machines. Does it recover?* Not in this model: 420 attempts a second arrive and 400 can be served.

## Self-test questions
1. A service can do 200/s, and each request may make two attempts. Below what load does it recover from any spike by itself? *About 100/s, so that even doubled traffic fits.*
2. Why does an idempotency key not prevent a retry storm? *It prevents repeated effects. Each repeated call still costs work.*
3. Every worker is busy and no user gets an answer. How? *Requests wait longer than callers do, so each answer goes to someone who has left.*
4. Why does a budget tied to successes behave well in both small and large faults? *When most calls succeed there is budget for every failure; when most fail, there are no successes to pay for retries.*
5. Why can emptying the queue be better than working through it? *Old requests have no reader. But the dropped callers return, so admission must be limited too.*
6. How can an emptied cache sustain an outage with no retries at all? *The database is too overloaded to answer, so nothing refills the cache and every request still reaches the database.*
7. When would you allow a retry? *When failures are rare and independent, at one layer, with a random wait, a budget and a safe key.*

## Contested or unknown
- Whether a real system has such a loop, and where its threshold lies, is hard to find in advance. The 2021 paper lists this as an open problem. `verifying-designs` returns to it.
- AWS did not publish the loads involved, so mapping its incident to the model is by shape only.
- Clients you do not control (browsers, partners) cannot be made to follow a budget.

## Optional depth
1. **Budget or circuit breaker?** Brooker's comparison: at low failure rates a budget behaves like three retries, at high rates like about 0.1 retries; a breaker switches between two modes and trips early at small samples.

## Hand-off
In every rescue, somebody was turned away: by an engineer, by hand, hours into the outage. The service itself accepted every request until it could finish none. Could it refuse earlier, by itself, and choose whom? Next: `overload`.

## Sources
- Metastable Failures in Distributed Systems. Bronson, Aghayev, Charapko, Zhu, HotOS 2021. https://sigops.org/s/conferences/hotos/2021/papers/hotos21-s11-bronson.pdf. Definition, zones, 300/280/150 example, cache example. (PDF read.)
- Metastable Failures in the Wild. Huang and others, OSDI 2022. https://www.usenix.org/conference/osdi22/presentation/huang-lexiang. The abstract says 22 failures; section 2 says 21. Use "about twenty", or quote the abstract. (PDF read.)
- Exponential Backoff and Jitter. Marc Brooker, AWS, 2015. https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/
- Fixing retries with token buckets and circuit breakers. Marc Brooker, 2022. https://brooker.co.za/blog/2022/02/28/retries.html
- Timeouts, retries, and backoff with jitter (see `timeouts`). 243 times.
- Handling Overload, Google SRE book. https://sre.google/sre-book/handling-overload/. Three attempts, 10% budget, 1.1 times.
- Summary of the Amazon DynamoDB Service Disruption, AWS, 2025. https://aws.amazon.com/message/101925/
- GitHub, August 2026 (above). Not published there: the size of the retry load.
- Recovery times in sections 3 to 5 are calculated from the illustrative model, not measured on a real system.
