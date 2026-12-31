# Outline: Overload: refusing work on purpose (`overload`, 6.3)

**Central question:** Why does trying to serve everyone sometimes mean serving no one?

Hard ideas (two only): (1) refuse early, by priority and by whole visit; (2) fair limits per client, and where the count lives.

## After this lesson the reader can explain
1. Why a short queue with refusals completes more useful work than a long queue without them.
2. Why refusing requests at random spends nearly all the work on people who get nothing, and why admission is decided once per visit.
3. How to order work by what its loss would cost, and why health checks and checkouts come first.
4. How a refilling allowance limits one client, and what changes when 56 servers must share the count.
5. When to slow the sender, when to refuse, and what a refused person should be told.

## Opening
At ten o'clock one famous artist's 20,000 seats go on sale and 500,000 people arrive within a minute. No arrangement of machines can give more than 20,000 of them a seat (count one seat per buyer, for simplicity). At least 480,000 will be refused. The design decides only when they are told, by whom, and how much work is spent on them first. In 6.2, engineers did the refusing by hand after the collapse. Here the system has to do it before.

## Corrections from the simulator
These replace any different number below.
- "Drop anything older than 1 s" rescues almost nothing (about 17 useful answers/s) when callers leave at 1 s, because the work finishes too late. Dropping at 0.8 s gives about 193/s. Use 0.8 s, and explain why the limit must be shorter than the caller's patience.
- With a limit of 100 the 99th percentile wait is 0.61 s. 0.5 s is the typical wait when the queue is full.

## Sequence

### 1. A shorter queue finishes more
- **Point:** put a limit on waiting. Work that will miss its deadline should be refused while refusing is cheap.
- **Reasoning:** the search model of 6.2 (200/s, callers leave after 1 s) receives 400/s, with no retries. With an unlimited queue, waits pass one second after about a second, and useful answers fall to zero while every worker is busy. With room for 100 waiting requests, the longest wait is about 100 / 200 = 0.5 s. 200 people a second are served well and 200 are told no at once. Total work is equal. The queue exists to absorb variation, and past the caller's patience it only stores failures.
- **Queue rules:** drop what has waited too long; some systems serve the newest first when overloaded, since the newest caller is most likely still there. Amazon's article gives both, and adds that callers should send how long they will wait. https://builder.aws.com/content/3Eun1EEyX6p2e3VYNyRLSJzLuMV/using-load-shedding-to-avoid-overload
- **Refusing must be cheap:** if a refusal costs 1 ms of processor time and an answer 50, 896 cores could refuse far more than will ever come. If the request is a simple memory lookup, refusing costs nearly as much as answering (Google, https://sre.google/sre-book/handling-overload/), so refusal must move to the caller or in front of the servers.
- **Figure 1.**

### 2. Refuse people, not requests
- **Point:** the crowd needs far more than exists, so most work is spent on people who get nothing, unless the refusal comes before the work.
- **The shortage:** 500,000 visits × 20 requests × 50 ms = 500,000 seconds of processor time. The fleet of 56 servers has 896 cores, of which 575 are busy at the daily peak (`timeouts`). The spare 321 cores can serve 6,420 requests/s and need 500,000 / 321 ≈ 26 minutes, for a crowd that arrived in one. Spread over five minutes a visit, the crowd asks for about 28,000 requests/s, or 1,390 cores on top of 575: more than twice what exists. (10 million requests over the 6 minutes from first arrival to last departure.) Three times the machines would not help much: 500,000 people still contend for 20,000 rows, and each popular seat admits one buyer at a time (`hot-spots`).
- **Refusing at random:** a purchase needs all of its requests to succeed. Even at 95% success, a visit of 20 requests in which nobody tries again finishes only 36% of the time (0.95^20). People do try again, as 6.2 showed. Then half a million of them share 6,420 requests a second and all move forward together, at about a fifth of the normal pace. In the model of Figure 2 the first visits finish after about 24 minutes and the seats are gone after about 31. By then 500,000 core-seconds have been spent, of which 20,000 served someone who bought: 96% for nothing.
- **Deciding at the door:** admit 100 people a second and serve them completely. The first visits finish after 5 minutes, the last seat is paid for after about 12, and the work is 40,000 core-seconds, half of it for buyers. A twelfth of the work, in less than half the time.
- **Order inside:** first, health checks, because a server that fails its check is removed while it is working (Amazon's article makes the load balancer's ping the most important request). Then finishing a checkout, where a person already holds a seat. Then visitors already admitted, then other pages, then new arrivals. Priority follows from what losing the request would cost.
- **Evidence:** Stripe (2017) runs four limiters: requests per second per user; requests in progress per user (their example is 20); a reserve of capacity for critical requests such as creating charges (their example is 20%), where less important requests above the rest get a refusal; and a last one that sheds less important work when workers are overloaded, test traffic first. https://stripe.com/blog/rate-limiters
- **Cost:** some capacity stands reserved, and someone must declare which work matters. If every team marks its work critical, the order means nothing. Google settled on four levels.

### 3. A door with a clock: the waiting room
- **Point:** keep the crowd somewhere cheap and admit at the rate the scarce step can finish.
- **Design, with numbers used again in `explaining-design`:** checkout is capped at 50 purchases/s. This is a setting. What fixes it is the slowest step that Balcony does not own, the rate of charges agreed with the payment provider; the machines alone could do more. Assume half of those admitted buy. Admit 100 people/s. 20,000 seats last 400 s of admission, a little under seven minutes, during which 40,000 people are admitted. (Each buyer also spends about five minutes inside, so payments run from about minute 5 to minute 12. The door can close after 400 s.) About 460,000 are told "sold out" without having cost more than a waiting page. Those inside: up to 100 × 300 s = 30,000. They add 100 × 20 = 2,000 requests/s, or 100 cores, for 675 busy of 896 (75%). The seat-map activity stream gets 30,000 × 0.5 = 15,000 records/s extra instead of 250,000.
- **Where the crowd waits:** a small static page at the edge (`cdn`) that asks at randomized intervals whether it is its turn. 500,000 asking every 30 s is still about 17,000 requests/s, so the edge must answer them. The page holds a signed place in the line, so reloading keeps the place and gains nothing.
- **Commercial form exists:** Cloudflare described such a product in January 2021. https://blog.cloudflare.com/cloudflare-waiting-room/ (Evidence that it is a category; do not describe the product.)
- **What it costs:** a wait for everybody, one more part that must work on the worst day, and a decision about who goes first. Arrival order rewards fast connections and scripts, a draw among those present does not, and `explaining-design` makes the choice for this sale.
- **When not to:** ordinary days. A waiting room in front of a site with spare capacity only delays people.
- **Tell the truth:** "about 460,000 people are ahead of you and roughly 20,000 seats remain" is more useful than a spinner. A refusal says whether and when to try again; one that says nothing invites a reload, which is a retry (6.2).
- **Figure 2** (signature) here.

### 4. One client that takes everyone's share
- **Point:** overload also comes from a single caller. Limit each client with an allowance that refills.
- **Mechanism:** each client has a bucket of 50 tokens. Ten are added each second, up to 50. A request takes one; with none left it is refused. The size permits a burst, and the refill sets the lasting rate. One small number and a time per client are enough to store.
- **Count by what?** By network address: a whole office or mobile network shares one. By account: a script can open many. By cost: a search is worth more than a page view. In practice use several, and state the limit in the reply so that an honest program can slow down.
- **Where does the count live?** A count kept in each server multiplies the limit by the number of servers, as in `stateless-servers`: 10/s becomes up to 560/s over 56. Giving each server 10 / 56 is right on average and wrong for a client whose few requests land unevenly. One shared count in the in-memory store (`caching`) is accurate to within a race, adds a network trip to each request, and is a new dependency. If it is down, letting requests through (fail open) keeps the site working without a limit; refusing (fail closed) turns a helper into an outage. Stripe chose to fail open.
- **Approximate is usually fine:** the purpose is to stop a client at ten times its share, not at 1.01 times. It is not fine when the count is money or a promise ("four tickets per person"): that is an invariant and belongs in the orders database, in the purchase transaction, with the buyer's row locked first so that two purchases by the same person cannot both count three (`concurrency`).
- **Figure 3.**

### 5. Slow the sender or refuse?
- **One paragraph.** When the sender is yours and the work can wait, ask it to slow down (backpressure). Browsers send activity records in batches, and the collector, when behind, can answer "send every ten seconds instead of two"; no person is refused. A worker that takes a job only when free does the same naturally. It works as long as every sender in the chain obeys, and it ends at the edge: nobody can slow 500,000 people deciding to click. There, something must be refused or thrown away.
- **Signal to watch:** refusals by class, together with useful answers. Refusals of the lowest class at a peak are the design working. Any refused checkout is an alarm.

## Figures
1. **How long a queue is worth having.** *Uses the shared QUEUE SIMULATOR.* *Form: live queue, one slider.*
   - *Starting state:* 10 workers, 50 ms mean, arrivals 400/s, callers leave after 1 s, **no retries**, queue limit off, run for 10 s and paused: every waiting request is drawn faded because its caller has left.
   - *Controls:* main control: queue limit (0, 20, 100, 200, 1,000, none). Second: arrivals (100 to 600/s). Toggle: "drop anything older than 1 s".
   - *Readouts:* useful answers/s, refused/s, answered too late/s, 99th percentile wait.
   - *Notice:* 100 places give about 200 useful answers/s and 200 refusals; 1,000 places give almost none. At 100 arrivals/s the limit is never reached, so it costs nothing. A limit of 0 wastes some capacity at moderate load.
   - *Stated simplification:* refusing costs nothing here.
2. **SIGNATURE. The ten o'clock door.** *Form: spatial flow, canvas, lesson-specific (not the shared simulator).* 500,000 arrivals drawn as 5,000 dots (1 dot = 100 people) streaming to a door, a waiting area, the site and 200 seat blocks of 100 seats.
   - *Policy switch:* "let everyone in", "refuse requests at random", "admit people at a set rate". Slider for the third: people admitted per second (25 to 400).
   - *Model, one-second steps:* arrivals 8,333/s for 60 s. Spare capacity 321 cores = 6,420 requests/s. Each visit is 20 requests, normally evenly over 300 s, 50 ms each. Half of finished visits buy, at most 50 purchases/s, and a purchase counts when its visit ends. Everyone who is refused or timed out tries the same request again. Under "random", those inside share the capacity equally, and each moves at min(normal pace, share). Under "everyone", there is no refusal: requests queue, people ask again after 5 s, the wait is far longer than that, and answers reach nobody (the floor of 6.2). Under "admit", people enter at the set rate until 40,000 are in.
   - *Readouts:* seats paid for, minutes to sell out, core-seconds spent and the share spent on people who left with nothing, time until the last person learns the outcome.
   - *Starting state:* "admit 100/s", 6 minutes in, so door, crowd and filling seats are all visible.
   - *Expected values, calculated with this model:* admit 100/s: sold out at about 12 min, 40,000 core-seconds, 50% for nothing. Random: first purchase at about 24 min, sold out at about 31, 500,000 core-seconds, 96% for nothing. Everyone: no seat sold while the crowd stays. Admit 50/s: about 18 min. Admit 200/s: still about 12 min, since checkout passes 50/s, with 775 of 896 cores busy and buyers waiting to pay. The caption must follow the computed result.
   - *Notice:* compare the time to sell out and the work wasted. The number of people who leave without a seat is the same for the two policies that finish.
   - *Illustrative; computed in the browser.*
3. **One greedy client, 56 servers.** *Form: grid of 56 small counters beside one total.* A client sends 100 requests/s; the limit is 10/s. Switch: full limit on each server; limit divided by 56; shared count. Toggle: shared count unavailable, with fail open or fail closed. Readouts: requests let through per second, honest clients refused, delay added (illustrative 1 ms). Compute with token buckets; random server for each request. Notice: per-server counts let all 100 through, about 1.8/s on each server and never near 10.

Neighbours: Figure 1 looks only at the queue limit, without a time axis, so it does not repeat 6.2's timeline.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `load-shedding` | Load shedding | Refusing some work early and cheaply so that the rest is finished in time. |
| `backpressure` | Backpressure | A receiver telling the sender to slow down, instead of accepting or refusing work. |
| `rate-limiting` | Rate limiting | Restricting how much one client may ask for in a period of time. |
| `token-bucket` | Token bucket | An allowance that refills at a steady rate up to a maximum; each request spends from it. Unrelated to the signed tokens used for logins. |
| `waiting-room` | Waiting room | A cheap page that holds visitors and admits them at the rate the site can serve. |

`load-balancing` owns "fail open" (health checks). Reuse it, and explain "fail closed" in the text as its opposite.

## Terms and ideas assumed
Fail open (`load-balancing`); goodput, retry behaviour (`retry-storms`); deadline (`timeouts`); health checks (`load-balancing`); shared in-memory store (`caching`); contested row (`hot-spots`); absorbing a burst, backlog (`queues`); activity stream (`sharding`); utilization (`queueing`); edge (`cdn`); write skew and locking the buyer's row (`concurrency`); per-server counts (`stateless-servers`).

## Misconceptions
- "Refusing users means the design failed." Here 480,000 refusals are fixed by the number of seats.
- "Autoscaling handles a spike." It reacts after minutes (`load-balancing`), and the seats are still contested rows.
- "A rate limit has to be exact." Only when it expresses a promise, and then it is not a rate limit.

## Check prompts
1. *The site can serve 95% of requests. A purchase takes 20 requests. What share of purchases goes through if nobody tries again?* About 36% (0.95^20).
2. *The shared counter behind the rate limit goes down. Should requests be let through?* Usually yes. The limit protects against misuse, and an outage of the limiter should not stop honest customers. For a login check the answer reverses.

## Self-test questions
1. Why does an unlimited queue lower useful output under overload? *Everything waits longer than its caller does, so completed work has no reader.*
2. Why admit visitors and not requests? *A visit is useful only when all its requests succeed. Random refusal slows every visit, and nearly all the work goes to people who end with nothing.*
3. A queue limit of 100 in a service that handles 200/s: what is the longest wait, roughly? *Half a second.*
4. Why put checkouts ahead of browsing? *More has already been spent on them, a seat is held, and they are what the site exists to complete.*
5. Each of 56 servers allows a client 10 requests/s. What limit does the client experience? *Up to 560/s, if its requests are spread evenly.*
6. Where should "at most four tickets per person" be enforced? *In the orders database, inside the purchase transaction, with the buyer's row locked before counting. It is an invariant, and an approximate count or two overlapping purchases can break it.*
7. When does backpressure not work? *When the sender does not obey or is a person, or when the work loses its value by waiting.*

## Contested or unknown
- Arrival order or a draw: no agreed answer, and it depends on what the organizer calls fair. Bots change the answer (`security`).
- Serving the newest first helps total output and treats the longest-waiting people worst.
- The half of admitted visitors who buy is an assumption. Set the admission rate from the measured rate during the sale.

## Optional depth
1. **Refusing before sending.** Google's client-side throttling: a caller tracks how many of its recent requests were accepted, and starts refusing its own once it has sent about twice as many as were accepted. This saves the server the cost of refusing.

## Hand-off
Limits, priorities and the waiting room protect a system that still works. All of them assume the 56 servers, the building they stand in and the payment provider are there. What if one of those is lost? Next: `redundancy`.

## Sources
- Using load shedding to avoid overload. David Yanacek (page shows "David"), Amazon Builders' Library, 2019. https://builder.aws.com/content/3Eun1EEyX6p2e3VYNyRLSJzLuMV/using-load-shedding-to-avoid-overload . Goodput, health checks first, limits on time in queue, newest first.
- Scaling your API with rate limiters. Paul Tarjan, Stripe, 2017. https://stripe.com/blog/rate-limiters . Four limiters, token bucket, fail open. Counts for one month in 2017 (12,000 refused by the in-progress limiter, 100 by the worker limiter) are available if useful.
- Handling Overload. Google SRE book. https://sre.google/sre-book/handling-overload/ . Four levels of criticality, cost of refusing, client-side throttling with a factor of 2.
- Cloudflare Waiting Room. Cloudflare, 2021. https://blog.cloudflare.com/cloudflare-waiting-room/ . Existence of the category only.
- All on-sale figures are arithmetic on illustrative inputs.
