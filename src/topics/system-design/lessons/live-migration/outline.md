# Outline: Live migration: replacing a part while it is in use (`live-migration`, 7.3)

**Central question:** How do you move data and traffic to a new design without stopping?

Hard idea (one): a safe order of steps, in which every state between old and new is a working system.

Sources opened 2026-12-31. All Balcony material is illustrative.

## After this lesson the reader can explain
1. Why "switch everything over at once" describes no moment that exists in a running system.
2. The order expand, migrate, contract, and which data is lost when two steps are swapped.
3. Why following changes must begin before history is copied, and why the copier must respect both newer rows and deletions.
4. Which step cannot be undone, and how to move it as late as possible.
5. When a planned pause, or leaving the old part alone, is the better decision.

## Opening
Pick up from `api-design`: the contract stays fixed while what is behind it changes.

Open on the plan that sounds complete: "Copy the orders to a new database, then point the program at it." Balcony's order data is taken to be 400 GB (illustrative: about 1 GB a day for a little over a year). At 100 MB a second the copy takes 67 minutes. During those minutes people buy tickets. At 200,000 orders a day, about 140 orders arrive each minute, so when the copy is finished it is already missing more than 9,000. Closing the shop for the copy would use more than a month's allowance at 99.9% (43 minutes).

Then the reason for moving at all. The orders team already owns its tables, and inside one program it can change them when it likes (`boundaries-services`). A module line cannot divide the database underneath. If a bad job damages orders at 14:07, returning the database to 14:06 also rewinds every other team's work. A heavy query over events takes disk and processor time from ticket sales. An upgrade of the database stops everybody at once. Balcony wants purchases to have a database that can be restored, loaded and upgraded alone. The main program stays one program. It will talk to two databases.

## Sequence

### 1. No instant exists at which everything switches
- **Point:** during any change, old and new run together, so the period in between has to be designed.
- **Reasoning:** `safe-releases` established that old and new program versions run side by side during a release. Data makes it longer: hours of copying, weeks of checking. So the goal is a chain of states, each a correct system that could stay as it is for a while, with small steps between them. `workflows` treated "halfway" as a state with a name; a migration is a system left halfway on purpose for weeks.
- **The pattern:** *expand* (add the new beside the old), *migrate* (move users of the old, a few at a time), *contract* (remove the old). It is the "add beside the old" of the previous lesson applied to storage. Sato's description also names the danger: stopping before the last phase can leave things worse than before. https://martinfowler.com/bliki/ParallelChange.html
- **Small first example, two sentences:** renaming a column is already a migration. Add the new column, write both, fill in old rows, read the new one, stop writing the old one, drop it.

### 2. Decide what must move together
- **Point:** the unit of the move is a promise, not a table.
- **Reasoning:** move the orders table alone, and marking 14C sold and writing the order fall into two databases, so the double sale from `concurrency` returns. Everything inside the purchase transaction moves together: orders, seats, holds, idempotency keys, the outbox (including jobs saved in the same transaction) and the stored state of unfinished purchases (`workflows`).
- **A promise that hides in another table:** "at most four tickets per person" is kept by locking the buyer's row (`concurrency`), and that row stays behind with the accounts. (Say once: the `buyers` table of `data-models` has become `accounts`, shared by buyers, organizers and staff.) So the new database gets a small row of its own for each buyer and event, and the purchase locks that one. Finding such hidden dependencies is a large part of preparing a move.
- **The cost, stated plainly:** events, venues and accounts stay behind. "My tickets" used to be one query joining orders and events. It now asks for the orders and then for the events by id. Done one at a time, 20 orders need 20 extra lookups; asked for as a batch, one. The database also no longer refuses an order for an event that does not exist, so the program has to. After a restore of one database, the two may disagree and must be compared.
- **Preparation inside the program:** first send every read and write of these tables through the module that owns them, "seats and orders". Until that is finished there is no single place to switch.
- **Figure:** 1.

### 3. Follow changes first, copy history second
- **Point:** the order of these two steps decides whether orders are lost.
- **Reasoning, four attempts on the same afternoon:**
  1. *Copy, then start following.* Everything written during the copy is missing. If following begins 70 minutes after the snapshot, that is about 9,700 orders.
  2. *Follow, then copy, overwriting.* A ticket is refunded at 14:20 and the refund reaches the new store. At 14:30 the copier, reading a snapshot from 14:00, writes the same order as "paid". The refund is gone, and nothing reported an error.
  3. *Follow, then copy, and never replace a newer row.* Each row carries a version number that rises with every change, and the copier writes only if the new store has nothing newer. The refund survives. This is the reasoning of fencing in `failover`: storage refuses an outdated number. A deletion still slips through. An organizer had held 14C back for a guest and releases it at 14:25, which deletes the row. When the copier arrives at 15:05, the new store has no row for it, so nothing is newer, and the old hold is written back. The seat can now never be sold. (An ordinary buyer's hold would at least run out by itself.)
  4. *The same, with deletions recorded.* Following writes "deleted, version 8" as a marker instead of removing the row, and the markers stay until the copy has ended. The copier meets the marker and leaves it alone.
- **How to follow:** the program could write to both databases itself. A crash between the two writes then leaves them different, which is the two-writes problem from `event-logs`. It is safer to commit once in the old database and pass the change on from its log or outbox. The new store is then a copy that lags by moments.
- **Evidence:** Stripe's published pattern for moving hundreds of millions of subscriptions starts the same way: write new and changed objects to both places, then copy the rest, finding them in an offline snapshot to spare the live database. https://stripe.com/blog/online-migrations
- **Figure:** 2 (signature) starts here.

### 4. Compare before you trust
- **Point:** a copy is unproven until its answers have been compared with the original's under real traffic.
- **Reasoning:** answer from the old store, ask the new one as well, and report differences without showing them to anyone. Stripe used a library that did this for reads and alerted engineers at the first mismatch. Discord sent a small percentage of reads to both databases. Figma ran live reads through its new layer and compared both results and speed.
- **What sampling can miss:** faults that affect many rows show up in minutes. Rare ones do not. Rows pass through a small translation on their way to the new store, since its tables have a new shape. Suppose that translation is wrong for one order in 100,000, say a rare combination of discount and tax: about 2 orders a day, 60 in a month. Every change was delivered, so following the log is no protection. With 1% of reads compared and 5 reads per order, each bad order has a 4.9% chance of being noticed. You will probably learn that a problem exists (95% to find at least one of the 60), and have found about 3. So add a job that walks through every row. Allow for lag: a difference that disappears after a few seconds is not a fault.
- **When a gap is found:** repair the rows, then find the cause before going on. If the cause is unknown, wait. Repairing on its own hides a leak.
- **Figure:** 3.

### 5. Move the right to write, once per event
- **Point:** reads can move gradually. The authority to sell a seat must be in exactly one place at any time.
- **Reasoning:** pages that only display (order history, organizer lists) move by percentage, as in a staged release, and can go back at once. The purchase is different, because it reads the seat and writes it in one transaction. If 1% of buyers use the new store and the rest the old, there are two leaders for one seat (`failover`), and both can sell 14C. So choose a unit within which every promise holds, here one event. All sales for an event take place in one store. This assumes that each order covers one event, which is true at Balcony. The basket for several shows from `boundaries-services` would break it.
- **Figure:** 4.
- **The switch for one event:** refuse new purchases for it, let the last changes flow across, check that the new store has caught up, then allow sales there. This takes seconds, for one event. Purchases and holds in progress go with the event, under the same idempotency keys, so a buyer who repeats a request meets the same purchase in the new store. Start with a quiet event, then 1%, then more. Do not schedule it near the big on-sale.
- **Evidence:** Figma separated deciding from moving. Software first behaved as if the table were split while the data stayed put, released by percentage, and could go back "within seconds". The later physical move cost ten seconds of partial availability. https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/
- After the switch, following turns round for that event: the new store is the truth and passes changes back to the old one, so that going back still works. For some weeks, then, changes flow one way for some events and the other way for the rest. Each store passes on only the changes it decided itself, never those it received, or a change would circle between them. Stripe reversed the direction too, writing to the new store first and then archiving in the old one.
- Readers of the outbox now receive events from the new database. Keep event ids unchanged, so readers that already drop duplicates (`idempotency`) need no change.

### 6. The step that cannot be undone, and finishing
- **Point:** the point of no return is the moment the old store stops receiving changes. Deleting it later is only a consequence.
- **Reasoning:** `workflows` used the phrase for the step where undoing costs more than finishing. Applied to data, it is the step after which returning loses something unless it is first copied back. From that moment every sale exists only in the new store. One hour later, going back would lose about 8,300 orders, or require a second migration in the other direction. So stop the backward copy only after a full cycle of the slowest process that touches the data, such as a month-end payout. Then remove the old writes, the comparison code, the switches, and finally the tables, with a tested backup taken first.
- **Finishing is part of the work:** a half-finished move means two stores to run, two places to change and a comparison nobody reads. Plan the last step with a date and an owner.
- A true detail on the length of the tail: Discord's copy ran at up to 3.2 million messages a second and then stopped at 99.9999%. The last ranges were full of deletion markers, the same device as in section 3, and timed out until they were cleaned up. https://discord.com/blog/how-discord-stores-trillions-of-messages
- **Three real moves, body table, sourced:**

| | What moved | How the new was checked | How they could go back | What was hard |
|---|---|---|---|---|
| Stripe (2017) | Hundreds of millions of subscriptions | Reads compared, alert on mismatch | Old store kept up to date until the end | Changing all the places that write |
| Figma (Sept 2023, article 2024) | Its first sharded table | Live reads compared for correctness and speed | Rerouting within seconds; rollback kept even after the physical move | About nine months for the first table |
| Discord (2022, article 2023) | Trillions of messages | A small percentage of reads compared | Not stated in the article | The last 0.0001% |

### 7. Piece by piece, rewrite, pause, or leave it
- **Point:** live migration is expensive, and it is not always the right choice.
- **Reasoning:** a complete rewrite must catch up with a system that is still gaining features. Say the old one has 100 features and the rewrite team builds 10 a month. They meet after 10 months if the old system stands still, after 17 if it gains 4 a month, and after 50 if it gains 8, because only the difference closes the gap. Until then users receive nothing. Replacing one piece at a time gives results on the way and can stop at any point. Fowler makes the case for gradual replacement, and for temporary code that lets both live together, because the lower risk is worth more than the code costs. https://martinfowler.com/bliki/StranglerFigApplication.html
- **Pause instead** when the data is small or the users can wait: a 2 GB table copies in 20 seconds at the same speed, and a planned minute at night is simpler and safer than weeks of double running.
- **Leave it alone** when the old part works and sharing it hurts nobody. Balcony's shared database fails the second half, because other teams' queries, upgrades and restores keep putting ticket sales at risk. "It is old" alone is no reason to move.

## Figures

Shared components: none in this lesson. (Neighbouring figures use matrices, client screens and permission graphs, so the signature here is a moving timeline.)

1. **What has to travel together.** *Form: one database drawn as a floor plan, with a movable wall.* Tables: orders, seats, holds, idempotency keys, outbox, purchase state, buyer-and-event limit rows (new), events, venues, accounts, reports.
   - *Reader changes:* which tables lie on the new side (tap), with two buttons, "orders only" and "everything in the purchase". Starting state: orders only.
   - *Readouts:* promises broken, in words, and queries that now cross the wall. Rules: orders apart from seats breaks "a seat is sold at most once"; apart from holds, "a hold ends when its order is written"; apart from keys, "a repeated request has one effect"; apart from the outbox, "every order is announced"; apart from the purchase state, "every purchase finishes or is undone"; apart from the limit rows, "at most four tickets per person". Events, venues and accounts apart from orders breaks no promise and adds one lookup for "my tickets", the receipt and the organizer list.
   - *Schematic, rule-based.* Notice: the right wall breaks no promise and still costs three lookups. The four-ticket limit is the one that is easy to forget.

2. **Signature. One afternoon, six plans.** *Form: six thin rows of final tiles, all visible at once; selecting a row opens its full animation.* Each row shows what the program would find at the moment named, one tile per order plus one for the hold. Damaged tiles are marked and carry a label: missing, wrong, or came back.
   - *Opened row:* animated timeline with three lanes: requests from users, old store, new store, from 14:00 to 16:00. A refund changes a tile's face, a deletion leaves a marker, version numbers are visible, and the store that is currently the truth has the strong outline. Play and scrub.
   - *Fixed data (illustrative):* orders 1 to 6 and a guest hold G on 14C exist at 14:00, when the snapshot is taken. The copier writes the orders at 14:10, 14:20, 14:30, 14:40, 14:50 and 15:00, and G at 15:05. Live traffic: order 7 at 14:15; order 3 refunded at 14:20; G released at 14:25; order 8 at 14:45; order 9 at 15:20; order 1 refunded at 15:30; order 10 at 15:50.
   - *Starting state:* all six rows, with plan C open at 15:05, when G comes back.

   | Plan | Row shows | Result to compute |
   |---|---|---|
   | A. Copy, then follow from 15:10; switch at 15:15 | New store at 15:15 | Orders 7 and 8 missing; order 3 shows "paid"; G still held |
   | B. Follow from 14:00, copier overwrites; switch at 15:15 | New store at 15:15 | Order 3 shows "paid"; G came back |
   | C. Follow from 14:00, copier keeps newer rows; switch at 15:15 | New store at 15:15 | G came back; all else right |
   | D. As C, deletions kept as markers; switch too early, at 14:35 | New store at 14:35 | Orders 4, 5 and 6 cannot be found (until 14:40, 14:50 and 15:00) |
   | E. As D, switch at 15:15, old store no longer written; go back at 16:00 | Old store at 16:00 | Orders 9 and 10 missing; order 1 shows "paid" |
   | F. As E, with changes passed back to the old store | Old store at 16:00 | Nothing wrong, before or after going back |

   - A vertical line marks the point of no return where the old store stops receiving changes: at the switch in A to E (14:35 in D, 15:15 in the others), absent in F.
   - Clicking a wrong tile highlights the exact request that lost it, with a one-line reason.
   - *Computed* from the schedule by replaying it. Simplifications to state: the whole store switches at once, no lag, no failures.
   - *Notice:* plans A, B and C raise no error. Only a comparison shows the damage.

3. **A rare fault, and how much of it you find.** *Form: line chart with a found/not-found split.* Thirty days in which every change reaches the new store and one order in 100,000 is translated wrongly. *Reader changes:* share of reads compared (0.1% to 100%, log scale) and "full check every night" on or off.
   - *Model (computed):* 200,000 orders a day, 5 reads per order, detection 1 − (1 − s)^5. At s = 1%: 60 wrong orders, 2.9 expected to be found. At 100%: all 60. With the nightly check: all 60 within a day.
   - Below the chart, a short choice after the first finding, "repair the rows", "wait and find the cause", "go back", each with its consequence in one line. With "repair the rows" alone, the line goes on rising at 2 a day.
   - *Illustrative* rates. Notice: a small sample tells you that something is wrong long before it tells you how much.

4. **Move by buyer, or by event.** *Form: two small scenes side by side, played together.* Each has an old store, a new store, and Ana and Ben, who both press "buy 14C".
   - *Left, 1% of buyers moved:* Ana is in the 1%. Her request goes to the new store, Ben's to the old. Each store sees 14C free and sells it. Passing the changes across only delivers the news to both that the seat is gone twice.
   - *Right, 1% of events moved:* this event lives in the new store, so both requests go there. The first takes the seat and the second is refused. A second event, still in the old store, sells normally beside it, and its arrow of passed-on changes points the other way.
   - *Reader changes:* play, and a toggle "order of arrival". Starting state: the end, with the double sale marked on the left.
   - *Rule-based, illustrative.* Notice: both scenes move 1%. Only one keeps every decision about 14C in one place.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `live-migration` | Live migration | Moving data and traffic to a new design while the system keeps serving users. |
| `expand-contract` | Expand, migrate, contract | Adding the new form beside the old, moving users over step by step, then removing the old. |
| `backfill` | Backfill | Copying existing data into a new store while new changes already flow into it. |
| `shadow-read` | Shadow read | Asking the new system the same question as the old one, comparing the answers, and showing users only the old one. |
| `cutover` | Cutover | The step at which the new system takes over from the old as the one that decides. |
| `point-of-no-return` | Point of no return | The step after which going back would lose data or work unless it is first copied back. |

## Terms and ideas assumed
Constraint, copying a fact on purpose (`data-models`); double sale, locking the buyer's row for the four-ticket limit (`concurrency`); snapshot and log (`storage-engines`, `backups-recovery`); lag (`replication`); two leaders, fencing (`failover`); moving whole tables out (`sharding`); idempotency key (`idempotency`); two-writes problem, outbox (`event-logs`); stored state of a purchase (`workflows`); staged release, feature flag, rollback (`safe-releases`); module that owns data (`boundaries-services`); add beside the old (`api-design`).

## Misconceptions
- "The risky moment is the switch." In Figure 2, three of the plans have damaged data before the switch, and nothing reported it.
- "We can always go back, because the old database is still there." Only while it still receives every change.

## Check prompts
1. *(before Figure 2)* History is copied from 14:00 to 15:00, and passing on of new changes begins at 15:10. Which orders are missing? *Everything created or changed between 14:00 and 15:10, about 9,700 orders at Balcony's average rate.*
2. *(section 5)* Why not send 1% of buyers to the new store and raise the share, as with a normal release? *Buyers of the same show would be sold seats from two stores, and neither knows about the other's sales. Move whole events instead.*

## Self-test questions
1. Why start following changes before copying history? *Whatever changes during the copy is then caught by the following. In the other order it falls between the two.*
2. A copier writes rows from a snapshot into a store that already receives live changes. What must it check? *That it does not replace a newer version of a row, and that it does not bring back a row that has since been deleted. The second needs a record that the deletion happened.*
3. Why must seats and orders move together? *Selling a seat and writing its order rely on one transaction. In two databases nothing makes them succeed or fail together.*
4. Comparing 1% of reads has found three mismatches. What do you know? *That a fault exists and that far more rows are affected than you have seen. You need the cause and a complete check.*
5. When does going back become expensive or impossible? *When the old store stops receiving changes. Everything written afterwards exists only in the new one, and must be copied back or lost.*
6. Why is a migration stopped at 95% a bad place to rest? *Both systems must be run, changed and secured, and people have to know which one holds which data.*
7. When would you stop the system for the move? *When the copy takes seconds or minutes and users can accept a planned pause. The machinery for a live move then costs more than it saves.*

## Contested or unknown
- How often large rewrites fail is mostly known from stories. Fowler reports that the plan fails "most of the time" in his experience; no reliable rate was found.
- The published migrations are successes described by the teams that did them. Abandoned ones are rarely written up.

## Optional depth
1. **Writing both from the program, and when it is acceptable:** if the second write can be repeated safely and a complete comparison runs anyway, direct writing to both is simpler to set up than following the log. Stripe's pattern does this. The price is that differences are expected, so repair must be routine.

## Hand-off
Data and interfaces can now change under live traffic. Meanwhile the public API has let in partner venues, door staff and organizers' agents. Each has a valid login, and so far the API has asked for nothing more. What may each of them do? Next: `login-permissions`.

## Sources
- Online migrations at scale. J. Xu, Stripe, 2 Feb 2017. https://stripe.com/blog/online-migrations . Four steps, offline search for rows, compared reads, reversed write order.
- ParallelChange. D. Sato, 13 May 2014. https://martinfowler.com/bliki/ParallelChange.html . The three phases; the danger of not finishing.
- Strangler Fig. M. Fowler, version of 22 Aug 2024. https://martinfowler.com/bliki/StranglerFigApplication.html . Gradual replacement and temporary code.
- How Figma's Databases Team Lived to Tell the Scale. S. Steele, 14 Mar 2024. Link above. Logical before physical, rollback in seconds, ten seconds of partial availability, nine months.
- How Discord Stores Trillions of Messages. B. Ingram, 6 Mar 2023. Link above. Compared reads, 3.2 million messages a second, 99.9999%.
- All other numbers are arithmetic on the curriculum's stage C figures, plus the stated assumptions of 400 GB and 100 MB/s.
