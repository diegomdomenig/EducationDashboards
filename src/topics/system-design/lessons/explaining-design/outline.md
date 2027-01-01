# Outline: Explaining a design (`explaining-design`, 8.2)

**Central question:** How do you present a design so that others can find its flaws?

Hard ideas (two only): (1) a design document states claims, with the reasoning that would let a reader refute them; (2) every diagram answers one question and hides others. The on-sale document is most of the lesson and adds no mechanism.

Show "last checked: 31 December 2026" on the lesson.

## After this lesson the reader can explain
1. Why the problem, the goals and the non-goals come before the solution.
2. How the on-sale design follows from its invariant and one estimate, and what each part is there to prevent.
3. What a system diagram hides, and which drawing answers which question.
4. What a rejected alternative and an open question give a reviewer.
5. How a system design interview reorders and shortens the same reasoning.

## Opening
Open on a drawing. It shows the finished on-sale design as seven boxes and arrows, correct in every detail. Two engineers look at it. One asks whether a buyer can lose a seat while paying, and the other asks why orders are not split across machines. The drawing answers neither, and shows no sign that anyone thought about them. 8.1 ended with a decision nobody could reconstruct. The cure is a document that lets a stranger check the reasoning, including the parts its author got wrong.

## Shared sheet for 8.2, 8.3 and 8.4 (use these numbers and names unchanged)

**Corrections from the written lessons (these override the numbers below and elsewhere in this outline; 8.3 and 8.4 should use them).** They follow `overload` as written.
- Everyone let in at once: about 33,000 requests/s and about 1,700 busy cores (500,000 / 300 s × 1 core-second), on top of 575. That is about 2,240 against 896, and about 3,450 cores would be needed at 65% busy. The older 28,000, 1,390, 1,965 and 3,020 were an average over six minutes.
- The 50 charges/s are the payment provider's agreed limit, never tried at that rate. The open question is whether the provider really manages it.
- The last seat is paid for about 12 minutes after sales open: the first visits take 5 minutes, then 400 s of payments. At 100/s the door has let in 40,000 after 400 s, and it stays open until holds and payments cover every seat.
- Names as printed in the lesson: promises P1 and P2, target C3. Also in the document: a uniqueness rule in the database beneath the hold, and "the seat is sold only if the hold is still this buyer's; if not, the buyer loses the seat and is not charged".
- Figure 2 was replaced: `overload` already lets the reader widen the door. The new one shows how wrong each guess may be before its conclusion changes.

All Balcony numbers are **illustrative**. They agree with `overload` sections 2 and 4 (load, admission) and `workflows` sections 3 and 5 (order of steps, hold). If those outlines change, change this sheet.

| Quantity | Value | Basis |
|---|---|---|
| People arriving | 500,000 within a minute, about 8,300/s | curriculum |
| Seats | 20,000, £60 each. One per buyer to keep the sums simple; Balcony's real limit is four | `overload`, `workflows` |
| Work per visit | 20 requests × 50 ms = 1 second of one core | curriculum |
| Time per visit | 5 minutes | curriculum |
| Servers planned for | 56 with 16 cores: 896 cores, 575 busy at the daily peak. 84 run in three buildings (1,344 cores), and the on-sale is planned on the 56 that remain if one building is lost | `overload`, `redundancy` |
| Checkout | completes at most 50 purchases/s | `overload` (assumed) |
| Share of admitted people who buy | half | `overload` (assumed) |
| Admission rate | 100 people/s, which follows from the two rows above | `overload` |
| Hold on a seat | 10 minutes, extended once by 2 minutes when the buyer pays | `workflows` |
| Order of steps | hold; reserve £60 on the card; mark the seat sold only if the hold is still this buyer's; take the money; notify | `workflows` |
| Row writes per order | about 5 (60 row writes/s at 200,000 orders a day and a fivefold peak) | derived from the curriculum. Counting every state change could give 10 |

**Computed consequences**
- Everyone let in at once: about 28,000 requests/s, or 1,390 busy cores, on top of 575. That is 1,965 against 896, and about 3,020 would be needed at 65% busy.
- Admitting 100/s adds 2,000 requests/s, or 100 busy cores: 675 of 896, 75%. That is above the usual 65% and accepted for a few minutes. It is the worst case, with one building lost; with all 84 servers it is 50%.
- People inside at once: 100/s × 300 s = 30,000 (requests in progress = rate × time, from 1.2).
- 20,000 seats at 50 purchases/s last 400 s, a little under seven minutes. 40,000 people are admitted and about 460,000 are told "sold out" from the waiting page. (Simplification from `overload`: the time each buyer needs inside is ignored.)
- 50 orders/s × 5 = about 250 row writes/s, against the usual peak of about 60. At 10 writes per order it would be 500, and one leader is enough either way.
- Activity stream: 30,000 people × one record every two seconds = 15,000 records/s more. Letting everyone in would give 250,000/s.
- 480,000 of 500,000 people, 96%, leave without a ticket whatever the design.

**The two promises**
- P1. A seat is sold at most once.
- P2. No buyer's money is kept, or left reserved, without a ticket.

A third promise, P3, is written in `verifying-designs`: no ticket stays unpaid without someone being told. The document in this lesson does not contain it, and the lesson does not mention it.

**The third claim:** C3. The rest of Balcony stays usable during the on-sale, with 99% of admitted requests answered within 1 second (assumed target).

## Sequence

### 1. A drawing of the answer hides the question
- **Point:** readers find flaws by comparing a design with what it was meant to do, so that has to come first.
- **Reasoning:** return to the two questions from the opening. Each becomes answerable once the document states a promise ("a seat is sold at most once") and an estimate (250 row writes a second). Ubl describes the document used at Google as context, goals and non-goals, the design, alternatives considered and cross-cutting concerns, with the emphasis on trade-offs. https://www.industrialempathy.com/posts/design-docs-at-google/
- **Non-goal, precisely:** something that could reasonably have been a goal and was left out on purpose. "It should not crash" is not one. "Buyers are not served in order of arrival" is.

### 2. The on-sale document (the main part of the lesson)
Present as the document itself, in the order the curriculum fixes. Each claim links to the lesson that supports it. Numbers that nobody has measured are marked as assumptions. The linking prose between blocks explains why the block is there.

1. **Problem and requirements.** One very famous artist, 20,000 seats, 500,000 people in the first minute. Goals: P1, P2, C3, and an honest answer to everyone within minutes. Non-goals: serving people in order of arrival; admitting everyone; a live seat map for people who are waiting; surviving the loss of the whole region during the on-sale.
2. **Estimate.** The numbers above, each doing one job. 1,965 busy cores against 896 shows that a door is needed. 50 purchases a second, with half of those admitted buying, sets the door at 100 people a second. 250 row writes a second rules a part out, and would still rule it out if the estimate were wrong by a factor of two.
3. **The simplest version.** Balcony as it already is: pick a seat, hold it, pay, receive the ticket.
4. **What breaks.** (a) The servers, before any seat is contested: queues grow and nobody finishes (3.1, 6.3). (b) Two buyers want one seat (2.5). No number of shards relieves one contested row (4.6). (c) A charge whose reply is lost (5.2). (d) A purchase that stops halfway, or a hold that ends while the payment is in progress (5.5).
5. **Final design.** Seven parts, each with the failure it prevents:
   - A waiting page served from the CDN. It needs no Balcony server for each view.
   - A draw. Everyone present when sales open gets a random place, and later arrivals follow. Arriving 200 ms earlier earns nothing.
   - Admission at 100 people a second, reduced automatically when delay rises. The site publishes one number, "now admitting up to place N", and the browser compares it with its own place only to decide when to ask for entry. Balcony checks the signature and the number at the door, so a changed page gains nothing. Half a million people checking one cached number is a job for the CDN. Signed places are issued at the edge, one per account, so opening more tabs brings no more places. A person with many accounts remains an open question.
   - A hold of 10 minutes, extended once by 2 minutes when the buyer pays. It is taken in one conditional update: set the holder only if the seat is free. The orders database also has a uniqueness constraint on event and seat for valid tickets, so P1 does not depend on any program being correct.
   - Payment calls that carry a key for the purchase intent, reused on every attempt.
   - A recorded purchase workflow. The money is reserved first, the seat is marked sold only if the hold is still this buyer's, and the money is taken after that. If the hold has ended, the reservation is cancelled and the buyer pays nothing.
   - Checkout requests are served before browsing. Activity records are dropped first.
   The confirmation email is a job in the jobs table, saved once the money is taken.
6. **What was rejected.** Sharding orders (250 row writes/s fit one leader, and a contested seat stays contested). Buying servers for everyone (about 3,020 cores for a few minutes, to give 96% of the people the same bad news sooner). First come, first served (rewards fast connections and bots, and cannot be judged fairly across networks). Selling from the cache (3.4). Charging first and assigning seats later is a real alternative: it removes the race and the choice of seat; rejected because these seats are chosen by position and price.
7. **Risks and open questions.** Is half of those admitted buying a good guess? If fewer do, the sale lasts longer and nothing breaks. If more do, buyers queue at checkout. Will the payment provider accept 50 payments a second from Balcony? Ask them; nobody knows yet. How many places in the draw belong to bots (7.5)? What does the page say if the provider is down?
- **Figure 1 (signature)** carries the document. **Figure 2** sits by the final design. Mention in the text that holds which end unpaid return after ten minutes, so there is a small second sale to the next people in the draw.

### 3. Follow one request, then one failure
- **Point:** walking one purchase through the parts finds gaps that a list of parts does not.
- **Reasoning:** the successful path shows that each step has an owner. Then one failure, the case of 5.5 with a longer delay. The buyer pays 9 minutes 50 seconds into the hold, which extends it to minute 12. The first calls time out. After 5 seconds the page says "pending" (6.1), and the workflow keeps asking with the same key. The provider's answer arrives only at 12:40. The seat was released at 12:00, and at 12:05 somebody else held it. The final step finds that the hold is no longer this buyer's, so the reservation of money is cancelled. The answer to the first engineer in the opening is therefore yes: a buyer can lose the seat while paying, and is not charged. That is a decision about people, so the document has to state it. No drawing of boxes shows it.
- **Figure 3.** Check prompt 1 before it.

### 4. One drawing for each question
- **Point:** a diagram is an answer to one question. Say which.
- **Reasoning:** the same system at three levels: who uses it and which outside companies it relies on; the programs and stores and what flows between them; the steps of one purchase in time. The first shows that a payment provider can stop sales. The second shows that the activity stream does not touch orders. Only the third shows the late payment. None shows load, or what is stale. Simon Brown's C4 model has four levels of zoom and says the first two are enough for most teams. https://c4model.com/diagrams
- **Figure 4.**

### 5. Say no in writing, and keep it short
- **Point:** rejected options and open questions are where a reviewer can help most, and a decision needs its reason to survive.
- **Reasoning:** a rejected option with a reason can be challenged; an unmentioned one looks like an oversight. Open questions tell the reader where the author is least sure. Then the decision record: Nygard (2011) proposed a page or two per decision with title, context, decision, status and consequences, and keeping a reversed record marked as superseded. Without it, a newcomer can only accept a decision blindly or reverse it blindly. https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions
- **Example record, printed in full (illustrative):** "Orders are not sharded. Context: the on-sale adds about 250 row writes a second for a few minutes. Decision: one leader. Consequence: a contested seat waits on one row, and admission limits how many wait. Reopen if steady writes approach the leader's measured limit."
- **When no document is needed:** when there is no real choice to explain, or when undoing it takes an afternoon (8.1). Ubl warns about documents that only describe an implementation. He gives 10 to 20 pages as typical for a larger project and 1 to 3 for a small one.

### 6. The same reasoning said aloud
- **Point:** a system design interview is the same reasoning, reordered and cut down to about 45 minutes.
- **Reasoning:** clarify what is wanted, estimate, sketch, go deep on one or two parts, then stress the design. Two things change. Much of the document is never said unless someone asks for it, such as most of the rejected options. And risks come up beside the part they concern instead of at the end. Explain it once, using the switch in figure 1.
- **One publisher's timing:** requirements about 5 minutes, main entities 2, interface 5, optional data flow 5, high-level design 10 to 15, deep dives 10. That guide places estimation inside the requirements and calls it often unnecessary, unless a number will influence the design. This course gives estimating its own stage because it decides so much here. Say that the five stages are the course's simplification. https://www.hellointerview.com/learn/system-design/in-a-hurry/delivery

- **Honesty:** most published claims about how these interviews run or are judged come from companies that sell preparation. Practice differs between employers.
- Then the small table of prompts. No drills and no advice on phrasing.

| Common prompt | Main ideas, and where |
|---|---|
| Ticket booking | One contested row, holds, admission: 2.5, 5.5, 6.3 |
| Payment system | Unknown outcomes and a single effect: 5.2, 5.5 |
| Rate limiter | Where the count lives: 6.3 |
| Short links | Reads far above writes, ids without a counter: 3.4, 4.5 |
| Notifications | Accepted against done, duplicates: 5.1, 5.2 |
| News feed | Work on write or on read: 9.2 |
| Chat | Open connections, order in a conversation: 9.3 |
| File storage | Names and bytes, offline edits: 9.1 |
| Video streaming | Large files near users, slow processing: 3.5, 5.1 |
| Matching riders and drivers | Search by place, fast-changing data: 2.2, 4.2 |
| Counting clicks | Late events, hot counters: 4.6, 5.4 |
| Distributed key-value store | Placement, copies, overlap: 4.1, 4.4, 4.6 |
| Assistant over documents | Work in tokens, answer quality: 9.4 |

## Figures
1. **SIGNATURE: the on-sale, as a document and as a conversation.** *Form: a typeset document the reader can explore, full width.*
   - Left, the document as a real page: seven headed blocks with the text of section 2 in short form. Each claim is underlined in the color of the kind of support it has: requirement, estimate, mechanism, assumption or open question. Picking a claim opens a margin note with the reason in one sentence and a link to its lesson. Numbers in the estimate block show their calculation when picked.
   - Main control: a switch between "document" and "45-minute conversation". Switching moves the blocks (animated, once) into five stages on a time ruler: clarify (0 to 5), estimate (5 to 10), sketch (10 to 20), deepen (20 to 35), stress (35 to 45). Blocks that would not be said unprompted collapse to one line, marked with the question that would bring them out: "Why not split orders?" opens the sharding rejection, "What if the provider answers late?" opens the late payment. Picking the question opens the block. The minutes are this course's simplification and are labelled so.
   - Second control: "show what nobody has checked", which dims everything with support and leaves the four open questions and the assumptions: 5 minutes per visit, 20 requests of 50 ms, checkout at 50 purchases a second, half of those admitted buying, 99% of requests within 1 second.
   - Initial state: document, with the P1 claim already picked and its note open.
   - Notice: much of the document stays unsaid until someone asks, and the design still rests on five numbers that nobody has measured. Phone: the margin note opens beneath its claim.
   - *Illustrative design; numbers computed from the shared sheet.*
2. **A wider door sells nothing sooner.** *Form: time chart, computed.* x: minutes since sales open, 0 to 15. Main view: seats sold, rising to 20,000. Below it, a filled band for buyers who are inside and waiting for checkout. Control: admission rate, with four presets: 50, 100 (default), 200 and 321 a second. Readouts: minute at which seats run out, longest line at checkout, people let in, busy cores against the 896 left if a building is lost.
   - *Computed from the sheet:* half of those admitted want a seat; hold and payment together are completed at 50 a second; admission stops when the last seat is sold; everyone stays 300 s.
   - *Expected:* 50/s: sold out at 800 s, no line, 625 cores. 100/s: 400 s, no line, 675 cores. 200/s: still 400 s, 20,000 buyers in line at the end who get nothing, 80,000 let in, 775 cores (86%). 321/s: still 400 s, 44,200 in line, about 128,000 let in, all 896 cores.
   - *Stated simplification:* a buyer in the checkout line does not yet hold a seat, and unpaid holds do not return.
   - *Notice:* above 100 a second the sale ends at the same moment, and more people are let in for nothing. Checkout sets the door; the servers only have to survive it. `overload` compares policies; this figure explains one number in the document.
3. **An answer that comes too late.** *Form: stepped time lanes* for the buyer, Balcony, the orders database and the provider. Steps: hold at 0:00, pay at 9:50 (hold extended to 12:00), seat released at 12:00, another buyer holds it at 12:05, provider answers "reserved" at 12:40, final step refused, reservation cancelled. Beside the lanes stands the document, and at each step the sentence that settles it is marked. Initial state: 12:40, with the sentence "a buyer whose payment is not confirmed when the hold ends loses the seat and is not charged" marked. A switch, "document without that sentence", leaves a blank at that step and shows the two outcomes a programmer or agent might choose instead (sell twice; take the money and refund later). *Illustrative.* `workflows` uses the message stepper to find the right mechanism; here the point is which sentence of the document decides the case.
4. **One system, three drawings.** *Form: a zoom through three nested diagrams.* Levels: people and outside companies; programs and stores; one purchase in time. Beside each, the same six questions, marked as answered or not: Who depends on an outside company? Where are orders kept? What fails if the activity store fails? What happens if the provider answers late? How much load is there? What may be stale? Initial state: middle level. *Illustrative.* Notice: two questions are answered by none of the drawings and belong in the text.

Four figures are enough. The document is large, and the example decision record is printed in the text.

No shared component is used here.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `design-document` | Design document | A short text that states a problem, its goals, the chosen design and the rejected ones, so that others can check the reasoning before it is built. |
| `decision-record` | Decision record | A page or less that keeps one decision with its context, consequences and status. |

`non-goal` and `invariant` belong to `requirements`, `seat-hold` to the Section 5 lesson that first needs it, `waiting room` to `overload`.

## Terms and ideas assumed
Invariant, non-goal, assumption (`requirements`); rate × time (`latency-throughput`); headroom (`queueing`); CDN (`cdn`); conditional update, uniqueness constraint (`concurrency`); contested row (`hot-spots`); jobs table (`queues`); idempotency key, unknown outcome (`idempotency`); hold, workflow, compensation (`workflows`); admission, priorities, waiting room (`overload`); signed token (`stateless-servers`, `login-permissions`); bots (`security`); reversibility, reopening condition (`comparing-options`).

## Misconceptions
- "A design document describes what will be built." It explains why this and not something else. A description alone cannot be checked.
- "A complete diagram explains the system." A diagram leaves out load, time and staleness unless drawn to show them.
- "Admitting to open questions weakens the case." It shows reviewers where to look.

## Check prompts
1. *The extended hold ends at minute 12 and the provider has not answered. May the seat be released?* Yes, because the money was only reserved, and the last step checks the hold again before selling. The late buyer loses the seat and pays nothing.
2. *The estimate says orders need 250 row writes a second. Which proposed part does this remove?* Sharding of orders.

## Self-test questions
1. Why put the invariant ahead of the design? *It gives readers the standard against which every part can be judged.*
2. What makes something a non-goal instead of a missing feature? *It could reasonably have been a goal, and the author says it was left out on purpose.*
3. Why does the design draw places at random? *Arrival order over the internet mostly measures connection speed and automation, and everyone arrives within the same minute anyway.*
4. The database already has a uniqueness constraint on the seat. What is the hold for? *The constraint prevents a double sale. The hold lets a buyer pay without the seat being taken meanwhile.*
5. Which question about the on-sale can only a drawing over time answer? *What happens when a reply arrives after a deadline.*
6. Why keep a decision record after the decision is reversed? *It shows what was believed and why it stopped being true, which prevents repeating it.*
7. When would you not write a design document? *When there is no real alternative, or when the choice is cheap to undo.*

## Contested or unknown
- How much documents improve outcomes has no good measurement here. The argument rests on practice at a few companies.
- How interviews are judged is mostly described by firms that sell preparation.
- Whether a random draw is fairer than arrival order is a matter of values. The design states its choice.

## Optional depth
1. **The estimate line by line**, from 500,000 arrivals to 1,965 busy cores and 250 row writes. Include what a wrong guess does: at 10 row writes per order the total is 500 a second and the conclusion stands.

## Hand-off
The document says that no seat is sold twice, that no money is kept without a ticket, and that the site stays usable. These are sentences. The system that will be built from them does not exist yet, and when it does, it may differ from the document in a way nobody notices. How would anyone know? Next: `verifying-designs`.

## Sources
- Design Docs at Google. Malte Ubl, 2020. https://www.industrialempathy.com/posts/design-docs-at-google/ . Structure, non-goals, alternatives, length, when not to write one.
- Documenting Architecture Decisions. Michael Nygard, 2011. https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions . Decision records.
- Diagrams, the C4 model. Simon Brown. https://c4model.com/diagrams . Four levels, two enough for most teams.
- Delivery framework. Hello Interview. https://www.hellointerview.com/learn/system-design/in-a-hurry/delivery . One publisher's stages and timing; the company sells preparation.
- Maintain an architecture decision record. Microsoft, updated April 2026. https://learn.microsoft.com/en-us/azure/well-architected/architect-role/architecture-decision-record . Optional second source: record only decisions that affect structure or are hard to reverse, and do not edit accepted records.

The claim about estimation in interviews comes from the Hello Interview page above, read on 31 December 2026 through a summarizing reader. Check its wording before quoting.
