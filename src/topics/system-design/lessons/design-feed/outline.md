# Outline: A news feed (`design-feed`, 9.2)

**Central question:** Should a feed be built when someone posts or when someone looks?

Hard idea (one only): when to do the work, and why the answer differs by account. Deletes, ranking and dropped updates are consequences.

Show "Last checked: <date>" near the top.

## After this lesson the reader can explain
1. How to compare the work of building feeds on write and on read from a few numbers.
2. Why an average number of followers gives the wrong estimate by a factor of several.
3. Why the most-followed accounts are handled differently: lateness forces it for twenty of them, and cost justifies it for eight thousand more.
4. Why a prepared feed must be disposable, and why deletes and blocks are checked when it is read.
5. When dropping updates on purpose is a reasonable design.

## Opening
9.1's last sentence: one item, twenty million readers. Open on the moment itself. A singer with 20 million followers posts a photo. In the same second, somebody with 160 followers posts that the school is closed today. Every follower's feed is a list prepared in advance and one queue feeds the workers, so the service now has 20,000,160 lists to change, and the school post is behind the photo. At a million list changes a second, parents wait twenty seconds for the photo's work to pass. Give the requirement next: a feed opens in well under a second and shows new posts within about five seconds. Say once that a follower here is a person, and not the database copy of `replication`; do not link the glossary term.

## The running case (all illustrative; use unchanged)
50 million people use it daily. Each opens the feed 20 times a day and follows 200 accounts.

| Group | Accounts | Followers each | Follow links | Posts a day each | List changes a day if prepared |
|---|---|---|---|---|---|
| Ordinary | 50 million | 160 | 8 billion | 0.2 | 1.6 billion |
| Popular | 8,000 | 200,000 | 1.6 billion | 5 | 8 billion |
| Famous | 20 | 20 million | 0.4 billion | 5 | 2 billion |
| **All** | | | **10 billion** (200 per person) | about 10 million posts | **11.6 billion** |

- Feed opens: 1 billion a day, 11,600/s on average, 58,000/s at a fivefold peak.
- Per person, the 200 follows are 160 ordinary, 32 popular and 8 famous.
- A list holds 800 references of about 20 bytes: 16 KB a person, 800 GB for everyone.

## Sequence

### 1. "Two places to put the same work"
- **Point:** a feed is a join between "whom I follow" and "what they posted". It can be computed at the read or stored at the write.
- **Requirements and invariant:** opens fast; new posts within about 5 seconds; a missing old post is acceptable. **Invariant:** from one second after a delete or a block is accepted, no newly opened feed shows the hidden post. Non-goals: perfect order, every post guaranteed, how the ranking model works.
- **On read:** one open looks up the latest posts of 200 accounts: 200 billion lookups a day, 2.3 million/s on average. It also has the slow-tail problem of `latency-throughput`: the page waits for the slowest of its lookups.
- **On write:** a naive estimate: 10 million posts × 200 followers = 2 billion list changes a day, 100 times less. Say why in one general sentence: with every link used equally, the ratio is opens per person to posts per person, here 20 to 0.2.
- **The draft from an agent (constructed, labelled):** 1) on every post, a queue worker adds it to every follower's stored list; 2) lists live in the shared in-memory store; 3) opening the feed reads one list; 4) posts from accounts with more than 100,000 followers go through a second queue with most of the workers; 5) estimate: 2 billion list changes a day, 23,000/s. It is the better of the two pure designs and most of it survives. Line 4 looks like an extra part. Leave the reader to judge it; section 2 defends it.
- **Evidence that reads can dominate:** Facebook's TAO served over a billion reads and millions of writes a second, and its authors said that customization and frequent change made it impossible to generate views ahead of time (2013). So a large service has gone the other way too. https://engineering.fb.com/2013/06/25/core-infra/tao-the-power-of-the-graph/

### 2. "The average follower count is the wrong number"
- **Point:** work on write is the sum over accounts of posts × followers, and the accounts with most followers also post most. The mean hides this.
- **Steps:** redo the estimate by group (table). It is 11.6 billion, about 134,000/s, nearly six times the draft's figure. 8,020 accounts, about 0.02%, cause 86% of it. This is the skew of `hot-spots` in a new place: averages hide the hot item.
- **It is also a delay problem.** One famous post is 20 million changes. At 1 million a second that is 20 s of the whole fleet, and in a shared queue ordinary posts wait behind it (very uneven jobs, `queueing`).
- **The draft's second queue is right.** Give large jobs 80% of the capacity and their own line, and the school post arrives at once. It answers something that broke, which is the test for any part. It does not help the photo, which now takes 25 s against a requirement of 5.
- **Evidence:** Twitter in 2013 (write-up of a talk by Raffi Krikorian): 300,000 timeline reads/s, about 5,000 new tweets/s, 300,000 deliveries/s; reaching 1 million followers took about 3.5 s at the median and up to 5 minutes at the 99th percentile. https://highscalability.com/the-architecture-twitter-uses-to-deal-with-150m-active-users/ . Bluesky in 2025 peaked above one million timeline writes/s for about 32 million users. https://jazco.dev/2025/02/19/imperfection/
- **Figure 1** here. **Check prompt 1** before the table is shown.

### 3. "Lateness moves twenty accounts, cost moves eight thousand"
- **Point:** prepare lists for most accounts; fetch the few heavily followed ones when the feed is opened, and merge.
- **Lateness comes first.** With 800,000 changes a second for large jobs, an account above 4 million followers cannot be delivered in 5 s. Doing 20 million in 5 s would take 4 million a second, thirty times the average load. So the 20 famous accounts have to be fetched, whatever it costs.
- **Then cost.** For one follower and one author, preparing costs one list change per post and fetching costs one lookup per open, whatever the author's follower count. People open 20 times a day and even famous accounts post 5 times, so fetching is more operations. It pays only if each one is much cheaper. It can be: a stored list change is a write over the network to a store shared by all, while a famous account's recent post references are the same for every reader and can sit in the memory of every server (`caching`). Assume 0.05 of a list change for that local lookup. Fetching is then cheaper for an account that posts more than 20 × 0.05 = 1 time a day. Popular accounts post 5 times and ordinary ones 0.2.
- **Memory:** fifty recent references of 20 bytes for all 8,020 large accounts take about 8 MB on each server. For all 50 million accounts they would take 50 GB, so an ordinary account's lookup goes to the shared store and costs 1.
- **Numbers, in units of one list change (one stored list read = 1):** prepare everything: 11.6 + 1 = **12.6 billion**. Fetch the 20 famous accounts: 9.6 + 1 + (1 billion × 8 × 0.05 = 0.4) = **11.0**. Fetch the 8,000 popular ones too: 1.6 + 1 + (1 billion × 40 × 0.05 = 2.0) = **4.6**. Most of the saving comes from the popular accounts and little from the famous ones. Fetch everything: 160 real lookups per open plus 2.0 = **162**. If a cached lookup cost as much as a list change, 4.6 would be 42.6 and only lateness would remain as a reason. State that 0.05 is an assumption to measure, since the result rests on it.
- **Two savings not counted:** many followers never open the feed before the post is old, and people who stay away for weeks need no list.
- **Evidence:** Twitter merged its highest-followed users at read time and reported saving "10s of percents of computational resources" (2013 write-up). It also skipped lists for people who had not logged in for 30 days, and rebuilt them on return.
- **New cost:** two code paths, a threshold to tune, accounts that cross it, and reads that are no longer one lookup.
- **Figure 2 (signature)** here.

### 4. "The list is a disposable copy"
- **Point:** store only references, treat posts and follow links as the truth, and be able to rebuild any list.
- **Steps:** a list entry is a post id, an author id and a few flags (Twitter: 800 entries at most, id, author id and 4 bytes of flags). An edited post then changes in one place. If the in-memory store loses a list, build it once by the read method. So the slow method is never removed; it becomes the recovery path. Following somebody new: merge their recent posts in, or let the list catch up.
- **Follow links need nothing special.** The two questions are "whom do I follow" and "who follows this account", each one step and answered by one index in an ordinary (sharded) table (`indexes`, `choosing-database`).

### 5. "Deletes and blocks must win"
- **Point:** hiding a post is checked at read time against the truth. Cleaning the lists is optional tidying.
- **Steps:** suppose a delete is another fan-out: remove the id from 20 million lists. It is as slow as the post, and it races: a delayed "add" may arrive after the "remove" and bring the post back (`concurrency`, order). With references, an open must fetch the posts anyway, and a deleted one is not found. For blocks, one extra check of the page's authors against the reader's block list. The page may come out short, so fetch a few more than needed. Privacy settings follow the same rule.
- **Section 3's memory must not undo this.** If every server kept whole posts of famous accounts, a deleted post would still be found there, and those are the posts most people see. So server memory holds references only. Bodies and their "deleted" mark come from one shared store which the delete itself updates; the delay that remains is that one update, and it is why the invariant says one second.
- **Principle:** late is acceptable for additions and unacceptable for removals, so they take different paths (choosing staleness for each use, from `caching`).
- **Figure 3** here. **Check prompt 2.**

### 6. "Choosing the order, and leaving some out"
- **Point:** ranking is a separate step over a few hundred candidates, and a feed may drop updates on purpose.
- **Ranking:** gather (lists plus fetched accounts), filter, score, take a page. A box here. Its design consequence: the final order cannot be prepared long ahead, since it depends on the moment, while the candidate list can. A second page must continue from the same ranked result, or items repeat and vanish (cursor, `api-design`).
- **Dropping:** the write side has its own hot spot: a person who follows hundreds of thousands of accounts has a list that is always being written and trimmed, slowing everyone on that shard. Bluesky keeps each write with probability min(limit / follows, 1). With the example limit of 2,000, an account following 8,000 loses 75% of writes. Nobody can read that feed in full. The reported 99th-percentile time of a full fan-out fell by over 96%, and jobs for large accounts went from 5-10 minutes to under 10 s.
- **Ask first:** who would notice? It is allowed by the requirements of section 1, and would not be for the next lesson's messages.
- **Figure 4** here.

### 7. "Prepare for most, fetch a few, check every removal"
- **Final design:** outbox and queue on posting (`event-logs`), prepared lists for accounts below a threshold, references in server memory for those above, read-time check, ranking. The second queue stays, with less to do: it protects small posts whenever the threshold is wrong, for example when a quiet account becomes famous overnight.
- **Rejected:** all on write, all on read, copies of posts in lists or in server memory.
- **Still fails:** the in-memory store is lost at peak and every open turns to the slow method at once (`retry-storms`, emptied cache), so admit rebuilds slowly.
- **What would change the answer:** a service with a few thousand users should query on read with an index. If people opened the feed once a week, preparing would be waste. If all feeds were strongly personal and ranked from everything, reading would win.
- **Five questions:** *Where does work wait?* behind the largest fan-out. *Which copy is the truth?* posts and follows, never the list. *Do we need it yet?* not below the point where 200 indexed lookups are fast enough. Skip the others.

## Figures
Forms: line chart, matrix with a cost curve, stepped comparison, annotated example.

1. **The school post waits behind the photo.** *Form: line chart over time.* Cumulative deliveries for the famous post and arrival time of the ordinary one, 0 to 30 s, capacity 1 million changes/s, with a line at the 5 s requirement. Toggle: one shared queue / large jobs in a separate queue with 80% of capacity. *Computed:* shared, the ordinary post completes at 20 s; separate, at once, and the photo finishes at 25 s. *Illustrative.* Notice: the second queue rescues the school post and the photo still misses the line. This is a plain chart and not the shared queue simulator.
2. **SIGNATURE. By column or by row.** *Form: a matrix of who follows whom, above a cost curve that shares its horizontal axis.*
   - **Matrix:** 200 readers as rows, 60 accounts as columns, ordered left to right on a log scale from 10 to 50 million followers. A filled cell means "this reader follows this account". Columns become solid towards the right. The share filled is schematic, since true proportions would leave most columns empty; say so on the figure. Seeded.
   - **Threshold:** one vertical handle through both views. Columns left of it are "prepared on write", right of it "fetched on read", in two series colours used through the lesson.
   - **Two buttons:** "someone posts" (choose a column): left of the handle the whole column lights, one list change per filled cell; right of it only the column's head lights. "Someone opens the feed" (choose a row): the row's one stored list lights, plus each filled cell right of the handle.
   - **Curve beneath:** total work a day at full scale for every possible threshold, with the lowest point marked and the parts at the handle labelled (list changes, list reads, fetches). Clip the left end and label it "fetch everything: 162 billion". Shade thresholds above 4 million followers: "too late for 5 s".
   - **Distribution:** continuous within each group and scaled so that the group's accounts and follow links equal the table: ordinary from 10 to 100,000 followers (mean 160), popular from 100,000 to 1 million (mean 200,000), famous from 10 to 50 million (mean 20 million). Posting rates as in the table.
   - **Computed:** section 3's formulas. An account above 100,000 followers costs the cached price to fetch, any other costs 1.
   - **Controls:** threshold (main); under "more settings": opens per person per day (1-50, start 20), posts per day of the popular and famous accounts (0.2-20, start 5), cost of a cached lookup relative to a list change (0.01-1, start 0.05).
   - **Starting state:** handle at the far right (all on write), 12.6 billion. **Readouts:** total, accounts fetched, longest single delivery in seconds at 800,000 changes/s.
   - **Values to reproduce:** threshold 1 to 10 million: 11.0. At 100,000: 4.6, the lowest point. With the lookup cost at 0.25 the popular accounts cost the same either way; at 1 the lowest point moves to the far right.
   - **Notice:** moving 20 accounts meets the deadline and barely lowers the bill; moving 8,000 more cuts it by more than half. The best threshold depends on the lookup cost.
   - *Illustrative; computed in the browser.* At 390 px show 30 columns and 80 rows.
3. **The post that comes back.** *Form: two-column stepper.* A segmented control selects one of three stories, each with the same events in both columns. (a) *Late worker:* post, adding begins, author deletes, late "add" worker resumes, reader opens. Left: delete removes the id from lists. Right: check at read. (b) *Reader blocks author*, with the same two methods. (c) *Famous post in server memory:* server loads the recent posts, author deletes, reader opens. Left: memory holds whole posts and shows it. Right: memory holds references, the shared store marks it deleted, and nothing is shown. *Illustrative; states computed from the event order.* Notice: on the left the deleted post is visible in the last step, though every part did its job.
4. **One feed, taken apart.** *Form: annotated example.* Ten invented entries as the reader sees them, each tagged with where it came from (prepared list or fetched account), its age and its rank; two struck-out candidates below with reasons (deleted, blocked). Toggle "order by time / ranked". *Illustrative.* Notice: the ranked top item is hours old, so exact arrival order was never needed.

No shared figure is used here.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `fan-out-on-write` | Fan-out on write | Doing the delivery work when an item is published: it is added to every recipient's stored list. |
| `fan-out-on-read` | Fan-out on read | Assembling the result when somebody looks, by asking every source for its latest items. |
| `prepared-feed` | Prepared feed | A stored list of references to posts for one reader, which can be thrown away and rebuilt. |
| `lossy-fan-out` | Dropped updates | Skipping some deliveries on purpose where nobody is likely to notice. |
| `ranking-step` | Ranking | Scoring a few hundred candidate items for one reader at one moment and keeping the best. |

`latency-throughput` owns `fan-out` in the sense of one request causing many calls. At first use here say "delivering one post to many lists" and note in a clause that this is the same shape on the write side.

## Terms and ideas assumed
Index (`indexes`); shared in-memory store, hit rate, staleness chosen per use (`caching`); hot key, skew, split and merge (`hot-spots`); queue, worker (`queues`); outbox, rebuildable copy (`event-logs`); cursor (`api-design`); choosing a store by its questions (`choosing-database`); slow tail (`latency-throughput`); review order (`reviewing-agent-designs`).

## Misconceptions
- "Estimate with the average follower count." The product of two skewed quantities is dominated by a few accounts.
- "Famous accounts are fetched on read because that is fewer operations." It is more operations, each far cheaper. For the largest accounts the reason is the deadline, and not the count.
- "To delete a post, remove it from every feed." Check on read; removal is tidying.

## Check prompts
1. *10 million posts a day, 200 followers on average. Is 2 billion list changes a day a safe estimate?* No. It assumes that posting is unrelated to being followed. If the most-followed accounts post most, the real figure is far higher, here 11.6 billion.
2. *A block takes effect. Must the blocked author's posts be removed from the reader's list at once?* No. They must not be shown, which a check at reading guarantees at once. The entries may stay until trimmed.

## Self-test questions
1. What decides whether preparing feeds saves work at all? *How often people read compared with how often the accounts they follow post. Preparing pays when reads are more frequent.*
2. Why does fetching a large account at read time depend on caching? *Its recent references are the same for all readers, so each server can keep them in memory. Without that, one lookup per open costs more than one write per post.*
3. Why keep the slow, on-read method after building prepared lists? *It rebuilds lost lists, serves people returning after a long absence, and makes the lists disposable.*
4. Why can deleting by a second fan-out bring a post back? *A delayed "add" may run after the "remove". Nothing orders them unless you make it so.*
5. Why store references and not whole posts? *One edit or delete then acts in one place, and lists stay small.*
6. A feed drops 75% of updates for some accounts. When is that acceptable? *When the requirements allow missing items and the person could not read them all. It would be wrong for messages addressed to them.*

## Contested or unknown
- Companies have chosen differently. Twitter (2013) mostly prepared; Facebook's 2013 post argued for assembling on read. Both descriptions are old and current systems have surely changed.
- No published threshold for "famous" was verified. Treat 100,000 as this lesson's assumption, and the relative cost of 0.05 as well.
- Bluesky's percentages are its engineer's own report of one change.

## Optional depth
1. **Why the follower count cancels.** With F followers, preparing costs posts × F and fetching costs opens × relative cost × F. State it as an inequality and say what brings the follower count back: the deadline for one post, and the memory that only a small number of accounts can share.

## Hand-off
A feed may be seconds late, slightly out of order and missing an item, and nobody is harmed. Take the same delivery problem and remove all three permissions: "Not at the station" must arrive, once, before "Come to the café". Next: `design-chat`.

## Sources
Verified on 2026-12-31 through a summarizing reader unless noted.
- When Imperfect Systems are Good, Actually: Bluesky's Lossy Timelines. Jaz, 2025. https://jazco.dev/2025/02/19/imperfection/ . Dropped writes, formula, fan-out times. (Check the exact title when writing.)
- The Architecture Twitter Uses to Deal with 150M Active Users. Todd Hoff, High Scalability, 2013. https://highscalability.com/the-architecture-twitter-uses-to-deal-with-150m-active-users/ . A write-up of the talk below; the source for every Twitter number here.
- Timelines at Scale. Raffi Krikorian, 2013 (video). https://www.infoq.com/presentations/Twitter-Timeline-Scalability/ . The page has no transcript, so **no number could be verified from it**. Cite as the original talk only.
- TAO: The power of the graph. Mark Marchukov, Facebook, 2013. https://engineering.fb.com/2013/06/25/core-infra/tao-the-power-of-the-graph/ . Read-heavy, assembled on demand. The page does not mention privacy checks; do not cite it for them.
