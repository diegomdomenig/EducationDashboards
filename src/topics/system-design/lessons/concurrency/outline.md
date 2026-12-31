# Outline: Two buyers, one seat (`concurrency`, 2.5)

**Central question:** If each purchase is correct alone, why can both together be wrong?

**Last checked:** 2026-12-31

**The argument in one line:** a decision rests on something read earlier, another purchase can change it before the decision is written, and the default settings allow this, so the decision must be made at the write, behind a lock or by a constraint, or the database must be asked to refuse outcomes that no one-at-a-time order could produce.

Hard ideas (two only): (1) acting on a stale check, in its two forms, lost update and write skew; (2) isolation levels as lists of permitted surprises.

## After this lesson the reader can explain
1. How two correct purchases can sell 14C twice, even inside transactions.
2. Why tests with one buyer never show it.
3. Three ways to make 14C safe (lock, conditional update, uniqueness constraint) and what each does to the loser.
4. Why write skew escapes the protections that stop a lost update.
5. What an isolation level promises, why its name is not enough, and what "serializable" costs.
6. Why no isolation level protects a decision based on a page that was loaded two minutes ago.

## Opening
The code came from an agent asked to "sell a seat": *check that the seat is free, then insert the order and tickets, then mark the seat sold and commit*, all in one transaction. It is short, readable and passes every test. On Friday two people stand at seat 14C, each with a valid ticket and a confirmation. This time nothing stopped halfway: the log shows two complete, committed purchases. Which line is wrong?

Pick-up: 2.4 ended with Ana and Ben both seeing 14C free.

Answer to reach by the end of section 1: no line is wrong alone. The fault lies between two lines.

## Sequence

### 1. The check was true when it was made
- **Point:** between reading "free" and writing "sold", the fact can change.
- **Reasoning:** Ana's purchase reads 14C: free. Ben's reads 14C: free, since hers has not committed and unfinished changes are invisible (2.4: the very property that protects others from half-finished work hides the danger here). Both insert a ticket. Both mark the seat sold; the second write covers the first. Two tickets, one seat.
- **How likely, how hidden:** each purchase has three steps (check; insert the order and ticket; mark sold and commit), and others see nothing of it until the third. There are 20 ways to interleave two purchases, keeping each buyer's order. In 18, both checks come before the other's third step, and the seat is sold twice. The 2 safe ones are those in which one buyer finishes before the other starts, which are the only ones a one-buyer test can produce (computed; 3 steps each, C(6,3) = 20). This counts orders and not probabilities: in real traffic the window is a few milliseconds, so failures are rare, and they appear on the busiest night.
- **Transaction does not help:** wrapping each in a transaction with default settings changes neither check. State the misconception and drop it.
- **Name it:** a race, here of the kind called lost update: two transactions read the same thing, both write it, and one write is made without knowledge of the other.
- **Figure 1 (signature)** with the original code. Check prompt 1 before it.

### 2. Decide at the moment of writing
- **Point:** close the gap between check and act. Three ways, with different treatment of the loser.
- **Lock first:** read the row and claim it in the same step (`select … for update`). Ben waits, then sees "sold". Correct for any amount of logic between check and write. Cost: waiting, for as long as Ana's transaction lasts (2.4).
- **Conditional update:** put the check inside the write, and do it first: *mark 14C sold where it is still free*, look at how many rows changed, and only then insert the order and ticket. In PostgreSQL's default level the second updater waits for the first, then tests the condition again on the new version of the row (https://www.postgresql.org/docs/current/transaction-iso.html). Ben's update changes zero rows. That is not an error, so the program must look at the count and stop; forgetting this is the common mistake.
- **Uniqueness constraint:** let the database refuse the second ticket. This closes the gap left open in 2.1: a rule of one ticket per event and seat *among tickets not refunded*, which PostgreSQL can express as a unique index over part of a table (https://www.postgresql.org/docs/current/indexes-partial.html). A second insert waits for the first to finish and then fails (https://www.postgresql.org/docs/current/index-unique-checks.html). It holds for every program, including the next one an agent writes.
- **Choosing among them:** Balcony uses the conditional update for a friendly "just sold" answer and the constraint as the guarantee underneath. A lock fits when the decision needs several steps, or when conflicts are so frequent that letting the loser do its work and then throw it away would be wasteful. Where conflicts are rare, going ahead and finding out at the write costs less. (These are called pessimistic and optimistic; one clause.)
- **Figure 1** with fixes applied.

### 3. When buyers wait for each other
- **Point:** one paragraph and the stepper. Locks bring deadlock.
- **Reasoning:** Ana takes 14C then 14D. Ben takes 14D then 14C. Each holds what the other needs. The database notices the circle and aborts one, and which one should not be relied on (https://www.postgresql.org/docs/current/explicit-locking.html). Prevention: always claim rows in the same order. Handling: be ready to run the aborted transaction again from its start.
- **Figure 2 (message stepper).**

### 4. Two rows, one broken rule
- **Point:** some races never touch the same row, so nothing above notices them.
- **Reasoning:** Balcony allows at most 4 tickets per buyer per event. Ben opens two tabs and buys 3 in each, different seats. Each transaction counts his tickets: 0. Each concludes 0 + 3 ≤ 4 and inserts three *new* rows. Six tickets. No row was written twice, no seat was sold twice, no uniqueness rule was broken. The decision read a set and the write changed that set for someone else. This is write skew. (Berenson et al., 1995, describe it with two bank balances whose sum must stay non-negative, https://arxiv.org/abs/cs/0701157.) One clause: when the rows are new, as here, some sources call it a phantom.
- **Contrast in one sentence:** lost update: same row, so locking or a conditional write on that row works. Write skew: a rule over several rows, so there is no obvious row to lock.
- **Fixes:** give the rule a row. Lock Ben's `buyers` row first, and count his tickets in a separate statement after the lock is obtained, so that the count sees what the other tab committed. All his purchases then line up. Or ask the database for the strictest level (section 6).
- Check prompt 2.

### 5. Each reader works from a picture of the data
- **Point:** one paragraph on row versions, which the levels in the next section are built from. Most databases let readers see the last committed version of a row while a writer prepares the next (2.4 showed the new version being written beside the old), so "reading never blocks writing and writing never blocks reading" (https://www.postgresql.org/docs/current/mvcc-intro.html).
- **Consequences:** the versions a reader sees form a picture of the data at one moment, and the picture may already be old. That is how both buyers could see "free". Old versions pile up and must be cleared by background work (https://www.postgresql.org/docs/current/routine-vacuuming.html), and one transaction left open for hours prevents that. The question that separates the levels is how often a transaction takes a new picture.

### 6. Isolation levels are menus of permitted surprises
- **Point:** databases offer several strengths of protection, and the default is usually not the strongest.
- **Reasoning:** define two levels from section 5. *Read committed*, PostgreSQL's default, takes a fresh picture for each statement. You never see half a purchase, and neither of our two races is stopped. *Repeatable read* keeps one picture for the whole transaction. In PostgreSQL it also aborts a transaction that tries to change a row somebody else has changed since the picture was taken. That stops the lost update. It does not stop write skew, because Ben's new tickets collide with nothing. The reference point above both is *serializable*: whatever happens in parallel, the result equals some order in which the transactions ran one after another. Weaker levels permit some results that no such order could give, in exchange for less waiting and fewer aborts.
- **Names mislead:** the level called repeatable read in MySQL (its default) did not stop the lost update in the Hermitage tests. Oracle's "serializable" permitted write skew in some cases (https://github.com/ept/hermitage). SQL Server's default, also read committed, permits both races. So ask which surprises are possible, not what the level is called.
- **Cost of serializable:** in PostgreSQL readers still do not wait, but a transaction may be aborted with an error at any point, and the application must run it again. A purchase that also sent an email inside would then send it twice (2.4's rule again).
- **What no level can do:** a level protects one transaction. The seat map showed Ana 14C as free two minutes ago, in an earlier request, and that transaction is long over. If the purchase trusts what the page said, or a value kept in the program's memory, even serializable sees nothing wrong. The check has to be repeated at the write. This is why conditional updates and constraints are the everyday tools, and stronger levels the exception.
- **How real:** Warszawski and Bailis (2017) examined 12 self-hosted shop applications, deployed on over 2 million websites, and found 22 vulnerabilities to overlapping requests. Seventeen remained even at the strongest level the databases offer, because the check and the write were not in one transaction, or in none. The other five came from weak default levels, four of them lost updates (http://www.bailis.org/papers/acidrain-sigmod2017.pdf). At most one sentence: the authors cite an attack of this type that shut down a Bitcoin exchange.
- **When to use what:** default level plus a constraint or conditional update for rules about one row. Serializable, with retries, when rules span rows and writes conflict seldom. A hot row (`places_left`) is unpleasant at any level. Signals to watch: transactions aborted and retried, and time spent waiting for locks.
- **Figure 3.**

### 7. What Section 2 has built
- **Point:** recap with the Balcony map and hand-off. Name in one line that "the check was true when it was made" will come back wherever two things happen in an unplanned order. Do not list later lessons.
- **Figure 4 (Balcony map).**

## Figures
Forms: draggable score of steps (1), message stepper (2), matrix of playable cells (3), map (4).

1. **SIGNATURE: Find the order that sells 14C twice.** *Draggable two-voice score.* Time runs down. Left column Ana's steps, right column Ben's, three large tiles each. Between them a single tall band, the seat, changes color over time (free, sold to Ana, sold to Ben), and a thin line runs from each check to the moment it is acted on, so a stale check is visible as a line crossing a color change. At the foot, the tickets issued for 14C.
   - *Tiles by code version:* agent's proposal: check; insert order and ticket; mark sold and commit. Lock: check and claim the seat; insert order and ticket; mark sold and commit. Conditional update: mark sold where still free, stop if no row changed; insert order and ticket; commit. Uniqueness constraint: as the proposal, but the insert is refused if an unrefunded ticket for the seat exists.
   - *Controls:* drag any tile (each buyer's order is preserved; keyboard: select tile, move up or down); presets "one after the other" and "overlap"; code version: agent's proposal, lock, conditional update, uniqueness constraint.
   - *Computed by a small executor:* read committed rules; uncommitted writes invisible to the other; a second claim, update or conflicting insert waits until the first purchase commits (tiles that wait slide down and show the waiting span); the conditional update tests again after the wait; the constraint makes the second insert fail and roll back.
   - *Readouts:* tickets issued for 14C, what each buyer is told, and "one-buyer tests: pass" as a fixed line. A small grid of 20 marks, one for each possible order of the six tiles, fills as orders are tried, or all at once with "try every order": 18 red, 2 good for the proposal; 0 red for each fix. The current arrangement is outlined in the grid.
   - Initial state: overlapping, agent's proposal, two tickets. *Mechanism computed, content illustrative.*
   - Notice: only orders without overlap are safe, until the check and the write become one step.
2. **A circle of waiting.** *Uses the shared MESSAGE STEPPER.* Specification:
   - *Lanes (3):* Ana's purchase, database, Ben's purchase. The database lane shows two small state boxes, "14C: held by …" and "14D: held by …".
   - *Starting state:* both transactions begun, both seats free and unheld, nothing sent.
   - *Messages in default order:* Ana "claim 14C" → "yours"; Ben "claim 14D" → "yours"; Ana "claim 14D" → no reply, waiting; Ben "claim 14C" → no reply, waiting; database finds the circle → Ben "aborted, start again" and releases 14D; Ana's waiting claim → "yours"; Ana "commit" → "done". Ben then repeats and is told both are sold.
   - *Controls:* step forward, step back, reset. *Delay* on Ben's first claim (none, or until after Ana's commit), which removes the deadlock. One toggle, "claim seats in the same order" (off at start), which makes Ben ask for 14C first: he waits once and then learns it is sold. Drop, duplicate and crash controls hidden here.
   - *Readouts:* who holds each seat; who is waiting for whom, drawn as arrows that close into a visible circle at the deadlock; purchases completed; purchases aborted.
   - *Values:* no times, only order. The choice of Ben as the aborted one is fixed for the figure, and the caption says real databases do not promise which.
   - *Notice:* neither purchase does anything wrong alone; a common order makes the circle impossible.
3. **What each level lets through.** *Matrix, playable cells.* Five rows (★ = default) and the two races of this lesson: lost update (14C sold twice) and write skew (six tickets under a limit of four). All five prevent reading uncommitted data; say so under the matrix.

   | | Lost update | Write skew |
   |---|---|---|
   | PostgreSQL read committed ★ | possible | possible |
   | PostgreSQL repeatable read | prevented | possible |
   | PostgreSQL serializable | prevented | prevented |
   | MySQL repeatable read ★ | possible | possible |
   | Oracle "serializable" | prevented | possible (prevented in some cases) |

   Selecting a cell plays the schedule below as a small version of Figure 1's score: a few steps ending in the wrong result, or in a wait or abort. *Cells sourced* from Hermitage (P4, G2-item and G2; Oracle prevents G2 in "some" cases); *schedules illustrative.* Notice: compare the two rows called repeatable read. Label: tested by one project, versions not stated in its summary; check your own database.
4. **Balcony map, end of Section 2.** *Uses the shared BALCONY MAP.* Specification:
   - *Parts shown:* the buyer's browser, the server (one), the database (one), and, new since the first map in `request-path`, the payment provider and the email sender outside the Balcony boundary. Server memory and disk contents stay as drawn there. The database part is open to show what Section 2 added inside it: tables with constraints, indexes, the log, transactions. No replicas, balancer or cache.
   - *Load labels:* about 6 requests/s on average, 30/s at peak, 1,000 orders a day (stage A).
   - *Starting state:* everything working, "added in Section 2" highlighted.
   - *Controls:* select a part to read three lines (what was added, what broke to justify it, what new problem it brought); "break this" on each of server, database, payment provider.
   - *Lens for this recap:* what survives. After a break, committed purchases, unfinished purchases and the page a buyer sees (a small buyer's page, not only text) are each marked as kept, gone or in doubt.
   - *Recap text:* constraints: programs wrote rows that contradicted each other; a refused write must be handled. Indexes: the order page read every ticket ever sold; every write does more work. Log: a power cut left three pages in disagreement; checkpoints and replay compete with live work. Transactions: 14D had a ticket and was still on sale; others wait. Decision at the write: 14C sold twice; losers wait or repeat.
   - *Break this:* server stops: site down, unfinished purchases vanish whole, committed ones are safe. Database stops: site down; after restart, committed data returns. Database disk destroyed: everything since the last copy elsewhere is lost. Payment provider silent: orders cannot be paid, and a charge may be in doubt (open).
   - *Readouts:* what a buyer sees; what data survives.
   - *Notice:* the promises about data now hold; one machine carries all of them.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `race-condition` | Race | A fault that appears only when two pieces of work overlap in a particular order. |
| `lost-update` | Lost update | Two transactions read the same item and both write it, so that one write is made without knowing of the other. |
| `write-skew` | Write skew | Two transactions each check a rule over several rows, then change different rows, so that together they break it. |
| `conditional-update` | Conditional update | A write that takes effect only if the row is still in the expected state, with the check and the write as one step. |
| `isolation-level` | Isolation level | A setting that says which effects of overlapping transactions the database will prevent. |
| `serializable` | Serializable | The strictest isolation: results always equal some order of running the transactions one after another. |
| `row-versions` | Row versions (MVCC) | Keeping older versions of a row so that readers can use the last committed one while a writer prepares the next. |
| `deadlock` | Deadlock | Two or more transactions each waiting for something another holds, so that none can continue. |

## Terms and ideas assumed
Transaction, rollback, lock, a new row version written beside the old one (`transactions`); commit (`storage-engines`); constraint, refunded tickets kept as history (`data-models`); a unique rule is an index (`indexes`); invariant (`requirements`).

## Misconceptions
- "It is in a transaction, so it is safe." At default settings a transaction prevents half-finished work and leaves these two races open.
- "Tests pass, so the code is correct." One-buyer tests run only orders without overlap.
- "Serializable everywhere would cure all of this." It covers what happens inside one transaction. It cannot see that a decision came from an earlier page, and the name itself means different things in different databases.

## Check prompts
1. *Both purchases run inside transactions. Ana's has marked 14C sold but not committed. What does Ben's check read?* Free. Uncommitted changes are invisible to him, which is what makes his check stale.
2. *Ben buys 3 tickets in each of two tabs, under a limit of 4. Would a uniqueness rule on seats stop him?* No. All six seats are different. The broken rule concerns a count.

## Self-test questions
1. Why does wrapping check-then-write in a transaction not prevent a double sale at the default level? *Each check sees committed data only, and the other sale has not committed yet.*
2. A conditional update changed zero rows. What does that mean, and what must the program do? *Someone else changed the row first. It must treat this as "not sold to you" and stop; no error is raised.*
3. Why does write skew escape a lock on the row being written? *The transactions write different rows. What they share is a rule about a set.*
4. How could a limit per buyer be enforced without the strictest isolation level? *Lock one row that stands for the rule, such as the buyer's own, before counting.*
5. What must an application be ready to do under serializable isolation? *Run an aborted transaction again from the beginning, with no side effects outside the database in it.*
6. A shop runs every transaction at the strongest isolation level. A customer's page, loaded five minutes ago, shows one item left. The purchase trusts that and only writes the sale. Can the shop oversell? *Yes. The check was made in an earlier transaction, or in none, so the database sees two unrelated writes. The purchase must check again as part of the write.*
7. Two databases both offer "repeatable read". What should you ask? *Which anomalies each permits, for example whether a lost update is possible.*

## Contested or unknown
- Whether applications should default to serializable is debated. It removes a class of faults and adds retries; how much it slows a system depends on the workload.
- Results in the Hermitage table come from one project's tests, begun years ago and extended since. Behaviour can change with versions and settings.

## Hand-off
Balcony now keeps its promises on one machine: whole purchases, one buyer per seat, nothing confirmed and then lost. Part of the price is waiting, for locks and for retries, and so far few people do it. Then Balcony becomes popular. Pages with no lock anywhere in them start to take a second instead of a fraction of one, no code has changed, and the server still has idle moments. Next: `queueing`.

## Sources
- Transaction isolation; Explicit locking; MVCC introduction; Routine vacuuming; Partial indexes; Index uniqueness checks. PostgreSQL 19 documentation (URLs above, and https://www.postgresql.org/docs/current/transaction-iso.html). Default level, one picture per statement or per transaction, repeated test of the condition, abort messages, deadlock advice, unique index over part of a table.
- Hermitage. Kleppmann and contributors. https://github.com/ept/hermitage. All cells of Figure 3.
- A Critique of ANSI SQL Isolation Levels. Berenson, Bernstein, Gray, Melton, O'Neil, O'Neil, SIGMOD 1995. https://arxiv.org/abs/cs/0701157. Lost update, write skew, and names that do not settle behaviour.
- ACIDRain. Warszawski and Bailis, SIGMOD 2017. http://www.bailis.org/papers/acidrain-sigmod2017.pdf. 12 applications, over 2 million websites, 22 vulnerabilities: 17 from incorrect use of transactions, which remain at the strongest level, and 5 from the default level (four lost updates and one phantom read).
- InnoDB isolation levels. MySQL 8.4 manual. https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html. Repeatable read is the default.
- The count of 20 orders, 18 unsafe, was computed for this outline and should be recomputed by the figure.
