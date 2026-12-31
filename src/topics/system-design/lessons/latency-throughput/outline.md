# Outline: Fast for one, fast for many (`latency-throughput`, 1.2)

**Central question:** How can a system be fast on average and slow for many of its users?

**The argument in one line:** the time of a request varies, an average hides the rare slow ones, people make many requests and pages make many calls, so rare slowness reaches a large share of people; and serving many at once is a separate property with its own limit.

Hard ideas (two): (1) percentiles together with fan-out; (2) requests in progress = arrival rate × time each takes. The first gets most of the lesson.

Last checked: 2026-12-31.

## After this lesson the reader can explain
1. Why an average of 107 ms is compatible with some people waiting 1.5 seconds, and what a 99th percentile says instead.
2. Why a page that makes 100 calls, each slow once in a hundred, is slow 63% of the time.
3. Why much of a request's time is waiting, and the rough sizes of the waits.
4. Why latency and throughput are different, and how rate × time gives the number of requests in progress.
5. Why speeding up anything except the bottleneck does not let the system serve more.

## Opening
`request-path` ended by asking how fast the path is and for how many. Balcony has been open for a few weeks, and its dashboard answers the first with one number: average response time, 107 ms. The support inbox answers differently: "the site hung while I was looking for a ticket." The complaints keep coming, and a count of the logs supports them: about one visit in nine contained a wait of more than a second. Both the dashboard and the inbox are accurate. Work out how.

## Sequence

### 1. The average hides the people who wait
- **Point:** a single average cannot show how many people are treated badly, or how badly.
- **Reasoning:** time for one request is its *latency*. Collect 1,000 of them. In the example, 988 take around 90 ms and 12 take around 1.5 s. The mean is 0.988 × 90 + 0.012 × 1,500 = 106.9 ms, which describes none of them. Sort the list instead: the 500th value (median) is about 90 ms, and the 990th (99th percentile) is about 1.5 s. Read "p99 = 1.5 s" aloud: 99 of 100 requests were at least this fast, and 1 in 100 was slower or as slow.
- **What moves when things get worse:** let the slow twelve take 3 s. The mean goes from 107 to 125 ms, which looks like noise. The 99th percentile doubles.
- **Where a percentile is blind.** The 99th percentile notices slowness only when more than 1 request in 100 is slow. With 9 slow requests in 1,000 instead of 12, the 990th value is still an ordinary 90 ms, and nine people waiting 1.5 s have vanished from the number. As the count passes 10, it jumps from about 90 ms to about 1.5 s. So a percentile answers "how bad is it for this share", and rarer trouble needs a higher one (99.9th) or a count of slow requests.
- One further caution in a sentence: percentiles of two servers cannot be averaged to get the percentile of both, because the lists have to be merged.
- **Figure 1.**

### 2. Slow requests are mostly waiting
- **Point:** the work is usually small; the waits differ by factors of thousands, so an unlucky wait dominates.
- **Reasoning:** why would the same request take 90 ms once and 1.5 s another time? The program performs nearly the same steps. What varies is waiting: for a processor that is busy, a disk, a reply from another machine, a pause for housekeeping. Dean and Barroso list such causes: shared machines, background tasks, maintenance, queues. https://www.barroso.org/publications/TheTailAtScale.pdf
- **Orders of magnitude (rounded, 2020 values of the interactive table):** main memory 100 ns; random read from a solid-state drive 16 µs; round trip in one building 0.5 ms; moving the head of a spinning disk a few ms; California to the Netherlands and back 150 ms. Only the ratios matter: one ocean crossing equals about 300 trips inside a building or 1.5 million memory reads. State that these come from trends and assumptions coded into the page, not fresh measurements. https://colin-scott.github.io/personal_website/research/interactive_latency.html
- Balcony's 90 ms: 50 ms of processor time, the rest waiting (illustrative split).
- Say that waiting rises with load, and that `queueing` explains why. Nothing more.
- **Figure 2.**

### 3. Rare per call is common per page
- **Point:** the more calls a page depends on, the more its users meet the slow few.
- **From one call after another to many at once.** In `request-path`, twenty database calls ran in sequence, so their times added up. Here a page asks for its parts at the same time and waits for the slowest. The chance of meeting a slow call is the same in both cases; what differs is whether the other calls add to the wait.
- **Reasoning:** a page that asks N parts at once is fast only if all N are fast. If each is slow with probability 1%, independently, all are fast with probability 0.99^N. In words: the chance of escaping shrinks with every call. N = 10 gives 9.6% slow pages, 69 gives half, 100 gives 63%. Even at 1 in 10,000, 2,000 calls give 18%. Both the 63% and the "almost one in five" are in the paper.
- **The same sum applies to a person, and explains the inbox.** Return to Balcony's own measured share, 12 slow in 1,000 (1.2%, where the page example used a round 1%). A visit makes 10 requests, so 1 − 0.988^10 = 11.4% of visits meet at least one slow request: about one in nine. The 99th percentile describes requests, and people send many.
- **Turn it round:** to keep 99% of 100-call pages fast, each call must be fast 99.99% of the time. So either make the tail of each part much better or depend on fewer parts.
- **The assumption:** independence. If all slowness comes from one shared cause, all calls are slow together, and 1% of pages suffer instead of 63%. Real systems sit between. Say this plainly.
- **Figure 3 (signature).** Check prompt 1 before it.
- **A measured case, as evidence.** Google (2013), one root server asking a very large number of leaf servers. A small table in the body, exact values in milliseconds:

  | Time until the answer is in from | median | 95th | 99th percentile |
  |---|---|---|---|
  | one random leaf | 1 | 5 | 10 |
  | 95% of the leaves | 12 | 32 | 70 |
  | all leaves | 40 | 87 | 140 |

  What to point at: the typical whole request (40 ms) takes four times as long as a rare bad single leaf (10 ms), and waiting for the last 5% accounts for half of the 140 ms.
- **Consequence:** where an incomplete answer is acceptable, leaving out the last few parts is a design option. A search can do that; a purchase cannot.

### 4. Serving many is a different property
- **Point:** throughput is how much finishes per second, and it is not one divided by latency.
- **Transition:** the subject changes here, from the title's first half to its second. So far one request was followed at a time. In its busy hour Balcony receives about 30 requests per second.
- **Reasoning:** if a server took one request at a time, 107 ms each would allow about 9 per second. While one request waits, the processor works on others, so requests overlap. How many are in progress at once? **Requests in progress = arrival rate × time each one takes.** At 30 per second and 0.1 s each, 3. Give the reason in words: everything now in progress arrived within the last 0.1 s, and 3 arrive in that time. It holds for averages in any system that is keeping up, whatever the pattern of arrivals (Little, 1961).
- **The use of it:** a wait of 3 s in place of 0.1 s means 90 in progress at the same 30 per second. No extra visitors came, yet the server must hold thirty times as many unfinished requests, each occupying memory and perhaps a database connection. Slowness itself becomes load. `stateless-servers` and `timeouts` will use this by name.
- **Figure 4.** Check prompt 2 before it.

### 5. The slowest shared part sets the limit
- **Point:** throughput is capped by the bottleneck.
- **Example (illustrative):** Balcony's server has 4 processor cores and each request needs 50 ms of processor time: at most 80 per second. The database could manage 200, the network 2,500. The system manages 80. Doubling the database changes nothing. One line on what follows: more cores raise the 80 only until the database's 200 becomes the limit, and `queueing` follows the bottleneck as it moves.
- **Close the loop:** shortening a wait improves latency and leaves the 80 alone; adding cores raises the 80 and leaves an unloaded request at 90 ms. State which question each answers. No figure.

## Figures

1. **One thousand requests, and three ways to summarize them.** *Form: histogram with a draggable tail.* X axis 0 to 6 s with a scale that keeps both groups readable (log, labelled ticks at 50 ms, 100 ms, 500 ms, 1 s, 3 s, 6 s). Fast requests spread around 90 ms (mean 90), slow ones grouped tightly (within 5%) around a handle. **Main control:** drag the slow group from 0.5 to 6 s. **Second, small control:** how many are slow, 2 to 50 in 1,000, starting at 12. Three marker lines: average, median, 99th percentile (the 990th of the sorted values). **Expected with 12 slow:** handle at 1.5 s: 107 ms, about 90 ms, about 1.5 s; at 3 s: 125 ms, unchanged, about 3 s; at 6 s: 161 ms, unchanged, about 6 s. **Expected at 1.5 s as the count changes:** 9 slow: average 103 ms, 99th percentile an ordinary fast value; 10: the same; 11 and above: about 1.5 s; 50: average 161 ms. *Illustrative data, computed summaries.* Start at 1.5 s with 12. Notice: the average moves a little and the 99th percentile moves with the handle, until fewer than 11 are slow and it stops seeing them.
2. **How long each wait is.** *Form: logarithmic scale, dots on one long axis from 100 ns to 1 s.* Five waits from section 2. Reader picks one as the unit; every other label is rewritten as a multiple of it. *Sourced, rounded; multiples computed.* Start with "round trip in one building". Notice: the gap between neighbours is often a hundredfold.
3. **SIGNATURE. Rare slow calls, common slow pages.** *Form: live simulation on dense strips.* One hundred pages, drawn as 100 horizontal strips in two columns of 50 (one column of 100 on mobile). A strip is a continuous neutral grey bar whose length is N calls; each slow call is a saturated mark on it, at its position and never narrower than 4 px. At the end of the strip, a page marker lights up if any call is slow. The eye should see a sparse scatter of coloured marks beside a nearly full column of lit markers.
   - **Main control:** N, calls per page: 1 to 200, starting at 100.
   - **Second control:** share of slow calls: 1 in 100 (start), 1 in 1,000, 1 in 10,000.
   - **Third, a toggle:** "slowness has one shared cause". Then all calls of a page are slow together, with the same share per call.
   - **Button:** "Draw again" (new random seed).
   - **Readout, large:** "63% of pages expected to meet a slow call", beside "This draw: 61 of 100". Below, one line: "1% of calls are slow", so both shares are visible together.
   - **Second coordinated view:** a small curve of slow pages against N at the chosen share, with a dot at the current N and a mark where it crosses half (N = 69 at 1 in 100).
   - **Computed:** 1 − (1 − p)^N; with the shared cause, p. Draws use a seeded generator. Expected values: 1 in 100: N = 1, 10, 20, 50, 100, 200 give 1.0, 9.6, 18.2, 39.5, 63.4, 86.6%. 1 in 1,000: N = 100 gives 9.5%. 1 in 10,000: N = 100 gives 1.0%.
   - **Motion:** when N changes, strips grow or shrink while existing marks keep their place in the sequence, so the reader sees new calls turning good pages bad.
   - **Notice:** at N = 100 the coloured marks are rare and the lit pages are the majority. Then switch on the shared cause.
4. **Requests in progress.** *Form: overlapping bars in time.* Each request is a thin horizontal bar starting at its arrival; a vertical line, dragged along time, counts the bars it crosses. Controls: time each takes, 0.05 to 3 s (main); arrival rate, 5 to 60 per second. Starting state: 30 per second, 0.1 s, 3 in progress. The main step is to raise the time to 3 s, where about 90 are crossed. Arrivals are random, so the count varies around rate × time, which is written beside it. *Simulated.* Labelled simplification: every request takes the same time, and nothing limits how many overlap. Notice: slower requests alone fill the server.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `latency` | Latency | The time one request takes, from asking to receiving the answer. |
| `throughput` | Throughput | How many requests a system finishes per unit of time. |
| `percentile` | Percentile (p50, p99) | The value that a given share of measurements do not exceed. The 99th percentile (p99) is exceeded by about 1 in 100; the 50th is the median. |
| `tail-latency` | Tail latency | The times of the slowest few requests, such as the slowest 1 in 100. |
| `fan-out` | Fan-out | One request causing many calls to other parts, usually at the same time. |
| `requests-in-progress` | Requests in progress | Requests started and not yet finished. On average, arrival rate × time each one takes (Little's law). |
| `bottleneck` | Bottleneck | The part that reaches its limit first and so caps the throughput of the whole. |

## Terms and ideas assumed
From `request-path`: client, server, database, request, connection, round trip. Independence and expected value are known to the reader and need no explanation.

## Misconceptions
- "Average latency describes what users experience." It can match no actual request, and barely moves when the slow ones get twice as slow. (The curriculum assigns this one here.)
- "One request in a hundred is a small problem." At 10 requests each, it reaches about one visitor in ten.
- "A good 99th percentile means nobody is waiting." It cannot see slowness rarer than 1 in 100.
- "A lower latency means more throughput." Shorter waits do not add processor capacity.

## Check prompts
1. *A page makes 100 calls at once. Each is slow 1% of the time, independently. What share of pages is slow?* 63%. The page escapes only if all 100 are fast: 0.99^100 = 0.37.
2. *Arrivals stay at 30 per second and each request goes from 0.1 s to 3 s. How many are in progress?* 90 instead of 3, with no new visitors.

## Self-test questions
1. The average response time did not change last night and complaints doubled. How? *A few slow requests became much slower or slightly more common; among thousands of fast ones they hardly move the mean.*
2. Why can a slow time that only 1 call in 100 reaches be the ordinary experience of a page? *With 100 parallel calls the page waits for the slowest, and most pages contain at least one from the slowest hundredth.*
3. When does the 63% calculation overstate the problem? *When slow calls share a cause and happen together, so they fall on the same few pages.*
4. The 99th percentile is an excellent 90 ms, yet some users report waits of 2 seconds. Can both be right? *Yes. If fewer than 1 request in 100 is slow, the 99th percentile falls among the fast ones. A higher percentile, or a count of slow requests, would show them.*
5. A server receives 200 requests per second, each taking 50 ms. How many are in progress, and what if they slow to 500 ms? *10, then 100.*
6. Each request takes 90 ms, of which 50 ms is processor time. Why can a server with 4 cores finish 80 per second instead of 11? *Requests overlap: while some wait, the cores serve others. The limit is processor time, 4 ÷ 0.05.*
7. A team doubles its database and throughput stays the same. What do they learn? *The database was not the bottleneck; some other part was already at its limit.*

## Contested or unknown
- How strongly slow calls are correlated depends on the system and is rarely published. The independent case is a reference point and not a forecast.
- The latency table is a set of extrapolated trends. Use it for ratios.

## Optional depth
1. **Asking twice.** Google's hedged requests: send a second copy if the first has not answered after a short delay. In one benchmark reading 1,000 keys from 100 servers, the 99.9th percentile fell from 1,800 ms to 74 ms with 2% more requests. Suited to reads; the danger of extra requests under load belongs to `retry-storms`.
2. **When rate × time holds.** Long-run averages, with nothing piling up without end. It needs no assumption about randomness or order of service.

## Hand-off
Balcony's server can finish 80 requests a second, and its busy hour brings 30. That comparison was easy because the site is open and its requests can be counted. Machines have to be chosen before anyone visits. Where would the 30 come from, if the site did not exist yet? Next: `estimating-load`.

## Sources
- The Tail at Scale. Dean and Barroso, Communications of the ACM 56(2), 2013. https://research.google/pubs/the-tail-at-scale/ (full text https://www.barroso.org/publications/TheTailAtScale.pdf). 63% at 100 servers, almost one in five at 2,000, table 1, causes, hedged requests. Full text opened, numbers read directly.
- Interactive latencies. Scott, following Norvig and Dean. https://colin-scott.github.io/personal_website/research/interactive_latency.html. Orders of magnitude. Script read: building trip and ocean trip are assumed constants; the disk value (about 2.5 ms for 2020) follows a trend from 10 ms in 2000.
- A Proof for the Queuing Formula: L = λW. Little, 1961 (Operations Research 9(3)); and Little's Law as Viewed on Its 50th Anniversary, 2011 (59(3)). https://people.cs.umass.edu/~emery/classes/cmpsci691st/readings/OS/Littles-Law-50-Years-Later.pdf. Rate × time. Seen through search results; not opened.
- Balcony's distribution, the 90 ms split and the capacities in section 5 are illustrative (2,500 replies a second is a 1-gigabit link at the 50 KB per reply that `estimating-load` uses). The arithmetic was computed for this outline.
