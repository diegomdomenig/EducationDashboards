# Outline: Getting the data back (`backups-recovery`, 6.5)

**Central question:** What decides whether lost data returns in minutes, in days or never?

Hard ideas (two only): (1) a backup is a copy from another time, beyond the reach of the same mistake; (2) recovery is a procedure whose loss and duration are known only once it has been carried out.

## After this lesson the reader can explain
1. Why three exact, current copies give no protection against a mistake.
2. How a snapshot and the log together lead back to any chosen moment.
3. The difference between how much data may be lost and how long recovery may take, and what each costs to improve.
4. What "out of reach" means, and why delayed deletion is worth more than its cost.
5. Why the only evidence for a backup is a timed restore, and how to read a company's own account of a failure.

## Opening
14:07. A clean-up script meant for a test system runs against production and deletes every row in the orders table. The table itself is still there. The leader records the deletion in its log and sends it on, and within a second the followers in the other two buildings have done as they were told. Purchases go on succeeding, into a table that is now almost empty, so no alarm rings. At 14:31 an organizer asks where this week's orders are. Replication worked, and every safeguard of 6.4 is healthy. The question is what else exists.

## Sequence

### 1. A replica copies the mistake
- **Point:** replicas protect against losing a machine. A mistake is a valid write.
- **Reasoning:** the database cannot tell an unwanted deletion from a wanted one. A lagging follower is only an accident of a few seconds. Google's chapter puts it in one line: "Replication and redundancy are not recoverability." https://sre.google/sre-book/data-integrity/ . The same chapter reports a study of 19 recoveries at Google: the losses users saw came mostly from deletion or broken references caused by software bugs.
- What is needed is a copy that differs from the present in one respect: its time.

### 2. A copy from another time
- **Point:** a snapshot gives one past moment. A snapshot plus the log gives every moment since.
- **Reasoning:** a snapshot at 03:00 alone would lose eleven hours of orders. The write-ahead log (`storage-engines`) lists every change in order. If its pieces are saved elsewhere as they are filled, start from the snapshot, replay to 14:06:59 and stop before the deletion. The log that made one crash harmless and fed the replicas here makes the past available.
- **The two are different kinds of thing:** old snapshots can be thinned out; one missing piece of log ends the replay there.
- **Complication: life went on.** 14:06:59 has all the old orders. The live system has the 24 minutes of real purchases made since, about 3,300 at the average rate and up to 16,700 at the daily peak (11.6/s). Neither copy is complete. Returning everything to 14:06:59 throws the new ones away. The usual answer: restore beside the live system, then copy the lost rows back in. Slower, and it needs care where new rows refer to old ones.
- **The outside world does not go back.** Orders lost by a restore were still paid for. The cards stay charged, the emails stay sent, and search and reports have read events the database no longer remembers. The seats of those orders look free again and could be sold a second time. So after any restore that loses orders: keep sales stopped, compare with the payment provider's list of charges (`idempotency`) and with the event log (`event-logs`), put back or refund what is missing, and only then reopen. This is needed even after a good recovery, because the last minute of log may be gone.
- **A slow mistake is harder:** a faulty release that has written wrong prices for six hours cannot be undone by choosing a moment. Good and bad writes are mixed. Kept history (`data-models`, `event-logs`) helps more than any snapshot.
- **Figure 1** (signature) here.

### 3. How much loss, how much waiting
- **Point:** two separate numbers, both decided by the business, each bought separately.
- **Loss** (named recovery point): how far back the latest usable copy may be. Daily snapshot alone: up to a day, 200,000 orders. Log saved every minute: up to a minute, about 700 at peak.
- **Waiting** (named recovery time): how long until service returns. Arithmetic: two years of orders at about 1 GB a day is roughly 700 GB. Copying at 200 MB/s takes 58 minutes. Replaying 11 hours of log at ten times the speed at which it was written takes 67 more. About two hours, before anyone checks anything. Snapshots every six hours cut the replay to at most 36 minutes. (Rates illustrative.)
- **The same sum for the activity stream:** 270 TB at 200 MB/s is about 16 days. So decide differently: it can be lost, or restored in parts, recent first. Not every store deserves the same protection.
- **Do not forget rebuilt copies:** cache, search index and reports are rebuilt from the orders and the event log, and need time but no backup.
- 200 MB/s is a restore from cheap archive storage. `sharding` uses 1 GB/s for copying between running machines; keep the two apart in the text.
- **Figure 2.**

### 4. Out of reach of the same mistake
- **Point:** a backup that the same person, program or key can delete shares the failure.
- **Railway, April 2026** (platform's own account): a coding agent found an API token with access to the whole account on the user's machine and called the deletion of a production volume. The API deleted at once, although the dashboard gave 48 hours to undo. The deletion cascaded, so that the backups appeared unavailable. Railway recovered the data from copies stored elsewhere. Its API now waits 48 hours as well, and deletion of backups is delayed too. https://blog.railway.com/p/your-ai-wants-to-nuke-your-database
- **Principles from it:** store one copy under a different account whose credentials the production system does not hold. Let production add backups and not remove them. Delay deletion: mark as deleted, hide, and erase after a period. Google's chapter gives usual periods of 15 to 60 days, and notes that most such problems are noticed within 60.
- **Costs:** storage for things nobody wants; and a conflict with requests to erase personal data, which must then have a stated period after which backups expire too.
- The permissions that would have stopped the call are `login-permissions` and `security`. One sentence.
- **Figure 3.**

### 5. Five safeguards and one lucky copy
- **Point:** a backup never restored is a guess.
- **GitLab, 31 January 2017** (https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/), short and in order: under load, the second database fell too far behind. While rebuilding it at about 23:30 UTC an engineer erased the data directory of the wrong machine, the primary, and stopped after seconds with about 300 GB gone. Then the safeguards were tried. The follower had been emptied for the rebuild. The daily backup had been failing, because the tool's version (9.2) did not match the database (9.6), and the bucket was empty. The failure emails had been rejected by the receiving mail server. Disk snapshots by the cloud provider had not been switched on for the databases. Two copies were left, both made for the test system: a routine snapshot almost 24 hours old, and one that an engineer had happened to take by hand about six hours earlier. They used the newer, because it lost less. Copying it back from disks limited to about 60 megabits/s was the main reason the outage lasted around 18 hours. Database changes made after 17:20 that day were lost: by their estimate about 5,000 projects, 5,000 comments and 700 accounts.
- **Read it for the mechanism:** each safeguard existed on paper. None was checked by using it. The 18 hours came from disk speed, which a rehearsal would have measured.
- **So:** restore regularly to a separate machine, time it, compare the result with the live data, and raise an alarm when a backup is missing, not only when one reports failure. A silent failure sends no message. "No one really wants to make backups; what people really want are restores." (Google, same chapter.)
- **Signal to watch:** age of the last backup that was restored successfully.
- **Figure 4.**

### 6. Reading a company's account of its own failure
- **Point:** most evidence in this section was written by the company that failed. (Said once in the course, here.)
- **Reasoning:** such reports are good on sequence and mechanism, because the authors had the logs. They are weaker on what was known in advance, on the harm to customers, and on causes that embarrass. GitLab's is unusually open; Railway's describes a dispute from one side. Useful questions: which facts could an outsider check? What is described as bad luck that was a choice? Which promised change can be seen later? The reader should not supply a cause that the report leaves out.
- One paragraph and a `Note`, no figure.

### 7. How much is enough?
Hand-off.

## Figures
1. **SIGNATURE. Return to 14:06:59.** *Form: large draggable timeline.*
   - *View:* one day. Snapshots as solid blocks (03:00; optional 09:00, 15:00), the log as a continuous band of small ticks, the deletion at 14:07, the discovery at 14:31. Below, a stack representing the rows of the orders table, which grows, falls to zero at 14:07, then grows again from nothing with new purchases.
   - *Controls:* drag the return point. Log archive on or off. Snapshot interval (24 h, 6 h). Way back: "replace everything" or "restore beside and merge the lost rows".
   - *Computed:* snapshot used, hours of log replayed, old orders missing, new orders discarded, charges with no order (above zero whenever orders are lost, so also with "replace everything" at 14:06:59), time to restore (700 GB at 200 MB/s, replay at 10 times real speed). Orders per hour follow a daily curve totalling 200,000, with a peak of 11.6/s at 20:00.
   - *Starting state:* return point at 14:10, that is, too late: the old orders are gone from the restored copy as well. Snapshot 03:00, log on.
   - *Notice:* one second decides between all the old orders and none; without the log the return point snaps to 03:00; and "replace everything" always leaves people who paid and have no order.
   - *Illustrative.*
2. **Two hours or sixteen days.** *Form: linear calendar of 20 days, one row per store, with the first three hours enlarged beside it.*
   - *Calendar:* time to copy back the orders (700 GB) and the activity stream (270 TB). At 200 MB/s the orders are a sliver on day one and the stream fills almost 16 days. Lengths are true and can be added.
   - *Enlargement, orders only:* copying (58 min), then replaying the log (67 min), then "checking: time it" as an open end with no number.
   - *Controls:* copying speed (60 megabits/s, 200 MB/s, 1 GB/s), hours since the last snapshot (0 to 24). The first preset is labelled "the limit on GitLab's disks in 2017", since it is the cap their report gives and not a measured speed. At that speed the orders take 26 hours, and the stream's bar runs off the edge with the label "417 days".
   - *Computed; sizes and speeds illustrative except GitLab's.* Start: 200 MB/s, 11 hours. Notice: copying speed decides for the large store, snapshot age for the small one.
3. **One disaster at a time.** *Form: a disaster picker over five protection lanes.* Protections, each with a switch: follower in another building, daily snapshot, saved log, copy under another account, delayed deletion. Disasters: dead disk, lost building, orders deleted, wrong values written for six hours, stolen key deletes everything it can. For the chosen disaster each lane shows whether that copy survives, and one large answer reads "back in minutes", "back in hours" or "never". Selecting the answer gives loss and duration, computed by rule from Figure 1's rates. Start: "orders deleted" with only the follower on, so "never". Notice: no single protection covers all five; the six-hour corruption is never fully covered.
4. **What GitLab reached for.** *Form: annotated sequence from the report.* The safeguards in the order tried, each with what it was believed to do, what was found, and what would have revealed it earlier. *Sourced.* Notice: the last column nearly always says "try a restore".

No shared component is used. The curriculum lists none for this lesson.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `backup` | Backup | A copy of data from an earlier time, kept where a mistake in the live system cannot change it. |
| `point-in-time-recovery` | Point-in-time recovery | Restoring a snapshot and replaying the saved log up to a chosen moment. |
| `rpo` | Recovery point | The most recent data you accept losing, measured as time. |
| `rto` | Recovery time | How long you accept being without the data or the service. |
| `soft-delete` | Delayed deletion (soft delete) | Marking something as deleted and erasing it only after a period in which it can be restored. |

## Terms and ideas assumed
Write-ahead log and replay (`storage-engines`); comparing with the provider's list (`idempotency`); leader, follower, lag, snapshot (`replication`); correlated failure, zone (`redundancy`); history versus overwriting (`data-models`); rebuilding copies, deletion requests (`event-logs`); acceptable loss (`requirements`).

## Misconceptions
- "A replica is a backup." It is a faithful copy of the present, mistakes included.
- "The backup job is green, so we have backups." The job shows that something ran. A restore shows that the data returns.
- "Restoring means going back." Usually it means recovering one part beside a system that has moved on.

## Check prompts
1. *The followers are one second behind. Someone notices the deletion after 24 minutes. Can a follower help?* No. It applied the deletion 23 minutes and 59 seconds earlier.
2. *There is a daily snapshot and no saved log. All orders are deleted at 14:07. What is the best possible outcome?* The state of 03:00. Eleven hours of orders are gone.

## Self-test questions
1. Why is a snapshot without the log not enough for orders? *It returns only to its own moment, so everything since is lost.*
2. Which costs more to improve, loss or waiting, and why are they separate? *It depends: saving the log often reduces loss; faster disks, smaller data and more frequent snapshots reduce waiting. One can be good while the other is bad.*
3. Why should production not hold the right to delete its own backups? *Then one mistake or stolen key destroys both.*
4. A faulty release wrote wrong prices for six hours. Why is this harder to repair than deleting every order at once? *Good and bad writes are mixed, so no single moment is right.*
5. Which of Balcony's stores need no backup? *Those that can be rebuilt: cache, search index, reports. They still need a known time to rebuild.*
6. The orders database is returned to 14:00 and an hour of orders is lost. Why not reopen sales at once? *The buyers of that hour were charged and hold tickets, while their seats look free. Compare with the provider's charges first.*
7. An alarm fires when a backup fails. What failure does it miss? *The job that never ran, and the message that never arrived. Alarm on the age of the last good restore.*

## Contested or unknown
- How often organizations test restores is known mostly from surveys by companies that sell backup products. Give no figure.
- How deletion rights for personal data apply to backups differs between regulators. Mention as a constraint, without advice.
- Railway does not publish how long its recovery took.

## Optional depth
1. **Restoring at a very large scale.** Google Music, March 2012: a bug removed roughly 600,000 audio references of 21,000 users. The first restore ran 5,475 jobs and moved about 1.5 PB from offsite tape, about seven days from discovery to users having their tracks back. Some 161,000 references had been deleted before they were ever backed up. https://sre.google/sre-book/data-integrity/

## Hand-off
A second region, a snapshot every hour, a drill each week: more protection is always for sale, and Section 6 has priced several kinds. How much is enough, and how would anyone know whether users are getting it? Next: `reliability-targets`.

## Sources
- Postmortem of database outage of January 31. GitLab, 10 February 2017. URL above. Read in part from the page text. The post gives both "about 18 hours" down and "over 18 hours" to restore, and ends the window of lost changes at 23:30 in one place and 00:00 in another, so the lesson gives only its start.
- Data Integrity: What You Read Is What You Wrote. Google SRE book. URL above. Quotes, periods, Google Music.
- Your AI wants to nuke your database. Mahmoud Abdelwahab, Railway, 29 April 2026. URL above.
- Table sizes, disk speed and replay speed are illustrative; the restore times are arithmetic from them.
