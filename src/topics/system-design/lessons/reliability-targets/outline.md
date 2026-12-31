# Outline: How reliable is enough, and how would we know? (`reliability-targets`, 6.6)

Show a "last checked" date.

**Central question:** What is the right amount of failure, who notices it first, and how do they find the cause?

Hard ideas (two only): (1) the error budget, an agreed amount of failure; (2) working from harm towards a cause, by dividing and then following one request.

## After this lesson the reader can explain
1. How to measure what users experience, and why healthy servers do not show it.
2. What a target over a window permits, and how the remaining budget settles an argument between shipping and caution.
3. Why a dependency limits the target that can be promised.
4. Why alarms should fire on harm and on speed of spending, and why a total can stay silent while one customer is badly hurt.
5. What metrics, logs and traces each answer, and when to stop looking and reduce the harm.

## Opening
At 14:20 every server of Balcony is green. Processors are at 43%, memory is steady, no machine has restarted. A concert organizer called Northlight writes that some of its customers cannot buy tickets. Both are true. The lesson follows this complaint: why no alarm had gone off, how the cause is found, and whether it was a scandal or an ordinary Tuesday. That last question is the one 6.5 left: how much failure is acceptable? Tell it as one story. All story numbers illustrative.

## Sequence

### 1. Ask whether users are served, not whether machines are well
- **Point:** choose a measure in the user's terms, as good events divided by all events.
- **Reasoning:** "server is up" misses a bad reply sent quickly, and raises alarms for a dead machine nobody missed. For Balcony: share of purchase attempts that end in a ticket or a truthful refusal within 5 seconds, counted at the balancer or the browser and not inside the program that may be failing. A sold-out answer is a good event. A payment left "being checked" is not. Declined cards need a decision, written down.
- Second measure, for browsing: share of pages under 1 second. A percentile, not an average (`latency-throughput`).
- One or two measures for each thing users do. Dozens dilute them.

### 2. An agreed amount of failure
- **Point:** a target below 100% creates a budget, and the budget is the useful part.
- **Reasoning:** target: 99.9% of purchase attempts over 30 days. Balcony has 200,000 orders a day, 6 million in 30 days, so 6,000 may fail. As time, 43 minutes of complete failure. Why not 100%: users' phones and networks fail more often than that, so they cannot see the difference, and every further nine costs more than the last and slows every change. Google's chapter: "100% is the wrong reliability target for basically everything". https://sre.google/sre-book/introduction/
- **What the budget settles:** with budget left, release and experiment. When it is spent, pause risky changes and repair. Both sides agree beforehand, so the argument at the time is short. The agreement works only if those who want speed and those who are woken at night both accept it.
- **Dependencies cap it:** a purchase needs the payment provider. If that is 99.9% available and unavoidable, it alone spends the entire budget. Either the target drops, or a purchase must survive its absence (accept the order, charge later: `workflows`). Google's authors suggest a dependency should be about ten times better than what depends on it. https://sre.google/static/pdf/calculus_of.pdf
- **How to choose the number:** from harm and cost, not from last month's result. Start loose; tightening is easier than loosening. A promise to customers with a penalty is a contract (SLA), and should be looser than the internal target.
- **Doing far better than the target is a warning too:** people come to rely on it. Google's lock service Chubby is taken down on purpose when it has been too reliable. One sentence. https://sre.google/sre-book/service-level-objectives/
- **Figure 1.**

### 3. What should wake somebody?
- **Point:** alarm on harm to users and on how fast the budget is going.
- **Reasoning:** an alarm at 80% processor use fires when nobody is hurt and stays silent in the opening. An alarm on any failed purchase rings all day. Use the rate of spending: burn rate 1 spends the budget in exactly 30 days, burn rate 10 in 3 days, total failure (1,000) in 43 minutes. Google's workbook suggests waking someone when 2% of the budget goes in one hour (rate 14.4) or 5% in six hours (rate 6), and opening a ticket for 10% in three days (rate 1). https://sre.google/workbook/alerting-on-slos/
- **Balcony at 14:20:** 1.5% of purchases have failed since 13:50, against 0.1% allowed: burn rate 15. The alarm looks at a whole hour, and only half of that hour was bad, so it reads 7.5 when Northlight writes and 8.75 at 14:25. It would reach 14.4 at about 14:48. The six-hour rule is further away still. The alarm works as designed: the total is barely hurt. Northlight noticed first because the harm was all on its side.
- **What would have caught it:** the same measure for each large organizer. Northlight's own failure rate is 10%, a burn rate of 100, and its one-hour window passes 14.4 after about nine minutes, at 13:59, when some 18 of its purchases have failed. Comparing the new program version with the old one would have shown it too, and that is `safe-releases`. The price is more alarms to maintain, so do it for customers large enough to have a rate.
- **Where it breaks:** with few events (a small venue sells four tickets a day) one failure is a large rate. Use longer windows, or artificial test purchases.
- **Slow signals keep their place** as causes to look at, on a screen and not a pager: collect here what earlier lessons named, in one table (Figure 4).

### 4. From "some purchases fail" to one request
- **Point:** divide the harm until it is concentrated, then read a single case.
- **The investigation** (this is the body of the lesson and of Figure 2):
  1. *Is it real and how large?* 1.5% of purchases fail since 13:50. A **metric**: numbers over time. Cheap, always there, and it cannot say who.
  2. *Who?* Break it down. By building: 1.5%, 1.5%, 1.5%. By organizer: Northlight 10%, everyone else 0%. Northlight has 15% of sales. The average hid one badly harmed customer, from the reader of the chart and from the alarm.
  3. *What else do the failures share?* By program version: the new version runs on 10% of servers since 13:48. All failures are on it. New version and Northlight together: 100% fail. 0.15 × 0.10 = 1.5%, which matches.
  4. *Where in the request?* A **trace**: one purchase drawn as timed steps through the parts. Hold seat 12 ms, compute price 3 ms, error. The charge is never reached, so nobody lost money.
  5. *Why?* A **log** entry written by that step: "discount rule of type 'member' not known". The new version reads discount rules in a new form. Northlight's are the only ones still stored in the old form.
- **What this requires beforehand:** each event must carry organizer, version, building and a request id that travels through every part. It cannot be added at 14:20. Details per event cost storage, so keep all failures and a sample of successes.
- **Figure 2** (signature) here.

### 5. Reduce the harm first
- **Point:** after step 3 the right move is known, although the cause is not.
- **Reasoning:** the failures sit on the new version, and taking it back takes two minutes. Steps 4 and 5 take perhaps 25. At the average rate (139 purchases a minute, 1.5% failing) each minute costs about two buyers. Keep one affected server out of service for study, take back the rest, then look for the cause.
- **The other side:** if undoing is itself risky (data has been written in a new form), or if the evidence would be destroyed, a few minutes of thought are right. Changing something at random is not mitigation.

### 6. When the instruments mislead
- **Point:** monitoring has its own failures, sometimes from the same cause.
- **Cloudflare, 18 November 2025:** errors came, vanished and returned, since a file was regenerated every five minutes, sometimes from an updated part of a database and sometimes not. The pattern looked like an attack. The status page, hosted elsewhere, failed at the same time by coincidence, and some engineers suspected a coordinated attack. https://blog.cloudflare.com/18-november-2025-outage/ (Cause: `safe-releases`.)
- **Google Cloud, 12 June 2025:** the first public notice came about an hour after the start, because the system for posting notices was down in the same outage. https://status.cloud.google.com/incidents/ow5i3PPK96RduMcb1SsW
- **So:** watch from outside, with something that does not share your parts. A silent monitor should raise an alarm itself. Treat a neat story formed in the first minutes as a guess to test.

### 7. Was it a scandal?
- **Point:** return to the question. From 13:50 to 14:25: 35 minutes × 139 × 1.5% ≈ 73 failed purchases of 6,000 allowed, about 1.2% of the month's budget. In total a small event, and the reason the total alarm stayed silent. For Northlight one buyer in ten failed for half an hour, which its own contract may view differently. A total target needs a companion that looks at the worst-served customer.
- Hand-off.

## Figures
1. **A month's budget.** *Form: a draining bar over 30 days with cards dropped on it.* Target: 99%, 99.9%, 99.99%. Each card prints minutes × share of purchases failing, and its cost is the product: provider down 20 × 100% = 20; bad release on a tenth of servers 35 × 1.5% = 0.5; database failover 1 × 100% = 1; building lost 1 × 100% = 1; total outage 50 × 100% = 50. Computed: budget left, burn rate during each card, and the state it implies under the team's rule ("release as usual", "careful changes only", "repairs only"). Start: 99.9% (43.2 minutes), the provider and release cards placed, 52% left. Notice: the release costs 1% of the budget and the provider 46%; at 99.99% (4.3 min) one ordinary provider fault ends the month several times over. *Illustrative.*
2. **SIGNATURE. Every server is green.** *Form: a field of dots that regroups (canvas).*
   - *Data:* every purchase from 13:30 at 139 a minute, each with organizer (12, Northlight 15%), version (old; new on 10% of servers from 13:48), building (3), step times and result. Rule: new version and Northlight fails at the price step from 13:50. Seeded; illustrative.
   - *View:* top, a quiet strip of green servers that never changes. Centre, one dot per purchase. Failed ones are saturated and lie scattered like noise. Choosing a breakdown moves every dot into its group, with the group's failure rate as a label. Picking a failed dot opens that purchase as timed bars, and the last bar opens its log line.
   - *Controls:* group by building, organizer, version, or organizer and version together; pick a dot; button "take the new version back", available from the start.
   - *Clock, starting at 14:20:* each regrouping costs 1 minute, opening a trace 10 and the log 15. New purchases drop in meanwhile (139 dots a minute, about two of them failing) until the new version is taken back, which takes 2 minutes.
   - *Starting state:* 14:20, no grouping, 6,950 dots with about 63 failed. A small gauge shows the one-hour burn rate at 7.5 and the alarm level at 14.4, not reached.
   - *Notice:* by building the failures stay scattered. By organizer or by version they gather partly (10% and 15%). By both, all of them fall into one small cell that fails completely. The button could be pressed then, before any trace was opened.
3. **Five alarms on the same day.** *Form: strip chart.* The day's failure rate with five rules drawn as rows of marks: processor above 80%, any failure, burn rate over one hour, burn rate over six hours, one-hour burn rate for each large organizer. Computed from a seeded trace holding two real faults, one harmless busy hour and scattered single errors. Fault A at 10:00: 5% of all purchases fail for 40 minutes (burn rate 50, caught by the one-hour rule after about 17 minutes). Fault B at 13:50: the Northlight fault, which only the last rule catches, after about nine. *Illustrative.* Notice: the first two rules ring for nothing, and the total burn rate finds A and misses B.
4. **What each part tells you.** *Form: table.* Collected from earlier lessons, one line each, linked: servers, utilization and queue (`queueing`); pool, connections in use (`stateless-servers`); balancer, healthy servers (`load-balancing`); cache, hit rate (`caching`); follower, lag (`replication`); shards, the busiest one and not the average (`hot-spots`); queue, age of the oldest item (`queues`); workflow, purchases stuck in a state (`workflows`); dependency, calls in progress (`timeouts`); retries, attempts per request (`retry-storms`); refusals by class (`overload`); backup, age of last successful restore (`backups-recovery`). Second column: the harm it usually comes before. The writer should check the names against the finished lessons.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `sli` | Service level indicator (SLI) | A measure of what users receive, usually good events divided by all events. |
| `slo` | Service level objective (SLO) | The target for an indicator over a period, such as 99.9% over 30 days. |
| `sla` | Service level agreement (SLA) | A promise to customers with consequences if it is missed. |
| `error-budget` | Error budget | The amount of failure the target permits in the period. |
| `burn-rate` | Burn rate | How fast the budget is being spent, relative to a pace that would use it up exactly at the end of the period. |
| `metric` | Metric | A number recorded over time, such as failed purchases per minute. |
| `trace` | Trace | The record of one request through every part, with the time spent in each. |
| `log-entry` | Log entry | A record written by a program about one thing that happened. Unrelated to the write-ahead log and the event log. |

## Terms and ideas assumed
Availability, 43 minutes (`requirements`); percentiles (`latency-throughput`); chains of parts (`redundancy`); calls in progress (`timeouts`); purchase states (`workflows`); 84 servers at 43% (`redundancy`). "Log" now has three uses in the course (write-ahead log, event log, log entry), so name which one each time.

## Misconceptions
- "All servers are healthy, so the service is."
- "The target should be as high as possible." Beyond what users notice it buys only slower change.
- "Find the cause, then act." When the harm can be ended without knowing it, end it.

## Check prompts
1. *Failures: 1.5% in total. One organizer with 15% of sales has them all. What does that organizer see?* One purchase in ten failing.
2. *You know that all failures are on the new version, and not why. What now?* Take it back, keep one server for study, then investigate.

## Self-test questions
1. How many failures does 99.9% over 6 million attempts allow? *6,000.*
2. Your payment provider offers 99.9% and every purchase needs it at once. Can you promise 99.9%? *No. It may use the whole budget, leaving nothing for your own faults.*
3. Why alarm on burn rate and not on every error? *A few errors are within the agreement. A fast rate means the agreement will soon be broken.*
4. A metric shows failures rising. What can it not tell you? *Which customers or requests, unless it was recorded with those details. A small total can hide one customer who is badly hurt.*
5. When would you look at a trace, and when at a breakdown? *Breakdown first, to find what the failures share; then a trace of one of them, to find the step.*
6. Why can beating the target by far be a problem? *Others start to depend on the higher level, and the unused budget suggests too much caution.*
7. Why host the status page away from the product? *So that the same failure does not silence it. Even then it can fail separately.*

## Contested or unknown
- Budgets assume the organization will really pause releases. How often this happens is not documented well.
- Request counts or minutes: a fault at 04:00 costs few requests and the same minutes. The choice changes behaviour.
- Tools that promise the cause automatically (including language models) are developing fast. No claim made here.

## Optional depth
1. **Why two windows.** An alarm on one hour alone keeps ringing after the fault has ended. Google's workbook adds a short window (a twelfth as long), so that the alarm stops soon after recovery. https://sre.google/workbook/alerting-on-slos/

## Hand-off
The fault in this story was a change made on purpose, released that afternoon. Google's reliability engineers reported that roughly 70% of outages come from changes to a live system. What limited the harm was that only a tenth of the servers had it. Next: `safe-releases`.

## Sources
- Service Level Objectives; Monitoring Distributed Systems; Introduction. Google SRE book, 2016. https://sre.google/sre-book/service-level-objectives/ ; https://sre.google/sre-book/monitoring-distributed-systems/ ; https://sre.google/sre-book/introduction/ . The 70% figure is Google's own experience, given without data.
- Alerting on SLOs. Google SRE workbook, 2018. https://sre.google/workbook/alerting-on-slos/ . Rates, windows.
- The Calculus of Service Availability. Treynor, Dahlin, Rau, Beyer, 2017. https://sre.google/static/pdf/calculus_of.pdf . The extra nine: "critical dependencies must offer one additional 9 relative to your service". (Text of PDF read. It also describes freezing releases when the budget is spent.)
- Cloudflare outage on 18 November 2025. Cloudflare. URL above.
- Google Cloud incident report, 12 June 2025. URL above.
