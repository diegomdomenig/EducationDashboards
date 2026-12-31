# Outline: Transactions: all of it or none of it (`transactions`, 2.4)

**Central question:** How do you make a half-finished purchase impossible?

**Last checked:** 2026-12-31

**The argument in one line:** the log already makes one commit record decide whether a change happened, so several changes can share that record; this protects a rule only if the application puts the right steps inside, keeps the group short and leaves out what the database cannot undo.

Hard ideas (two only): (1) grouping steps under one commit removes every halfway state; (2) the boundary of the transaction is a design decision, because it holds others up and stops at the edge of the database.

## After this lesson the reader can explain
1. Why five safe writes can still leave a purchase broken.
2. How one commit record makes several changes happen together.
3. Which part of keeping an invariant is the database's job and which is the application's.
4. Why an open transaction holds other people up, and how its length limits orders per second.
5. Why a card charge or an email cannot be part of a database transaction, and what each placement of the charge risks.

## Opening
On Monday the server restarts in the middle of Ana's purchase. Her order is saved, with tickets for 14C and 14D. Seat 14C is marked sold. Seat 14D is still on sale, because the program stopped before its last step. On Tuesday, with nobody else on the site, another buyer sees 14D free and buys it, correctly. Two valid tickets now exist for one seat, and no two purchases ever overlapped. Every row was saved as promised and survived the restart.

Pick-up: `storage-engines` made each change safe and ended on a purchase that needs five.

State once: this lesson assumes one buyer at a time, except in one figure where others only wait.

## Sequence

### 1. Five safe writes, four ways to stop halfway
- **Point:** each step can be safe on disk and the whole still be wrong.
- **Reasoning:** list the steps: create the order; add ticket 14C; add ticket 14D; mark 14C sold; mark 14D sold. Stopping after steps 1, 2, 3 or 4 leaves four different wrong states. The opening is the fourth. Reordering does not help: mark the seats first, and a stop leaves seats sold to nobody. Cleaning up afterwards needs a program that knows every possible half state and cannot itself stop halfway. Causes are ordinary: a crash, a new release restarting the server, an error in step 4, a lost connection.
- **Figure 1**, upper row. Check prompt 1.

### 2. One record decides for all of them
- **Point:** a transaction is a group of changes with a single moment at which they all count.
- **Reasoning:** `storage-engines` ended each change with its own commit record. Nothing requires one record per change: the same record can cover five as easily as one. The program says begin, makes its changes, then says commit. All five go into the log as they happen, marked with the number of this transaction, and one commit record follows them. A crash before it: the purchase never happened. A crash after it: replay completes it. The program can also give up on purpose (rollback), for instance when step 4 finds a problem.
- **What if an unfinished change had already reached the table?** Pages are written whenever convenient, so 14C may be marked sold on disk at the moment of the crash, with no commit record. PostgreSQL never overwrites the old row: it writes a new version beside it, carrying the number of the transaction that made it. A version whose transaction has no commit record is ignored by every reader. Rollback works the same way. Some other databases change the row in place, keep the old value and put it back.
- **What others see:** the changes stay invisible to others until commit and then appear together. PostgreSQL's tutorial: "a single, all-or-nothing operation" (https://www.postgresql.org/docs/current/tutorial-transactions.html).
- **Default that surprises:** without an explicit begin, each statement is its own transaction (same page). The five steps in the opening were five transactions.
- **Name ACID in one sentence:** the usual four-letter label for these guarantees (atomic, consistent, isolated, durable); this lesson is about the first, 2.3 was the last, and the next lesson is about the third. No tour.
- **Figure 1 (signature)**, both rows.

### 3. The database keeps the group together. You decide what the rule is
- **Point:** a transaction guarantees all or nothing. It does not know whether "all" is right.
- **Reasoning:** Balcony's rule: every seat marked sold has exactly one unrefunded ticket, every unrefunded ticket has its seat marked sold, and every ticket belongs to an order. The rule may be false inside the transaction and must be true at its end. If the program forgets to mark 14D sold, the database commits the mistake faithfully. If it never says begin, the default of section 2 makes every step its own group, and nothing in the program's output shows it. Constraints (2.1) catch the rules that can be expressed there; the rest depends on the application putting every step that keeps the rule inside one transaction. So the method is: state the invariant, list the writes that together preserve it, draw the boundary around those and nothing else.
- **Figure 2.**

### 4. An open transaction makes others wait
- **Point:** a transaction holds the rows it has changed until it ends, so its length is a cost paid by other people.
- **Reasoning:** once Ana's transaction has changed a row, a second one wanting to change it must wait: it cannot know whether the first will commit. PostgreSQL holds these row locks to the end of the transaction, blocks only others who want to change the row, and advises against keeping transactions open, for example while waiting for user input (https://www.postgresql.org/docs/current/explicit-locking.html). Readers are not blocked.
- **Worked case:** a standing-only show has no seats. Its row in `events` keeps `places_left`, which every order for that show changes. If the transaction takes 10 ms, that row can serve at most 100 orders a second. If it stays open during a call of 2 s to the payment provider, at most one every 2 s. With one order arriving each second (illustrative, the opening minute of a small sale), after a minute about 30 are done, 30 are waiting, and the wait keeps growing. Processors are almost idle throughout.
- A long-open transaction also stops the database clearing out old row versions (https://www.postgresql.org/docs/current/runtime-config-client.html, idle-in-transaction timeout); link forward to 2.5. Signal: age of the oldest open transaction.
- **Rule of thumb:** do slow work before begin or after commit. Nothing that waits for a network or a person belongs inside.
- **Figure 3.** Check prompt 2 before it.

### 5. The card charge cannot be rolled back
- **Point:** rollback reaches as far as the database's own log. An email sent or a card charged is outside.
- **Reasoning:** three placements. *Charge inside the transaction:* others wait, and if commit fails after the charge, the money is gone with no order. *Charge first, then the transaction:* short, with the same risk between the two. *Transaction first, then charge:* a refused card leaves seats marked sold and unpaid, and a crash leaves nobody to try. Each placement has a gap, and moving the call only chooses which harm the gap causes. One plain sentence: card payments can also be approved first and collected later, which makes the harm milder and leaves a gap (`workflows`).
- What deals with the gap is making the charge safe to ask for again (`idempotency`) and giving the in-between state a name and a deadline (`workflows`). For now Balcony keeps the call out of the transaction and has an open problem. Say so, and do not recommend an order of steps.
- **Figure 4.**

### 6. When a transaction is not the answer
- **Point:** short paragraph. A single statement is already a transaction. Independent facts need not be grouped: failing to count a page view should not undo a sale. Very large changes (a million rows) are better split, because one failure throws everything away and the locks last. Then hand-off.

## Figures
Forms: a fan of endings (1), boundary drawn by the reader (2), live waiting line (3), three timelines with a gap (4).

1. **SIGNATURE: Every way the purchase can end.** *Fan of endings.* The purchase runs along the top as a log strip (drawn as in `storage-engines`): five changes, then the commit record. Below each stopping point hangs the state it leaves after a restart, drawn as the pair of seats 14C and 14D, each with its status, its ticket and its order. Facts that agree are joined; a contradiction is a broken join with a plain label ("ticket, but still on sale"). Two rows of endings, both visible at once: "separate writes" above, "one transaction" below.
   - *Endings, separate writes, six stopping points:* after 0 steps, nothing; after 1, an order with no tickets; after 2, one ticket of two and both seats on sale; after 3, two tickets and both seats on sale; after 4, two tickets and 14D on sale; after 5, whole. *One transaction, seven stopping points:* after 0 to 5 steps, nothing; after the commit record, whole.
   - *Controls:* select an ending to enlarge it, with the log beside it and, in the lower row, the changes without a commit record faded. One toggle, "charge the card", adds the charge as a step before the commit record and a money mark to every ending after it. In the lower row the ending between charge and commit then shows no order and money gone.
   - *Readout:* number of different endings in each row, and how many are broken (separate writes 6 and 4; one transaction 2 and 0; with the charge, one broken ending returns).
   - *Computed* by applying the log rules to the state; *content illustrative.* Initial state: both rows shown, the opening's ending (after step 4, separate writes) enlarged, charge off.
   - Notice: the upper row holds four kinds of damage; the lower holds two pictures only, until the card is added.
2. **Draw the boundary.** *Interactive list with a movable bracket.* Seven steps of a checkout: check the card details, create order, add tickets, mark seats, charge the card, send email, count the sale for a report. The reader drags the start and end of the transaction. Beside it: which invariant is protected, what is held up and for how long, what cannot be undone. *Rules evaluated in the browser; durations illustrative.* Initial state: the bracket around all seven. Notice: the smallest bracket that protects the rule covers three steps.
3. **Everyone waits for one row.** *Animated line of buyers.* The `places_left` row in the centre, one holder at a time, new buyers joining a visible line. Control: length of the payment call inside the transaction (0 to 10 s, start at 2). Toggle: move the call outside. Readouts: orders completed, people waiting, longest wait. *Computed:* one arrival per second, 10 ms of database work, first come first served. At 2 s: about 30 done and 30 waiting after a minute. Outside: nobody waits, and a line states what is lost ("a card may be refused after the place was taken"). This is a small figure of its own and not the shared queue simulator, which first appears in `queueing`; do not discuss how busy anything is. Notice: the wait comes from holding the row, since the work takes 10 ms.
4. **Where can the charge go?** *Three short timelines on one scale.* The three placements, each with its gap highlighted; selecting a gap states what the buyer and Balcony are left with. *Reasoned, no data.* No placement is marked as best, since the order of steps is decided in `workflows`. Notice: the gap moves and never closes.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `transaction` | Transaction | A group of reads and writes that the database completes entirely or treats as never having happened. |
| `rollback` | Rollback | Abandoning a transaction so that none of its changes count. |
| `atomic` | Atomic | Happening completely or not at all, with no halfway state visible to anyone. |
| `acid` | ACID | The usual label for four database guarantees: atomic, consistent, isolated and durable transactions. |
| `lock` | Lock | A claim on a row or other item that makes others who want to change it wait until the holder's transaction ends. |

`commit` and the commit record come from `storage-engines`. The one new claim here is that the record covers the whole group.

## Terms and ideas assumed
Write-ahead log, commit, replay (`storage-engines`); constraint, shared Balcony data (`data-models`); invariant, one valid ticket per seat (`requirements`); lost reply (`request-path`).

## Misconceptions
- "A transaction keeps my data correct." It keeps a group whole. Which steps belong to the group, and what correct means, come from the application.
- "Wrapping the whole checkout is the safest choice." It holds others up and still cannot undo the charge.
- "All five writes were saved, so the purchase is fine." Each was complete by itself; nothing tied them together.
- (Do not take up "a transaction makes concurrent code safe": that belongs to 2.5.)

## Check prompts
1. *Every write is safely logged, and the server stops after the third of five. What will the restart repair?* Nothing. Each write was a complete change of its own, so the log has nothing left to finish.
2. *A transaction needs 10 ms of database work and waits 2 s for the payment provider while holding one row. How many orders per second can that row serve?* About one every two seconds, however fast the server is.

## Self-test questions
1. An unfinished purchase had already marked 14C sold in the table on disk when the power failed. Why does nobody see 14C as sold after the restart? *The new version of the row carries its transaction's number, and that transaction has no commit record, so readers ignore it.*
2. Why does putting the steps in a cleverer order not remove halfway states? *Any order has moments where some are done and others are not.*
3. The database committed, yet a seat is marked sold with no ticket. How is that possible? *The program never wrote the ticket. The database kept the group whole; the group was wrong.*
4. How do you decide where a transaction begins and ends? *State the invariant and include exactly the writes that together keep it true.*
5. Why should a program not wait for a user or another service inside a transaction? *It keeps its locks meanwhile, so everyone who needs those rows waits too.*
6. An email is sent inside a transaction that then rolls back. What is the result? *The recipient has a confirmation for something that did not happen.*
7. When is grouping harmful? *When unrelated work is included: a failure in a minor step then undoes the important one.*

## Contested or unknown
- How much of an application's rules should live in the database is a long-running disagreement. This lesson's position: rules that must never fail and can be expressed there, yes.

## Hand-off
Each purchase is now whole. Ana and Ben both open the page and see 14C free. Each purchase, run alone, is correct from first step to commit. They run at the same moment. Next: `concurrency`.

## Sources
- Transactions (tutorial). PostgreSQL 19 documentation. https://www.postgresql.org/docs/current/tutorial-transactions.html. All or nothing, visibility, implicit transactions.
- Explicit locking. PostgreSQL 19 documentation. https://www.postgresql.org/docs/current/explicit-locking.html. Locks held to the end, advice on long transactions.
- Client settings. PostgreSQL 19 documentation. https://www.postgresql.org/docs/current/runtime-config-client.html. Effects of idle open transactions.
- DDIA 2nd ed., transactions chapter: recommended, not opened.
