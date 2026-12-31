# Outline: Spreading requests over servers (`load-balancing`, 3.3)

**Central question:** How should work be shared when servers and requests are not equal?

Hard ideas (two only): (1) choosing a server well means approximating one shared queue with limited knowledge; (2) deciding which servers are healthy is a judgement that can itself remove good capacity.

## After this lesson the reader can explain
1. Why giving every server the same number of requests fails when one is slow.
2. Why separate queues waste capacity that a shared queue would use, and how "fewest in progress" and "the better of two" recover most of it.
3. Why a broken server that fails quickly attracts traffic.
4. When a health check should include the database, and what happens to the whole site when it does so carelessly.
5. Why adding servers automatically does not save a system from a sudden peak.

## Opening
Six identical 16-core servers stand ready, and something must pick one for each request. The obvious rule is to take turns. At peak each server receives 192 requests per second and is 60% busy. Then one of them drops to half speed because of a fault in its machine. It returns no errors. The six together still have the capacity of 88 cores for 58 cores of work. A minute later one visitor in six is waiting about 12 seconds. Total capacity was never the problem.
(Calculated: the slow server finishes 160/s and receives 192/s, so about 1,900 requests queue after 60 s, and 1,900 / 160 is about 12 s. Illustrative scenario.)

## Corrections from the simulator
These replace any different number below.
- With counts 2 s old, fewest in progress gives roughly 0.9 s on average and about 6 s at the 99th percentile. Single runs range from about 2 to 9 s, so print rough values only.

## Sequence

### 1. Equal shares are fair to servers and unfair to visitors
- **Point:** taking turns ignores how much each server can do and how much each request needs.
- **Reasoning:** introduce the load balancer: one address that receives every request and passes it to a server. Work through the opening. The slow server crosses its own 100% while the other five sit at 60%. The breaking point is a slowdown of 1.67 times (16 cores / 9.6 busy). Unequal requests do the same for short periods: a few heavy ones may land on one server by chance.
- State when turns are fine: similar servers, similar requests, plenty of headroom. It is nginx's default, per Rose's article.

### 2. Separate queues let one server idle while another has a line
- **Point:** this is the capacity a balancer should win back.
- **Reasoning:** `queueing` gave 96 cores one shared queue. The same 96 cores can be arranged as six queues of 16, or 96 queues of one, with requests split at random. At 90% busy the average times are 51, 69 and 500 ms. Nothing differs except who may take the next request. At Balcony's 60%, six queues of 16 cost under 1 ms, so for healthy, equal servers the choice hardly matters. It matters when load is high, workers per server are few, or a server is ill.
- Why not use one shared queue in the balancer? It is possible, and some systems do it. The balancer must then know at every moment which server has a free worker, and must hold the waiting requests. Most balancers send requests on at once and count.
- **Figure 1.**

### 3. Send each request to the server with the fewest in progress
- **Point:** requests in progress is a cheap measure that includes speed.
- **Reasoning:** a slow server finishes less, so its count rises and it is chosen less, with nobody having to know why it is slow. In the opening case, traffic shifts until the other five carry the difference: 80 healthy cores plus the 8 effective ones cover 57.5. The slow server's share falls from 17% to about 9%, and the average returns to about 55 ms.
- **Its limit is knowledge.** With several balancers, or counts refreshed every so often, all of them see the same least busy server and send everything there until the next refresh. In the same scene with counts up to 1 s old, the average climbs to roughly 700 ms. Picking two servers at random and using the less busy one weakens the rush, since different requests draw different pairs: roughly 140 ms. It suffers from old counts too, only later and less. (Simulated for this outline; illustrative.)
- **What a second choice buys.** Mitzenmacher (2001) showed that it improves expected time exponentially over one random choice, and a third adds only a constant factor. In his model of many one-worker servers at 90% busy with 50 ms jobs the averages are 500 ms with one random choice and 131 ms with two; at 99%, 5 s and 272 ms.
- **When each wins.** Brooker (2012) simulated old counts. With perfect, undelayed information, picking the least busy of all worked best. Over a middle-to-long range of refresh intervals the best of two led, and at long ones picking the least busy became worse than choosing at random. So the rule to choose depends on how fresh the counts are.
- Choosing by fewest in progress is a good default. No survey of further policies; one sentence on fixed weights for servers of known different size.
- **Figure 2 (signature).**

### 4. The server that fails fastest looks the least busy
- **Point:** a count of requests in progress cannot tell quick success from quick failure.
- **Numbers:** six servers, one returning errors in 1 ms. Taking turns sends it 1 in 6 requests, 17%. The better of two sends it a third, since it wins nearly every pair that includes it. Fewest in progress, with ties broken at random, sends it about four in five (79% in a simulation of Balcony's peak). It is empty again a millisecond after each request, so it is almost always the least busy.
- **Evidence:** AWS describes servers that rendered blank error pages faster than healthy ones, so the balancer sent them more traffic, and calls the effect a "black hole".
- So the balancer needs a second kind of information: who is fit to receive work. Count errors as well as requests, and check health.
- **Figure 3.**

### 5. A health check can be too shallow or too deep
- **Point:** ask only questions whose answer would be fixed by removing this one server.
- **Reasoning:** the balancer calls each server every few seconds and removes those that fail. Shallow: does the process answer? It misses the broken server above. Better: can this server do its own work (disk writable, its helper processes alive)? Deep: can it reach the database? Follow the deep one. The database slows, all six checks fail for the same reason, all six servers are removed, and pages that needed no database disappear too. Removing servers could not have helped, because the fault was shared.
- **Rule:** checks used for automatic removal test what is local to the server. For a failed dependency check, alarm people, or act slowly and with a cap on how much may be removed. AWS's article describes such automation: thresholds, rate limits, and a hand-over to people when they are crossed.
- **Safety net:** if every server fails its check, send traffic to all of them (fail open). AWS's network and application balancers and its Route 53 service can do this. The article warns that such behaviour is hard to reason about and test in every partial failure. When only some servers fail, it does not trigger.
- **Numbers for partial removal at peak:** one of six removed leaves 80 cores, 72% busy; two, 64 cores, 90%; three, 48 cores, below the 58 needed. A check that wrongly removes three servers causes the overload it was meant to prevent. Overloaded servers also answer checks late, so more are removed.
- **Real anchor (one fact):** in October 2025, checks in AWS's network balancer failed although the machines behind it were healthy. New machines were being put into service before their network settings had reached them, so results alternated between failed and healthy. An automatic switch away from affected zones then took good capacity out of service. Engineers disabled that automatic response at 9:36 AM on 20 October to bring it back. AWS said it would limit how much capacity one balancer can remove. The rest is told in `retry-storms`.
- **Figure 4.** Check prompt 2 before it.

### 6. Servers must join and leave without dropping work
- **Point:** changes of membership take time, in both directions.
- **Leaving:** at 192 requests per second and 50 ms each, a server has about 10 requests in progress. Stopping it at once fails them. Draining means no new requests, wait for the current ones up to a limit, then stop.
- **Joining:** automatic scaling watches utilization and adds servers. It reacts late because the load must be measured, a machine started, the program loaded and warmed. AWS's documentation suggests 300 s as a first guess for the last stage alone if you do not know yours. Worked case (illustrative): six servers can do 1,920/s. Demand jumps to 2,400/s and two more servers arrive after 4 minutes. By then 115,200 requests are waiting, a full minute of work. With 160/s to spare, the backlog of `queueing` takes 12 more minutes to clear. Automatic scaling suits the daily rhythm. Sudden peaks need headroom, capacity started in advance of a known sale, or refusal (`overload`).

### 7. What the balancer cannot fix
- One paragraph: the balancer is now something everything passes through. It is kept available by running more than one and moving the address between them, usually as a bought service. Depth in `redundancy`.
- **Signal:** the spread between the busiest and least busy server, and the number of servers currently considered healthy.
- Hand-off.

## Figures

1. **One queue or many: a single instant.** *Form: computed still, three layouts side by side.*
   - **Shows:** the same 96 cores at 90% busy (1,728 arrivals/s, jobs of 50 ms on average), as one group with one queue, six groups of 16 with six queues, and 96 groups of one. Each core is a cell, busy or idle, and waiting requests are dots beside their group. Requests are split at random between groups. A core that is idle while someone waits in another group is highlighted.
   - **Under each layout:** highlighted cores, requests waiting, and the calculated average time: 51, 69 and 500 ms.
   - **Control:** one button, "another moment", which draws a new state for all three.
   - *Computed:* each state is drawn from the long-run behaviour of the standard model with a fixed first seed. It does not run in time and does not use the shared simulator. Illustrative.
   - **Notice:** under one queue no core is ever highlighted. Under 96 queues, idle cores and waiting requests stand side by side.

2. **SIGNATURE: three rules, the same traffic, one slow server.** **Uses the shared queue simulator, "several servers" configuration.**
   - **Layout:** three horizontal lanes, one for each rule: take turns, fewest in progress, better of two. Each lane shows six servers. A server is one bar that fills with its busy cores, 0 to 16, and a queue that grows out of it. No single cores or single requests are drawn. All lanes receive the identical arrival times and job sizes. The slow server is in the same position in each lane and marked.
   - **Two scenes, as a visible switch.** "One server slow, counts fresh" (server 3 at half speed, count age 0) and "one server slow, counts 1 s old" (the same, count age 1 s). A scene sets the two sliders below, which stay adjustable.
   - **Starting state:** first scene. 1,150 requests/s, 50 ms mean job, exponential sizes, server 3's jobs take twice as long from time zero, picture shown at t = 20 s so the queue in the first lane is already visible. Paused. Fixed seed.
   - **Controls:** scene; speed of server 3, 100% to 20%; age of the counts, 0 to 2 s (counts are refreshed for the whole lane at that interval; taking turns ignores them); play, pause, reset. The age stops at 2 s because beyond it both counting rules do badly and the contrast is lost.
   - **Readouts per lane, two only:** 99th percentile over the last 10 s, and share of requests sent to server 3.
   - **Expected (six simulated runs of 50 s after a 10 s start; ties broken at random; values approximate):**

     | Count age | Fewest in progress: average, 99th percentile | Better of two: average, 99th percentile |
     |---|---|---|
     | 0 | 55 ms, 270 ms | 55 ms, 280 ms |
     | 0.5 s | 410 ms, 2.7 s | 90 ms, 0.6 s |
     | 1 s | 670 ms, 5 s | 140 ms, 1.2 s |
     | 2 s | 990 ms, 6.6 s | 230 ms, 2.3 s |

     Share sent to server 3: 17% by turns, 9 to 10% by the other two with fresh counts. By turns, server 3 gains about 32 waiting requests per second and never settles; below about 60% of full speed this is always so. With old counts, fewest in progress shows waves: one server's queue shoots up, then another's.
   - **Narrow screens:** show one lane at a time with a switch, same seed.
   - *Computed:* event-by-event simulation in the browser, slow motion with the factor printed. Illustrative label.
   - **Notice:** in the first scene only taking turns fails, and the other two look alike. In the second, fewest in progress sends everyone to the same server in turn, while better of two degrades far less.

3. **Who receives the traffic when one server fails in 1 ms.** *Form: three stacked bars with a slider.* Share of requests going to the broken server for each rule: 17%, about 79%, about 33%. *Reader changes:* time the failing server takes, 1 ms to 500 ms, and a switch "remove after errors". *Computed* by a small simulation in the figure: six servers of 16 cores, 1,150 requests/s, fresh counts, ties broken at random (state the tie rule on the figure). *Notice:* at 500 ms the counting rules send it only about 2%. Failing fast is worse here.

4. **What the health check asks decides who is removed.** *Form: status matrix over time.* Rows: six servers. Columns: 30 checks, 5 s apart. Cells: healthy, failed, removed. Under it, cores in service against the 58 needed. *Reader changes:* fault (one server broken / database slow for 60 s / checks failing at random 30% of the time), check depth (process answers / can do its own work / reaches the database), fail open on or off. Start: database slow, deep check, fail open off, showing all six removed at once. *Simulated from stated rules* (removed after 2 failures, restored after 2 passes); illustrative. *Notice:* the deep check turns a slow database into a site that is entirely gone. With "failing at random", fail open rarely helps, because not all fail together.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `load-balancer` | Load balancer | A component that receives every request at one address and passes each to one of several servers. |
| `two-choices` | Better of two choices | Picking two servers at random and sending the request to the less busy one. |
| `health-check` | Health check | A regular test that decides whether a server should receive requests. |
| `fail-open` | Fail open | When a protective check fails for everything at once, ignoring it and letting traffic through. |
| `draining` | Draining | Sending a server no new requests while it finishes those in progress, before stopping it. |
| `autoscaling` | Automatic scaling | Adding or removing servers according to measured load. |

## Terms and ideas assumed
Utilization, headroom, worker, queue, one queue with many workers (`queueing`); stateless server, scaling out, six 16-core servers (`stateless-servers`); requests in progress = rate × time, percentile (`latency-throughput`).

## Misconceptions
- "Equal numbers of requests means equal load."
- "The more a health check tests, the better." A check on something shared can remove every server at once.
- "Automatic scaling replaces headroom."

## Check prompts
1. *One server starts returning errors in 1 ms. Under "fewest requests in progress", what happens to its share of traffic?* It rises from one in six to around four in five, because it is nearly always the emptiest.
2. *Each server's health check runs a database query. The database becomes slow. Which servers are removed?* All of them, for a fault that none of them has.

## Self-test questions
1. The servers together have ample capacity, yet one user in six waits many seconds. What could cause this? *Requests are shared equally and one server is slow, so its own queue grows without limit.*
2. Why are 96 cores behind one queue faster than 96 separate queues at the same load? *With separate queues a core can be idle while a request waits at another.*
3. When does picking the better of two random servers beat picking the least busy of all? *When the counts are old. Everyone would rush to the same apparently idle server, while random pairs spread the choice. With fresh counts the least busy of all is at least as good.*
4. Why does counting requests in progress favour a broken server? *It fails quickly, so its count stays low.*
5. What should decide whether a condition belongs in a health check that removes servers? *Whether removing this one server would help. Shared faults should alert people.*
6. Why did engineers at AWS switch off an automatic safety response in October 2025? *The checks were failing on healthy machines, and the response was taking good capacity out of service.*
7. Why keep headroom if servers can be added automatically? *Measuring, starting and warming take minutes, and a sudden peak fills queues within seconds.*

## Contested or unknown
- How deep a check should be is debated. AWS's article presents both sides: a shallow check leaves a truly broken server in service.
- Results for two choices come from models with many simple servers. Mitzenmacher reports large gains in small systems too, by simulation.

## Optional depth
1. **Choosing by measured delay.** Some balancers also weigh recent response times. Rose's simulations found this gave lower delay than fewest-in-progress and dropped more requests over time, with more settings to tune.

## Hand-off
Servers now multiply easily, and every one of them puts the same questions to one database: who is logged in, what is this event, which seats are free. Next: `caching`.

## Sources
- Implementing health checks. David Yanacek, AWS, 2019. https://builder.aws.com/content/3Ev53O39izHCtWLzp4XU6t8PC1O/implementing-health-checks (redirected from the Builders' Library address). Kinds of check, cautious automation on dependency checks, black hole, fail open, partial failure. The page as opened showed only the author's first name; surname from memory, confirm.
- Load Balancing. Sam Rose, 2023, updated 2026. https://samwho.dev/load-balancing/. Comparison of policies.
- The Power of Two Choices in Randomized Load Balancing. Michael Mitzenmacher, IEEE TPDS, 2001. https://eecs.harvard.edu/~michaelm/postscripts/tpds2001.pdf. Theorem and small-system simulations. The 131 and 272 ms were calculated for this outline from its limiting formula with 50 ms jobs.
- The power of two random choices. Marc Brooker, 2012. https://brooker.co.za/blog/2012/01/17/two-random/. Fresh information: pick the best wins. Older information: best of two leads, and pick the best ends worse than random. 10 simulated servers.
- Summary of the October 2025 disruption in us-east-1. AWS, 2025. https://aws.amazon.com/message/101925/. Health check failures and their cause, 9:36 AM, planned limit on removal.
- Default instance warmup. AWS documentation. https://docs.aws.amazon.com/autoscaling/ec2/userguide/ec2-auto-scaling-default-instance-warmup.html. 300 seconds as a starting value.
