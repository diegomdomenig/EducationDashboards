# Outline: Estimating load before building (`estimating-load`, 1.3)

**Central question:** How can five minutes of arithmetic rule designs in or out?

**The argument in one line:** turn people into requests, requests into busy cores, bytes stored and bytes sent; compare each with one machine; and trust the result only as far as its guesses allow, which is often far enough to decide.

Hard ideas (two): (1) the chain from visitors to a filled resource; (2) an estimate is a range, and is useful when the whole range lies on one side of a decision.

Last checked: 2026-12-31.

## After this lesson the reader can explain
1. How 50,000 visits a day become 30 requests per second at peak and 1.5 busy cores.
2. Why the peak, and not the average, sizes a system.
3. How to find which resource would fill first: processor, database, storage or network.
4. Why an estimate with guesses wrong by a factor of two or three can still settle some questions, which ones it leaves open, and how to see which guess to check.
5. Roughly how much one modern machine can do, with one real case, and why that case is no promise.

## Opening
Step back a few months, to before Balcony opened. A plan for the launch was on the table: ten servers and a separate storage system for orders. Twenty venues had signed up and the site had never had a visitor. The plan could have been sensible or absurd. The previous lesson supplied a way to tell: a server has a limit in requests per second. What was missing was the number to hold against it, and nobody can measure traffic that does not exist yet. It can be estimated on the back of an envelope.

## Sequence

### 1. From people to requests per second
- **Point:** a few plausible guesses, multiplied, give the arrival rate.
- **Reasoning:** state the guesses as guesses. 50,000 visits a day; 10 requests per visit; so 500,000 requests a day. A day has 86,400 seconds: 5.8 per second, "about 6". Handy rounding: a day is about 100,000 seconds, so a million a day is about ten a second.
- **Peak:** visitors sleep, and they come in the evening. Assume a peak five times the average: about 29, "30 per second". Size for the peak, since that is when people are there.
- **Peaks can also come from an event and have nothing to do with the daily average.** Evidence in one sentence: Ticketmaster reported 3.5 billion requests in the Taylor Swift presale of November 2022, four times its previous peak. That is the company's own account. https://business.ticketmaster.com/press-release/taylor-swift-the-eras-tour-onsale-explained/ The same thing happens at Balcony's size. If 2,000 people arrive within one minute for an ordinary 500-seat event and make 10 requests each, that is about 330 requests per second, some 57 times the daily average. No peak factor taken from daily habits contains it, so it needs a sum of its own; section 3 comes back to it.
- No figure yet; the four-line sum is set out in the text as a worked calculation.

### 2. From requests to a machine
- **Point:** multiply the rate by what each request uses, one resource at a time, and compare with one machine.
- **Processor:** each request needs 50 ms of processor time on the server. 30 × 0.05 = 1.5. In words: each second brings 1.5 seconds of work, so 1.5 cores are busy. (This is rate × time from 1.2, applied to processor time.) With some spare capacity, a machine with 4 cores is ample. How much to spare is `queueing`; use "keep a core at most about 65% busy" as a rule the course explains there.
- **Database:** the 50 ms does not include the database's own work, which happens on the database's machine. 1.2 allowed it 200 requests a second, a guess. Thirty is 15% of that.
- **Reads and writes:** 2% of visits end in an order: 1,000 orders a day, against 500,000 requests. 500 requests per order. At peak, about one order every 17 seconds. The database is mostly read; the few writes are the ones that matter most, which `requirements` takes up.
- **Storage, for a year:** orders at about 5 KB each (seats, prices, names) come to under 2 GB. Posters, 5,000 at 1 MB, add 5 GB. A log line of 500 bytes for every request adds about 90 GB. About 100 GB in all, a tenth of an ordinary 1 TB drive. The data that matters most is the smallest part of it.
- **Network:** at about 50 KB per reply, 30 per second is 1.5 MB per second, 12 megabits. A small part of a 1-gigabit link.
- **Memory** in one sentence: about three requests are in progress at once (rate × time), so even at 10 MB each they need 30 MB, and memory is not in question here.
- **Which fills first?** Express each as a share of modest machines (a server with 4 cores and a 1-gigabit link, a database allowed 200 requests per second, 1 TB of storage): processor 36%, database 15%, storage 10%, network about 1%. The processor is first and still fits. The ten servers and the separate store are not needed for this load.
- **Then change what is sent.** Text pages send about 0.5 MB per visit. Add photos and it is perhaps 5 MB; a trailer brings it to 20. Visitors and processor work stay the same and the network climbs past the processor. Which resource fills first depends on the product.
- **Figure 1.**

### 3. How wrong can the guesses be?
- **Point:** every input is uncertain, so the result is a range; what matters is whether the range crosses a decision line.
- **Reasoning:** give each guess a low and a high. Visits 20,000 to 200,000; requests per visit 5 to 20; peak factor 3 to 15; processor time 20 to 100 ms. All at their lowest: 0.07 busy cores. All highest: 69. A thousandfold span looks useless.
- **It is not useless, for two reasons.** Guesses are rarely all wrong in the same direction: drawing each at random within its range (log-uniform, independent) gives 0.4 to 12 cores in 90% of draws. And the lines are far apart. A 16-core machine at 65% busy offers 10.4 cores. One 192-core machine offers 125, above even the worst corner.
- **What the share of draws means.** "Enough in 93% of draws" describes draws from ranges that somebody chose. It is no probability that the machine will cope, because the ranges are guesses too and may leave something out.
- **What these ranges leave out:** the 2,000 people in one minute from section 1. Their 330 requests per second keep about 17 cores busy, beyond the 16-core machine's 10.4 and within the large machine's 125. So "one machine can do it" survives, and "a small one will do" depends on whether such a minute must be served well. That is a decision for `requirements`.
- **Which guess to check:** vary one at a time. Visits move the answer tenfold, peak factor and processor time fivefold, requests per visit fourfold. So ask venues about their past sales before measuring anything else. Processor time is the cheapest to replace by a measurement once code exists. The database's 200 is a guess as well, and the top of the range (about 690 requests per second) passes it, so time a page's queries early.
- Google's guide to design with numbers makes the same case: sound reasoning and stated assumptions matter more than the final value. https://sre.google/workbook/non-abstract-design/
- **Figure 2 (signature).** Check prompt 1 before it.

### 4. Use the estimate to judge claims
- **Point:** an estimate earns its place when it could change a decision, and comparing its range with the decision line gives one of three verdicts: settled, settled by a wide margin, or open.
- **Three claims, tested:**
  1. "We need ten servers for the traffic." Ten 16-core machines are needed when nine are too few, above about 94 busy cores. The central estimate is 1.5 and the worst corner 69. Refuted for traffic. (A second server for the day the first one breaks is a different argument, taken up in Section 3.)
  2. "Orders need their own storage system." About 0.3 row writes per second at peak, against a cautious allowance of 100 for one ordinary database. Refuted by a factor of hundreds, and still by nearly thirty in the worst corner.
  3. "A trailer that plays for every visitor will fill the network link." 20 MB × 50,000 = 1 TB a day. With the pages, about 475 megabits per second at peak, close to half of a 1-gigabit link. The range runs from about 110 megabits to 5.8 gigabits, so it crosses the line. Open: this one must be checked.
- **What to check first for the open one:** the megabytes per trailer and the share of visitors who play it. Both can be learned or chosen before launch, by encoding one trailer and by playing it only when pressed. If the average visit sends 2.5 MB of trailer or less, even the worst corner fits.
- The central sums put the network at 47% and the processor at 36%. That gap is far smaller than the uncertainty in either, so they do not say which fills first.
- **When to stop:** no further precision is needed once the claim is decided. Whether peak is 25 or 35 per second changes nothing for the first two.
- **Figure 3.**

### 5. One machine goes further than people expect
- **Point:** the comparison line has moved far to the right, and a real case shows it.
- **Machines, late 2026:** a rentable server with 192 physical cores, 768 GiB of memory and a network link of up to 75 gigabits (AWS m8a.48xlarge). https://aws.amazon.com/ec2/instance-types/m8a/ At 50 ms per request and 65% busy that is about 2,500 requests per second. With Balcony's stage A visit pattern, over 4 million visits a day.
- **Stack Overflow, one day in February 2016:** 209 million HTTP requests and 505 million database queries from them: about 2,400 and 5,800 per second as averages over the day, with peaks higher. Two database clusters, each with one machine taking almost all the load. Nine main web servers, kept for headroom, releases and redundancy. The author writes that one was enough, that they had tested this by accident a few times, and that he does not call it a good idea. https://nickcraver.com/blog/2016/02/17/stack-overflow-the-architecture-2016-edition/
- **Why it is no promise:** their pages were cheap. A question page spent 19 ms on average in the application (23 ms in all), and the average over every request at the load balancer, small ones included, was about 7.7 ms (computed from their totals). These are elapsed times, so processor time was at most about that, against Balcony's assumed 50 ms. Years of tuning are in those numbers. Work per request differs by orders of magnitude between products, so do the sum with your own.
- **A second, looser case in one sentence:** Wave, a payments company then valued at $1.7 billion with about 70 engineers, described its system in 2022 as one Python program on one kind of ordinary database, serving billions of requests a month. https://danluu.com/simple-architectures/
- **What one machine never gives:** a second one when it stops. One sentence; it is Section 3 and 4.
- **Figure 4.** Check prompt 2 after it.

### 6. Where do the inputs come from?
See Hand-off. Two or three sentences.

## Figures

1. **Which resource fills first?** *Form: four gauges as horizontal bars on a shared log scale from 0.1% to 200%, with the 100% line prominent.* Processor (4 cores), database (200 requests per second), storage after one year (1 TB), network (1 gigabit per second). Visits stay at 50,000 a day. **One control:** megabytes sent per visit, 0.1 to 50, with marked stops "text pages" 0.5, "photos" 5 and "a trailer for everyone" 20.5. **Expected:** processor 36%, database 14% (29 of 200; the text's 15% uses the rounded 30) and storage 10% never move. Network 1.2% at 0.5 MB, 12% at 5, 47% at 20.5; it passes the processor at about 15.6 MB and the 100% line at about 43. The bar that is largest is highlighted and named in the readout. Start at 0.5 MB. *Computed from illustrative inputs.* Notice: with no extra visitor, the resource that fills first changes. Stored bytes stay put, because a poster is stored once and sent many times.
2. **SIGNATURE. The estimate as a range.** *Form: interactive distribution with its inputs as bars.*
   - **Main view (dominant):** a horizontal log axis of busy cores at peak, 0.05 to 500. A smooth density shows the spread from 10,000 seeded draws, each input log-uniform within its range and independent. A bold band marks the middle 90%, a dot the central estimate. Two vertical lines: "16-core machine, 65% busy: 10.4" and "192-core machine, 65% busy: 125". The region right of the second line is labelled "more than one machine". A separate tick at 17, "2,000 people in one minute", is labelled "not in these ranges".
   - **Second view, below, sharing the same axis:** four horizontal bars, one per input, each showing where the answer goes when only that input moves through its range. Sorted by length, each labelled with its low, centre and high.
   - **Controls:** the bars themselves are the buttons. Pressing one means "I measured this": it shrinks to 10% either side of its centre and the band above is redrawn; pressing again releases it. One slider beneath, "how many times more visits", 1 to 30, multiplies the visits range. Reset. Nothing else.
   - **Ranges (low / centre / high):** visits a day 20,000 / 50,000 / 200,000; requests per visit 5 / 10 / 20; peak over average 3 / 5 / 15; processor time 20 / 50 / 100 ms.
   - **Readout:** one sentence that changes with the state: "One 16-core machine is enough in 93% of draws from these ranges", "One 192-core machine is enough in all draws". Also the central estimate, 1.45 busy cores at 29 requests per second.
   - **Computed:** visits × requests × peak × processor time ÷ 86,400. **Expected defaults:** centre 1.45; all low 0.07; all high 69; 5th, 50th and 95th percentiles about 0.41, 2.2 and 11.8. Single-input spans: visits 0.58 to 5.8; peak 0.87 to 4.3; processor time 0.58 to 2.9; requests 0.72 to 2.9. The median of draws (2.2) differs from the centre (1.45), since the ranges reach further up than down. **Middle 90% after one measurement:** visits 0.48 to 6.2; peak 0.36 to 7.3; requests 0.46 to 10.3; processor time 0.55 to 10.9. **Scaled visits:** the upper end of the band meets the 192-core line at about 10.6 times; at 20 times that machine is enough in about 84% of draws.
   - **What to try:** press the longest bar, release it, then press the shortest, and compare how much the band shrinks. Then raise the visits until the band crosses the 192-core line.
   - **Notice:** a very wide range can still lie on one side of a line.
   - *Label:* inputs illustrative; machine sizes sourced; log-uniform and independent are modelling choices.
3. **Three claims, one decision line.** *Form: annotated statements.* Each claim is written out as a sentence. Under it runs its range, from worst corner to worst corner with the centre marked, as a multiple of the amount at which the claim would be right. One vertical line at 1 passes through all three. At the end, the verdict and "it would be right if…". **Values (low / centre / high, as a share of the line):** ten servers 0.0007 / 0.015 / 0.73 (line: 94 busy cores; right at about 65 times the central load); separate store 0.0007 / 0.003 / 0.035 (line: 100 row writes per second, five rows per order, illustrative; right at about 350 times); trailer 0.11 / 0.47 / 5.8 (line: 1 gigabit per second, pages included; crosses). **One control,** on the third claim: megabytes of trailer per visit, 1 to 50, starting at 20. At 2.5 or less its whole range falls below the line and the verdict changes from "check this" to "refuted". *Computed from illustrative inputs.* Notice: two ranges are wide and decided, the third is open, and one input that can be chosen decides it.
4. **What one day looked like at Stack Overflow, 2016.** *Form: published data, drawn as a scale picture.* Rows of small marks for requests per second (2,424) and database queries per second (5,843), with Balcony's 6 per second drawn at the same scale beside them; then the machines that did the work: nine web servers with the one that sufficed highlighted, two database machines taking almost all the load, their copies in outline. *Sourced; per-second values computed by dividing daily totals by 86,400, and labelled "average over the day, not the peak".* Static apart from tooltips. Notice: the crowd of marks against the short row of machines.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `processor-time` | Processor time | The time a request actually keeps a processor core working, without the waits. |
| `busy-cores` | Busy cores | Processor work arriving per second, expressed as the number of cores it fully occupies: requests per second × processor time each. |
| `peak-load` | Peak load | The highest rate a system is expected to face, often written as a multiple of the average. |
| `read-write-ratio` | Read/write ratio | How many requests only look at data for each one that changes it. |
| `bandwidth` | Bandwidth | How much data a network link can carry per second. |

## Terms and ideas assumed
From `latency-throughput`: throughput, requests in progress (rate × time), bottleneck. From `request-path`: server, database, request. "Headroom" is not defined here; write "spare capacity" and leave the term to `queueing`.

## Misconceptions
- "Without real data an estimate is worthless." It has to be right only to the side of the line it falls on.
- "Serious sites need many servers for traffic." Often one large machine covers the traffic. Failure and updates are the better reasons for a second.
- "A more precise estimate is a better one." Digits that cannot change the decision are wasted effort.

## Check prompts
1. *All four guesses could be wrong by a factor of two or more. Can the estimate still say whether one machine is enough?* Yes, as far as the ranges hold. With every guess at the worst end of its stated range, 69 busy cores fit on one large rentable machine. The ranges are guesses too, so ask what they leave out.
2. *Stack Overflow could run on one web server. Does it follow that your site can?* Only if your requests are as cheap as theirs were. Multiply your own rate by your own processor time.

## Self-test questions
1. A service expects 2 million requests a day. Roughly how many per second on average, and at a fivefold peak? *About 20 to 25, and a little over 100.*
2. At 200 requests per second and 20 ms of processor time each, how many cores are busy? *Four.*
3. Two inputs are uncertain. One could change the answer tenfold, the other by a tenth. Which do you investigate, and when neither? *The first. Neither, if the decision is the same across the whole range.*
4. Why can adding video change which part of a system fills first, with no new visitors? *It multiplies bytes per visit and leaves processor work almost unchanged, so the network reaches its limit first.*
5. Why is the average rate a poor basis for sizing? *Load is concentrated in some hours or around an event, and a system sized for the average fails when most people are there.*
6. An estimate gives a range that crosses the decision line. What has it achieved? *It has shown that the question is open and which input decides it, so the next step is to measure or choose that input.*
7. What does Stack Overflow's case show, and what does it not show? *That a few machines can serve thousands of cheap requests a second. It does not show that costlier requests would fit, or that one machine is safe.*

## Contested or unknown
- Whether to start on one large machine is a matter of judgement in the industry; Luu's essay argues one side openly. `stateless-servers` treats the choice.
- The peak factor of five is Balcony's assumption. No general value was found, and it should not be presented as an industry figure.

## Optional depth
1. **Why the errors do not simply add up.** Multiplying independent guesses means adding their logarithms, whose spreads combine like standard deviations. Hence 90% of draws span a factor of about 29 while the extremes span about 1,000.

## Hand-off
The arithmetic took minutes and rested on inputs that somebody has to decide: whether a trailer plays by itself, whether 2,000 people arriving in one minute must be served well, how slow is too slow, and what may never go wrong. An estimate cannot supply those. What must the system do, and how well? Next: `requirements`.

## Sources
- Stack Overflow: The Architecture, 2016 Edition. Craver, 2016. https://nickcraver.com/blog/2016/02/17/stack-overflow-the-architecture-2016-edition/. 9 Feb 2016: 209,420,973 HTTP requests; 504,816,843 database queries from HTTP requests alone; 1,609,944,301 ms in the application; question pages 22.71 ms on average, 19.12 ms of it in the application; nine primary web servers (plus two for staging); one enough. Opened, wording checked. Requests are counted at the load balancer.
- Stack Overflow: The Hardware, 2016 Edition. Craver, 2016. https://nickcraver.com/blog/2016/03/29/stack-overflow-the-hardware-2016-edition/. Web servers had two 12-core processors and 64 GB of memory. Opened. Useful if the figure names machine size.
- Introducing Non-Abstract Large System Design. Google SRE Workbook, 2018. https://sre.google/workbook/non-abstract-design/. Reasoning over final values; deliberate rounding up. Opened.
- In defense of simple architectures. Luu, April 2022 (date from the site's index). https://danluu.com/simple-architectures/. Wave. Opened. A footnote says the company had closer to 40 engineers when it was valued.
- Amazon EC2 M8a instances. AWS. https://aws.amazon.com/ec2/instance-types/m8a/. 192 vCPU, 768 GiB, up to 75 Gbps; each vCPU is a physical core. Opened 2026-12-31; recheck when writing.
- Taylor Swift | The Eras Tour Onsale Explained. Ticketmaster, 19 Nov 2022. https://business.ticketmaster.com/press-release/taylor-swift-the-eras-tour-onsale-explained/. 3.5 billion requests, 4 times the previous peak. Opened. The period covered by the total is not stated precisely, so do not convert it to a rate.
- 5 KB per order follows from the curriculum's stage C (200,000 orders, about 1 GB a day). 50 KB per reply, the poster and log sizes, the database's 200 requests and 100 row writes per second, the 20 MB trailer, the 2,000 arrivals and all ranges are illustrative choices made for this outline.
