# Outline: Choosing a database (`choosing-database`, 4.7)

**Central question:** Which facts about a workload should decide where its data lives?

**The argument in one line:** write down what must never be false, what will be asked, and how large it gets; let those facts strike out what cannot work; if a familiar general database is still standing, take it, because every additional store is another copy to keep in step and another system to run.

Hard ideas (two only): (1) choosing by elimination from facts about the workload; (2) the running cost of each extra store. Storage separated from compute is one short block.

Last checked: 2026-12-31. **Show this date in the lesson** (curriculum rule 9).

## After this lesson the reader can explain
1. Which three facts to write down before naming any product.
2. What each family of database gives up in return for what it does well.
3. Why a general relational database is the usual starting point, and what kind of fact ends that.
4. What a second store costs even when it works perfectly.
5. Where each piece of Balcony's data lives, and the fact that put it there.

## Opening
Begin with a sentence of the kind that ends many meetings: "We should use a wide-column store. Discord does." It names a product and a company. It leaves out that Discord writes messages that are never joined to anything, groups them by channel, and can accept late answers. Balcony's activity stream resembles that. Balcony's orders resemble it in nothing: a purchase must save the seat, the order and its tickets together or not at all. Such a store can usually refuse a second buyer for one record. Saving several records as one is what it usually cannot do. The same recommendation is right for one kind of data and gives up a needed promise for the other.

Continues `hot-spots`: each remedy fitted one pattern of use, and databases differ in which they build in.

## Sequence

### 1. Three facts, before any name
- **Point:** the workload is described by what must hold, what is asked, and how much there is.
- **Reasoning:** (a) *Invariants:* what must never be false, and how many rows it spans. "A seat is sold once" concerns one row. "The seat, the order and its tickets are saved together or not at all" concerns several, and needs a transaction. The second kind is the one that separates databases. (b) *Questions:* known in advance and always by the same key, or varied and joined? One record or totals over millions? Exact, or by word, or by likeness? (c) *Size and growth:* sustained writes, retained bytes, and how late an answer may be.
- **Order matters:** invariants first, because they strike out most and are hardest to rebuild in application code. Size last, because it is so often imagined (`sharding` section 1).
- **Two lines side by side:** orders (many-row invariant, varied questions, 60 writes/s, 1 GB/day) and activity (no invariant, three questions, 17,000/s, 270 TB/year).

### 2. What each family gave up
- **Point:** every family is good at something because it declined to do something else.
- **One table** (one line each; explain the unfamiliar):

| Family | Good at | Gave up |
|---|---|---|
| Relational | Rules across many rows, questions nobody planned | Easy spreading of writes over machines |
| Relational, spread over machines | The same rules and SQL, beyond one leader | Speed: many writes need a round trip between machines, and the key still matters |
| Key-value | One record by its key, very fast, spreads easily | Every other question |
| Document | A whole nested record read and written together | Often, rules and joins between documents |
| Wide-column | Huge streams of writes, read by a known key in order | Joins, new kinds of question, most cross-row rules |
| Search | From words to the rows that contain them, ranked | Being the truth; it is usually a late copy |
| Analytical | Totals over many rows, stored by column | Quick changes to single rows |
| Vector | Items similar in meaning | Exactness; answers are the likely nearest |
| Object | Large whole files, cheaply | Changing part of a file, asking about contents |

- **Caveats to state:** these are tendencies. Products cross the lines: relational databases store documents, search words and compare vectors; many key-value and wide-column stores can make one record's write conditional ("only if the seat is still free"), as DynamoDB does, and some offer transactions over several records within limits. So judge the feature, and treat the family as the first guess.
- **Three of the families are mostly fed by others:** search, analytical and vector stores usually hold copies derived from a main store. Name derived data, and system of record for the main one. This is Question B again.
- One line from `storage-engines`: stores that append and merge favour heavy writing, and stores that update in place favour reading.
- **Figure 1** (signature).

### 3. Strike out, do not score
- **Point:** let each fact remove families, with a reason that can be said aloud. Do not add up points.
- **Reasoning:** a weighted score lets five minor conveniences outvote a broken invariant. Elimination does not.
- **Run orders:** the rule over several rows removes key-value, wide-column, search, analytical, vector and object stores. Varied questions weigh against documents. Size removes nothing. Relational stands.
- **Run activity:** no rule spans rows, so nothing falls there. 270 TB in a year removes a single relational leader. The question asked all day, "this event, the last five minutes", is a known key in order: that removes search, vector and plain files. Four remain. Wide-column has no caution against it. Key-value works if records are kept in order inside each key. A document store works, and its strength, the nested record, goes unused. An analytical database deserves a serious look, because live demand is a total over a stream; it takes large batches well, and many small live reads are its weak side. The facts have made a short list and do not decide within it. Balcony takes a wide-column store, because its questions are known in advance and the constant one names the event. A team that already ran an analytical database could reasonably choose that.
- **Figure 2.** Check prompt 1 before it.

### 4. The default, and what ends it
- **Point:** start with one general database the team knows. Leave it for a piece of data only when you can name the limit that was reached.
- **Reasoning:** McKinley's argument (2015): a company can afford only a few unfamiliar technologies at once, and the value of a "boring" one is that its failures are known. His first question: how would you solve this without adding anything new?
- **Named limits that count:** retained size or sustained writes beyond one leader; a kind of question it answers badly after proper indexing; load that must be kept away from customers; files. **Not limits:** "it will not scale", with no number.
- **Two facts from one company:** OpenAI keeps its existing PostgreSQL primary whole, and places new workloads on sharded systems by default. The default depends on where you already stand: at its size the limit has been named. At Balcony's launch it had not.
- **Counter-pressure, fairly:** moving later is expensive too. If a stream's first year clearly fails the sums, start it elsewhere, as Balcony does.
- **When rules span rows and one leader is too small, one paragraph:** this is the hardest corner, and there is an answer for it. Some relational databases spread themselves over many machines. They keep transactions and SQL, and use agreement (`consensus`) and a form of two-phase commit (`sharding`) inside. Many writes then cost a round trip between machines, a transaction whose rows share a machine is much cheaper than one whose rows do not, and so the choice of key still matters. The alternative is to shard by hand around the invariant. Reach for either only with the number that proves the need.

### 5. The bill for one more store
- **Point:** a second store costs something every week, even when it never fails.
- **Reasoning:** the duties recur, and a copy adds two of its own. Give them as a table in the text (a checklist, with no hours or prices claimed):

| Duty | Self-run | Managed |
|---|---|---|
| Backups, and a restore that has been tried | yours | the copies are made for you; trying a restore is yours |
| Upgrades, patching, disks | yours | mostly the provider's |
| Failover | yours | mostly the provider's |
| Watching load, cost and the key | yours | yours |
| Access rules | yours | yours |
| Someone who understands it at night | yours | yours, with someone to call |
| For a copy: keeping it in step | yours | yours |
| For a copy: noticing that it is not | yours | yours |

- No transaction covers both stores: an order can be saved and its search entry missing (solved in `event-logs`).
- **Managed or self-run:** renting shortens the list and never empties it. Usually right for a small team.
- **The cost of leaving:** data has weight. Standard interfaces and an export you have tried make leaving cheaper; features found nowhere else make it dearer. Accept that knowingly.

### 6. A different way to add a reader
- **Point:** some databases let all machines share one replicated storage layer, which changes the sums from `replication`.
- **One short block:** in the arrangement of 4.1 each follower holds a full copy. In Amazon Aurora, the storage layer keeps copies of the data at three separate sites in one region, whatever the number of database machines. A new reader attaches to it and copies no table data, and failover means moving the writer's role, with no data to move. AWS says failover with a replica typically completes within 30 seconds. **Price:** each storage access may cross the network, all machines depend on that layer, and in the standard arrangement there is still one writer. (Aurora also has a variant in which several machines write, each for its own shard keys. That is sharding again.)
- **Figure 3.**

### 7. Where Balcony's data lives now
- **Point:** each placement is one line: the data, the fact, the store.
- Orders, seats and tickets: rules over several rows → one relational leader, with two of three machines storing each order, **not sharded**. Activity: 270 TB a year, three known questions → separate wide-column store, sharded by event and day, with extra parts for huge events. Posters: large whole files → object storage. Listing pages: same answer for many → cache, a copy. Venues and events: small, joined to orders → stay in the relational database.
- What would change the answer: activity kept for only 30 days might return to a simpler home.
- **Figure 4** (Balcony map recap), then the hand-off.

## Figures
1. **SIGNATURE: twelve facts, eight shapes.** *Form: a gallery of eight drawings of the same data, custom.* Specification:
   - **The data (illustrative):** three orders with four facts each, twelve cells. Order A: Ana, "Friday Jazz", seat 14C, £60. Order B: Ben, "Sunday Folk", seat 3A, £20. Order C: Chloe, "Sunday Folk", seat 3B, £20. Each fact keeps its colour in every drawing.
   - **The shapes:** *relational*, a grid of rows; *document*, three nested cards; *key-value*, three closed boxes with only the key legible outside; *wide-column*, one long row per event with its orders side by side in time order; *analytical*, four strips, one per column; *search*, a list of words pointing to orders; *vector*, points on a plane, with the two folk orders close together; *object*, one sealed file per order.
   - **Main control:** one question at a time. In every drawing, the cells the store has to open light up. Beneath it stands the count, or "cannot answer". The simplest form of each family is drawn, without extra indexes.
   - **Expected counts (cells opened of 12):**

   | Question | Relational | Document | Key-value | Wide-column | Analytical | Search | Vector | Object |
   |---|---|---|---|---|---|---|---|---|
   | All of order B | 4 | 4 | 4 | 12 (event not given) | 4, in four places | cannot | cannot | 4, the whole file |
   | Everything for "Sunday Folk" | 12 (8 with an index) | 12 | 12 | 8, side by side | 9, in four places | finds the orders, holds none of their facts | cannot | 12 |
   | Total money taken | 12 | 12 | 12 | 12 | 3 | cannot | cannot | 12 |
   | Which orders mention "folk"? | 12 | 12 | 12 | 12 | 3 | 1 word | cannot | 12 |
   | Which events resemble an acoustic evening? | cannot | cannot | cannot | cannot | cannot | cannot | the nearest points | cannot |

   - **How the counts arise:** row-shaped stores open whole rows. The analytical strip opens only the columns asked for: three event names, then the other three facts of two orders, makes 9.
   - **Notice:** no drawing is small for every question. What a family is good at and what it gave up are the same decision about where facts lie.
   - *Illustrative, counted from the drawings.* On a phone, show two shapes per row.
2. **What is still standing.** *Form: compact elimination board: one row per family, one narrow column per fact, reasons in words.* Specification:
   - **Facts (controls):** a rule spans several rows (on/off); the question asked most (*one record by key / a known key, in order / varied and joined / words in text / totals over many rows / similar in meaning / whole files*); sustained row writes/s (1 to 1,000,000, log); retained size (1 GB to 1 PB, log); may the answer be seconds late (on/off).
   - **Verdicts:** *stays*, *caution*, *copy only* (useful beside a main store), *out*. A family's result is the strictest verdict in its row. Every cell that is not "stays" prints its reason as visible text, never only on hover. No score, no winner, no ranking.
   - **Matrix for the rule and the limits** (an empty cell means *stays*):

   | Family | Rule spans rows | Writes 20,000 to 105,000/s | Writes above 105,000/s | Size 10 to 100 TB | Size above 100 TB | Must not be late |
   |---|---|---|---|---|---|---|
   | Relational | | caution: near the rough ceiling of one leader | rule on: becomes *spread over machines*, caution. Rule off: out, one leader cannot take it | caution: hard to copy and restore | as for writes above 105,000/s | |
   | Key-value | out: can refuse a second buyer for one record; usually cannot save the seat, the order and its tickets together. Some products offer transactions: check | | | | | caution: ask for the stronger kind of read |
   | Document | caution: check whether rules may span documents | caution: has to be split, by a key you choose | caution, same | caution, same | caution, same | |
   | Wide-column | out: same reason as key-value | | | | | caution: ask for the stronger kind of read |
   | Search | out: no rules across records | out: indexing every word at this rate, for records nobody searches | out, same | caution: costly to keep and rebuild | caution, same | copy only: usually late |
   | Analytical | out: weak at small changes under rules | caution: only in batches | caution, same | | | copy only: usually loaded late |
   | Vector | out: no rules across records | out: costly to index at this rate | out, same | caution: costly to keep and rebuild | caution, same | copy only: usually late |
   | Object | out: each file is written alone | caution: gather records into large files first | caution, same | | | |

   - **Matrix for the question asked most:**

   | Family | One record by key | Known key, in order | Varied and joined | Words in text | Totals over many rows | Similar in meaning | Whole files |
   |---|---|---|---|---|---|---|---|
   | Relational | stays | stays | stays | stays up to 1 TB: use its built-in word index first; caution above | stays up to 1 TB; caution above: keep reports away from customers | caution: check for a built-in feature | out: fills log, followers and backups with bytes it never looks into |
   | Key-value | stays | caution: only if records are kept in order inside a key | out: one key at a time | out | out | out | out: made for small records |
   | Document | stays | caution: works, and its strength, the nested record, goes unused | caution: joins are often weak | caution: check for a word index | caution: slow over many documents | caution: check for a built-in feature | out: documents have a size limit |
   | Wide-column | stays | stays | out: no joins | out | out: only totals prepared in advance | out | out |
   | Search | out: ranks many, not made to hold one | out: orders by relevance | out: no joins | copy only | copy only | copy only | out |
   | Analytical | out: one row is spread over all its columns | caution: many small live reads are its weak side | copy only: for reports, beside the store that takes the sales | out | stays | out | out |
   | Vector | out | out | out | out: finds likeness, not words | out | copy only | out |
   | Object | caution: slow to start, no part can be changed | out: cannot pick the last five minutes out of a file | out | out | out: something else must do the counting | out | stays |

   - **The corner:** a rule spans rows, and writes or size are beyond one leader. The relational row is then renamed "Relational, spread over machines", with the reason "keeps the rules; many writes cost a round trip, and the key still matters".
   - **Presets and expected results** (worked through by hand from the matrices):

   | Preset | Facts | Result |
   |---|---|---|
   | Balcony orders | rule on; varied; 60/s; 0.4 TB; not late | Relational stays. Document with a caution. All others out |
   | Balcony activity | rule off; known key, in order; 87,000/s at the peak; 270 TB; may be late | Wide-column stays. Key-value, document and analytical with cautions. Relational out by size; search, vector and object out by the question |
   | Event posters | rule off; whole files; 1/s; 1 TB; may be late | Object stays. All others out |
   | Word search over 50,000 events | rule off; words; 1/s; 1 GB; may be late | Relational stays, with its own word index. Document with a caution. Search as a copy only. All others out |
   | A small club's website | rule on; varied; 1/s; 1 GB; not late | Relational stays. Document with a caution. All others out |

   - **If several remain:** "The facts do not decide between these. Choose the one your team can run or rent."
   - **Notice:** move the size slider through ordinary values with the small club selected. Nothing changes for a long way, and the first thing that disturbs the relational database is a number you can name.
   - *Thresholds are the rough ones from `sharding`; the 1 TB line and all rules are this course's judgement, and labelled so.* Keep the rules in one data file, so that an author can check each reason.
3. **Two ways to add a reader.** *Form: side-by-side structure drawing with a clock.* Left, a follower with its own disk copies 1 TB at 200 MB/s: about 83 minutes. Right, a reader attaches to shared storage. Buttons: *add a reader*, *lose the writer*, *lose the storage layer*. *Speeds illustrative; the no-copy behaviour and three sites are from AWS's documentation.* Notice: the last button stops every machine on the right.
4. **Balcony after Section 4.** *Uses the shared BALCONY MAP.* Specification:
   - **Starting state:** the map as `cdn` left it (browsers, CDN, balancer, servers, shared cache, object storage, one database), with every part in the same position. The server block now reads **56 servers**, the number for the national stage. The payment provider and the email sender stand outside Balcony's boundary, as on every map. The additions appear in two steps.
   - **This recap's lens: bytes stored.** Each store carries its size as a label and as an area on one scale: orders about 0.4 TB a year, activity about 270 TB a year, each times three copies. Activity dwarfs everything, and only orders can stop a sale.
   - **Steps:** (1) The orders database becomes N1 (leader), N2 and N3, in three buildings, joined by a bracket labelled "two of three store each order, and the same two of three choose the leader". N3 also serves reads, and an arrow label shows which reads may use it or the cache; every sale is decided on the leader. (2) The collector and the activity store appear: 100 shards drawn as one stacked block labelled "by event and day".
   - **For each added part, a card with three lines:** what was added / what broke to justify it / the new problem. Followers: one database could die / answers can be late. Agreement by two of three: silence is ambiguous, and a wrong guess made two leaders / a round trip per decision, and a machine left alone must stop. Activity shards: 270 TB a year / questions without the key ask every shard, and one event can be hot.
   - **"Break this" on each part** changes the same small buyer's page beside the map. N1 → short pause, one of the others leads, no confirmed order lost. N2 → sales continue, since N3 can store each order, more slowly. N3 → sales continue with N2; reads move to N1 and N2. Any two of the three → sales stop until one returns; the seat map can still be shown from the last machine or the cache, marked as old. One activity shard's leader → its follower takes over, and orders notice nothing. The whole activity store → live screens go blank and tickets still sell. Object storage → posters missing once the CDN's copies expire.
   - **Readouts:** "Can customers buy?" and "Can organizers see live demand?".
   - **Notice:** orders were not sharded; and losing the store with more than 99% of the bytes does not stop a sale.
   - *Illustrative.*

## Terms introduced here
| key | term | definition |
|---|---|---|
| `wide-column-store` | Wide-column store | A database that keeps rows in order under a key and spreads keys over many machines. Built for heavy writes and known questions. |
| `search-engine` | Search engine (as a store) | A store that leads from words to the records containing them, usually fed from another database. |
| `analytical-database` | Analytical database | A store organised by column, for totals over very many rows. |
| `vector-database` | Vector database | A store that finds items whose numerical descriptions, and so usually their meanings, are close. |
| `system-of-record` | System of record | The store whose version counts when copies disagree. |
| `derived-data` | Derived data | Data that can be rebuilt from another store, such as an index, a cache or a report. |
| `managed-service` | Managed service | A system that a provider operates for you, while you remain responsible for how it is used. |
| `separated-storage` | Separated storage and compute | A design in which database machines share one replicated storage layer and hold no full copy of their own. |

Relational, document and key-value shapes belong to `data-models`; object storage to `stateless-servers`; the index from words to rows to `indexes`.

## Terms and ideas assumed
Shapes of data (`data-models`); indexes and the index from words to rows (`indexes`); updating in place against appending (`storage-engines`); followers and one writer (`replication`); promises per operation (`consistency`); failover (`failover`); two of three must agree (`consensus`); the test for splitting, shard key (`sharding`); hot keys (`hot-spots`).

## Misconceptions
- "Serious systems use NoSQL." They use what survives their facts, and for most data that is a relational database.
- "Use the right tool for each job, so use many tools." Each tool is chosen once and operated for years.
- "A managed database is somebody else's problem." The key, the access rules and the restore are still yours.

## Check prompts
1. *A venue directory has 50,000 events and people search it by word. Does Balcony need a search engine?* Not yet. A relational database can index words, and 50,000 rows is small. The limit that would justify a search engine has not been named.

## Self-test questions
1. Why look at invariants before size? *They remove the most options, and a lost guarantee is hard to rebuild in application code. Size is often overestimated.*
2. What is wrong with a weighted score? *Several small advantages can outvote a failure that makes the option unusable.*
3. "Discord uses it" is offered as a reason. What would make it a good one? *Showing that your data has the same properties: known questions by one key, no rules across rows, similar scale.*
4. What does a second store cost if it never fails? *Backups, upgrades, watching, access rules, knowledge, and keeping its copy in step with the main store.*
5. Why are search and analytical stores usually copies? *They are arranged for one kind of question and are weak at enforcing rules on individual changes.*
6. What does separating storage from compute change about adding a reader, and what stays the same? *No table data is copied, so it is quick. There is still one writer, and now a storage layer that all depend on.*
7. Why might the right choice today be wrong for the same company in five years? *The named limit may be reached; the facts changed, so the elimination comes out differently.*

## Contested or unknown
- Families are blurring, and the table will date. Check the feature in the current documentation.
- "Default to relational" is a widely shared judgement supported by experience reports. No controlled evidence is known to this outline. OpenAI's opposite default for *new* workloads is a fair counterexample.
- Benchmarks between databases are mostly published by their vendors.

## Hand-off
Every piece of data has a home. Yet a purchase does more than write to one: it charges a card, sends an email and, later, may have to update a search index. Ana watches a spinner until the slowest of them has finished. Which of these does she really have to wait for? Next: `queues`.

## Sources
- Choose Boring Technology. McKinley, 2015. https://mcfunley.com/choose-boring-technology. Few innovation tokens (about three); boring is not bad; solve it without adding anything new; cost of adding technology.
- Amazon Aurora storage. AWS documentation. https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/Aurora.Overview.StorageReliability.html. Copies across three zones independent of the number of machines; a new machine makes no new copy of table data.
- Amazon Aurora FAQs. AWS. https://aws.amazon.com/rds/aurora/faqs/. Failover with a replica typically within 30 seconds; storage replicated six ways across three zones; the variant in which several machines write, each for its own shard key values.
- Condition expressions in DynamoDB. AWS. https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Expressions.ConditionExpressions.html. A write whose condition is false is rejected; the condition concerns one item.
- Scaling PostgreSQL. OpenAI, 2026. https://openai.com/index/scaling-postgresql/. New workloads default to sharded systems; existing primary unsharded.
- Discord, as in `hot-spots`; Figma, as in `sharding`.
- Designing Data-Intensive Applications, 2nd ed., ch. 1. https://www.oreilly.com/library/view/designing-data-intensive-applications/9781098119058/ch01.html. **Could not be opened (refused, 403).** Use as further reading only, unless read.
- The family table and elimination rules are general knowledge arranged for this lesson, not taken from one source. A writer should check any claim about a named product.
