# Outline: How a database keeps its promise after a crash (`storage-engines`, 2.3)

**Central question:** What makes "saved" true?

**Last checked:** 2026-12-31

**The argument in one line:** many scattered pages cannot change at one instant but one record at the end of a file can be made safe, so the database writes its intention there first, says "saved" once that record is on disk, and can redo everything else after a crash.

Hard ideas (two only): (1) the log comes first and the tables are caught up later, so the log decides what happened; (2) the tidying can be paid for at write time or at read time. Idea 1 gets most of the lesson.

## After this lesson the reader can explain
1. Why writing the table and index pages directly can leave the database broken after a crash.
2. In what order the log, the reply and the pages are written, and which of those orders is required.
3. What "committed" promises, and what weaker settings give up.
4. How replay rebuilds the lost pages, and why replaying twice does no harm.
5. Why one family of storage updates in place and another appends and merges, and what each pays.

## Opening
Start at the power cut. Ana's ticket for 14C is one new row, and it changes three pages: the tickets table, the index on ticket id and the index on `order_id`. The server has written the first and is about to write the second when the power goes. When it returns, the ticket exists, yet the order page, which looks through the index, shows nothing. If the server had replied before writing anything, Ana would hold a confirmation for a ticket that never existed. What has to be true before the server may say "saved"?

Pick-up: `indexes` ended on exactly these three pages.

## Sequence

### 1. Three pages cannot change at one instant
- **Point:** changing pages directly on disk has no safe order.
- **Reasoning:** the server changes pages in memory because disk is slow, and memory is lost at a power cut (from `request-path`). It must therefore copy pages to disk, one after another, and a crash can fall between any two. Table first: a row no index finds. Index first: an index entry pointing at nothing. Even one page is not safe: PostgreSQL writes 8,192-byte pages, while a disk may guarantee only 512-byte sectors, so a page can be left half old and half new (https://www.postgresql.org/docs/current/wal-reliability.html).
- And waiting for all three before replying makes every write wait for scattered disk work.
- **Figure 1**, "no log" mode.

### 2. Write the intention first, in one place
- **Point:** append a description of the whole change to a log and force it to disk. After that, the change can no longer be lost.
- **Reasoning, step by step (the core of the lesson, take time):**
  1. Change the three pages in memory.
  2. Append to the log one record for each change ("add this row to this page", "this entry to that one", "this entry to that one"), then one small *commit record* that says the change is complete.
  3. Force the log to disk and wait.
  4. Reply "saved".
  5. Write the three pages whenever convenient, seconds or minutes later.
- The one required order: log before pages. PostgreSQL states it as the central concept: data files may be written only after the log records describing the change have been flushed (https://www.postgresql.org/docs/current/wal-intro.html).
- **Why a half-written log does not bring the problem back:** each record carries a checksum. A torn one at the end is recognized and ignored, and changes with no commit record after them do not count. So either the commit record is there and everything it needs lies before it, or the ticket did not happen. The whole question has shrunk to whether one small record is present. (CRC-32C per record: wal-reliability page.)
- **Why it is also faster:** one sequential write to the end of one file replaces several scattered ones, and one flush can cover many waiting writes (wal-intro).
- **Figure 1 (signature)**, "with log" mode. Check prompt 1 before switching.

### 3. What "committed" promises
- **Point:** committed means the commit record is on storage that survives a power cut. Nothing more.
- **Reasoning:** the word "saved" hides several resting places: the program's memory, the operating system's memory, the drive's own cache, the storage itself. An ordinary write often stops at the second. A flush asks for the last. The client may be told at any of these points, and the choice is a trade of delay against loss. PostgreSQL's default waits for the flush. With asynchronous commit it replies earlier and may lose the last moments: at most three times a delay whose default is 200 ms, so about 0.6 s (https://www.postgresql.org/docs/current/wal-async-commit.html ; default: https://www.postgresql.org/docs/current/runtime-config-wal.html). The database is still consistent afterwards; recent changes are missing, and the documentation calls this data loss and not corruption.
- **Decision:** a page-view counter can take that risk. A ticket cannot. The setting can be chosen per transaction.
- **What it does not promise:** survival of a destroyed disk or machine. That needs a second copy (link `replication`, one sentence).
- **A case where the promise was wrong:** in 2018 PostgreSQL developers found that some operating systems could report a failed flush once and then report success, although the data was gone. PostgreSQL now stops and recovers from its log when a flush fails, and does not retry (https://wiki.postgresql.org/wiki/Fsync_Errors). Two or three sentences.
- **Figure 2.**

### 4. After the crash: replay
- **Point:** the log holds everything the pages missed, so recovery is reading it forward and applying it.
- **Reasoning:** on restart the database cannot tell which pages reached disk. It does not need to. It goes through the log and applies each change to any page that lacks it. Every page carries the position of the last log record applied to it (https://www.postgresql.org/docs/current/storage-page-layout.html, `pd_lsn`), so a record already applied is skipped, and replay may itself crash and start again. Changes without a commit record do not count; how the database ignores them is shown in `transactions`.
- **The torn page from section 1:** a page left half old and half new may carry the new position above old contents, and the position test would wrongly skip it. So the first time a page changes after a checkpoint (next point), PostgreSQL puts a copy of the whole page in the log, and replay starts from that good copy (wal-reliability page).
- **Bounding the work:** replaying from the beginning of time would take forever, so at intervals the database writes all changed pages out and notes the position: a checkpoint. PostgreSQL's defaults: every 5 minutes or as the log approaches 1 GB (https://www.postgresql.org/docs/current/wal-configuration.html). Frequent checkpoints mean fast recovery and more writing in normal operation, including more whole-page copies in the log. Signal to watch: how much log has been written since the last checkpoint, which is how long a restart would take.
- **The idea to keep:** the tables are a convenient view of the log up to some point. Send the log to another machine and it can build the same tables (`replication`). Keep old log and an old copy and you can return to a chosen moment (`backups-recovery`). One sentence each.
- **Figure 3.** Check prompt 2.

### 5. Pay when writing or pay when reading
- **Point:** the log made writing cheap because it only appends. Could the tables work that way as well?
- **Reasoning:** the tree from `indexes` keeps every entry in its place. Reads are cheap; each write eventually rewrites a whole page for a small change. The alternative (log-structured merge tree, LSM) collects new entries in memory in sorted order, writes them out as a sorted file that is never edited, and merges files in the background. A read may have to look in several files. It still uses a log, because the entries in memory would be lost in a crash. The original paper's motive was an index on a fast-growing history table, where a B-tree would double the I/O cost of each transaction; it recommends the design where inserts are more common than finds (https://www.cs.umb.edu/~poneil/lsmtree.pdf).
- **Where the saving comes from, two separate parts:** many small changes share each written page, and the pages are written in long runs instead of scattered places.
- **The clean-up is not free:** merging rewrites the same entry several times. Put the two families side by side. A tree that rewrites an 8,192-byte page for one 200-byte row writes about 40 bytes for each byte of data, and less when several changes share the page. RocksDB's guide works through a 500 GB example with about 33 bytes written for each byte stored (https://github.com/facebook/rocksdb/wiki/RocksDB-Tuning-Guide). So the bytes saved may be few, and the long runs remain. The 33 belongs to a style of merging that keeps few files to search. The style in Figure 4, which merges files only when four of one size exist, writes less and leaves more files to search. If merging falls behind, reads slow down and the database holds writes back. Trees have background work too: checkpoints here, and clearing old row versions in `concurrency`. All of it shares the disk with live requests, which is one reason for sudden slow moments.
- **Which fits:** more reads than writes and lookups by several columns: trees. A heavy stream of small writes: append and merge. Balcony's orders: trees, without hesitation.
- **Figure 4.** Keep this section short.

### 6. One change is safe, a purchase is several
Hand-off. The log strip in Figures 1 and 3 returns in many later lessons (`transactions`, `replication`, `event-logs`, `backups-recovery`). Draw it one way throughout: equal cells, oldest at the left, the commit record a distinct shape, the reader's position as one marker.

## Figures
Forms: stepped physical scene with a crash control (1), ladder of resting places (2), log strip with page state (3), paired counts under one stream (4).

1. **SIGNATURE: Cut the power at any step.** *Spatial, animated.* Two regions, "memory (lost when power goes)" above and "disk (kept)" below. On disk, three pages far apart, drawn as open pages with a few legible entries (ticket 9041, 14C), and in log mode a long strip at the bottom. Ana's browser sits at the side and shows what she has been told.
   - *Reader changes:* mode "no log" or "with log"; a scrubber through the steps; a large "cut the power" button available at every step, then "restart".
   - *Steps, no log:* change 3 pages in memory; write table page; write id index; write `order_id` index; reply. *With log:* change in memory; append three change records and the commit record; flush; reply; write three pages one at a time.
   - *On cut:* memory empties at once, half-done writes stop where they are. *On restart* in log mode, each change record travels from the strip to the page that lacks it, if the commit record is there.
   - *Verdict line, computed from state:* "Ana was told saved: yes/no", "Ticket present: yes/no", "Table and indexes agree: yes/no", then "promise kept" or "promise broken". A small row of marks collects the verdict for each cut point tried, so the full pattern emerges.
   - *Expected:* no log: after the first or second page, present but indexes disagree; a cut before all pages leaves nobody told, so the harm is corruption. A third toggle, "reply early", moves the reply before the writes in either mode and produces told-but-absent. With log and the default order: every cut point keeps the promise. If the cut falls after the flush and before the reply, the ticket exists and Ana was not told. Mark this neutral and say in the caption or text that a lost reply is a separate problem (`request-path`, answered in `idempotency`).
   - Initial state: no log, cut after the first page, damage visible.
   - *Mechanism computed; content illustrative.* Notice: with the log, no cut produces a false "saved".
2. **How far has it got?** *Vertical ladder.* Resting places: program memory, operating system memory, drive cache, durable storage. Move the point at which the server replies. Two threats as toggles: program crashes, power fails. Each rung shows which threats it survives. Facts *sourced* (wal-reliability); a drive cache with its own power protection is one note. Notice: an ordinary write survives a program crash and not a power cut.
3. **The log runs ahead of the pages.** *Strip chart over time.* A log strip of numbered records moves right as writes arrive. Below, twelve pages, each labelled with the last record it contains, and a checkpoint marker. A page's first change after a checkpoint puts a wider cell in the log, the copy of the whole page. Controls: checkpoint interval, crash. On crash the span to be replayed is highlighted, and pages catch up record by record, skipping those already applied. Readouts: records replayed, pages written in normal running. *Simulated.* Notice: longer intervals save page writes and lengthen recovery.
4. **The same writes in two kinds of storage.** *Two disk surfaces under one stream.* 1,024 inserts with random keys, 16 records per page, both allowed to hold 64 records in memory. Each surface is a strip of page positions, and every write leaves a mark where it landed: scattered marks for the tree, long unbroken runs for the LSM. Tree: changed pages are written every 64 inserts. LSM: 64 records are sorted into a 4-page file; every four files of one size merge into one (label the figure "merges four files of equal size"). Below each, disk page writes so far; a "look up a key" button lights the places searched. *Computed.* Expected: the tree writes about 540 pages (it varies with the random order; let the figure count), LSM 192 (64 flushed + 64 + 64 from merging). A lookup reads 1 leaf page in the tree. In the LSM it checks memory and up to 6 files, just before the last merge. The log itself is left out on both sides, and so are the filters real systems use to skip files; say so. Notice: the saving in writes is paid back in places to look.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `write-ahead-log` | Write-ahead log | An append-only file in which a database records each change, safely on disk, before it changes the tables themselves. |
| `flush` | Flush | Forcing written data out of volatile memory onto storage that survives a power cut, and waiting until that is done. |
| `commit` | Commit | The point at which a database promises that a change is permanent, normally once its commit record in the log is flushed. |
| `replay` | Replay (after a crash) | Rebuilding data by applying the changes recorded in a log, in order. |
| `checkpoint` | Checkpoint | A point in the log up to which all changes are known to be in the table and index pages, so replay can start there. |
| `lsm-tree` | Log-structured merge tree (LSM) | Storage that writes sorted files without editing them and merges them in the background. |
| `compaction` | Compaction | Background merging of sorted files, discarding outdated entries. |

`durable-storage` is owned by `request-path`.

## Terms and ideas assumed
Memory that vanishes, durable storage, lost reply (`request-path`); page, index, B-tree (`indexes`); shared Balcony data (`data-models`); disk and memory speeds (`latency-throughput`).

## Misconceptions
- "Saved means the table on disk has changed." The log has. The table may follow minutes later.
- "The log is a record for people to read, like an application log." It is the authority from which the tables can be rebuilt.
- "Writing everything twice must be slower." The second write is deferred and combined; the one the user waits for is short and sequential.

## Check prompts
1. *The log, with its commit record, is on disk, the pages are not, and the power fails. Is the ticket lost?* No. Restart applies the records to the pages.
2. *The machine crashes again during recovery. Is anything damaged?* No. Pages note the last record applied, so replay can start over.

## Self-test questions
1. Which must reach disk first, the log record or the changed page, and why? *The log record. A changed page without a record cannot be completed or explained after a crash.*
2. Why can a half-written log record be tolerated when a half-written page cannot? *A checksum shows the record is incomplete, and nothing has yet been promised. The page also held older data, now damaged, which has to be restored from a whole copy in the log.*
3. What does a database risk by replying before the flush? *Losing the most recent confirmed changes. What remains is still consistent.*
4. Why are checkpoints needed? *Without them the log could never be discarded and recovery would grow without limit.*
5. A sensor service writes a hundred times more than it reads. Which storage family suits it, and what will it have to live with? *Append and merge. Reads may search several files, and merging competes for the disk.*
6. "Committed" on one machine leaves which disaster uncovered? *Loss of the machine or its disk.*

## Contested or unknown
- Measured differences between the two families depend heavily on settings and workload, and many comparisons come from vendors. Real systems mix ideas from both.
- Whether a flush truly reaches durable storage depends on operating system and drive. The 2018 finding shows that this was misunderstood for years.

## Optional depth
1. **One flush for many writes:** if a flush takes 10 ms (illustrative) and serves one write, the limit is 100 a second; if it serves fifty waiting ones, 5,000.

## Hand-off
Any single change now survives a crash whole. Buying 14C and 14D is five changes: an order, two tickets, two seats marked sold. Each is safe alone, and the server can still stop between any two of them. Next: `transactions`.

## Sources
- Write-ahead logging, Reliability, WAL configuration, Asynchronous commit, Database page layout. PostgreSQL 19 documentation (URLs above). Order of writes, sectors and pages, checksums, whole-page copies, checkpoint defaults, window of loss, and the log position stored in each page.
- Fsync errors. PostgreSQL wiki. https://wiki.postgresql.org/wiki/Fsync_Errors. The 2018 finding and the change of behaviour.
- The Log-Structured Merge-Tree. O'Neil, Cheng, Gawlick, O'Neil, 1996 (the PDF says "to be published: Acta Informatica"; the year was not checked on the page). https://www.cs.umb.edu/~poneil/lsmtree.pdf. Abstract and introduction read: the doubled I/O cost of a B-tree on the history table, and when to use the design.
- RocksDB tuning guide and leveled compaction. https://github.com/facebook/rocksdb/wiki/RocksDB-Tuning-Guide ; https://github.com/facebook/rocksdb/wiki/Leveled-Compaction. Write amplification of about 33 in the worked example (level-style merging, 1 + 2 + 10 + 10 + 10), held-back writes.
- DDIA 2nd ed., storage and retrieval chapter: recommended, not opened.
