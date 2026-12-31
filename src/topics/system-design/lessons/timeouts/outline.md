# Outline: Timeouts: how one slow part spreads (`timeouts`, 6.1)

**Central question:** Why does one slow dependency take down parts that barely need it?

Hard ideas (two only): (1) a waiting request holds a worker, so slowness spreads through whatever is shared; (2) a time limit, and one deadline shared by the whole chain.

## After this lesson the reader can explain
1. Why a provider that answers after 10 seconds does more damage than one that refuses at once.
2. How to work out, from rate × time, how long a site has before a slow dependency uses up every worker.
3. How to choose a time limit from measured latency, and what is given up on each side of the choice.
4. Why separate limits at each layer leave work running for a user who has gone, and what one shared deadline changes.
5. Which parts of a page can be left out, and how separate pools keep a fault in one feature away from the others.

## Shared numbers for Section 6 (Balcony stage C, all illustrative)
Later lessons in the section reuse these unchanged.
- Daily peak: 11,500 requests/s at 50 ms of processor time each = 575 busy cores. At 65% busy that needs 885 cores, so **56 servers of 16 cores = 896 cores**. (Show this derivation in the lesson; it is the stage B method applied to stage C.)
- One worker per core, each handling one request at a time. This is a simplification, discussed in section 1. A worker here is a slot in a web server, not the background worker of `queues`; say so once.
- A popular sale completes **50 purchases/s**. (The ordinary peak is about 12 orders/s: 200,000 a day × 5.)
- One server's share (divide by 56): 205 ordinary requests/s, 10.3 busy workers of 16, 0.89 purchases/s.

## Opening
5.5 left Balcony with a purchase that always finishes or is undone, through a dozen cooperating parts. Nothing in this lesson breaks. During a popular sale the payment provider, which normally answers in 100 ms, starts to take 10 seconds. It still answers, correctly, every time. Six seconds later no worker is free anywhere on the site. Within a minute the page that lists concerts in Leeds takes nine seconds to load and is still getting slower. That page has never called the payment provider. Start on that minute; define nothing first.

## Corrections from the simulator
These replace any different number below.
- For the single server that Figure 1 shows, requests sent 10, 30 and 60 s after the slowdown wait about 1.3, 5.7 and 11.9 s on average, and runs vary widely. The 0.5, 4 and 9 s in this outline describe requests answered at those moments across the whole site. Say in the text which of the two is meant, and quote the figure's own values beside the figure.
- "Last free worker gone at about 6 s" is the middle of many runs, not a value for each run.

## Sequence

### 1. Six seconds until the last free worker
- **Point:** a request that waits still occupies the thing it runs on. Slowness spreads through what is shared.
- **Why a buyer's request waits at all:** `queues` gave Balcony a "payment pending" page for charges with no answer yet. Because the provider normally answers in 100 ms, the buyer's request stays open for the result, so that most buyers see "paid" at once, and the pending page is the fallback. Nobody wrote down how long to wait before falling back. That missing limit is the fault in this lesson. Say it before the arithmetic.
- **Reasoning:** requests in progress = rate × time each takes (from `latency-throughput`). 50 purchases/s × 0.1 s = 5 workers. 50 × 10 s = 500 workers, at the same rate of sales. The rest of the site keeps 575 busy. 575 + 500 = 1,075, and there are 896. The spare 321 workers fill in 321 / 50 = 6.4 seconds.
- **From "no free worker" to "unusable":** the two moments differ. Once the last worker is taken, every request joins one queue, the listing page included, and the queue has to build. Calculated with steady flows, the listing page then waits 0.5 s at 10 s after the slowdown, 4 s at 30 s and 9 s at 60 s, and it keeps growing by about a sixth of a second each second. About 1,900 requests join the queue each second, 17% of arrivals. Purchases queue too, so the provider ends up holding about 417 workers and not the full 500.
- **Why no processor alarm sounds:** the workers waiting on the provider use no processor time. Processor use falls while the site is down. This extends the point from `queueing` that busy cores alone do not describe a server.
- **Objection to answer:** a waiting worker needs no core, so why not have more of them? With four times the workers (3,584) a 10-second provider is survivable: 575 + 500 fits. A provider that never answers still fills them, in about a minute (3,009 / 50 = 60 s). Servers that handle many waiting requests on one thread run into the next shared thing: memory, open connections, or the provider's own limit. A larger pool moves the point of failure. It does not remove it.
- **Figure 1** (signature) here.

### 2. Slow is worse than dead
- **Point:** a refusal gives the worker back at once; silence keeps it.
- **Reasoning:** compare the three behaviours of the provider at 50 purchases/s: normal (5 workers held), refusing in 5 ms (0.25), answering in 10 s (500). In the second case purchases fail and everything else works. So the aim of the rest of the lesson is to turn slow into a quick, known "no answer", after which the buyer gets the pending page. Recall in one sentence from `failover`: no answer does not mean the charge failed.
- No separate figure; the "refuses at once" switch of Figure 1 shows it. Check prompt 1 sits before this section's answer.

### 3. How long should we wait?
- **Point:** a time limit is chosen from the measured latency of the call, as a trade between cutting off good answers and holding workers.
- **Defaults are rarely chosen for you:** Python's widely used Requests library: "If no timeout is specified explicitly, requests do not time out" (https://requests.readthedocs.io/en/latest/user/quickstart/). Stripe's Node library waits 80 seconds by default (80,000 ms, https://github.com/stripe/stripe-node, checked 2026-12-31). At 50/s, 80 seconds means up to 4,000 calls in progress.
- **Method (Amazon, Brooker 2019):** decide what share of good calls you accept cutting off, such as 0.1%, and set the limit at the matching percentile, here the 99.9th. https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter . The article's own exceptions: callers across the internet, where network delay varies, and services whose 99.9th percentile sits close to the median, which need some padding.
- **Balcony:** the provider's median is 100 ms and its 99.9th percentile 800 ms (illustrative). A limit of 1 second is a little above that. In a bad hour it caps the held workers at 50 × 1 = 50. 575 + 50 fits easily. Setting it at 400 ms (the illustrative 99th percentile) would cut off 2,000 good charges a day out of 200,000, each now an unknown outcome.
- **What happens at one second:** the server gives the worker back and shows the pending page of `queues`. A background job finds out later what became of the charge.
- **What the limit does not do:** purchases are not completed any faster while the provider is slow. The limit protects everyone else.
- **Why not hand every charge to a background worker?** That also protects the listing page. The background workers then fill up instead, and need the same limit, and every buyer waits on a pending page on the days when the provider is quick.
- **Figure 2.**

### 4. The user left five seconds ago
- **Point:** independent limits at each layer let work continue for nobody. One deadline, passed along, stops it.
- **Say first:** this section goes back to the layers as they were before section 3 repaired the innermost one. A limit on one call is not enough, because a purchase makes several calls and passes through several programs.
- **Reasoning:** the four real layers are the browser, the Balcony server, the payment provider's client library inside that server, and the provider. Suppose they give up after 5 s, 10 s and 15 s in that order, and the provider takes 12 s. The buyer leaves at 5. The server waits until 10. The library's connection stays held until 12 and receives an answer nobody will read. An inner limit longer than the outer one buys work with no reader.
- **Fix:** fix a moment by which the whole job must be done, and send each layer the time remaining. Google's worked example: a 30-second deadline, 7 seconds spent in the first server, so 23 seconds are passed on. https://sre.google/sre-book/addressing-cascading-failures/ . Each layer checks the remaining time before starting expensive work.
- **The rule that joins the two sections:** each call waits for the smaller of its own limit and the time remaining. The limit (1 s) comes from how the provider behaves. The deadline (5 s) comes from how long the buyer waits. With 4 s left the call gets 1 s; with 0.4 s left it gets 0.4 s.
- **Queued work:** the same chapter describes a request that waits 11 seconds in a queue under a 10-second deadline: the server then does work that earns nothing.
- **Limits:** the provider is another company and may ignore the deadline. It may finish the charge at 12 s. The purchase is then in the "charge unknown" state from `workflows`, resolved with the key from `idempotency`. What the buyer sees at 5 s is "we are checking your payment", which is true.
- **Figure 3.**

### 5. Keep the damage in its own compartment
- **Point:** decide in advance how much a dependency may hold, and which parts of a page may be missing.
- **Reasoning:** a time limit bounds how long each call holds a worker, but not how many. Give payment calls their own allowance: 2 of each server's 16 workers (112 of 896 across the site). At 10 s per call those two serve a trickle and further purchases get an immediate "payments are delayed". The other 14 workers carry 10.3 workers' worth of ordinary load, 73% busy. The cost: on a day when purchases need more than their share, workers reserved for others stand idle. That is the loss from separate queues taught in `load-balancing`, bought on purpose.
- **Optional parts:** the listing page shows a "popular near you" row from the search index. Give it 100 ms, then render the page without it. The seat price is not optional: showing a page without a price, or with a guessed one, is a wrong answer. The event page was already split by freshness in `cdn`; the same split now decides what may be missing. It is a product decision (`requirements`).
- **Circuit breaker, one paragraph:** after enough failures, stop calling for a while, then let a trial call through. It saves the wait. Its risk: the system now has a second mode that is seldom exercised, and a breaker watching a partly failed dependency can cut off the healthy part too. Amazon's article is wary for the first reason and says it can lengthen recovery. Contested; see below.
- **When not to bother:** a job run overnight by one worker can wait generously. A program with one dependency that every request needs gains little from separate pools.
- **Signal to watch:** calls in progress per dependency. It rises before errors do.
- **How the three compare, in two sentences:** a limit bounds how long each call holds a worker and costs some good answers; a pool bounds how many calls can hold one and costs idle workers. A breaker saves even the short wait and costs a second mode, so it comes last.
- **Figure 4.**

### 6. And then?
Hand-off.

## Figures
1. **SIGNATURE. Sixteen workers and a slow provider.** *Uses the shared QUEUE SIMULATOR.* *Form: live simulation of one server.*
   - *View:* 16 large worker tiles, a queue in front, two classes of request in two colours: ordinary (listing page) and purchase. A tile shows whether its worker is computing or only waiting on the provider (hatched). Below, one time chart: listing-page time to answer.
   - *Starting state:* running normally for 5 simulated seconds, then paused at the instant before the provider slows. The chart spans 60 s after that instant. Ordinary: 205/s, 50 ms mean, random arrivals and exponential sizes. Purchases: 0.89/s, provider time 100 ms, fixed. 16 workers, one shared queue, no queue limit, no time limit, no separate pool. Provider switch: normal.
   - *Controls:* main control: provider time (100 ms, 1 s, 10 s, "refuses in 5 ms", "never answers"). Protections, added one at a time: time limit (none, 1 s); purchase pool (shared, 2 of 16). Play, pause, reset, speed.
   - *Readouts:* workers computing, workers waiting, queue length, listing-page 99th percentile, purchases completed and refused, processor use.
   - *Caption asks for two runs, in this order:* 10 s, then "refuses in 5 ms".
   - *Notice:* with 10 s, tiles turn hatched one by one while processor use falls. Mark "last free worker gone" (about 6 s on average; one server is random, so runs differ) apart from the listing page's delay, which climbs afterwards to about 9 s at one minute. "Refuses in 5 ms" loses the same purchases and does the listing page no harm. A 1 s limit holds about 0.9 workers on average. The pool caps it at 2.
   - *Stated simplification:* one worker per core, one server standing for 56, the purchase's own 50 ms of processor work left out.
   - *Computed* in the browser; parameters *illustrative*.
2. **Where to cut the tail.** *Form: distribution chart with one draggable limit.* Latency of the provider on a log axis (log-normal-like curve fitted to median 100 ms, 99th 400 ms, 99.9th 800 ms, illustrative). Readouts computed from the limit: good charges cut off per day (of 200,000) and workers held if the provider stops answering (50 × limit). Start at 1 s. Notice: moving from 1 s to 10 s saves almost no charges and multiplies the held workers by ten.
3. **Who is still working?** *Form: horizontal time bars, one per layer.* Provider takes 12 s. Switch: "each layer has its own limit" (5, 10, 15), "one deadline of 5 s" (labels show remaining time handed down: 5.0, 4.6, 4.5), "deadline, and 1 s for the provider call". The part of each bar after the buyer has left is shaded. Two separate readouts, never added, because server and library overlap in one process: how long a worker is held after the buyer left (5 s, then 0) and how long the connection to the provider is held after the buyer left (7 s, then 0). The provider's own bar continues to 12 s in all cases. Slider: provider time. *Computed; illustrative.*
4. **The page without its optional parts.** *Form: annotated mock page.* The event page of `cdn`, now with what each part depends on (price and seats from the orders database, description from a cache, "popular near you" from the search index, reviews from an outside service). Tap a dependency to make it slow; each part shows its rule: leave out, show an older copy with its age, or fail the page. Notice: one part has no acceptable substitute.

Neighbours: `retry-storms` uses the queue simulator over minutes with one request class; here it runs over seconds with two classes and shows workers, so the views differ.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `deadline` | Deadline | The moment by which a whole job must be finished. Each layer is told how much time remains, instead of applying its own limit. |
| `bulkhead` | Separate pool (bulkhead) | A fixed share of workers or connections set aside for one kind of work, so that it cannot use up everything. |
| `graceful-degradation` | Graceful degradation | Answering with less, such as a page without an optional part, instead of failing. |
| `circuit-breaker` | Circuit breaker | A rule in the caller that stops calling a failing dependency for a while, then tests whether it has recovered. |

"Timeout" belongs to `failover`; reuse it.

## Terms and ideas assumed
Requests in progress = rate × time, percentiles (`latency-throughput`); utilization, headroom (`queueing`); connection pool (`stateless-servers`); pending page, background worker (`queues`); splitting a page (`cdn`); shared and separate queues (`load-balancing`); timeout means unknown (`failover`); purchase states and compensation (`workflows`); idempotency key (`idempotency`); what may be missing or stale (`requirements`).

## Misconceptions
- "A dependency is a risk only to the features that use it." It is a risk to everything that shares a worker, connection or queue with it.
- "Low processor use means the servers are fine." Waiting workers use none.
- "A generous time limit is the safe choice." It is generous with everyone else's workers.

## Check prompts
1. *The provider starts to refuse every call in 5 ms instead of answering in 10 s. Which is worse for the listing page?* The slow one. Refusals hold a quarter of a worker in total; 10-second answers would hold 500.
2. *The browser gives up after 5 s and the server's call to the provider is allowed 15 s. Who benefits from seconds 5 to 15?* Nobody. The answer has no reader, and the worker is unavailable to others.

## Self-test questions
1. A service gets 200 calls/s and each takes 50 ms. The time rises to 4 s. How many are in progress before and after? *10, then 800. Rate × time, with the rate unchanged.*
2. Why can processor use fall during an outage caused by slowness? *Workers are occupied by waiting, which uses no processor, and the requests that would use it are stuck in the queue.*
3. What goes wrong if a time limit is set at the median latency of a call? *Half of all good calls are cut off, and each becomes an unknown outcome.*
4. Why pass on the time remaining, instead of giving every layer the same 5-second limit? *Time already spent is not counted by a fresh limit, so inner work can outlive the caller.*
5. A time limit is in place. What does a separate pool add? *The limit bounds how long each call holds a worker; the pool bounds how many can be held at once.*
6. When is a separate pool a poor choice? *When every request needs that dependency anyway, or when reserved workers would mostly stand idle.*
7. A charge was cut off at the deadline. What may the page honestly say? *That the payment is being checked. The charge may still have happened.*

## Contested or unknown
- Circuit breakers: common advice in many libraries, treated with caution by Amazon's authors because of the extra mode. Present both; no source found that measures which is better in general.
- How often real services run without time limits is not known. The library defaults are facts about libraries, not about deployments.

## Optional depth
1. **How the site fails when only 5% of requests are slow.** Google's example: 1,000 threads, 5% of requests hitting a 100-second deadline would need 5,000 threads, so the server can handle only 19.6% of requests and 80.4% fail. The average latency hides it because there are two groups. https://sre.google/sre-book/addressing-cascading-failures/

## Hand-off
The call was cut off in time and the site stayed up. The buyer still has no ticket, and the code has a safe key with which to ask again. So it asks again. So does everyone else whose call was cut off in the same second. Next: `retry-storms`.

## Sources
- Timeouts, retries, and backoff with jitter. Marc Brooker (page shows "Marc"), Amazon Builders' Library, 2019. https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter (the old aws.amazon.com address redirects here). Choosing a limit from a percentile, exceptions, caution on circuit breakers.
- Addressing Cascading Failures. Mike Ulrich, Site Reliability Engineering, Google, 2016. https://sre.google/sre-book/addressing-cascading-failures/. Deadlines, propagation, two-group latency. (Author confirmed on the page; the year is that of the book.)
- Requests: Quickstart, Timeouts. https://requests.readthedocs.io/en/latest/user/quickstart/. No default limit.
- stripe-node README. https://github.com/stripe/stripe-node. Default limit of 80 s, one automatic retry. Version-dependent; recheck.
- All Balcony numbers are arithmetic on illustrative inputs.
