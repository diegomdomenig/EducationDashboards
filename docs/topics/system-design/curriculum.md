# System design for software: curriculum

47 lessons in 9 sections. Last checked against sources: 2026-12-31.

**How far the sources were checked.** Lines marked "Real anchor" were checked on that date against the page they cite, through a summarizing reader. Other links are recommended starting points: most were tested only for loading, and their contents were not re-read. Open the primary source before using any number, quote or claim from it. Some AWS Builders' Library articles now redirect to another AWS address, so record the final URL when writing.

## Narrative thread

**Every design choice fixes one problem and creates another.** The course starts with one server and one database. A component appears only after the reader has watched something break without it, and it always leaves a new problem behind.

| Pressure | What breaks | What is added | The new problem | Lessons |
|---|---|---|---|---|
| A vague request | Nobody knows what "working" means | Requirements, estimates | Guesses that must be checked later | 1.1-1.4 |
| Data that matters | Slow lookups, lost writes, a seat sold twice | Indexes, a log, transactions, isolation | Slower writes, waiting, aborted work | 2.1-2.5 |
| Load | Queues grow sharply before the servers are full | More servers, a balancer, caches, a CDN | Copies that go stale; one database behind everything | 3.1-3.5 |
| Machines that die, and one very large stream of writes | One database is a single point of failure, and one leader has a limit | Replicas, elected leaders, shards for the data that needs them | Lag, two leaders, lost cross-shard guarantees, hot spots | 4.1-4.7 |
| Slow or multi-step work | The user waits, and work stops halfway | Queues, idempotency, logs, streams, workflows | Duplicates, disorder, outcomes not yet known | 5.1-5.5 |
| Many parts, one always failing | Defences such as retries amplify the fault | Limits, shedding, isolation, backups, targets, staged releases | Refused users, idle capacity, more machinery | 6.1-6.7 |
| Many people, and agents, changing it | Every change touches everything | Boundaries, contracts, migrations, permissions | Coordination and promises that are hard to withdraw | 7.1-7.5 |
| Several designs that would work | No option wins on everything, and a fluent design may be wrong | Comparison, design documents, tests of the claims, review | Judgement on incomplete knowledge | 8.1-8.4 |
| A blank page | Nobody says which problem comes first | The whole method on five new systems | Open by design | 9.1-9.5 |

A second thread is **operation**: a design is also a commitment by the people who must run, change and pay for it. It is mentioned lightly from 1.4 onward and becomes the main subject in Sections 6-8.

A third is **judging designs written by agents**. 1.4 names the five questions below. Five later lessons (2.5, 3.4, 5.3, 6.2, 7.1) then turn one figure into a short, constructed proposal "from an agent" with a single flaw, explained in the text. 8.4 collects the method, and every Section 9 design judges and repairs such a draft.

### Five ideas that explain the rest

| Idea | First felt | Named and explained | Used under pressure |
|---|---|---|---|
| **Queueing.** Delay depends on how close the busiest resource is to full, and on how many workers share the queue. | 1.2 | 3.1 | 5.1, 6.3, 9.4 |
| **Copies of state.** Index, cache, replica, search index and feed are all copies, each needing an owner, a way to refresh and a tolerated staleness. | 2.2 | 3.4, 4.2 | 5.3, 9.1, 9.2 |
| **Order.** Many correctness bugs are two things happening in an order nobody planned. | 2.5 | 4.3, 4.4 | 5.3, 9.3 |
| **Partial failure.** Across a network, no answer does not say whether the work happened. | 1.1 | 4.3 | 5.2, 5.5, 9.5 |
| **Coupling.** Two parts are coupled when one cannot change, fail or slow down without the other noticing. | 3.2 | 7.1 | 7.3, 8.4 |

### Questions that return on purpose

Each meeting makes one claim that no other lesson makes, and refers back to the earlier meeting in one sentence. 1.4 introduces the five questions by name, in plain words. Together they form the review checklist in 8.4.

**A. Where does the work wait?**
- 1.2: much of a slow request is waiting.
- 3.1: waiting grows without limit as a resource approaches full.
- 3.3: separate queues waste capacity that a shared queue would use.
- 5.1: a queue moves the wait out of sight and adds no capacity.
- 6.1: slow work occupies workers, so waiting spreads to requests that never needed the slow part.
- 6.3: work that waited too long is worthless and still costs full price.
- 9.4: a language model's queue is measured in tokens, so requests are far from equal.

**B. Which copy is the truth?**
- 2.2: an index is a copy the database keeps exact, and writes pay for it.
- 3.4: a cache is a copy that nobody keeps exact unless you design it.
- 4.1: a replica is a faithful copy that is late.
- 4.3: after a bad failover there can be two truths.
- 5.3: if the log is the truth, every other store can be rebuilt from it.
- 6.5: a replica copies mistakes too, so it is not a backup.
- 9.1: a device that was offline holds a legitimate rival truth.
- 9.5: a disposable workspace must never hold the only copy.

**C. What if it happens twice, or stops halfway?**
- 2.4: inside one database, "halfway" can be made impossible.
- 4.3: a timeout means unknown. It does not mean failed.
- 5.2: across a network, repetition has to be made harmless.
- 5.5: across systems, "halfway" is a normal state that needs a name and an exit.
- 7.3: a migration is a system left halfway on purpose for weeks.
- 8.3: a crash or a duplicate at each step can be caused on purpose, before it happens by accident.
- 9.5: a model may choose a different step on a second run, so its results must be recorded.

**D. What else goes down with it?**
- 3.3: servers behind one balancer still share one database.
- 6.1: a slow dependency takes down callers that barely need it.
- 6.4: redundant copies share a building, a release or a bug.
- 6.7: a change sent everywhere at once turns the whole system into one unit.
- 7.1: splitting a system contains a failure only if one side can keep working without the other.
- 7.5: a stolen credential reaches everything it is allowed to reach.

**E. Do we need this yet, and can we undo it?**
- 1.4: requirements include what will not be built.
- 3.2: a bigger machine is a legitimate answer.
- 4.5: a traffic spike is not a reason to split data; a write rate or size that one leader cannot hold is.
- 4.7: keep one general database until a named limit is reached.
- 5.1: a table of jobs is often enough of a queue.
- 7.1: a module boundary is cheaper to move than a service boundary.
- 8.1: spend analysis in proportion to how hard the choice is to reverse.
- 9.5: human approval belongs at the steps that cannot be undone.

### Running example: Balcony, a ticketing site

Balcony sells tickets for local venues. It is invented, and its figures must be labelled illustrative. Numbers are fixed per stage so that estimates carry from lesson to lesson. Every request is assumed to need 50 ms of processor time on a server, and 2% of visits end in an order.

| Stage | Load | Work and data | Team | Used in |
|---|---|---|---|---|
| A. Launch | 20 venues; 50,000 visits a day at 10 requests each: about 6 requests/s on average, 30/s at a fivefold peak | 1.5 busy cores at peak; 1,000 orders a day | 2 | Sections 1-2 |
| B. Growth | 1 million visits a day at 20 requests each: about 230/s on average, 1,150/s at peak; seat maps and event photos | About 58 busy cores at peak, so about 90 cores at 65% busy; 20,000 orders a day | 6 | Section 3 |
| C. National | 10 million visits a day: about 2,300/s on average, 11,500/s at peak, so about 885 cores at 65% busy: 56 servers of 16 cores, and 84 once any one of three buildings may be lost (6.4). The big on-sale: 500,000 people arrive within a minute (about 8,300 arrivals/s) for one very famous artist's 20,000 seats | 200,000 orders a day, about 60 row writes/s at peak. A new stream records seat-map activity: 1.5 billion small records a day (about 17,000/s on average, 87,000/s at the fivefold peak, 750 GB a day, roughly 270 TB a year), and up to 250,000/s if the on-sale crowd is let in all at once | 15 | Sections 4-6 |
| D. Platform | Stage C load, plus a public API, organizer accounts, partner venues, and much of the code written by agents | As stage C | 80 | Sections 7-8 |

The seat-map activity stream records what each visitor views and selects. It shows organizers live demand and helps to spot bots. Its rate comes from 150 records per visit at 500 bytes (five minutes on seat maps, one record every two seconds), and from 500,000 people doing the same at once in the on-sale. Browsers send the records in batches to a separate collector, so they are not part of the request counts above. The steady rate and the retained size justify splitting this data. The on-sale burst does not: a burst can be buffered, and the waiting room in 6.3 also caps it. It is the only Balcony data that outgrows one leader. Orders, seats and payments do not, and the course says so.

**Balcony's architecture at the end of each section**

| After | Architecture |
|---|---|
| 1-2 | One server, one database holding everything, with indexes and transactions |
| 3 | Six 16-core servers behind a balancer, a cache, object storage for files, a CDN, still one database |
| 4 | 56 servers. Orders and seats on one leader with two followers and automatic failover, **not sharded**, each order stored on at least two of the three machines before it is confirmed; the activity stream in a separate store sharded by event and time |
| 5 | Plus a jobs table and outbox in the orders database, an event log, a search index, reporting tables, and a purchase workflow |
| 6 | Plus time limits, a waiting room, copies in three buildings (84 servers), tested backups, targets, staged releases |
| 7 | One main program with clear modules and a few separate services (activity, search), a public API, everything in the purchase transaction (orders, seats, holds, keys, outbox) moved to its own database, narrow permissions |
| 8 | Unchanged. The on-sale is written down as a design, tested and reviewed |

Ticketing suits the course because reads are many while the few writes are strict, demand is naturally uneven, money is involved, a purchase takes several steps, and the worst load spike is known in advance.

One object, **seat 14C**, returns in changing forms: a row (2.1), a race between two buyers (2.5), a stale "available" label (3.4), a purchase missing from a lagging replica (4.1), one contested row that no number of shards relieves (4.6), a double charge (5.2), a hold that must be released (5.5), and the invariant an agent's design breaks (8.4).

**Consequence for Section 9:** ticket booking and payments are not a separate full design. Their parts are built in 2.5, 4.6, 5.2, 5.5 and 6.3. 8.2 assembles them into one design document for the on-sale, 8.3 tests it and 8.4 reviews an agent's version of it.

Use Balcony where it fits. Consensus, storage engines and redundancy lean on real systems.

### Recurring real systems and incidents

Each appearance uses one distinct fact. Do not retell the whole story outside the lesson named as its home.

- **OpenAI's PostgreSQL** (Jan 2026 post). One unsharded primary takes all writes, with nearly 50 read replicas, for 800 million users. The standing evidence against splitting data too early, including the limits of that choice. Facts by lesson: connection limit and pooling (3.2), many followers behind one leader (4.1), why the primary stayed whole while write-heavy work left (4.5), new workloads placed on sharded systems by default (4.7). https://openai.com/index/scaling-postgresql/
- **AWS us-east-1, 19-20 Oct 2025.** A delayed worker applied an old DNS plan because its freshness check had gone stale, and a cleanup then removed the record. DynamoDB recovered in about three hours. The system that manages EC2 hosts then entered "congestive collapse", and full recovery took until 2:20 PM the next day. Home: 6.2, which tells the whole chain once. One fact each in 3.3 (failover removing good capacity) and 4.3 (the stale worker). https://aws.amazon.com/message/101925/
- **GitHub, 21 Oct 2018.** A 43-second network break led to 24 hours 11 minutes of degraded service, because each coast held writes the other lacked. Home: 4.3. Also 4.4, 8.1. https://blog.github.com/news-insights/company-news/oct21-post-incident-analysis/
- **GitHub, 17 Aug 2026.** 7 hours 47 minutes. A component did not scale with a traffic peak, and a client retry loop in some services added load during recovery. Use only GitHub's own statements, since secondary accounts differ. Used in 6.2. https://blog.github.com/news-insights/company-news/the-august-17-outage-and-the-work-ahead/
- **Discord messages.** Moved from 177 Cassandra nodes to 72 ScyllaDB nodes in 2022. Facts by lesson: merging identical requests (3.4), hot partitions (4.6), comparing both stores before switching (7.3). https://discord.com/blog/how-discord-stores-trillions-of-messages
- **Discord voice outage, 25 Mar 2026.** A routine scaling change ended servers before their sessions had been handed over. About 17% of sessions stopped at once, and reconnections overloaded other parts. Home: 9.3. Also 6.2 (reconnections as a loop) and 6.7 (a routine change as the trigger). https://discord.com/blog/behind-the-scenes-of-the-3-25-26-voice-outage
- **Bad data sent everywhere at once.** Google Cloud, 12 Jun 2025: a policy with blank fields replicated worldwide within seconds and crashed a code path that had no switch to turn it off. Cloudflare, 18 Nov 2025: a generated file doubled in size and passed a limit of 200 features. Home: 6.7. Cloudflare also in 6.6 (a misleading pattern). https://status.cloud.google.com/incidents/ow5i3PPK96RduMcb1SsW ; https://blog.cloudflare.com/18-november-2025-outage/
- **A coding agent deletes a production volume (Railway, Apr 2026).** The agent used an account-wide token found on disk. The API deleted at once, while the dashboard allowed 48 hours to undo. The deletion also cascaded to the backups, which appeared unavailable. The data was recovered, and API deletes, including those of backups, are now delayed. This is the platform's account. Facts by lesson: backups within reach of the same deletion, and delayed deletion (6.5), the reach of the token (7.5), limits enforced outside the agent (8.4). https://blog.railway.com/p/your-ai-wants-to-nuke-your-database

### Misconceptions to confront directly

| Belief | Lesson |
|---|---|
| Average latency describes what users experience | 1.2 |
| A transaction makes concurrent code safe by default | 2.5 |
| How busy a server is tells you, on its own, whether it is fine | 3.1 |
| A cache is a free speed-up | 3.4 |
| A timeout means it failed | 4.3 |
| CAP means "pick two of three" | 4.4 |
| Serious systems need sharding or NoSQL | 4.5, 4.7 |
| More shards cure a hot spot | 4.6 |
| A queue fixes overload | 5.1 |
| "Exactly once" delivery can be bought | 5.2 |
| Retries make a system more reliable | 6.2 |
| Removing the cause ends the outage | 6.2 |
| Two of everything means twice as safe | 6.4 |
| A replica is a backup | 6.5 |
| Microservices are what grown-up systems use | 7.1 |
| Passing tests show that the design holds under load and failure | 8.3 |
| A design that reads well is sound | 8.4 |
| A design with more parts is more serious | 7.1, 8.4 |

### Rules for lesson authors

1. At most two hard new ideas per lesson. Other listed concepts are consequences, evidence or one-paragraph mentions.
2. Open with the problem the previous lesson left. Show the failure, then the simplest fix, then its cost.
3. Do not use a component before its lesson. If it is unavoidable, describe it in plain words and link forward.
4. Say when **not** to use each technique, with a rough condition.
5. Name products only as evidence or as examples of a category, never as a tutorial.
6. Tell an incident in a few sentences, as evidence for a mechanism. Never infer an unreported cause. State once, in 6.5, that outage reports are usually written by the company that failed.
7. Each simulation has one main control, one consequence to notice and a stated simplification. Label models as models.
8. Lessons are content to read. No interview drills, practice sections or "how to say this" parts. An agent's proposal is a constructed example whose flaw the text explains, not an exercise.
9. Show a "last checked" date on 4.7, 6.6, 6.7, 7.4, 7.5, 8.1-8.4 and 9.1-9.5.
10. "Depends on" lists lessons whose ideas are needed. The order of the story is carried by "Leaves open".
11. Define these at first use: API (1.1), service (1.1), region (4.3), token of text (9.4).
12. A lesson that adds a component names the one signal that shows it failing, in a sentence or two where it fits (for example hit rate in 3.4, lag in 4.1, age of the oldest item in 5.1). 6.6 collects these signals and does not introduce them again.

### Figures to share across lessons

These three are built once, as shared components, before any lesson is written. Lessons import and configure them, and never rebuild or edit them. Their return is intended, so it does not count as a lack of variety.

- **Queue simulator:** 3.1, 3.3, 5.1, 6.1, 6.2, 6.3, 8.3, 9.4.
- **Message stepper** with drop, delay, duplicate and crash controls: 1.1, 2.5, 4.1-4.4, 5.2, 5.3, 5.5, 8.3, 9.3, 9.5.
- **Balcony map** that grows by section, with "break this" on every part. It opens in 1.1 and closes 2.5, 3.5, 4.7, 5.5, 6.7, 7.5 and 8.4 as a short recap: what was added, what broke to justify it and what new problem it brought. It is also used inside 6.4, 7.5 and 9.5.

---

## Section 1. Foundations

**Why it exists:** gives the vocabulary of requests, time, quantity and requirements. Every later "it broke" is measured in these units. The pace is quick.

### 1.1 What happens between a click and a page
- **id:** `request-path`
- **Central question:** What does a system do to answer one request, and where can it go wrong?
- **Key concepts:** client, server, database; API and service, one clause each; name lookup, connection, request and response, one paragraph each; round trips; what a server process does with one request; memory that vanishes versus storage that lasts; every hop can be slow or fail; a missing reply does not mean nothing happened.
- **Boundary notes:** open on figure 1 with a cut hop and define each part as it fails, since the parts themselves are the easy half. Show the lost reply as a fact and promise its answer in `idempotency`. No protocol detail. Speed across many users is the next lesson.
- **Depends on:** nothing
- **Leaves open:** the path works for one person. How fast is it, and for how many at once?
- **Figure ideas:** (1) Step through one seat purchase on the first Balcony map. Cut any hop and see what the user, the server and the database each believe. (2) Timeline of a page load: move the server farther away, or change 1 database call to 20, and watch round trips dominate.
- **Key sources:** HTTP overview https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview ; End-to-End Arguments https://web.mit.edu/Saltzer/www/publications/endtoend/endtoend.pdf

### 1.2 Fast for one, fast for many
- **id:** `latency-throughput`
- **Central question:** How can a system be fast on average and slow for many of its users?
- **Key concepts:** latency versus throughput; rough orders of magnitude (memory, disk, same building, across an ocean); requests in progress = arrival rate × time each one takes (Little's law, read out in words); percentiles, and why the average hides the people who suffer; a page that makes many calls meets rare slowness often; the bottleneck.
- **Boundary notes:** percentiles with fan-out is the hard idea. Why latency rises with load is `queueing`; only say that it does. Name "requests in progress = rate × time" clearly, because `stateless-servers` and `timeouts` use it by name.
- **Depends on:** `request-path`
- **Leaves open:** how much load should we expect?
- **Figure ideas:** (1) A page makes N parallel calls, each slow 1% of the time. At N = 100, 63% of pages meet at least one slow call. (2) One latency distribution with average, median and 99th percentile, and a drag handle on the tail that barely moves the average.
- **Key sources:** The Tail at Scale https://research.google/pubs/the-tail-at-scale/ ; latency numbers by year https://colin-scott.github.io/personal_website/research/interactive_latency.html

### 1.3 Estimating load before building
- **id:** `estimating-load`
- **Central question:** How can five minutes of arithmetic rule designs in or out?
- **Key concepts:** users to requests per second; average versus peak; read/write ratio; processor time per request; storage growth; bandwidth; working to a factor of ten; which resource fills first; an estimate matters only if it could change a decision; how much one modern machine can do.
- **Boundary notes:** introduces Balcony's stage A numbers: 30 requests/s at 50 ms of processor time each is 1.5 busy cores, so one machine is plenty. The Stack Overflow case is evidence that a few machines go far, not a promise for every workload.
- **Depends on:** `latency-throughput`
- **Leaves open:** estimates need inputs. What must the system do, and how well?
- **Figure ideas:** (1) Estimator with an uncertainty range on every input. It shows which input moves the answer most and where "one machine is enough" stops being true. (2) Three claims about a design ("we need ten servers"), each tested against the estimate.
- **Real anchor:** Stack Overflow reported 209 million HTTP requests and 505 million database queries from them in one day of February 2016. Two database clusters served these, each with one machine taking nearly all the load. Nine main web servers ran for headroom, releases and redundancy, and the author says the site had run on one a few times by accident, and does not recommend it.
- **Key sources:** Stack Overflow architecture, 2016 https://nickcraver.com/blog/2016/02/17/stack-overflow-the-architecture-2016-edition/ ; Non-abstract large system design https://sre.google/workbook/non-abstract-design/ ; Simple architectures https://danluu.com/simple-architectures/

### 1.4 From a vague request to requirements
- **id:** `requirements`
- **Central question:** What must be settled before "build a ticketing site" becomes a design problem?
- **Key concepts:** what it does versus how well it must do it; turning "fast" and "reliable" into numbers, with availability as the share of time or requests that work (99.9% over 30 days allows about 43 minutes of failure); invariants, meaning statements that must never be false ("a seat is sold at most once"); what may be stale, slow or lost; constraints from people, budget and law; non-goals; assumptions written as assumptions; the five questions that the course will keep asking of any design.
- **Boundary notes:** the invariant is the main idea and is used in Sections 2, 5 and 8. End by naming the five questions in plain words, one line each, without explaining their answers. How to choose an availability target is `reliability-targets`. Writing a full document is `explaining-design`.
- **Depends on:** `estimating-load`
- **Leaves open:** the strictest promise, one seat and one buyer, is a promise about data.
- **Figure ideas:** (1) Requirement switches (reserved seats or general admission, refunds, resale, a huge on-sale). Each marks which later problems become unavoidable. (2) Sort Balcony's data by what a wrong, late or lost answer would cost.
- **Key sources:** Design Docs at Google https://www.industrialempathy.com/posts/design-docs-at-google/ ; Working backwards https://www.allthingsdistributed.com/2006/11/working_backwards.html

---

## Section 2. Data on one machine

**Why it exists:** data outlives code and is the hardest part to change. One machine gives strong guarantees cheaply, and Section 4 is about losing them, so the reader must first know what they are.

### 2.1 Choosing the shape of the data
- **id:** `data-models`
- **Central question:** How should facts be arranged so that the important questions are easy and contradictions are hard?
- **Key concepts:** entities and relationships; tables versus documents, chosen by what is read and changed together; storing a fact once versus copying it on purpose; constraints as invariants the database enforces for every program that writes to it; keeping history versus overwriting (the price paid versus the current price); key-value and graph shapes in a paragraph.
- **Boundary notes:** the model only. Which product to use is `choosing-database`. Large files belong outside the database; say so in one sentence and link to `stateless-servers`.
- **Depends on:** `requirements`
- **Leaves open:** the shape is right, yet "events in Leeds on Friday" still reads every row.
- **Figure ideas:** (1) The same events and orders as tables and as documents. Rename a venue or load an order, and count records read, records changed and contradictions possible. (2) Try to insert bad data with constraints on and off.
- **Key sources:** Designing Data-Intensive Applications, 2nd ed. ("DDIA" below) https://martin.kleppmann.com/2026/03/24/designing-data-intensive-applications-2e.html

### 2.2 Indexes: paying on write to save on read
- **id:** `indexes`
- **Central question:** How does a database find one row in a hundred million without reading them all?
- **Key concepts:** full scan; an index as a sorted copy; a wide tree with few levels; column order in a combined index; when an index does not help; every index costs work on each write; one query per item in a list as a common hidden cost; finding a word inside a text, which a sorted index cannot do and an index from words to rows can.
- **Boundary notes:** search trees are familiar, so give the tree one paragraph and spend the lesson on write cost, column order and one query per item. The index from words to rows gets one paragraph and is the reason search engines appear later. "Near me" gets two sentences: one sorted order cannot answer a question about two directions at once, so databases use a separate kind of index for places. The planner gets one paragraph: it guesses from statistics, so a query can turn slow with no code change.
- **Depends on:** `data-models`
- **Leaves open:** one write now changes several places on disk. What if the power fails between them?
- **Figure ideas:** (1) Search a tree page by page beside a full scan, counting pages. (2) Add indexes and watch reads fall while work per insert rises. (3) Swap the columns of a combined index and see which queries lose their benefit.
- **Key sources:** Use The Index, Luke https://use-the-index-luke.com/ ; B-trees and database indexes https://planetscale.com/blog/btrees-and-database-indexes

### 2.3 How a database keeps its promise after a crash
- **id:** `storage-engines`
- **Central question:** What makes "saved" true?
- **Key concepts:** memory versus durable storage; pages; the write-ahead log (record the change first, tidy the tables later); what "committed" promises; recovery by replay; trees updated in place versus storage that appends and merges (LSM), as a choice of paying at read time or at write time; clean-up work that competes with live traffic.
- **Boundary notes:** the log is the main idea and returns in `replication`, `event-logs` and `backups-recovery`, so teach it carefully. The two storage families get one short block after the log is finished; `choosing-database` recalls the point in one line.
- **Depends on:** `indexes`
- **Leaves open:** one write is safe. A purchase needs several to succeed together.
- **Figure ideas:** (1) Crash button: cut power at any step, with and without the log, then watch replay. (2) The same stream of writes and reads against both storage families, counting disk work.
- **Key sources:** Write-ahead logging https://www.postgresql.org/docs/current/wal-intro.html ; LSM-tree paper https://www.cs.umb.edu/~poneil/lsmtree.pdf ; DDIA, storage and retrieval chapter

### 2.4 Transactions: all of it or none of it
- **id:** `transactions`
- **Central question:** How do you make a half-finished purchase impossible?
- **Key concepts:** transaction, commit, rollback; all-or-nothing built on the log; the invariant as the thing protected, and why keeping it is mostly the application's job; keeping transactions short, because an open one holds others up; an email or card charge cannot be rolled back.
- **Boundary notes:** assume one buyer at a time, except in figure 2, which shows only that others wait. Name ACID in one sentence and do not tour its letters. Overlap is `concurrency`. The card charge is a problem planted here and solved in `idempotency` and `workflows`.
- **Depends on:** `storage-engines`, `requirements`
- **Leaves open:** each purchase is whole, but two of them can overlap.
- **Figure ideas:** (1) A purchase as steps. Fail at any point, with and without a transaction, and inspect what is left. A final step, "charge the card", refuses to roll back. (2) Hold a transaction open during a slow card call and watch other buyers queue behind it. Move the call outside and see which guarantee is lost.
- **Key sources:** PostgreSQL on transactions https://www.postgresql.org/docs/current/tutorial-transactions.html ; DDIA, transactions chapter

### 2.5 Two buyers, one seat
- **id:** `concurrency`
- **Central question:** If each purchase is correct alone, why can both together be wrong?
- **Key concepts:** interleaving; checking and then acting on a stale check; lost update and write skew; isolation levels as menus of permitted surprises, with defaults weaker than most people assume; waiting for a lock versus checking at commit; letting a uniqueness constraint decide; deadlock in a paragraph.
- **Boundary notes:** teach two anomalies well, and say that level names vary between databases. Keeping old row versions so that readers need not wait gets a paragraph, including the clean-up it causes. Time-limited seat holds are `workflows`.
- **Depends on:** `data-models`, `transactions`
- **Leaves open:** Balcony is now correct, and part of the price is waiting. Then it becomes popular.
- **Figure ideas:** (1) Drag the steps of two buyers into any order and look for one that sells 14C twice. The starting code is an agent's proposal, "check that the seat is free, then insert the order", which passes every one-buyer test. Then apply a lock, a conditional update or a constraint and try again. (2) Isolation levels against anomalies, each cell a playable schedule. (3) Balcony map recap for Section 2.
- **Key sources:** PostgreSQL isolation https://www.postgresql.org/docs/current/transaction-iso.html ; Hermitage https://github.com/ept/hermitage ; A Critique of ANSI SQL Isolation Levels https://arxiv.org/abs/cs/0701157

---

## Section 3. Handling more load

**Why it exists:** explains why systems slow down, then adds capacity and removes work. These fixes leave the single database in place, so they are cheaper than Section 4 and come first.

### 3.1 Why a system slows down before it is full
- **id:** `queueing`
- **Central question:** Why does a system that was fine at 70% busy become unusable a little later, before it is full?
- **Key concepts:** utilization; random arrivals create queues even with capacity to spare; delay grows like 1/(1 - utilization) in the simplest model, with one worker; many workers sharing one queue reach the sharp rise later and have less room for error once there; variable job sizes make it worse; headroom as something you pay for; the bottleneck moves when you fix it; a queue with no limit turns overload into delay for everyone.
- **Boundary notes:** two ideas, the sharp rise and the effect of sharing a queue among many workers. The ordinary curve only. Retries and collapse are Section 6. The one-worker formula is the idea here, so include it and read it out. For many workers, show results and give no formula.
- **Depends on:** `latency-throughput`, `estimating-load`
- **Leaves open:** stage B needs about 58 busy cores at peak, or about 90 with headroom. Buy a bigger machine, or a second one?
- **Figure ideas:** (1) Live queue with two controls, load and number of workers. For 50 ms jobs with random arrivals and random (exponential) sizes, average time at 90% busy is 500 ms with 1 worker, 69 ms with 16 and 51 ms with 96. At 99% it is 5 s, 348 ms and 96 ms (calculated). (2) The same average load with even, random and bursty arrivals. (3) Two resources in a row: enlarge one and watch the queue move.
- **Key sources:** Marc Brooker on utilization https://brooker.co.za/blog/2021/08/05/utilization.html ; Queueing, interactive https://encore.dev/blog/queueing ; USE method https://www.brendangregg.com/usemethod.html

### 3.2 Making servers interchangeable
- **id:** `stateless-servers`
- **Central question:** What must change before a second copy of the server is safe to run?
- **Key concepts:** a bigger machine versus more machines, and why bigger is often right first; a single machine still takes the site down when it fails or is updated; where state hides (sessions, uploaded files, counters); a scheduled job that now runs on every server, and one server claiming it through a database constraint; "stateless" means the state lives elsewhere; replaceable machines; the database now receives everyone's connections, hence pooling.
- **Boundary notes:** introduce object storage in two sentences (a separate store for whole files, fetched by name) as the place for uploads. Put sessions in the database at first; the load this adds is one motive for `caching`. Session store versus signed token gets a first look only; revocation is `login-permissions`. Containers get one sentence. One block covers code that a platform runs per request (often called serverless) as the extreme of statelessness: start-up delay, a database connection for each instance, and pricing per request that loses at steady load. Treat it as a category, not a product. Adding servers automatically, and its delay, is `load-balancing`.
- **Depends on:** `latency-throughput`, `concurrency`, `queueing`
- **Leaves open:** there are six identical 16-core servers, enough for the peak with headroom and for updating one at a time. Who picks one for each request?
- **Figure ideas:** (1) Add servers to the original Balcony and watch features break (logins vanish, uploads go missing, reminders go out twice). Move each piece of state, and give the reminder job one owner, until nothing breaks. (2) Connections at the database as servers are added, with and without a pool.
- **Real anchor:** OpenAI's managed PostgreSQL allows 5,000 connections per instance. In their benchmark, pooling cut average connection time from 50 ms to 5 ms.
- **Key sources:** The Twelve-Factor App, processes https://12factor.net/processes ; On Designing and Deploying Internet-Scale Services https://www.usenix.org/legacy/event/lisa07/tech/full_papers/hamilton/hamilton_html/ ; OpenAI PostgreSQL (above)

### 3.3 Spreading requests over servers
- **id:** `load-balancing`
- **Central question:** How should work be shared when servers and requests are not equal?
- **Key concepts:** taking turns; least busy; the better of two random choices; shared versus separate queues; health checks, shallow and deep; a server that fails fast attracts traffic; checks that remove healthy servers; draining a server before stopping it; automatic scaling reacts late.
- **Boundary notes:** two ideas, choosing a server and deciding which are healthy. Keeping the balancer itself available is one paragraph; spare capacity in depth is `redundancy`.
- **Depends on:** `queueing`, `stateless-servers`
- **Leaves open:** servers multiply easily, and all of them put the same questions to one database.
- **Figure ideas:** (1) Three policies on identical traffic with one slow server. (2) Make the health check depend on the database, slow the database, and watch every server be removed at once.
- **Real anchor:** in October 2025, AWS load balancer checks failed intermittently on healthy servers, and an automatic response to those failures removed good capacity. Engineers switched that response off to recover. The rest of the incident is told in `retry-storms`.
- **Key sources:** Implementing health checks https://aws.amazon.com/builders-library/implementing-health-checks/ ; Load balancing, interactive https://samwho.dev/load-balancing/ ; AWS Oct 2025 (above)

### 3.4 Caching: a copy that can be wrong
- **id:** `caching`
- **Central question:** What do you gain by answering from a copy, and what do you now owe?
- **Key concepts:** hit rate, and why uneven popularity makes small caches effective; a cache inside each server versus one store shared by all; expiry versus invalidation; choosing staleness for each use (the listing may be old, the checkout may not); the race that writes an old value back; many misses on one popular key, and letting one request refill it; a cache the database cannot survive without; asking first whether the query needs an index.
- **Boundary notes:** two ideas, staleness and dependence on the hit rate. Introduce the shared in-memory store here: later lessons use it for counters (`overload`) and for ending logins (`login-permissions`). What happens after a cache empties at peak is shown here and explained as a self-sustaining failure in `retry-storms`.
- **Depends on:** `indexes`, `concurrency`, `load-balancing`
- **Leaves open:** the copy sits near our servers. The users do not.
- **Figure ideas:** (1) Cache simulator with size, expiry and popularity, showing hit rate, database load and stale "14C available" labels. Going from 95% to 99% hits cuts database load fivefold; emptying the 99% cache multiplies it by 100. (2) Stepper for the race that leaves an old value in the cache. (3) An agent's proposal to "speed up checkout" by reading seat availability from the cache: follow one purchase to the double sale, then see which reads may use the cache.
- **Real anchor:** when several users ask Discord for the same row at once, its data service queries the database once and gives every waiting request the same result.
- **Key sources:** Scaling Memcache at Facebook https://www.usenix.org/conference/nsdi13/technical-sessions/presentation/nishtala ; Caching challenges https://aws.amazon.com/builders-library/caching-challenges-and-strategies/ ; Discord messages (above)

### 3.5 Moving copies close to people
- **id:** `cdn`
- **Central question:** What can be served without reaching our servers at all?
- **Key concepts:** distance as a floor on delay; caches at the edge of the network (CDN); serving large files from object storage through the edge; new file names instead of invalidation; splitting a page by how fresh each part must be; public versus personal responses, and the leak when a personal page is cached as public; a shared provider as a shared failure.
- **Boundary notes:** object storage was introduced in `stateless-servers`; how it is built is `design-file-storage`.
- **Depends on:** `latency-throughput`, `stateless-servers`, `caching`
- **Leaves open:** reads are largely handled. Every write, and every read that must be fresh, still reaches one database on one machine that can die.
- **Figure ideas:** (1) World map with users, edges and one origin. Compare load time and origin traffic. (2) Split the event page into poster, description, price and seats, and assign each a freshness. A wrong cache key shows one buyer's tickets to another. (3) Balcony map recap for Section 3.
- **Key sources:** HTTP caching https://web.dev/articles/http-cache ; stale-while-revalidate https://web.dev/articles/stale-while-revalidate

---

## Section 4. Data on many machines

**Why it exists:** one database is a single point of failure and has a limit on writes and size. Copying addresses the first and splitting the second. **Internal order:** copy the data, decide what late copies may show, lose the leader, agree on a new one, split only the data that needs it, find the split uneven, then choose with all this known. This is the hardest section. Lessons 4.2-4.4 should reuse one diagram of a few machines (three in 4.2 and 4.3, five in 4.4) and add one difficulty each.

### 4.1 A second copy of the database
- **id:** `replication`
- **Central question:** What do you gain from a second database, and what does it not know yet?
- **Key concepts:** a leader that takes writes and followers that replay its log; copies for reading versus copies for survival; waiting for a follower before confirming, or not; lag; confirmed writes that disappear with the leader; replicas add no write capacity.
- **Boundary notes:** one leader throughout. Several leaders appear in `failover` and none in `consensus`. Name lag and show one odd result; the kinds of promise are the next lesson. Say in one sentence each that a replica is not a backup (`backups-recovery`) and that some databases copy only the storage layer (`choosing-database`).
- **Depends on:** `storage-engines`, `caching`
- **Leaves open:** a buyer refreshes the page and the ticket is gone. What should readers be promised?
- **Figure ideas:** (1) Leader and two followers with adjustable lag. Buy 14C, read from a follower, then kill the leader and see which writes vanish in each mode. (2) Added delay against possible loss as more followers must confirm.
- **Real anchor:** OpenAI runs one writer and nearly 50 replicas, and reports lag close to zero.
- **Key sources:** OpenAI PostgreSQL (above) ; PostgreSQL high availability https://www.postgresql.org/docs/current/high-availability.html ; DDIA, replication chapter

### 4.2 Consistency: how stale may an answer be?
- **id:** `consistency`
- **Central question:** How out of date may an answer be before it is wrong?
- **Key concepts:** seeing your own writes; never going back in time; "behaves like one copy" (linearizable); eventual consistency, and what it leaves unsaid; cause before effect, in a paragraph; stronger promises cost delay; choosing for each operation.
- **Boundary notes:** teach three promises in depth: your own writes, never backwards, and one copy. Isolation (`concurrency`) is about transactions overlapping; consistency here is about copies disagreeing. State this once, clearly. Conflicting writes cannot happen yet, with one leader; they arrive in `failover`. What happens when the network splits is `consensus`.
- **Depends on:** `concurrency`, `replication`
- **Leaves open:** the strongest promise assumes everyone knows which copy leads. What if the leader goes silent?
- **Figure ideas:** (1) Two people and three replicas. Pick a promise and see which histories it forbids and what delay it adds. (2) Match Balcony features (seat map, purchase, view count) to the weakest promise each can live with.
- **Key sources:** Jepsen consistency models https://jepsen.io/consistency/models ; PACELC https://www.cs.umd.edu/~abadi/papers/abadi-pacelc.pdf

### 4.3 Slow or dead? Losing the leader
- **id:** `failover`
- **Central question:** Why can no machine know for certain that another has failed?
- **Key concepts:** a timeout means unknown; false alarms versus slow detection; promoting a follower; writes stranded on the old leader; two leaders at once, and the conflicting edits they create; "last write wins", which discards data silently and trusts machine clocks that disagree; a leader that wakes up without knowing it was replaced, and storage that refuses its outdated number (fencing).
- **Boundary notes:** two ideas, the ambiguity of silence and fencing. Define region (a group of data centres in one area) when telling the GitHub case. Conflicts get one block here and return in `design-file-storage`. Who issues the numbers is the next lesson.
- **Depends on:** `replication`, `consistency`
- **Leaves open:** fencing needs a number that everyone accepts. How can unreliable machines agree on one?
- **Figure ideas:** (1) A 43-second network break with adjustable failover timeout. See whether both sides accept writes, then choose which to keep (a simplification of the GitHub case). (2) A paused leader wakes and writes, with and without fencing.
- **Real anchor:** GitHub 2018. One of its busiest clusters had 954 writes in the affected window that had not been copied. GitHub put data integrity ahead of a faster recovery. A second case in two sentences: in October 2025 a delayed AWS worker applied an old plan after its freshness check had gone stale, the fault that fencing is meant to stop.
- **Key sources:** GitHub 2018 (above) ; How to do distributed locking https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html ; AWS Oct 2025 (above)

### 4.4 Agreeing when some machines are missing
- **id:** `consensus`
- **Central question:** How can a group make one decision when any member may vanish?
- **Key concepts:** any two majorities overlap; numbered terms that retire old leaders; an agreed log as the general tool; three members survive one loss, five survive two; the minority side must stop; CAP as a choice forced only while the network is split; a round trip for each decision; keep it for small, vital facts and use a proven service.
- **Boundary notes:** the overlap argument only. No proof and no message detail. One paragraph on databases with no leader, which use the same overlap: write to several copies, read from several, and rely on the sets meeting. Say that this alone does not settle conflicting writes.
- **Depends on:** `consistency`, `failover`
- **Leaves open:** leadership is safe, but every write still passes through one leader. Balcony's orders fit there easily. Its new stream of seat-map activity does not.
- **Figure ideas:** (1) Five nodes the reader can cut, slow or kill while trying to create two leaders. (2) During a split, choose for each Balcony feature whether to answer possibly wrong or refuse.
- **Real anchor:** agreement did not protect GitHub in 2018. Its failover tool used consensus and behaved as configured, yet chose a layout the applications could not work with.
- **Key sources:** Raft https://raft.github.io/ ; Leader election https://aws.amazon.com/builders-library/leader-election-in-distributed-systems/ ; Spanner and CAP https://cloud.google.com/blog/products/databases/inside-cloud-spanner-and-the-cap-theorem

### 4.5 Sharding: dividing data that one machine cannot hold
- **id:** `sharding`
- **Central question:** When does data have to be split, how do you choose the split, and what stops working afterwards?
- **Key concepts:** testing whether a split is needed at all; what to try first (tune, archive, batch or buffer writes, move whole tables out); the shard key as the main decision; ranges versus hashes; what stops working across shards (joins, unique rules, transactions); making unique ids without asking a central counter, in a paragraph; asking every shard meets the slow tail from 1.2; each shard still needs its own followers.
- **Boundary notes:** two ideas, the key and the lost guarantees. Start with the sums: orders at about 60 row writes/s and roughly 1 GB a day fail the test for splitting, and the on-sale changes contention and not size. The activity stream passes it on its steady load (about 17,000 records/s on average, 87,000/s at the daily peak, roughly 270 TB a year). Do not use the on-sale burst as the reason. Figure 1 needs a rough ceiling for one relational leader: take it from a published benchmark opened when writing, link it, and call it rough. Two-phase commit gets one paragraph (all shards prepare, then all commit, and a crashed coordinator leaves them waiting), plus one sentence on databases that hide it at a cost in delay. Moving data when shards are added, and uneven traffic, are next. Finishing work without a shared transaction is `workflows`.
- **Depends on:** `latency-throughput`, `estimating-load`, `data-models`, `transactions`, `replication`, `consensus`
- **Leaves open:** the records are divided. The traffic is not divided evenly, and the obvious remedy is to add a shard.
- **Figure ideas:** (1) The test. Set write rate, record size and retention for orders, tickets and activity, and see which outgrow one leader and which only seem to. (2) Choose a key for the activity stream (visitor, event, date), run a query mix and count shards touched. Switch to orders, as "if we had to", and see which guarantees each key would cost.
- **Real anchor:** Figma first moved groups of tables apart, then took about nine months to shard its first table. It gave up atomic transactions across shards. OpenAI moved shardable, write-heavy work to other systems and kept its primary whole, because splitting existing workloads could take months or years.
- **Key sources:** Figma https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/ ; Notion https://www.notion.com/blog/sharding-postgres-at-notion ; OpenAI PostgreSQL (above)

### 4.6 Hot spots: one busy shard, ninety-nine idle
- **id:** `hot-spots`
- **Central question:** Why can one shard melt while the others sit idle, and why does adding shards not help?
- **Key concepts:** skew; averages hide the hot shard; adding a machine without moving most of the data (consistent hashing, or many small fixed partitions); one hot key versus one hot shard; hot reads (cache, copy, merge identical requests) versus hot writes (split a counter and add it up later, batch, serialize); keys ordered by time that send all new writes to one place; isolating a large customer; contention that cannot be split away, such as one seat.
- **Boundary notes:** two ideas, moving little data when shards are added and the read/write distinction for hot keys. Merging was taught in `caching`; recall it in a sentence and spend the space on writes. Say outright that seat 14C is a contested row whether or not the data is sharded. Turning people away at the on-sale is `overload`.
- **Depends on:** `concurrency`, `caching`, `sharding`
- **Leaves open:** every remedy suits a particular pattern of use. How do you choose a database at all?
- **Figure ideas:** (1) Grow from 10 to 11 shards: simple "mod N" placement moves about 91% of keys, consistent hashing about 9%. (2) Heat map of activity shards as the famous artist goes on sale. Try more shards, merging and split counters, and see which work for reads and which for writes. (3) A counter split into parts: write rate against the cost and staleness of the total.
- **Real anchor:** Discord grouped messages by channel and time period, so many people reading one busy channel could overload one partition, and the slow machine then delayed unrelated queries.
- **Key sources:** Discord messages (above) ; Dynamo https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf ; DynamoDB 2022 https://www.usenix.org/conference/atc22/presentation/elhemali

### 4.7 Choosing a database
- **id:** `choosing-database`
- **Central question:** Which facts about a workload should decide where its data lives?
- **Key concepts:** start from invariants, questions asked, size and growth; the families (relational, key-value, wide-column, document, search, analytical, vector, object) by what each gives up; one familiar general store until a named limit is reached; each extra store is another copy to keep in step and another system to run; databases that separate storage from compute; managed or self-run; the cost of leaving.
- **Boundary notes:** a method of elimination, not a product survey. Families go in one table, with one line each on the unfamiliar ones: search (words to rows), analytical (stored by column, for totals over many rows), vector (finds items with similar meaning). The last three are usually copies derived from a main store. Separated storage gets one short block: the shared storage layer holds the copies, so a new reader copies no table data and failover means moving the writer. The price is a network step on storage and dependence on that layer.
- **Depends on:** `indexes`, `data-models`, `storage-engines`, `replication`, `consistency`, `failover`, `sharding`, `hot-spots`
- **Leaves open:** Balcony's data is placed. But a purchase also charges a card, sends email and updates a search index, and the buyer is waiting for all of it.
- **Figure ideas:** (1) Set workload facts and watch families drop out, each with a stated reason and no score. For most small settings the relational database survives. (2) Side panel adding up what each extra store costs to operate. (3) Balcony map recap for Section 4: orders whole, activity sharded.
- **Real anchor:** OpenAI places new workloads on sharded systems by default and keeps its existing PostgreSQL primary unsharded. Amazon Aurora keeps copies of the data across three zones whatever the number of database machines, and adding a machine makes no new copy of the tables.
- **Key sources:** Choose Boring Technology https://mcfunley.com/choose-boring-technology ; DDIA, ch. 1 https://www.oreilly.com/library/view/designing-data-intensive-applications/9781098119058/ch01.html ; Aurora storage https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/Aurora.Overview.StorageReliability.html ; OpenAI, Figma, Discord (above)

---

## Section 5. Work that happens later

**Why it exists:** taking work out of the request makes a system faster and more tolerant, and makes "done" harder to define. It needs transactions (2.4), the log (2.3) and the ambiguity of silence (4.3).

### 5.1 Answer now, finish later
- **id:** `queues`
- **Central question:** What can you promise a user when the work has only been accepted?
- **Key concepts:** a table of jobs in the existing database as the first queue, saved in the same transaction as the order; producer, queue, worker; when a separate queue is justified (throughput, isolation, many independent readers, long replay); absorbing a burst; backlog and time to drain; age of the oldest item as the signal to watch; acknowledgement and redelivery, so delivery is at least once; messages that always fail; showing "pending" honestly; a queue adds no capacity.
- **Boundary notes:** start with the jobs table and leave it only for a named reason. Describe redelivery and leave its cure to the next lesson. Lasting overload is `overload`.
- **Depends on:** `transactions`, `concurrency`, `queueing`, `failover`
- **Leaves open:** a worker finishes the job and dies before saying so. The job runs again.
- **Figure ideas:** (1) A burst hits a queue. Set burst size and worker count, and see message age and drain time. When average arrivals exceed capacity, it never drains. (2) Sort the steps of a purchase into "before the reply" and "after", and see what the buyer can be told.
- **Key sources:** Queues Don't Fix Overload https://ferd.ca/queues-don-t-fix-overload.html ; Queue backlogs https://aws.amazon.com/builders-library/avoiding-insurmountable-queue-backlogs/

### 5.2 Retrying without charging twice
- **id:** `idempotency`
- **Central question:** If you cannot know whether the charge happened, how can you safely ask again?
- **Key concepts:** three outcomes (yes, no, unknown); operations that are naturally safe to repeat; a key chosen by the caller for the intent, and reused on every attempt; recording the key together with the effect; two copies arriving at once; how long to remember keys; "exactly once" as repeated delivery with a single effect; reconciling with the payment provider as a safety net.
- **Boundary notes:** one hard idea, placed carefully. Whether and how often to retry is `retry-storms`.
- **Depends on:** `request-path`, `transactions`, `concurrency`, `failover`, `queues`
- **Leaves open:** one worker is safe. Email, search and accounting all need to hear about the same order.
- **Figure ideas:** (1) The lost reply from 1.1 returns with a retry button and a money counter. Place the key and the record; the wrong order still charges twice. (2) Several operations to classify by what a second run does.
- **Key sources:** Stripe on idempotency https://stripe.com/blog/idempotency ; Safe retries https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/ ; Idempotency keys in Postgres https://brandur.org/idempotency-keys

### 5.3 Event logs: telling many systems about one order
- **id:** `event-logs`
- **Central question:** How do several systems learn of one order without coming to disagree?
- **Key concepts:** why writing to two systems separately diverges; writing the event in the same transaction and forwarding it (outbox), an extension of the jobs table, or reading the database's own log; a queue forgets while a log keeps; each reader has its own position; order only within a partition; replay to rebuild a copy or add a reader; deletion requests meet a permanent record.
- **Boundary notes:** two ideas, the two-writes problem and replay. Say when a jobs table is enough and no log is needed. Events as contracts are one sentence here and belong to `api-design`. Building the whole application on events gets one paragraph on why it is a larger commitment.
- **Depends on:** `indexes`, `storage-engines`, `sharding`, `queues`, `idempotency`
- **Leaves open:** any system can now read what happened. Organizers want totals from it, by the minute and by the month.
- **Figure ideas:** (1) An agent's proposal saves the order, then updates the search index. Crash between the two and get a permanent mismatch; then use an outbox. (2) One log, three readers. Delete the search index, rewind and rebuild it.
- **Key sources:** Transactional outbox https://microservices.io/patterns/data/transactional-outbox.html ; Turning the database inside out https://www.confluent.io/blog/turning-the-database-inside-out-with-apache-samza/ ; Jay Kreps, The Log (2013) https://www.linkedin.com/blog/engineering/distributed-systems/log-what-every-software-engineer-should-know-about-real-time-datas-unifying

### 5.4 Batch or stream: when to compute the totals
- **id:** `batch-stream`
- **Central question:** When should you recompute everything, and when update as events arrive?
- **Key concepts:** keeping reports away from live traffic; storing by column in a paragraph; batch as a job that can be rerun and corrected; stream as a computation that never ends; when it happened versus when it arrived; how long to wait for stragglers; freshness as a cost to be justified.
- **Boundary notes:** a report is one more reader of the log. One hard idea, the two clocks. Keep it the lightest lesson in the section.
- **Depends on:** `storage-engines`, `replication`, `idempotency`, `event-logs`
- **Leaves open:** readers can compute what happened. None of them makes sure that one purchase, with a hold, a charge and a ticket, actually finishes.
- **Figure ideas:** (1) Ticket scans arrive late from a venue with bad signal. Move the cut-off and trade delay against wrong totals. (2) A bug is found in last week's totals: repair it by rerunning a batch and by replaying a stream.
- **Key sources:** Dataflow model https://research.google/pubs/the-dataflow-model-a-practical-approach-to-balancing-correctness-latency-and-cost-in-massive-scale-unbounded-out-of-order-data-processing/ ; MapReduce https://research.google/pubs/mapreduce-simplified-data-processing-on-large-clusters/

### 5.5 Finishing a job that spans systems
- **id:** `workflows`
- **Central question:** How do you complete, or undo, a job that no single transaction covers?
- **Key concepts:** steps as explicit states; compensating actions (a refund does not erase a charge), known as a saga; putting the steps that cannot be undone last; a coordinator versus a chain of reactions; recorded progress that survives a crash (durable execution); holds and deadlines; stuck work needs an owner.
- **Boundary notes:** two ideas, compensation and durable progress. The need comes from the payment provider and the email sender, which no database transaction can include. Balcony's own orders and seats still share one.
- **Depends on:** `transactions`, `sharding`, `queues`, `idempotency`, `event-logs`
- **Leaves open:** each purchase now finishes or is undone, through a dozen cooperating parts. Any one of them can become slow while the others carry on.
- **Figure ideas:** (1) Hold, charge, issue, notify as a state machine. Fail any step, reorder the steps, and see who is left out of pocket. (2) The hold on 14C expires while the charge is still in progress. (3) Balcony map recap for Section 5.
- **Key sources:** Sagas https://www.cs.cornell.edu/andru/cs711/2002fa/reading/sagas.pdf ; Saga pattern https://microservices.io/patterns/data/saga.html ; Durable execution https://temporal.io/blog/what-is-durable-execution

---

## Section 6. Surviving failure

**Why it exists:** many large outages are small faults multiplied by the system's own reactions. **Why here:** the system finally has enough parts to fail in interesting ways, and queueing (3.1) combines with partial failure (4.3). **Internal order:** a slow part spreads, retries keep the failure alive, the system learns to refuse, whole parts are lost, data is lost, decide how much protection is enough, then control the most common trigger, our own changes.

### 6.1 Timeouts: how one slow part spreads
- **id:** `timeouts`
- **Central question:** Why does one slow dependency take down parts that barely need it?
- **Key concepts:** waiting requests hold workers and connections, so slow is worse than dead; requests in progress = rate × time, from 1.2; time limits chosen from measured latency; one deadline passed down the chain; separate pools so one dependency cannot use everything; serving the page without the optional part; circuit breakers (stop calling a failing dependency), in a paragraph with their risk.
- **Boundary notes:** two ideas, held resources and time limits with a shared deadline. Use Balcony's real layers: the browser, the Balcony server, the payment provider's client library, the provider. What to do after a limit expires is the next lesson.
- **Depends on:** `latency-throughput`, `queueing`, `stateless-servers`, `failover`
- **Leaves open:** the call was cut off in time. The natural next step is to try again, and so does everyone else.
- **Figure ideas:** (1) The payment provider slows from 100 ms to 10 s, so calls in progress rise 100-fold at the same rate, and the listing page dies through a shared pool. Add limits and separate pools one at a time. (2) A chain of three calls, each with its own time limit, keeps working after the user has left. Replace the limits with one deadline and count the wasted work.
- **Key sources:** Timeouts, retries and backoff https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ ; Cascading failures https://sre.google/sre-book/addressing-cascading-failures/

### 6.2 Retry storms: why a system stays down after the cause is gone
- **id:** `retry-storms`
- **Central question:** Why can trying again keep a system broken after the original fault is fixed?
- **Key concepts:** retries multiply through layers; growing, randomized waits; retrying at one layer only; a retry budget; useful work versus total work; a trigger that starts a failure and a loop that sustains it (metastable failure); an emptied cache as another such loop; recovery by cutting load below the normal level.
- **Boundary notes:** two ideas, multiplication and the self-sustaining loop. The most important simulation of the course. This lesson tells the AWS incident once, as a whole. Safety of repeating is `idempotency`. Refusing work by design is the next lesson.
- **Depends on:** `queueing`, `caching`, `idempotency`, `timeouts`
- **Leaves open:** recovery meant turning people away in an emergency. Could the system do that by itself, early, and choose whom?
- **Figure ideas:** (1) An agent's proposal adds "up to three attempts" in the browser, the server and the client library, and one click becomes up to 27 calls. Compare naive retries, randomized waits and a 10% budget during a short fault. (2) A stable service receives a 30-second spike. With retries on, it stays collapsed afterwards. Try more servers, fewer retries and less load, and see which rescue it.
- **Real anchor:** in October 2025, the AWS system that manages EC2 hosts had so much to redo that work timed out before finishing and was queued again. Engineers recovered by throttling incoming work and selectively restarting hosts. In August 2026, errors in some GitHub Copilot services set off a client retry loop that raised traffic during recovery and had to be contained before full traffic could return. GitHub's follow-up work includes retry limits and budgets.
- **Key sources:** Metastable failures https://sigops.org/s/conferences/hotos/2021/papers/hotos21-s11-bronson.pdf ; Metastable Failures in the Wild https://www.usenix.org/conference/osdi22/presentation/huang-lexiang ; Fixing retries with token buckets https://brooker.co.za/blog/2022/02/28/retries.html ; AWS Oct 2025, GitHub Aug 2026 (above)

### 6.3 Overload: refusing work on purpose
- **id:** `overload`
- **Central question:** Why does trying to serve everyone sometimes mean serving no one?
- **Key concepts:** answering callers who have already left; refusing early and cheaply (load shedding); bounded queues; priorities, such as finishing checkouts before admitting browsers; asking the sender to slow down (backpressure), as distinct from refusing; limits per client (rate limiting): an allowance that refills over time, what to count by, and where the count lives when many servers share it; a waiting room; telling refused users something true.
- **Boundary notes:** two ideas, refusing by priority and fair limits per client. Say when a limit is approximate and why that is usually acceptable. The full on-sale design is assembled in `explaining-design`.
- **Depends on:** `queueing`, `stateless-servers`, `caching`, `hot-spots`, `queues`, `retry-storms`
- **Leaves open:** refusal protects a working system. What if a machine, a building or a provider is lost?
- **Figure ideas:** (1) The on-sale: 500,000 arrivals for 20,000 seats. Set limits and priorities, and compare completed purchases, wasted work and waiting. (2) One client sends far too much. Compare a count kept on each server with a shared count, for accuracy, added delay and what happens when the shared count is unavailable.
- **Real anchor:** Stripe describes four limiters: requests per user, requests in progress per user, and two that act on the state of the whole system. Of those two, one reserves a share of capacity for critical requests such as creating charges and refuses less important ones that exceed the rest.
- **Key sources:** Stripe on rate limiters https://stripe.com/blog/rate-limiters ; Load shedding https://aws.amazon.com/builders-library/using-load-shedding-to-avoid-overload/ ; Handling overload https://sre.google/sre-book/handling-overload/

### 6.4 Redundancy: why two of everything still goes down
- **id:** `redundancy`
- **Central question:** Why do systems with two of everything still go down?
- **Key concepts:** availability of parts in a chain and of parts side by side; the calculation assumes independence; shared causes (building, configuration, release, credential, certificate, control system); enough capacity already running for the survivors; continuing on what you have when the control system is down; cells that limit how many customers one fault reaches; what a second region costs, and when it is not worth it.
- **Boundary notes:** two ideas, correlated failure and limiting reach. Availability was defined in `requirements`. Define control system (the part that starts, places and configures the others). Loss of data through mistakes is the next lesson.
- **Depends on:** `requirements`, `load-balancing`, `failover`, `consensus`, `sharding`, `overload`
- **Leaves open:** every copy is intact, and every copy faithfully contains the same deletion.
- **Figure ideas:** (1) Build redundancy on the Balcony map, then draw failures from a deck that includes shared causes. The computed "five nines" collapses. (2) Customers affected by one bad request pattern with one pool and with eight cells.
- **Key sources:** Static stability https://aws.amazon.com/builders-library/static-stability-using-availability-zones/ ; Shuffle sharding https://aws.amazon.com/builders-library/workload-isolation-using-shuffle-sharding/ ; Slack cells https://slack.engineering/slacks-migration-to-a-cellular-architecture/

### 6.5 Getting the data back
- **id:** `backups-recovery`
- **Central question:** What decides whether lost data returns in minutes, in days or never?
- **Key concepts:** replication copies mistakes; a copy from another time (snapshot plus log, so you can return to a chosen moment); how much loss and how much downtime is acceptable, as business decisions; backups out of reach of the same mistake or credential; delayed deletion; a backup is unproven until a restore has been timed; reading an incident report critically.
- **Boundary notes:** data only. Undoing a release is `safe-releases`. Permissions that would have prevented the deletion are `login-permissions` and `security`.
- **Depends on:** `storage-engines`, `replication`, `redundancy`
- **Leaves open:** more protection can always be bought. How much is enough, and how would you know?
- **Figure ideas:** (1) Choose protections, then draw a disaster (dead disk, bad deployment, deleted table, stolen key). See what is lost and how long the restore takes. (2) A timeline of snapshots and log: pick the moment to return to after a deletion at 14:07.
- **Real anchor:** GitLab, January 2017. About 300 GB was removed from the primary by mistake. The backup bucket was empty and the failure emails had been rejected. A manual snapshot, taken about six hours earlier, was the best copy available, and the outage lasted about 18 hours. Railway, April 2026: the deletion cascaded to the backups, which appeared unavailable. The data was recovered, and Railway now delays deletion of backups as well.
- **Key sources:** GitLab 2017 https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/ ; Data integrity https://sre.google/sre-book/data-integrity/ ; Railway (above)

### 6.6 How reliable is enough, and how would we know?
- **id:** `reliability-targets`
- **Central question:** What is the right amount of failure, who notices it first, and how do they find the cause?
- **Key concepts:** measuring what users experience; a target over a time window; the error budget as an agreement between speed and safety; dependencies cap your own target; alerting on user harm and on how fast the budget is being used; averages that hide one failing customer; metrics, logs and traces by the question each answers; reducing harm before the cause is known; monitoring that fails with the system.
- **Boundary notes:** two ideas, the budget and working from harm towards a cause. Tell it as one story: a user is harmed, someone notices, they find the cause, and the team asks how much harm was allowed. Collect the signals that earlier lessons named, component by component, in one place. The three kinds of signal are taught through figure 2, not through definitions. No tools.
- **Depends on:** `latency-throughput`, `requirements`, `timeouts`, `redundancy`
- **Leaves open:** what usually spends the budget is a change we made on purpose.
- **Figure ideas:** (1) Pick a target and drop incidents into a month, watching the budget and what it permits. (2) One worked investigation: every server looks healthy, yet some purchases fail. Go from the alert to a breakdown by customer, version and region, then to one request's trace, and choose whether to reduce harm first or keep looking.
- **Real anchor:** Cloudflare's November 2025 failure came and went because a file was regenerated every five minutes, sometimes correctly. That pattern, with an unrelated failure of the status page, led some engineers to suspect an attack.
- **Key sources:** Service level objectives https://sre.google/sre-book/service-level-objectives/ ; Alerting on SLOs https://sre.google/workbook/alerting-on-slos/ ; Monitoring https://sre.google/sre-book/monitoring-distributed-systems/

### 6.7 Safe releases: shipping a change that may be wrong
- **id:** `safe-releases`
- **Central question:** How do you release something that may be wrong?
- **Key concepts:** tests cannot reproduce production; a small group first, with a comparison and an automatic stop; how long to watch; deploying versus switching on (a feature flag); configuration, data and scaling are changes too; old and new versions run side by side; roll back first and diagnose second; what cannot be rolled back; reviews that ask why the action made sense at the time.
- **Boundary notes:** two ideas, gradual exposure and "everything is a release". State only that old and new versions must coexist; the rules of compatibility are `api-design` and the order of steps for data is `live-migration`.
- **Depends on:** `load-balancing`, `redundancy`, `reliability-targets`
- **Leaves open:** releases are safe one at a time, but Balcony has grown to eighty engineers and every change touches the same code.
- **Figure ideas:** (1) Release a hidden fault with chosen stage sizes and waiting times. Compare users harmed for an obvious fault, a rare one and a slow leak. (2) Send the same fault as global configuration and watch it bypass every stage. (3) Balcony map recap for Section 6.
- **Real anchor:** Google Cloud (June 2025) and Cloudflare (November 2025), both above. In each case data, and not a new program version, reached every location quickly. Discord's March 2026 outage began with a routine change to server size.
- **Key sources:** Canarying releases https://sre.google/workbook/canarying-releases/ ; Rollback safety https://aws.amazon.com/builders-library/ensuring-rollback-safety-during-deployments/ ; DORA 2025 https://dora.dev/research/2025/dora-report/ (survey evidence on agent-written change; open before use)

---

## Section 7. Structuring software

**Why it exists:** a system must also survive change, growth in people, and misuse. **Why here:** a service boundary is a network boundary, and its price can be judged only after Sections 4-6.

### 7.1 Where to cut: modules, then maybe services
- **id:** `boundaries-services`
- **Central question:** Where should a system be divided, and when should a division become a network call?
- **Key concepts:** coupling seen as what must change together; hiding decisions likely to change; one owner for each piece of data; one program with well-kept modules as the default; what a service buys (independent release, scaling, isolation) and costs (partial failure, no shared transaction, someone to run it); services that must be released together; teams and structure shape each other, in a paragraph.
- **Boundary notes:** two ideas, choosing the cut and pricing the network. System-level structure only, no class-level patterns. That clear boundaries help coding agents is plausible and weakly evidenced; say so.
- **Depends on:** `transactions`, `workflows`, `timeouts`, `safe-releases`
- **Leaves open:** a boundary is only as good as what the two sides promise each other.
- **Figure ideas:** (1) Assign Balcony's functions to modules, replay twenty change requests, and count modules and teams touched. (2) An agent proposes nine services for Balcony. Turn each module line into a network line and see delay, failure cases and lost transactions appear, then keep only the splits that pay.
- **Key sources:** Shopify's modular monolith https://shopify.engineering/deconstructing-monolith-designing-software-maximizes-developer-productivity ; Goodbye Microservices https://segment.com/blog/goodbye-microservices/ ; Monolith First https://martinfowler.com/bliki/MonolithFirst.html ; Conway https://www.melconway.com/Home/Committees_Paper.html ; Parnas 1972 https://dl.acm.org/doi/10.1145/361598.361623

### 7.2 API design: promises you cannot easily take back
- **id:** `api-design`
- **Central question:** What makes an interface easy to use correctly for years?
- **Key concepts:** designing from the caller's task and not from your tables; errors that say whether to retry; lists that stay correct while data changes; long operations; limits and idempotency as part of the contract; compatible versus breaking change, for requests and for events; people rely on anything they can observe; call, event or callback; programs and agents as callers.
- **Boundary notes:** the compatibility of change is the hard idea. Request styles are compared in one small table. No syntax guides.
- **Depends on:** `indexes`, `idempotency`, `event-logs`, `retry-storms`, `overload`, `safe-releases`, `boundaries-services`
- **Leaves open:** the contract can stay fixed while everything behind it has to change.
- **Figure ideas:** (1) Apply changes (add a field, make it required, reorder results) and see which of five clients break, including one that relies on undocumented order. (2) Page through a list while items are inserted, with page numbers and with a cursor.
- **Key sources:** Stripe on versioning https://stripe.com/blog/api-versioning ; Stripe payments API history https://stripe.com/blog/payment-api-design ; Hyrum's law https://www.hyrumslaw.com/

### 7.3 Live migration: replacing a part while it is in use
- **id:** `live-migration`
- **Central question:** How do you move data and traffic to a new design without stopping?
- **Key concepts:** there is no instant when everything switches; expand, migrate, contract; writing to both, copying history, comparing, switching reads, then stopping old writes; keeping each step reversible until one that is not; two writes can diverge; replacing piece by piece versus a rewrite; the cost of never finishing; when to leave it alone.
- **Boundary notes:** one hard idea, a safe order of steps. The worked case moves Balcony's orders out of the shared database into their own, because the orders team needs to change and restore them independently. What moves is everything inside the purchase transaction: orders, seats, holds, idempotency keys, the outbox, the rows that enforce the limit per buyer, and the state of purchases in progress. Moving orders alone would break the promise about seat 14C. Name the cost: looking up events, venues and accounts now crosses a boundary. Builds on the two-writes problem in `event-logs`.
- **Depends on:** `data-models`, `concurrency`, `sharding`, `event-logs`, `safe-releases`, `api-design`
- **Leaves open:** data and interfaces can now change under live traffic. Meanwhile the public API has let outside partners and their agents in. What may each of them do?
- **Figure ideas:** (1) Drive the migration of orders under live traffic. A wrong order shows the exact request that loses data, and the point of no return is marked. (2) Two stores drift apart while both are written. A comparison job finds the gap; choose whether to repair, wait or go back.
- **Real anchor:** Figma switched to sharded behaviour in software before moving any data, so early steps could be undone by configuration. Discord compared a small share of reads across both stores before switching.
- **Key sources:** Stripe online migrations https://stripe.com/blog/online-migrations ; Parallel change https://martinfowler.com/bliki/ParallelChange.html ; Strangler fig https://martinfowler.com/bliki/StranglerFigApplication.html ; Figma, Discord (above)

### 7.4 Who is asking, and what may they do?
- **id:** `login-permissions`
- **Central question:** How does each part of a system know who is asking and what they may touch?
- **Key concepts:** identity versus permission; passwords, passkeys and login through another provider, in one paragraph together; sessions versus signed tokens, and why a token is hard to revoke early; checking the specific object as well as the login; roles, ownership and relationships; keeping customers' data apart; stale permissions.
- **Boundary notes:** open with stage D: partners, venue staff and agents now call the API. Two ideas, object-level permission and revocation. Recommend an existing login provider. No protocol walk-through. Narrow identities for services and agents, and deliberate attack, are the next lesson.
- **Depends on:** `stateless-servers`, `caching`, `consistency`, `api-design`
- **Leaves open:** these rules assume callers follow the paths you designed.
- **Figure ideas:** (1) Permission graph of organizers, venue staff and an agent. Ask "can X refund this order?" and see the path. (2) Remove a staff member and see how long each token design still lets them in. (3) Ask for order 1002 while logged in as the owner of 1001.
- **Key sources:** Zanzibar https://research.google/pubs/zanzibar-googles-consistent-global-authorization-system/ ; Authorization cheat sheet https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html ; OAuth and authentication https://oauth.net/articles/authentication/

### 7.5 Security: what can an attacker reach?
- **id:** `security`
- **Central question:** If one part is compromised, what can the attacker reach?
- **Key concepts:** what is worth stealing or breaking; trust boundaries on the system map; data mistaken for instructions; least privilege, including narrow, short-lived identities for services and agents; layers, each assumed to fail; third-party code; where secrets live; what encrypting data on the network and on disk does and does not protect against; collecting less data; audit records; making destructive actions reversible; abuse of allowed features, such as bots buying tickets.
- **Boundary notes:** two ideas, trust boundaries and reach. Name instructions hidden in text given to a language model as the same class of fault, in one paragraph; the treatment is `design-llm-agent`. No cryptography.
- **Depends on:** `overload`, `redundancy`, `backups-recovery`, `login-permissions`
- **Leaves open:** every protection costs money, time or convenience, as did everything before it. How do you choose?
- **Figure ideas:** (1) Compromise any part of the Balcony map (staff password, server key, dependency) and see everything reachable. Narrow tokens, separated networks and delayed deletes shrink the region. The figure doubles as the recap for Section 7. (2) Bots at the on-sale use only allowed features. Tighten limits and checks, and trade tickets taken by bots against fans wrongly refused.
- **Real anchor:** in the Railway case, one token found on disk had the broadest access available, so an agent working on one task could delete a production volume.
- **Key sources:** OWASP Top 10:2025 https://owasp.org/Top10/2025/ ; Threat modelling https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html ; Railway (above)

---

## Section 8. Making and defending decisions

**Why it exists:** knowing mechanisms differs from choosing among them, saying why, and checking that the result is what was promised. This section is closest to the goal of the course. **Why here:** judgement needs a stock of mechanisms and failures, and Section 9 then practises the method. **Internal order:** choose, write it down, test it, then judge one that somebody else wrote.

### 8.1 Comparing options, including what they cost
- **id:** `comparing-options`
- **Central question:** How do you choose when several designs would work?
- **Key concepts:** including "do nothing", "the simple one" and "buy it"; comparing on the few qualities that differ; eliminating before scoring, since weighted scores can hide a preference; easy and hard choices to reverse; testing the riskiest assumption cheaply; full cost (machines, idle capacity, data transfer, people, on-call, migration); rough sizes of each cost, so that the dominant one is visible; cost per order; the condition that would change the decision.
- **Boundary notes:** two ideas, reversibility and full cost. Include one small dated table of orders of magnitude: an hour of compute, a GB stored for a month, a GB sent to the internet, a million model tokens, a day of an engineer's time. Take each from a current public price or survey when writing, link it, and work out one Balcony cost per order from it. No price lists beyond that.
- **Depends on:** `estimating-load`, `requirements`, `choosing-database`, `reliability-targets`, `boundaries-services`
- **Leaves open:** a decision nobody can reconstruct will be made again.
- **Figure ideas:** (1) Three designs for Balcony's search (database query, separate search engine, hosted service). Move traffic, team size and growth, and find where the winner changes. (2) Sort a dozen earlier decisions by how hard they are to reverse.
- **Key sources:** Choose Boring Technology (above) ; Simplicity https://sre.google/sre-book/simplicity/ ; GitHub 2018 (above), as a real choice between integrity and speed of recovery

### 8.2 Explaining a design
- **id:** `explaining-design`
- **Central question:** How do you present a design so that others can find its flaws?
- **Key concepts:** problem, goals and non-goals before the solution; one diagram for each question, and what a diagram hides; following one request and one failure through the design; rejected alternatives with reasons; risks and open questions stated early; short decision records; when no document is needed; how a system design interview runs, as the same reasoning said aloud (clarify, estimate, sketch, deepen, stress).
- **Boundary notes:** the on-sale design document is the worked example and adds no mechanism. It collects 2.5, 4.6, 5.2, 5.5 and 6.3 in one place, in this order: requirements and invariant, estimate, simplest version, what breaks, final design, what was rejected. Give it most of the lesson, since the next two lessons test and review it. The interview is one block of explanation, with no drills, and may include a small table matching about a dozen common interview prompts to the lessons that supply their main idea. Claims about interviews come mostly from companies selling preparation; say so.
- **Depends on:** `requirements`, `concurrency`, `hot-spots`, `idempotency`, `workflows`, `overload`, `comparing-options`
- **Leaves open:** the document claims that no seat is sold twice and that the site survives the on-sale. How would anyone know?
- **Figure ideas:** (1) The complete design document for the on-sale, each claim linked to the lesson behind it. A switch reorders the same content as a 45-minute conversation. (2) One system drawn at three levels of detail, with the questions each drawing can and cannot answer.
- **Key sources:** Design Docs at Google (above) ; Architecture decision records https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions ; C4 diagrams https://c4model.com/ ; Interview stages, one publisher's view https://www.hellointerview.com/learn/system-design/in-a-hurry/delivery

### 8.3 Testing whether a design does what it claims
- **id:** `verifying-designs`
- **Central question:** How do you know that the built system has the properties its design promises?
- **Key concepts:** turning each promise into something observable; an invariant as a check that runs all the time ("tickets sold never exceed seats"); racing two buyers on purpose; load testing to find where delay rises, and why a test that waits for each reply hides overload; causing a crash, a delay or a duplicate at each step; restore drills as the same idea; what each kind of evidence cannot show.
- **Boundary notes:** two ideas, promises as running checks and causing the failure on purpose. The example is the on-sale from the previous lesson. One paragraph on checking a model of the design by computer: it explores orderings no test would reach, and says nothing about code that differs from the model. No testing tools or unit-test advice.
- **Depends on:** `queueing`, `concurrency`, `idempotency`, `workflows`, `retry-storms`, `backups-recovery`, `reliability-targets`, `safe-releases`, `explaining-design`
- **Leaves open:** a design can now be tested against its promises. More and more often its first draft comes from an agent, fluently, with some promises missing.
- **Figure ideas:** (1) The on-sale with a planted race. Ordinary tests pass. Run buyers at the same moment, or crash a worker between two steps, and the continuous check fails. (2) Two load tests of the same system near its limit, one that waits for each reply and one that sends at a fixed rate. The first slows down with the system and reports that all is well.
- **Real anchor:** the documentation of the load-testing tool k6 describes the second figure's effect. When each simulated user waits for a reply, a slow system receives less load, which some literature calls coordinated omission.
- **Key sources:** k6, open and closed models https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/ ; Systems Correctness Practices at AWS https://cacm.acm.org/practice/systems-correctness-practices-at-amazon-web-services ; Jepsen analyses https://jepsen.io/analyses

### 8.4 Briefing an agent and reviewing its design
- **id:** `reviewing-agent-designs`
- **Central question:** How do you find what is wrong with a design that reads well?
- **Key concepts:** what to give the agent first (invariants, load, what may be stale, non-goals, changes it must not make, and what it must ask about instead of deciding); fluency is not evidence; recovering unstated assumptions; checking invariants first, then redoing the arithmetic; asking of each part what broke to justify it; the five recurring questions as a checklist; looking for what is absent (migration, restore, permissions, cost, an owner, a way to notice failure); choosing what to test; enforcing limits with permissions and automatic checks, since instructions do not enforce anything; responsibility stays with a person.
- **Boundary notes:** two ideas, a brief that makes assumptions visible and a fixed order of review. The review compares the design with the brief. No new mechanism: it collects faults already met in 2.5, 3.4, 5.3, 6.2 and 7.1. Asking for rival designs, and decisions made silently in code, get a sentence each. The checklist is derived from the course, since no source found measures how often agents' design documents fail in each way.
- **Depends on:** `requirements`, `estimating-load`, `concurrency`, `caching`, `idempotency`, `event-logs`, `retry-storms`, `backups-recovery`, `boundaries-services`, `security`, `comparing-options`, `explaining-design`, `verifying-designs`
- **Leaves open:** Balcony is familiar. Does the method work on a system it was not built around?
- **Figure ideas:** (1) One request to an agent, written loosely and then as a full brief. Each missing line of the brief is matched to an assumption the design then makes without saying so. (2) An agent-style redesign of the on-sale (constructed, labelled) with planted faults: a seat checked and then sold in two steps, a cache treated as the truth for seats, a payment without a key, retries at three layers, two separate writes, an account-wide token, no restore plan, and two parts nobody needs (orders sharded by buyer, and a message broker between two modules of one program). Some unusual choices are correct. Walk it in review order and run the scenario that exposes each fault. (3) Balcony map recap for Section 8: each part with the reason a reviewer should demand for it.
- **Status:** evidence is early. "Constraint Decay" (2026) tested agents on 80 new-build and 20 feature tasks across eight web frameworks. Pass rates fell by 27.28 points on average as structural requirements accumulated. It measures generated code, not design documents. "Architecture Without Architects" argues that agents make architectural choices that are rarely reviewed as such. "AI-Generated Smells" reports declining structure in agent-written systems as they grow. Present all three as recent and unsettled.
- **Key sources:** Constraint Decay https://arxiv.org/abs/2605.06445 ; Architecture Without Architects https://arxiv.org/abs/2604.04990 ; AI-Generated Smells https://arxiv.org/abs/2605.02741 ; How Complex Systems Fail https://how.complexsystems.fail/ ; Railway (above)

---

## Section 9. Full designs

**Why it exists:** real problems do not announce which lesson applies. **Common form:** each lesson opens with the requirements, the invariant and an estimate. Then comes a short, plausible draft from an agent (constructed, labelled) with one real flaw, named in the boundary notes, which the reader can judge against what was just stated. The reasoning repairs it: what breaks first, revised design (repeated as needed), what was rejected, what still fails and what would change the answer. Where it is natural, the draft also contains a part that the final design removes as unnecessary. This is content to read, not an exercise. Each lesson ends with a short pass through the five questions, covering only those that matter there.

| Design | Scarce resource | Main idea tested | What Balcony did not test |
|---|---|---|---|
| 9.1 File storage and sync | Bytes and disk operations | Copies of state | Huge data, offline edits |
| 9.2 News feed | Work per post and per read | Compute early or late | Extreme fan-out |
| 9.3 Chat | Open connections | Order and delivery | Pushing to users |
| 9.4 LLM assistant | Model time and money | Queueing with uneven work | Answers that vary and may be wrong |
| 9.5 LLM agent | Trust | Partial failure and reach | Hours of unpredictable work |

### 9.1 File storage and sync
- **id:** `design-file-storage`
- **Central question:** How do you keep a person's files safe for decades and the same on every device?
- **Key concepts:** separating the list of files from the bytes; blocks named by a hash of their contents; uploading directly to storage, and resuming; recording the new version only after its blocks exist; notify, then fetch from a position; offline edits and keeping both versions; three copies versus spreading coded pieces (less space for similar protection, more work to read and repair); checking stored data for silent decay.
- **Boundary notes:** two hard ideas, the commit order between names and bytes, and offline conflicts. The block store beneath gets one section, on coded pieces and decay. One sentence each: what deduplication can reveal, cleaning up unused blocks, and algorithms for merging text. One paragraph: object stores now offer writes that succeed only if the object is absent or unchanged, so some systems coordinate through storage alone. The draft's flaw: it records the new version before its blocks are stored.
- **Depends on:** `transactions`, `stateless-servers`, `consistency`, `failover`, `event-logs`, `redundancy`, `backups-recovery`, `login-permissions`, `reviewing-agent-designs`
- **Leaves open:** each file has a few readers. What if one item goes to millions?
- **Figure ideas:** (1) Edit part of a file and see which blocks move. Then edit on two offline devices, reconnect and choose a policy. (2) Lose disks under three copies (3× space, survives 2 losses) and under 10 data plus 4 coded pieces (1.4×, survives 4), comparing repair traffic.
- **Real anchor:** Dropbox's published design (2014) uses 4 MB blocks named by SHA-256 and an append-only journal of file versions. A commit that names missing blocks is answered with the list of blocks to upload first.
- **Key sources:** Dropbox streaming sync https://dropbox.tech/infrastructure/streaming-file-synchronization ; sync engine rewrite https://dropbox.tech/infrastructure/rewriting-the-heart-of-our-sync-engine ; Magic Pocket https://dropbox.tech/infrastructure/inside-the-magic-pocket ; Operating S3 https://www.allthingsdistributed.com/2023/07/building-and-operating-a-pretty-big-storage-system.html ; S3 conditional writes https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.html

### 9.2 A news feed
- **id:** `design-feed`
- **Central question:** Should a feed be built when someone posts or when someone looks?
- **Key concepts:** preparing every follower's list on write versus assembling on read; accounts with millions of followers, and the mixed answer; storing references and not posts; the feed as a disposable copy; deletes and blocks that must win over cached lists; ranking as a separate step; dropping some updates on purpose.
- **Boundary notes:** one hard idea, when to do the work. Ranking models are a box. The draft's flaw: it prepares every list on write, whatever the number of followers. The first design to cut if the course must shrink.
- **Depends on:** `caching`, `hot-spots`, `queues`, `event-logs`, `api-design`, `reviewing-agent-designs`
- **Leaves open:** a feed may be seconds late and slightly out of order. A conversation may not.
- **Figure ideas:** (1) Sliders for follower distribution, posting rate and reading rate, showing total work for each strategy; a threshold finds the mixed design. (2) A user blocks someone, or deletes a post, while prepared lists still hold it. Compare removing it from every list with checking at read time.
- **Real anchor:** Bluesky (2025) deliberately skips some timeline writes for accounts that follow very many others. With an example limit of 2,000, an account following 8,000 loses about 75% of writes. Reported 99th-percentile time for a full fan-out fell by over 96%.
- **Key sources:** Bluesky's lossy timelines https://jazco.dev/2025/02/19/imperfection/ ; Timelines at Scale https://www.infoq.com/presentations/Twitter-Timeline-Scalability/ ; TAO https://engineering.fb.com/2013/06/25/core-infra/tao-the-power-of-the-graph/

### 9.3 Chat
- **id:** `design-chat`
- **Central question:** How does a message reach every device, once and in order, when devices keep disappearing?
- **Key concepts:** connections that stay open make servers stateful again; finding which server holds a user; order within a conversation and not across all of them; store first, then deliver; each device's position as its way to catch up; removing duplicates by id; presence as cheap data that may be wrong; everyone reconnecting at once.
- **Boundary notes:** two ideas, live connections and per-conversation order. Ways to push data to a browser get one paragraph. End-to-end encryption gets one paragraph on what it rules out. The draft's flaw: it delivers first and stores later.
- **Depends on:** `stateless-servers`, `load-balancing`, `sharding`, `idempotency`, `event-logs`, `retry-storms`, `overload`, `reviewing-agent-designs`
- **Leaves open:** what if the other participant is a model that takes ten seconds or more to answer and costs money per word?
- **Figure ideas:** (1) Two phones and a laptop on unreliable networks. Drop, delay and duplicate messages, then switch on numbering, acknowledgement and catch-up one at a time. (2) Restart a connection server and watch the reconnections, with and without randomized waits.
- **Real anchor:** Discord, March 2026. A routine change made session servers larger and fewer. Half the servers in the first of three zones were stopped, and a safety check delayed the handover past the time allowed, so their sessions ended at once. A limit on new sessions had not been adjusted, and the servers accepting connections in one zone ran out of memory.
- **Key sources:** Slack real-time messaging https://slack.engineering/real-time-messaging/ ; Discord messages and Discord 2026 outage (above)

### 9.4 An assistant that answers from your documents
- **id:** `design-llm-assistant`
- **Central question:** How does a design change when its central part is slow, expensive, variable and sometimes wrong?
- **Key concepts:** tokens, the pieces of text a model reads and writes, as the unit of time and money; time to first token and tokens per second; streaming, and what to do when the reader leaves; limits and queues counted in tokens; reusing a stable prompt beginning, which makes prompt order a design decision; giving the model the documents (all of them in the prompt, one search before the call, or letting the model search repeatedly); search by words and by meaning; the user's own permissions applied to an index that lags; measuring quality with a fixed test set and live signals, because "up" does not mean "right"; a change of prompt or model as a release; cost per conversation.
- **Boundary notes:** two hard ideas, work measured in tokens and knowing whether answers are good enough to ship. Compare the three ways of supplying documents by delay, cost and predictability, and claim no winner. Permission-aware search applies `login-permissions`; a slow or missing provider applies `timeouts`. The draft's flaw: it searches all documents and filters by permission only in the prompt. The model is a component. Its internals, and how it is served on GPUs, belong to the site's language-model course; link to it. Taking actions is the next lesson.
- **Depends on:** `queueing`, `indexes`, `caching`, `choosing-database`, `event-logs`, `timeouts`, `overload`, `reliability-targets`, `safe-releases`, `login-permissions`, `verifying-designs`, `reviewing-agent-designs`
- **Leaves open:** this assistant only answers. What if it may act, for hours?
- **Figure ideas:** (1) A prompt laid out as blocks (instructions, tools, documents, history, question). Move a timestamp to the front and watch cost and first-token delay jump. (2) Queue of short and long requests, limited by request count and then by tokens. (3) A prompt change ships. Every reliability signal stays green and the average score rises, while one group of questions gets worse. Add a fixed test set, scores by group and live signals until it is caught.
- **Real anchor:** Anthropic's documentation (Dec 2026) charges a little more than normal input to write a cached prompt beginning and a small fraction to read it. A change early in the prompt invalidates everything after it. Dated detail for a note: 1.25 times for a five-minute write, 0.1 times for a standard read, less on some recent models. Anthropic's guide to evaluation separates tests of new ability from regression tests that should stay near 100%, and recommends combining automated tests with production monitoring and periodic human review.
- **Key sources:** Prompt caching https://platform.claude.com/docs/en/build-with-claude/prompt-caching (check prices when writing) ; Evals for agents https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents ; Postmortem on quality regressions https://www.anthropic.com/engineering/a-postmortem-of-three-recent-issues ; vLLM https://arxiv.org/abs/2309.06180 ; RAG, as background https://arxiv.org/abs/2005.11401

### 9.5 An agent that acts for hours
- **id:** `design-llm-agent`
- **Central question:** How do you give a model real tools when it can crash, wander or be deceived?
- **Key concepts:** separating the control loop, the disposable workspace where code runs and the durable record; recording model outputs and tool results, since asking again may give a different answer; tools that are safe to repeat; budgets for steps, time and money, and cost that grows faster than run length; text the agent reads may contain instructions, so permission is enforced outside the model; private data, untrusted content and a way to send data out should not meet unguarded; credentials kept out of the workspace; approval for irreversible steps, and people who approve without reading.
- **Boundary notes:** two hard ideas, durable runs and enforcement outside the model. State that prompt injection has no complete known fix, so the design limits what a deceived agent can do. The draft's flaw: loop, workspace and credentials share one container. No agent frameworks or prompt technique.
- **Depends on:** `idempotency`, `workflows`, `redundancy`, `login-permissions`, `security`, `reviewing-agent-designs`, `design-llm-assistant`
- **Leaves open:** by design, how to verify an agent's work and how much autonomy to grant. The course closes on the first Balcony map: for each part added since, what it fixed and what it created, with the five questions answered across all stages.
- **Figure ideas:** (1) An agent that handles Balcony refunds. Kill the workspace, the loop or the viewer at any step and see what is lost, repeated or resumed. (2) Plant an instruction in a customer's refund request and vary permissions and approvals, comparing tasks completed with worst possible damage. (3) Cost against number of steps. Starting from 10,000 tokens and adding 2,000 per step, 40 steps send 1.96 million input tokens (arithmetic). A second curve applies the cached price from `design-llm-assistant`, which flattens the cost considerably.
- **Real anchor:** Anthropic's first hosted-agent design kept session, control loop and workspace in one container, so losing the container lost the session. Separating them allowed resuming and kept credentials out of the workspace. Starting containers only when needed cut median time to first token by roughly 60%. PostHog describes a similar split between a durable run and an expendable sandbox.
- **Key sources:** Managed agents https://www.anthropic.com/engineering/managed-agents ; PostHog runtime https://posthog.com/blog/cloud-agents-runtime ; Building effective agents https://www.anthropic.com/engineering/building-effective-agents ; Design Patterns for Securing LLM Agents https://arxiv.org/abs/2506.08837 ; The lethal trifecta https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/

---

## Coverage of the approved outline

| Requested | Where |
|---|---|
| What a request does; latency and throughput; estimating; requirements | 1.1-1.4 |
| Data model; indexes; storage; transactions; two users at once | 2.1-2.5 |
| Slowing down when nearly full; stateless servers; load balancing; caching; CDNs | 3.1-3.5 |
| Replication; consistency; consensus; sharding; hot spots; choosing a database | 4.1-4.7 |
| Queues; idempotency; event logs; batch and stream; workflows | 5.1-5.5 |
| Timeouts; retry storms; overload; redundancy; reliability targets and monitoring; safe releases | 6.1, 6.2, 6.3, 6.4, 6.6, 6.7 |
| Module boundaries, monolith or microservices; API design; changing a live system; login and permissions; security | 7.1-7.5 |
| Comparing options and cost; writing a design down and how an interview runs; reviewing an agent's design | 8.1, 8.2, 8.4 |
| File storage; news feed; chat; LLM-backed products | 9.1-9.5 |
| Payments and ticket booking | The running example, assembled in 8.2 and tested in 8.3 |

**Added because the learner may not know to ask:** invariants as the starting point; the slow few and fan-out; the database connection limit; health checks that remove healthy servers; a cache the system cannot live without; fencing off an old leader; the unknown outcome of a network call; the two-writes problem; failures that sustain themselves; correlated failure; restoring as the only test of a backup; configuration and data as releases; undocumented behaviour as a contract; permission on the object; reversibility as a criterion; testing a design by causing its failures on purpose; briefing an agent before it designs; reviewing for what is absent; work measured in tokens; "up" as different from "right"; permission enforced outside the model.

## Design decisions

1. **Section 3 opens with queueing instead of ending with it.** It explains why more servers are needed before the first is full, and load balancing is hard to understand without queues.
2. **Copying comes before splitting in Section 4.** The first replica already creates lag and a leadership question, while splitting is forced only by writes or size. Consistency therefore follows replication directly.
3. **Balcony shards one stream and nothing else.** Its orders fit on one leader even at national scale, and the on-sale is contention on a few rows, which splitting cannot relieve. Showing the test fail for orders and pass for the activity stream teaches both when to split and when not to.
4. **Failover and consensus are separate lessons.** The problem (silence is ambiguous) and the solution (overlapping majorities) are each a hard idea.
5. **Moving data between shards is taught with hot spots.** Adding a shard is the first remedy people try for a hot one. This leaves 4.5 with two ideas, the key and the lost guarantees.
6. **Idempotency comes before event logs.** The first queue already delivers duplicates.
7. **Batch and stream come before workflows.** A report is one more reader of the log, and an unfinished purchase leads straight into Section 6.
8. **Section 6 has seven lessons.** Held resources, the self-sustaining loop and deliberate refusal are three different ideas. Recovery of data gets its own lesson, because replicas and backups answer different questions.
9. **Section 7 keeps five lessons by merging boundaries with monolith or microservices.** The second asks whether a boundary should also be a network. Login and security then get a lesson each.
10. **Section 8 has four lessons.** When agents write the code, a person must be able to check that the result has the properties the design claims, so verification stands beside comparing, explaining and reviewing.
11. **Two LLM designs.** Answering tests uneven work and uncertain quality. Acting tests durability and trust. Each would overload a single lesson.
12. **The interview shares a lesson with the design document.** Both present the same reasoning in the same order.
13. **Heaviest lessons:** 4.5, 6.6, 7.1, 7.4, 8.2, 8.4, 9.1, 9.4, 9.5. Outline auditors should check these first against the limit of two hard ideas.
14. **If the course must shrink:** cut 9.2 first. Keep 3.1, 4.3, 5.2, 6.2, 8.3 and 8.4, because they carry the most for judging designs.

## Deliberately left out

- **Cloud product tutorials, Kubernetes details, code-level design patterns, network protocol internals, proofs of consensus algorithms:** excluded in the approved outline. Each appears only as the property a design needs.
- **Ticket booking and payments as a full design:** covered by the running example and assembled in 8.2.
- **URL shortener, web crawler, rate limiter, ride matching, video streaming:** common exercises whose main ideas are mostly taught elsewhere here (rate limiting in 6.3). Matching by location is the best optional extra design.
- **Names of every consistency and isolation level:** many names, few decisions. The Jepsen map is linked.
- **Distributed transaction protocols in depth:** one paragraph in 4.5. Most teams avoid needing them.
- **Algorithms for merging concurrent edits (CRDTs, operational transformation):** mentioned as a possibility in 9.1. A good first extension.
- **Accepting writes in several regions at once:** appears as a cost in 4.3 and 6.4. Few systems need it.
- **Building an application entirely on events:** one paragraph in 5.3. The durable part, rebuilding copies from a log, is taught there.
- **Formal verification in depth:** one paragraph in 8.3 on what checking a model of a design can and cannot show.
- **Search engine, vector index and recommendation internals:** used as components with known trade-offs. 2.2 and 9.4 explain only why each exists.
- **Data warehouses and pipelines in depth:** 5.4 marks the boundary. The rest is a separate topic.
- **Tolerating machines that lie (Byzantine faults) and blockchains:** rarely relevant when one organization runs the machines.
- **Serving models on GPUs, model internals, training, prompt technique:** the first three belong to the language-model course, and the last dates quickly.
- **Cryptography, login protocols, compliance regimes:** 7.4 and 7.5 cover what a designer must decide. Legal duties appear only as requirements.
- **Front-end and mobile architecture:** a separate topic. Only offline sync appears.
- **Team process and project management:** included only where structure affects the system (7.1) or a decision (8.1).
- **Interview drills:** lessons are content to read. How an interview runs is described in 8.2.
