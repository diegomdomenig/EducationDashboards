# Outline: File storage and sync (`design-file-storage`, 9.1)

**Central question:** How do you keep a person's files safe for decades and the same on every device?

Hard ideas (two only): (1) the order in which bytes and names are recorded; (2) offline edits, which create two legitimate versions. The block store beneath gets one section and is presented as consequences of 6.4 and 6.5, with coded pieces as its one new fact.

Show "Last checked: <date>" near the top.

## After this lesson the reader can explain
1. Why the list of files and the bytes are stored in two different systems, and what each one needs.
2. Why the bytes must be safe before the name points at them, and why the reverse crash is harmless.
3. Why an edit made offline is not an error, and what a system can do when two of them meet.
4. Why spreading coded pieces takes less than half the disk space of three copies, and what is paid for it.
5. Why a calculated durability figure says little about the ways data is really lost.

## Opening
8.4 asked whether the method works on a system it was not built around. Start at once on the concrete failure: a laptop shows a green tick beside `season-plan.pptx`. The owner opens it on a phone and gets an error: the file exists, has the right name, size and date, and has no contents. The upload died partway, after the service had recorded the new version. Nothing about seats or orders helps directly, but the questions from the earlier lessons do. Then state the requirements. Do not open with a list of what will be learned.

## The running case (all illustrative; use unchanged)
- 10 million people, 50 GB each: **500 PB** of files. Average file 2 MB, so 25,000 files a person and **250 billion** files.
- 20 saved changes a person a day: 200 million a day, about **2,300/s** on average, 11,600/s at a fivefold peak.
- One entry in the list of files at 200 bytes: 250 billion entries are about **50 TB**.
- The file followed throughout: `season-plan.pptx`, 18 MB, cut into five blocks (4, 4, 4, 4 and 2 MB), on one person's laptop and phone.
- Do not give the service a brand name. This is not Balcony.

## Sequence

### 1. "Two kinds of data with opposite needs"
- **Point:** the bytes are enormous and never change once written; the list of files is small by comparison, changes constantly and must be exact. One store cannot suit both.
- **Requirements:** any file up to many GB; same contents on every device within seconds when online; works offline; share a folder. **Invariants:** (a) every version the service lists can be read back in full, for as long as it is listed; (b) no edit disappears from the current files without its author seeing it. May be late: other devices. Non-goals: editing one document together at the same moment, searching inside files.
- **Reasoning:** from the estimate. 500 PB fits no database, and nobody queries inside it. 50 TB of entries at 11,600 changes/s passes the splitting test of `sharding`. The key is the owner or the shared folder, because everything that must change together lies inside one of them. Large bytes go to object storage, as `stateless-servers` did with uploads.
- **Real evidence:** Dropbox (2014) kept a metaserver (users, namespaces, journal) apart from a blockserver, "a key-value store of hash to encrypted contents". A namespace is a person's root or a shared folder. https://dropbox.tech/infrastructure/streaming-file-synchronization
- **The draft from an agent (constructed, labelled), given here in five lines:** 1) device sends name, size and block list to the server; 2) server records the new version and notifies the other devices; 3) device uploads the blocks to object storage in the background, "so that saving feels instant"; 4) a lock service holds a lock on each file while it is open, "to prevent conflicts"; 5) three copies of every block. Leave the reader to judge against (a) and (b) for one sentence, then go on.
- **Figure 1** here, showing the draft only.

### 2. "Cut the file into blocks and name each by its contents"
- **Point:** if a block's name is computed from its bytes, the same bytes always have the same name, and most transfer and repair questions become set comparisons.
- **Steps:** cut into 4 MB pieces. Name each by a hash (one clause: a short fingerprint; two different blocks with the same SHA-256 are not expected to occur in practice). A version is then a list of names. Consequences, each following from the previous one: an edited block gets a new name, so old versions stay intact and blocks are never overwritten, only added; the device asks which names are missing and sends only those; an interrupted upload resumes by asking again; sending a block twice has no further effect (`idempotency`, met here for free); the reader can recompute the name and detect damage.
- **Numbers:** change some bytes in place inside block 3 of `season-plan.pptx`: one block of 4 MB moves instead of 18 MB. Insert bytes near the start: every later boundary shifts and all five blocks change. Cutting at places chosen from the content fixes that and complicates everything else; one sentence. Many formats, being compressed, rewrite most of the file on each save anyway; one sentence.
- **Source:** 4 MB, SHA-256: Dropbox 2014, above.
- **One sentence each:** identical blocks are stored once (deduplication); if a service tells one person that a block already exists because *someone else* stored it, that answer reveals that somebody has the file, so checks are limited to what the person may already read.
- **Figure 2** here.

### 3. "Bytes first, then the name"
- **Point:** record the version only when its blocks are confirmed stored. This repairs the draft's flaw.
- **Steps:** follow the draft: the version is recorded, the laptop lid closes during step 3, and the phone is told about a file that nobody can read. If the laptop's disk then dies, invariant (a) is broken for ever. Two systems cannot share a transaction (`event-logs`), so one of them is written first and a crash can always fall in between. So choose which half-finished state you prefer. Name without bytes: a broken promise the user sees. Bytes without a name: wasted space nobody sees. The rule generalizes: write the thing referred to before the reference. Recording the version is called the commit here too: one database transaction (`transactions`) inserts it, and that is the single moment at which the save becomes true.
- **The server must check the order, and not trust the device to follow it.** Dropbox: the client tries to commit the list of hashes; if blocks are missing the server answers "need blocks" with those hashes; the client uploads and commits again; only then is a row added to the journal.
- **Direct upload:** the bytes need not pass through your servers. The server checks permission once and issues a short-lived permission to write these blocks to storage (`login-permissions`). It still confirms their presence at commit.
- **Cost:** saving is not instant, and the interface must say "uploading" until the commit (honest "pending" from `queues`). Unused blocks need cleaning up, and the cleaner has its own race. Leaving recent blocks alone protects an upload in progress, but not deduplication: the device may be told "already stored" about an old, unused block at the moment the cleaner removes it. So the check reserves the blocks it reports as present, and the cleaner marks a block first, waits, and looks again before deleting.
- **Check prompt 1** before the explanation of which half-state is preferable. **Figure 3** here.

### 4. "Notify, then fetch from a position"
- **Point:** other devices learn of changes from an ordered journal, and the notification may be lost without harm.
- **Steps:** each namespace has an append-only journal: the log of `event-logs` used as a sync protocol. Two numbers must be kept apart. The **position** belongs to the folder and rises with every entry, whichever file it concerns. Each entry also carries the **file version**, which rises only when that file changes. Positions are for fetching; file versions are for detecting conflicts (section 5). A device remembers the last position it has applied. A notification says only "something changed"; the device then asks for everything after its position. A lost notice costs delay, a repeated one costs an empty answer, and a device that was off for a month uses the same path as one that was off for a second.
- **Evidence:** Dropbox: idle clients hold a request open to a notification server; the call `list` takes a cursor (a position) for each namespace and returns only newer entries.
- This section is short. It has no figure of its own and is visible in Figure 4.

### 5. "Two devices, one file, no network"
- **Point:** an offline edit is a second true version. The system must detect it and keep both; no lock can prevent it.
- **Steps:** laptop and phone both hold version 7 of `season-plan.pptx`. Both go offline and are edited. The laptop commits version 8. The phone arrives with an edit that says "based on version 7 of this file". The commit is a conditional one: accept only if the file's current version is still the one I started from (`concurrency`, seen across days). It is refused, and the refusal is the detection. Changes to other files in the folder move the position and cause no conflict. What next? *Last arrival wins*: the phone's file becomes version 9 and the laptop's work vanishes from the folder with no message, breaking (b) (`failover`'s "last write wins"). The laptop's version 8 is still in the history, since blocks are only added, and that does not rescue the policy: nobody is told to look, and history is kept for a limited time. *Keep both*: the later one becomes a separate conflicted copy, visible to everyone. *Merge*: possible when the program understands the contents, as with text; a file service sees only bytes (one sentence on merging algorithms).
- **The draft's lock service goes.** A disconnected device can neither take the lock nor learn that it is held, and a device that vanishes keeps it. It cannot provide the property it was added for. It is an extra part, and the final design has no trace of it. (A visible "being edited by" note is a courtesy and is allowed to be wrong.)
- **Evidence:** Dropbox names the second file with the editor's name, "conflicted copy" and the date, https://help.dropbox.com/organize/conflicted-copy . Its sync-engine rewrite reports that the old protocol represented a move as a delete plus an add, so a partial failure could leave a file missing; the names, and not only the contents, can conflict. https://dropbox.tech/infrastructure/rewriting-the-heart-of-our-sync-engine
- **Cost:** people find conflicted copies annoying and must resolve them by hand. That is accepted because the alternative hides work from the person who did it.
- **Figure 4 (signature)** here. **Check prompt 2.**

### 6. "Keeping a block for decades"
- **Point:** disks fail constantly at this size. Protection comes from spreading, from checking and from slow deletion, and each covers a loss the others do not.
- **Copies or coded pieces:** three copies of 500 PB take 1,500 PB, about 58,000 drives of 26 TB. Instead cut data into 10 pieces and compute 4 extra ones, so that any 10 of the 14 rebuild it: 700 PB, about 27,000 drives, survives any 4 losses. Price: rebuilding one lost piece reads 10 others where a copy reads 1, small reads can touch more disks, and writes must compute. A drive still manages only about 120 random operations a second, roughly as in 2006, while capacity keeps growing, so disk operations and not space can become the scarce thing. https://www.allthingsdistributed.com/2023/07/building-and-operating-a-pretty-big-storage-system.html
- **Natural compromise:** Dropbox's Magic Pocket replicates recent blocks and codes them later; blocks are gathered in 1 GB buckets and stored in at least two zones. https://dropbox.tech/infrastructure/inside-the-magic-pocket (It does not publish its exact code. 10+4 is this lesson's example.)
- **Silent decay:** a disk can return wrong bytes with no error. In 1.53 million disks over 41 months, more than 400,000 mismatching checksums were found; about 0.86% of cheaper (nearline) disks and 0.065% of enterprise disks developed one. Of the mismatches on nearline disks, about 8% were discovered only while rebuilding another disk, the worst moment. https://www.usenix.org/legacy/event/fast08/tech/full_papers/bairavasundaram/bairavasundaram_html/index.html . So read everything back on a schedule and repair (scrubbing). Dropbox: each disk about every one to two weeks; verification took over half of the disk and database workload. https://dropbox.tech/infrastructure/pocket-watch
- **What the arithmetic hides:** suppose each disk has a 1% chance of being lost before repair, independently. For the same ten blocks of data, the chance of losing any is about 1.0 × 10⁻⁵ with three copies and 1.9 × 10⁻⁷ with 10+4. Such models give absurdly good figures (the Dropbox post quotes 27 nines). Real threats are shared causes, bugs and deletions (`redundancy`, `backups-recovery`). Hence a deleted extent goes first to a "trash" area, is inspected and waits a day.
- **Figure 5** here.

### 7. "Bytes, then one conditional commit, then a notice"
- Final path in one paragraph: check permission, upload missing blocks, commit the version conditionally, notify, fetch from position; beneath it coded, checked blocks. **Figure 6** here.
- **Rejected:** version before bytes; the lock service; three copies for everything (kept for new and small data).
- **Still fails:** the owner deletes a folder and every device faithfully deletes it (old versions kept for a period); a stolen login; the namespace shared by thousands of people, whose journal becomes hot (`hot-spots`).
- **What would change the answer:** editing together at the same moment needs merging inside the document; a small team should buy object storage and never build section 6; with small data one ordinary database plus object storage is enough.
- **One paragraph on storage as coordinator:** object stores now accept writes that succeed only if the name is absent (`If-None-Match`) or unchanged (`If-Match`), and refuse the loser with an error (412). So some systems keep even their list of files in object storage and commit by one conditional write. It suits few, large commits, and not 11,600 small ones a second. https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.html
- **The five questions, only those that matter:** *Which copy is the truth?* the committed journal, except that an offline device holds a rival that must not be thrown away. *What if it stops halfway?* bytes without a name, by choice. *What else goes down with it?* one bug in the cleaner reaches every copy. *Do we need this yet?* sections 1 to 5 perhaps, section 6 almost never. ("Where does work wait?" is skipped.)

## Figures
Forms: annotated diagram, spatial strip, crash scrubber, two-lane simulation, disk grid, side-by-side comparison.

1. **The agent's draft.** *Form: structure diagram.* Parts: laptop, phone, server, list of files, block storage, notifier, lock service. Step numbers 1-5 on the arrows, in the draft's order. No flaw is marked and nothing hints at a repaired version. *Illustrative.* What to do: follow the numbers and ask of each one what is true if everything stops there.
2. **Which blocks move?** *Form: spatial strip.* The 18 MB file drawn to scale as five blocks, each with a short computed name; below it the same strip after an edit. Reader drags an edit position and picks "change bytes in place", "insert near here" or "append 1 MB". *Computed:* blocks changed and MB sent, against 18 MB. Real SHA-256 of small stand-in contents in the browser, first 6 hex digits shown. Initial state: in-place edit in block 3, 4 MB sent. Notice: one early insertion moves everything.
3. **Stop at any moment.** *Form: a crash scrubber over two parallel timelines.* Upper: name first. Lower: bytes first. Events: record version, block 1 … block 5, notify. One draggable vertical "laptop dies here" line crosses both. Beside each line, what the phone sees (old version / unreadable file / new version) and what is left over (unused blocks). *Computed from the event order.* Initial state: stop after block 2. Notice: the upper line has a stretch of unreadable states, the lower line has none.
4. **SIGNATURE. Two devices and one journal.** *Form: interactive three-lane simulation over time (SVG with motion).*
   - **Layout:** laptop lane at the top, phone lane at the bottom, the folder's journal as a horizontal tape in the middle, drawn exactly like the log strip of `event-logs`. Each cell shows its position above and "file, version" inside. File states are drawn as cards with five small block squares; an edited block changes colour. The laptop owns one series colour, the phone another, and unchanged blocks stay neutral, throughout the lesson.
   - **Starting state:** both devices online. The journal shows position 118 (`season-plan`, version 6), 119 (`budget`, version 3) and 120 (`season-plan`, version 7); both devices are at position 120; policy "keep both".
   - **Actions:** for each device, an online/offline toggle and an "edit season-plan" button (laptop edits block 2, phone edits block 4); a button "someone edits budget", which appends an entry for that unrelated file; reset; and "play the example": both go offline, both edit, `budget` version 4 arrives at position 121, the laptop returns and commits `season-plan` version 8 at 122, the phone returns.
   - **Policy control:** *last arrival wins* / *keep both* / *lock while editing*.
   - **Rules to compute:** each device has a position, a base version for the file and local edits. Going online: send missing blocks, then commit with the base version. If base = the file's current version, append. If not: last arrival appends anyway and replaces the file; keep both leaves the current file and appends a second file `season-plan (phone's conflicted copy)`; lock: an offline device's lock request shows "no answer", with two buttons, "refuse the edit" or "edit anyway", and the second leads to the same conflict. Positions are never compared to detect a conflict.
   - **Readouts:** each device's position, its base version against the file's current version, blocks sent, and "edits visible in the folder: n of 2".
   - **Notice:** the laptop commits without trouble although the position moved from 120 to 121, because the file did not change. The phone's conflict is found by comparing one file version. Last arrival wins hides an edit with no error, and the lock either forbids offline work or changes nothing.
   - *Illustrative; logic computed.* At 390 px the lanes stack and time runs downward.
5. **Lose some disks.** *Form: grid of disks to click.* The same ten blocks of data are stored both ways. Left: 3 copies of each. Right: 10 data + 4 coded pieces. Click disks to fail them, "fail one at random", or "repair one". *Computed:* data still readable or not, space used (3× and 1.4×), pieces read to rebuild one lost piece (1 and 10, with the pieces read lighting up), petabytes for the 500 PB case (1,500 and 700). *Illustrative.* Notice: 10+4 takes less space and survives any four losses; the price appears at repair, when ten disks light up in place of one.
6. **The same boxes in two orders.** *Form: side-by-side comparison, a small redrawing of Figure 1.* Left the draft, right the final design, with the arrows numbered: bytes 1, name 2, notice 3. The lock service is absent on the right. One line under each says what a crash after its first step leaves: "a file nobody can read" and "bytes nobody names". *Illustrative.*

No shared figure is used here.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `file-block` | Block (of a file) | A fixed-size piece of a file's contents, stored and transferred on its own. |
| `content-addressing` | Content addressing | Naming a piece of data by a hash of its bytes, so the same bytes always have the same name. |
| `deduplication` | Deduplication | Storing identical pieces once and pointing to them from every place that uses them. |
| `conflicted-copy` | Conflicted copy | A second file kept because two devices changed the same version without knowing of each other. |
| `erasure-coding` | Erasure coding | Splitting data into pieces and adding computed extra ones, so that any large enough subset rebuilds the whole. |
| `scrubbing` | Scrubbing | Regularly reading stored data back and comparing it with its checksum, to find silent damage while good copies remain. |
| `upload-permission` | Short-lived upload permission | Leave from the server to write named data directly to storage for a few minutes. |

## Terms and ideas assumed
Object storage (`stateless-servers`); transaction and commit (`transactions`); conditional update, checking a stale value (`concurrency`); position in a log (term `log-position`), snapshot (`replication`); eventual consistency (`consistency`); last write wins, conflicts (`failover`); shard key (`sharding`); two-writes problem, log with many readers (`event-logs`); idempotent (`idempotency`); correlated failure, zone (`redundancy`); delayed deletion (`backups-recovery`); checking the specific object (`login-permissions`); short-lived credential (`security`); review order (`reviewing-agent-designs`).

## Misconceptions
- "Saving is one action." It is two, in two systems, and the order decides what a crash leaves behind.
- "A lock prevents conflicts." Not with a device that is offline.
- "More redundancy arithmetic means safer files." Most of the remaining risk is outside the arithmetic.

## Check prompts
1. *A crash will sometimes fall between storing the bytes and recording the name. Which leftover would you choose?* Bytes that nothing names. They waste space and can be removed later. A name without bytes is a file the user can see and cannot open.
2. *The phone was offline for a week and comes back with an edit based on version 7 of this file. The file is now at version 9. What does the service need to know to notice the conflict?* Only the number 7. It differs from 9, so somebody else changed this file. How many other files changed in that week does not matter.

## Self-test questions
1. Why not keep the bytes in the same database as the list of files? *They are thousands of times larger, never change and are never queried, so they would make the exact, busy part slow and costly to copy and restore. The price is losing a shared transaction.*
2. How does naming blocks by content make an interrupted upload easy to resume? *The device asks which names are missing and sends those. Sending one twice changes nothing.*
3. Why must the server check that blocks exist, if every client uploads them first? *Clients crash, have bugs and may lie. The promise is the server's, so the check belongs where the promise is made.*
4. A change notification is lost. What breaks? *Nothing permanent. The device fetches everything after its last position the next time it asks.*
5. The old version is still in the history. Why is "last arrival wins" nevertheless a bad rule for files? *The laptop's work vanishes from the folder and nobody is told to look for it. By the time its author notices, the history may have been deleted.*
6. When are three copies better than 10+4? *For data that is small, new or often read. A repair reads one copy in place of ten pieces, and any of three disks can serve a read.*
7. Why read back data that nobody has asked for? *Disks can return wrong bytes silently. Damage found while good copies remain can be repaired; found during another repair, it may be permanent.*

## Contested or unknown
- Exact codes and durability at large providers are mostly unpublished. S3 cites a "statistical" model with eleven nines and pairs it with human durability reviews; do not present either as a measured loss rate.
- The disk-error study dates from 2004-2007. Rates on current drives will differ; the mechanism is the point.
- How often cutting blocks by content is worth its complexity depends on file types. No figure was found that settles it.

## Optional depth
1. **How any 10 of 14 pieces can be enough.** Ten numbers fix a polynomial of degree nine; store its values at fourteen points; any ten recover it. Three or four sentences, no field arithmetic beyond saying that it is done exactly.
2. **Sending while the other device receives.** Dropbox let a downloading client fetch blocks before the commit; about 25% faster on its test link (100 MB: 89 s to 64 s) and "up to 2x" in general. The commit still comes last.

## Hand-off
Each file here has a few readers: its owner's devices, perhaps a shared folder. The work of telling them is small. Next, one item goes to twenty million people. Should the work be done when it is published or when each person looks? Next: `design-feed`.

## Sources
Verified on 2026-12-31 through a summarizing reader unless noted.
- Streaming File Synchronization. Nipunn Koorapati, Dropbox, 2014. https://dropbox.tech/infrastructure/streaming-file-synchronization . Blocks, hashes, journal, "need blocks", cursors, long poll, timing.
- Rewriting the heart of our sync engine. Sujay Jayakar, Dropbox, 2020. https://dropbox.tech/infrastructure/rewriting-the-heart-of-our-sync-engine . Moves as delete plus add; name conflicts.
- Inside the Magic Pocket. James Cowling, Dropbox, 2016. https://dropbox.tech/infrastructure/inside-the-magic-pocket . Buckets, replicate then code, zones.
- Pocket watch: Verifying exabytes of data. James Cowling, Dropbox, 2016. https://dropbox.tech/infrastructure/pocket-watch . Scrubbing period, share of verification work, trash. Re-open for the wording around "27 nines" before quoting it.
- Building and operating a pretty big storage system called S3. Andy Warfield, 2023. https://www.allthingsdistributed.com/2023/07/building-and-operating-a-pretty-big-storage-system.html . 120 operations a second, 26 TB drives, coding against copies, durability reviews.
- An Analysis of Data Corruption in the Storage Stack. Bairavasundaram and others, FAST 2008. https://www.usenix.org/legacy/event/fast08/tech/full_papers/bairavasundaram/bairavasundaram_html/index.html . Silent damage.
- Conditional writes. Amazon S3 documentation. https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.html
- Conflicted copies. Dropbox help. https://help.dropbox.com/organize/conflicted-copy
- Side Channels in Cloud Services: Deduplication in Cloud Storage. Harnik, Pinkas and Shulman-Peleg, IEEE Security & Privacy, 2010. What deduplication reveals. **Not opened**; seen only as described by later papers. Open it or leave out the citation.
