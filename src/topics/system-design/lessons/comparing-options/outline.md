# Outline: Comparing options, including what they cost (`comparing-options`, 8.1)

**Central question:** How do you choose when several designs would work?

Hard ideas (two only): (1) the effort a choice deserves depends on how hard it is to reverse; (2) the full cost of an option, in which people usually outweigh machines.

Show "last checked: 31 December 2026" on the lesson. Prices must be reopened when writing.

## After this lesson the reader can explain
1. Why a choice that is hard to undo deserves more analysis, and how a design can make a choice easier to undo.
2. Why requirements should remove options before anything is scored, and how a weighted score can rescue an option that is not acceptable.
3. What the full cost of an option includes, which part usually dominates, and how to express it as cost per order.
4. How to tell which uncertain number could change the decision, and why that one is worth measuring first.
5. Why a decision should name the condition that would change it.

## Opening
7.5 ended on protections that each cost money, time or convenience. Start with a small, real-looking disagreement at Balcony. Someone searching for "Beyonce" finds nothing, because the event is stored as "Beyoncé". Three people each have a working fix: improve the database query, run a separate search engine, or pay a company that offers search as a service. All three can be built and none is foolish. Arguing over which is best goes nowhere, because no one has said best at what. (Balcony is invented. Naming a real artist is unnecessary: the writer may use an invented name with an accent.)

**When the choice is made.** Balcony has run its own search index since Section 5. The lesson re-examines that choice, first at one million visits a day (stage B) and then at the traffic of stages A and C, and its result must be compatible with what Balcony has. The own engine and the hosted service both need the stream of changes from the event log (5.3). That cost is the same on both sides, so it cancels between them and is left out. Say this in the lesson. Name the limit that justifies leaving the main database here: buyers misspell names, and in this example the database query cannot cope with that.

## Shared example: three ways to search events

| | Database query | Own search engine | Hosted service |
|---|---|---|---|
| What it is | An index from words to rows in the main database (2.2) | A separate store fed by the event log (5.3) | The same, run by another company |
| Tolerates misspelling, ranks well | Assume no, for this example | Yes | Yes |
| Set-up work | 5 engineer-days | 30 | 8 |
| Continuing work | 0.5 engineer-days a month | 4 | 0.5 |
| Machines | None extra | 3 small servers | None |
| Fee per search | None | None | $0.50 per 1,000 after 10,000 a month |
| If it fails | It can slow ticket sales | Search stops, sales continue | Search stops, sales continue |

Work figures are **illustrative**. The fee is the list price of Algolia's Grow plan (https://www.algolia.com/pricing/grow-plan, checked 31 Dec 2026). Algolia's documentation says typo tolerance works "out-of-the-box" (https://www.algolia.com/doc/guides/managing-results/optimize-search-results/typo-tolerance/); the Grow page itself does not mention it. Set-up is spread over 24 months. A month is 30 days for searches and 730 hours for servers. Some relational databases do tolerate misspellings, so call the first row an assumption of the example.

**Monthly cost at one search per visit** (computed; engineer-day $747, small server $0.17952 an hour):

| Visits a day | Database query | Own engine | Hosted |
|---|---|---|---|
| 50,000 (stage A) | $529 | $4,316 | $1,368 |
| 1 million (stage B) | $529 | $4,316, of which people $3,922 and machines $393 | $15,618, of which people $623 and fees $14,995 |
| 10 million (stage C) | $529 | $4,316 | $150,618 at list price, which nobody at that size would pay |

This table is for the writer. In the lesson the stage B row appears in section 4 and the rest in figure 3.

The own engine stays flat because three small servers cover the assumed load even at stage C: 116 searches/s on average, 580/s at peak, 10 ms each (illustrative), so 5.8 busy cores and about 9 with headroom, against 12.

**Where hosted and own engine cost the same:** about 7.4 million searches a month.

| Uncertain input | Range thought likely (illustrative) | Effect at stage B |
|---|---|---|
| Engineer-days a month to run the engine | 2 to 10 | None. The engine stays cheaper until 19.1 days |
| Searches per visit | 0.05 to 2 | Decides the winner. Below about 0.25 the hosted service is cheaper (at 4 days a month) |

Both together: above about 0.55 searches per visit the engine is cheaper over the whole range of 2 to 10 days, and below about 0.15 the hosted service is.

## Sequence

### 1. List the options nobody proposes
- **Point:** the list should always contain doing nothing, the simplest change and buying it.
- **Reasoning:** proposals arrive in the form of the thing somebody wants to build. Doing nothing has a cost that can be stated: failed searches that end in no purchase. The simple option shows what the elaborate one must improve on. A question from McKinley (4.7) finds it: how would you solve this without adding anything new? https://mcfunley.com/choose-boring-technology
- **Example:** doing nothing fails here only if misspelled searches are common, which the search records can show.

### 2. Ask what undoing it would take
- **Point:** the cost of reversing a choice sets how much analysis it deserves, so ask this before analysing anything.
- **Reasoning:** Amazon's 2016 shareholder letter says many decisions are "reversible, two-way doors" that can use a light process, and that most should be made with about 70% of the information one would like. https://www.aboutamazon.com/news/company-news/2016-letter-to-shareholders
- **What makes a choice hard to undo:** data written in its form, other people relying on it, and effects outside the system (an email sent, a card charged). Code alone is rarely the reason. A shard key has the first in full: Figma took about nine months to shard its first table (4.5).
- **Applied to search:** the index is a copy fed by a log. Replacing it means building a second copy beside the first and switching, which is a matter of weeks. That earns an afternoon of arithmetic and one cheap measurement, not a month of study. The rest of the lesson spends exactly that.
- **Reversibility can be bought.** A feature flag, a module boundary, an old store kept in step during a migration. Each costs something, so buy it where undoing would otherwise be expensive.
- **Under pressure the same question applies,** in two sentences: in October 2018 GitHub chose not to discard writes already accepted, and took a longer recovery instead. A slow recovery ends, while discarded user data may not come back. Link to `failover` for the story. https://blog.github.com/news-insights/company-news/oct21-post-incident-analysis/
- **Figure 1.**

### 3. Remove options before scoring any
- **Point:** compare options against requirements first. Only those that pass are compared with each other.
- **Reasoning:** a requirement is not a preference that can be bought back by other merits. A weighted table treats everything as exchangeable. In the table below the database query wins with equal weights although it fails the one thing users complained about. After removal, "search quality" is the same for both survivors, so it leaves the table too.
- **The weights decide the rest.** With two survivors, moving one point of weight changes the winner. A score computed this way reports the weights somebody chose. Use the table to find the disagreement and then discuss that.
- **One thing is counted twice.** "Running effort" and "cost" are separate columns, yet effort is paid for in salaries. Once it is priced, two qualities remain: money and ease of leaving. The next section prices it.
- **Scores (illustrative, 1 to 5):** quality 2/5/5, running effort 5/2/5, cost at stage B 5/4/1, ease of leaving 5/4/2, for query/engine/hosted. Equal weights: 17/15/13. Without the query and without quality: engine 10, hosted 8. With running effort at weight 2: 12 and 13.
- **Figure 2.** Check prompt 1 goes before it.

### 4. Count the whole cost
- **Point:** the invoice for machines is often the small part. People are the large part.
- **Reasoning:** stay with search at stage B. The three servers of the own engine cost $393 a month. The set-up work spread over two years and four days a month of care cost $3,922. Someone comparing invoices would see $393 against $14,995 and get the right winner for the wrong reason. At stage A the same mistake picks the wrong one: $393 against $745, although the engine costs three times as much once people are counted ($4,316 against $1,368).
- **What belongs in the sum:** machines, the idle share of them, data sent out, people to build, people to run it and be woken at night, and the later migration away. Then the table of five prices (below), so that the reader can see which of them dominates.
- **The number to remember:** one engineer costs about as much as 31 sixteen-core servers running all year ($194,257 against $6,290 each). A saving in servers that takes an engineer's continuing attention is usually a loss at Balcony's size.
- **The model-token price in the same table:** a model call for each search, with 1,000 tokens read and 100 written, would cost $0.003. At 50 visits per order that is 15 cents per order, about as much as all of Balcony's people at stage B (section 6). It is an input for `design-llm-assistant`.

### 5. Find where the winner changes, and which guess could move it
- **Point:** the useful result is a boundary. What matters is how far each uncertain number would have to move before the decision crosses it.
- **Reasoning:** at stage A the hosted service is cheaper, because a fee per search costs less than an engineer's days. At stage B the fee has overtaken. Two inputs behind this are guesses.
  - *Days a month to run the engine.* The guess is 4 and the likely range 2 to 10. The winner at stage B changes only at 19. This guess can be badly wrong without harm, so measuring it better is wasted effort.
  - *Searches per visit.* The guess is 1. Many visitors arrive by a direct link to one event and never search. Below about one visit in four, the hosted service wins at stage B. This is the riskiest assumption, because its likely range contains the boundary.
- **Test it cheaply:** the request log already holds the answer, and counting searches and visits for one day settles it. In the example the log confirms about one per visit (illustrative). The same records test the requirement: take a few hundred real searches and look at what each option returns. If the database query is good enough, the requirement that removed it was wrong, and it wins at every traffic level.
- **Figure 3 (signature).**

### 6. Divide by something the business sells
- **Point:** cost per order turns a monthly bill into a number that can be judged, for one part or for the whole site.
- **For search at stage B:** 600,000 orders a month, so the engine costs 0.7 cents per order and the hosted service 2.6.
- **For the whole site:** see "Balcony cost per order". At stage C servers come to about half a cent per order and people to about 4 cents. At stage D load is the same and there are 80 people, so people come to about 21 cents. Growth of load made each order cheaper; growth of the team did not. State what is missing: the database, cache, support tools and offices.
- **Idle capacity:** the busy cores average about 115. The 56 servers that carry the peak are 13% busy on average, and the 84 that also survive the loss of a building (6.4) are 9% busy. Most of the server bill buys readiness, and it is still under one cent per order.
- One sentence of scale: Stripe's standard US online card fee is 2.9% plus $0.30 (https://stripe.com/pricing), so on a $60 ticket the card fee of $2.04 is larger than all of these at every stage. (Balcony's example ticket elsewhere is £60. These prices are US list prices, so this lesson works in dollars and converts nothing.)
- Avoid the conclusion that 80 people are waste. They build new things; the measure prices them against current orders only.
- **Figure 4.**

### 7. Decide, and say what would change it
- **Point:** a decision includes the condition under which it should be reopened.
- **Example, written out:** Balcony runs its own search engine. The hosted service would cost about $15,600 a month at one million visits a day against about $4,300, by our estimate and at one search per visit. We would switch if running the engine took more than about 19 engineer-days a month, if fewer than one visit in four included a search, or if nobody on the team could be on call for it. We would return to a database query if real searches showed that its results are good enough.
- (Check: 19 days is where the two are equal at stage B: ($15,618 − $4,316) / $747 + 4 = 19.1.)
- Hand-off follows.

## The five prices (one small dated table)

| Item | Price used | Source |
|---|---|---|
| One hour of a 16-vCPU, 64 GB server | $0.718 (AWS m8g.4xlarge, on demand, Linux, N. Virginia); about 4.5 cents per core-hour | https://aws.amazon.com/ec2/pricing/on-demand/ (published price file dated 29 Dec 2026) |
| One GB kept for a month in object storage | $0.023 for the first 50 TB, $0.021 above 500 TB (S3 Standard) | https://aws.amazon.com/s3/pricing/ (price file dated 14 Dec 2026) |
| One GB sent to the internet | $0.09 for the first 10 TB a month, falling to $0.05 above 150 TB | https://aws.amazon.com/ec2/pricing/on-demand/ (price file dated 16 Dec 2026) |
| One million model tokens | $2 read, $10 written (Claude Sonnet 5.6). The same list runs from $0.10 to $10 read and $0.50 to $50 written for models on current sale | https://platform.claude.com/docs/en/about-claude/pricing (31 Dec 2026) |
| One engineer-day | About $750: US median software developer wage $135,980 (May 2025), divided by 0.70 because wages are 70.0% of private-industry compensation (Sept 2026), over 260 paid days | https://www.bls.gov/ooh/computer-and-information-technology/software-developers.htm ; https://www.bls.gov/news.release/ecec.nr0.htm |

Notes for the table: list prices from one vendor per row; long commitments are cheaper. The 0.70 is an average for all private industry, not for software, and offices and equipment are excluded, so call $750 a rough US figure. It differs greatly by country.

## Balcony cost per order (computed; load and team illustrative, prices as above)

| Stage | Orders a day | Servers | People | Servers per order | People per order | Data sent, per order |
|---|---|---|---|---|---|---|
| A | 1,000 | 1 | 2 | 1.7 cents | 106 cents | 0.5 cents |
| B | 20,000 | 6 | 6 | 0.5 | 16.0 | 0.4 |
| C | 200,000 | 56 | 15 | 0.5 | 4.0 | 0.3 |
| D | 200,000 | 84 | 80 | 0.7 | 21.3 | 0.3 |

Method: servers at $0.71808 an hour all day; people at $194,257 a year over 365 days; 1 MB sent per visit (assumption, before any CDN) at the tiered price. The 56 servers follow the stage B method: 11,500 requests/s × 50 ms = 575 busy cores, ÷ 0.65 = 885 cores, ÷ 16 = 55.3, rounded up. Stage D has the 84 servers of `redundancy`, so that 56 remain if a building is lost. A year of the activity stream (270 TB) in object storage would cost about $6,000 a month at the end of the year, or 0.1 cent per order. It is cheaper there than in a replicated database, for which no price is given.

## Figures
1. **Twelve choices by what undoing them takes.** *Form: annotated spatial ladder from "minutes" to "cannot be undone", with entries the reader can pick.* Picking one shows what holds it in place (data, people relying on it, an outside effect), the lesson it came from and what would make it easier to undo. Entries in order: a time limit on a call (6.1), a cache expiry (3.4), a feature switched on (6.7), an extra index (2.2), a module boundary (7.1), an event log added beside the jobs table (5.3), the search engine (this lesson, picked at the start), one module made a separate service (7.1), orders in their own database (7.3), the shard key (4.5), a field in the public API (7.2), an email sent or a card charged (2.4, 5.2). *Illustrative ordering;* the shard key carries Figma's nine months with its source. A filter shows only one kind of hold. Notice: the hard end is held by data and by other people, not by code.
2. **A score that rescues the wrong option.** *Form: interactive table.* Three options by four qualities with scores and weight steppers; totals recompute and the leader is marked. A switch, "remove options that fail a requirement", strikes out the database query and greys the column on which the survivors are equal. Initial state: equal weights, switch off, the query leading 17 to 15 to 13 with its quality score of 2 visible. *Computed from illustrative scores.* Notice: the unacceptable option leads until it is removed, and then one point of weight decides.
3. **SIGNATURE: a map of who wins.** *Form: a full-width map of territories.*
   - x: visits a day, log scale, 10,000 to 30 million. y: engineer-days a month to run the engine, 1 to 20, linear. Every point is colored by the cheapest acceptable option, so the map shows a "hosted service" territory and an "own engine" territory with a clear border, each named on the map.
   - Balcony's stages A, B and C stand on the map at 4 days. Through each runs a vertical bar from 2 to 10 days, the range thought likely.
   - Main control: searches per visit, 0.05 to 2, log steps, default 1. Moving it slides the border sideways, because only the number of searches matters.
   - Switch: "must tolerate misspellings", default on. Off, the database query's color floods the whole map.
   - Picking or dragging a point prints the monthly cost of each option split into people, machines and fees, and the share of the team's working days the engine uses there (at stage B, 4 of about 130 days for 6 people, 3%). Initially stage B is picked.
   - Formulas, with v visits a day, s searches per visit, y days: query = (5/24 + 0.5) × 747. Engine = (30/24 + y) × 747 + n × 131, with n = max(3, servers of 4 cores needed for 5 × average searches at 10 ms and 65% busy). Hosted = (8/24 + 0.5) × 747 + max(0, 30 × v × s − 10,000) × 0.0005.
   - Initial state: s = 1. At stage B the border lies at 19 days, far above the bar. Hosted $15,618, engine $4,316.
   - Notice: at one search per visit the whole bar at stage B lies in the engine's territory, so the guess about effort is harmless. Below about 0.55 the border enters the bar, and at 0.25 it reaches the marked point. Stage A stays with the hosted service and removing the requirement changes everything.
   - *Computed; work estimates illustrative, fee and server price sourced.*
4. **What one order costs.** *Form: horizontal stacked bars, one per stage, in cents: servers, data sent, people.* Control: busy level the servers are planned for (40 to 90%, default 65%). Stage A's people come to 106 cents, so print its value and offer a switch to include it; initially B to D. *Computed;* prices sourced, load and team illustrative. Notice: changing the busy level hardly moves a bar. The number of people does.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `full-cost` | Full cost | Everything an option costs over its life: machines, idle capacity, data sent, and the people who build it, run it and later replace it. |
| `cost-per-order` | Cost per order | Total running cost divided by the number of orders it served. In general, cost per unit of what the business sells. |
| `reversibility` | Reversibility | How much time, work and loss it would take to undo a decision. |
| `crossover` | Crossover | The value of an input, such as traffic, at which the best option changes. |
| `decision-trigger` | Reopening condition | A stated, observable condition under which a decision should be looked at again. |

## Terms and ideas assumed
Estimates and ranges (`estimating-load`); requirement, non-goal, assumption (`requirements`); index from words to rows (`indexes`); headroom (`queueing`); object storage (`stateless-servers`); the cost of each extra store, elimination of database families (`choosing-database`); shard key (`sharding`); outbox and event log (`event-logs`); feature flag (`safe-releases`); module and service (`boundaries-services`); migration steps (`live-migration`); on-call and targets (`reliability-targets`).

`choosing-database` already used elimination for stores and owns McKinley's argument for familiar technology. Here only his question about solving the problem without anything new is used. The new claims are the failure of weighted scores and the comparison by cost.

## Misconceptions
- "A weighted table makes the choice objective." It reports the weights, and can favour an option that fails a requirement.
- "The cloud bill is the cost." At these sizes people cost far more than machines.
- "Every architectural choice deserves the same care." Most can be undone, and slow decisions cost time too.

## Check prompts
1. *An option scores highest overall and fails one requirement. What should happen to it?* It leaves the table, or the requirement is openly changed. The total cannot settle that.
2. *A plan saves four servers a year and takes a quarter of one engineer's time. Is it a saving?* No. Four servers cost about $25,000 a year and a quarter of an engineer about $49,000.

## Self-test questions
1. Why remove options before scoring? *Scoring lets strengths elsewhere pay for a failed requirement.*
2. Two options are equally secure. Should security stay in the comparison? *No. It matters, and it cannot separate them. It belongs in the requirements they both met.*
3. Why does a fee per use tend to win at low traffic and lose at high traffic? *The fee grows with use, while the people needed to run your own system are a nearly fixed cost.*
4. Two inputs of a comparison are guesses. Which one should be measured first? *The one whose likely range contains the point where the winner changes. The other can be wrong without harm.*
5. Load grew tenfold between two stages. Why did server cost per order stay almost the same while people cost per order fell? *Servers were bought in proportion to load. The team grew far less than load did.*
6. What makes a shard key harder to change than a cache expiry? *All stored data is laid out by it and queries assume it. An expiry holds no data that matters.*
7. What does a reopening condition add to a decision? *It tells later readers when the reasoning has stopped applying, so that they neither obey it blindly nor reverse it blindly.*

## Contested or unknown
- Hours needed to run a system are rarely published. The work figures here are assumptions, and teams tend to underestimate them.
- How far coding agents lower the cost of building and running software is unsettled. If they lower building more than running, the balance moves towards building one's own. State this as reasoning, not as a finding.
- "About 70% of the information" is one executive's rule of thumb.

## Optional depth
1. **Where the engineer-day comes from:** $135,980 ÷ 0.70 = $194,257; ÷ 260 = $747. What is left out.
2. **Idle capacity in numbers:** if servers followed load exactly at 65% busy, stage C would average 12 servers instead of 56 and save about $760 a day, 0.4 cents per order. Scaling lags (3.3) and survivors need spare capacity (6.4), so only part of that is available.

## Hand-off
The few sentences of section 7 hold the reasoning only while someone can find them. In a year the person who chose will have left, and the next team will see a search engine and no reason for it. A decision nobody can reconstruct will be made again. Next: `explaining-design`, for the on-sale, where far more than a search box depends on the choice.

## Sources
- Choose Boring Technology. Dan McKinley, 2015. https://mcfunley.com/choose-boring-technology . Starting without anything new.
- Simplicity, in Site Reliability Engineering. Google, 2016. https://sre.google/sre-book/simplicity/ . New code as a liability; removable complexity.
- 2016 Letter to Shareholders. Jeff Bezos, Amazon, 2017. https://www.aboutamazon.com/news/company-news/2016-letter-to-shareholders . Reversible decisions, 70% rule. (Opened through its /md/ copy. The earlier letter that first set out the two types was not opened, so do not cite it for a quotation.)
- October 21 post-incident analysis. GitHub, 2018. https://blog.github.com/news-insights/company-news/oct21-post-incident-analysis/ . The choice of integrity over speed.
- Figma, How Figma's databases team lived to tell the scale. https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/ . Nine months; taken from the curriculum, not reopened here.
- Typo tolerance. Algolia documentation. https://www.algolia.com/doc/guides/managing-results/optimize-search-results/typo-tolerance/ . Tolerance of misspellings as standard behaviour.
- Prices and wages: AWS, Algolia, Anthropic, Stripe and BLS pages linked above.

**Not fully verified.** That typo tolerance is included in the Grow plan follows from the documentation and from Algolia's free-plan page, which lists it; the Grow page does not say so. The AWS price pages load their figures separately and did not show them to a text reader. The numbers come from the price files those pages use, read on 31 December 2026. Look at the rendered pages when writing. Whether one m8g vCPU is a full physical core was not confirmed on the AWS page, so say "16 virtual cores" and state that Balcony's core is treated as one of them.
