# Outline: Where to cut: modules, then maybe services (`boundaries-services`, 7.1)

**Central question:** Where should a system be divided, and when should a division become a network call?

Hard ideas (two only): (1) cut where decisions are likely to change, so that one change stays in one place; (2) a network call between two parts has a price, and only a named gain pays it.

Sources opened 2026-12-31 unless marked. All Balcony material is illustrative.

## After this lesson the reader can explain
1. What it means for two parts to be coupled, and how to see it in the changes a team makes.
2. Why cutting by processing step spreads a change over several parts, why cutting by decision usually contains it, and why either can be wrong about the future.
3. What turning a module boundary into a network boundary adds: a lost transaction, more failure cases, someone to run it, and a little delay.
4. Which reasons justify a separate service, and why failure isolation counts only if one side can keep working without the other.
5. Why a module boundary is the cheaper one to get wrong.

## Opening
Pick up from `safe-releases`: each release is now safe on its own, but Balcony has eighty engineers and every change touches the same code.

Start on one change. A venue wants its own booking fee. The fee is worked out when an order is priced, again when a refund is calculated, and again in the organizer's payout report. The first belongs to the team that looks after paying, the other two to the team that looks after everything afterwards. Both must agree, edit and release. One of them forgets the refunds, and for a week Balcony returns a fee that was never charged. Nothing failed at runtime. The code was divided in a way that spread one decision over two teams.

Then the question: where should the lines go, and does any of them need to be a network?

## Sequence

### 1. Two parts are coupled when one change needs both
- **Point:** coupling can be read from the history of changes. It is not a matter of taste.
- **Reasoning:** the course has met coupling as failing together (`timeouts`, `redundancy`). Here is the general form: one part cannot change, fail or slow down without the other noticing. This lesson concentrates on change. To judge a division, take real changes and count how many parts each one touches. The booking fee touches three functions in two parts.
- **Example:** the twenty change requests of Figure 1, whose first row is the opening's fee.
- One sentence: some coupling is the product's own (a seat hold and a seat sale really are about the same seat). The aim is to put such things on the same side of the line.
- **Figure:** 1 follows this section and is used through the next.

### 2. Cut around decisions, not around steps
- **Point:** each module should hide one decision that is likely to change.
- **Reasoning:** the natural first division follows the purchase: browse, choose, pay, afterwards. It resembles the flow of the program, and it scatters each decision, because fees matter in "pay" and in "afterwards". Parnas made this argument in 1972 with a small indexing program divided in two ways. He wrote that it is almost always incorrect to begin from a flowchart, and proposed starting from "a list of difficult design decisions or design decisions which are likely to change", with each module hiding one of them. In his example, changing how the lines are stored alters every module of the first division and one module of the second. https://www.cse.sc.edu/~mgv/csce590f20/ParnasCriteria.pdf (reprint; the DOI in the curriculum is the canonical link)
- **Numbers from Figure 1:** by step, 4 modules, 1.65 modules touched per change, 8 of 20 changes stay in one module. By decision, 6 modules, 1.35 per change, 14 of 20 stay in one, and the fee change is one of them. One big module scores a perfect 1.00, and all 20 changes land in it. So the count alone is not a goal: weigh it against how many changes meet in the busiest module (12, 9 and 20).
- **The limit of the method:** those twenty changes were known when the lines were drawn, so the lines fit them. A boundary is a prediction. Balcony then adds resale, one basket for several shows, and season tickets. On these eight changes the cut by decision does worse than the cut by step: 2.50 modules per change against 2.25, none contained in one module, and all eight meet in "seats and orders". The lines were drawn on the belief that a sale is one buyer, one show and one price. When that belief changes, the lines should move, which is why section 6 asks how expensive moving is.

### 3. One owner for each piece of data
- **Point:** a module boundary is real only if other modules cannot reach round it into the tables.
- **Reasoning:** if reports read the orders table directly, the shape of that table has become a promise to reports, and hiding the decision has failed. So each table has one module that writes it, and others ask that module or keep a copy (search and reports already do, through the log from `event-logs`). Inside one program and one database, the purchase transaction can still cover orders, seats and holds, since they are in one module.
- **The rule applied to a hard case:** a refund changes money, an order and a seat. The money module works out how much is returned. It then asks the seats-and-orders module to cancel the order and free the seat, and the payment module to send the money. It never edits the order itself.
- **Figure:** 2.
- **Evidence:** Shopify kept one program and drew modules inside it. In 2019 it had been worked on by more than a thousand developers over more than a decade, and it was reorganized from kinds of code (models, controllers) into business areas such as orders, shipping and billing. https://shopify.engineering/deconstructing-monolith-designing-software-maximizes-developer-productivity . By September 2020 it had 37 components and over 2.8 million lines of Ruby. https://shopify.engineering/shopify-monolith
- **Cost, from the same company:** modules inside one program are easy to violate. In 2020 only about a third of the components had the checking tool switched on, and at first every component depended on more than half of the others. A module line needs an automatic check, or it fades.
- Name the default here: one program, clear modules, checked lines.

### 4. What changes when the line becomes a network
- **Point:** the same boundary, turned into a network call, keeps its benefits for change and adds the problems of Sections 4 to 6.
- **Reasoning, through an agent's proposal:** "Split Balcony into nine services: Events, Seats, Holds, Orders, Pricing, Payments, Notifications, Search, Activity." It sounds orderly. Follow one purchase through it. Four consequences, in this order:
  1. **The transaction is gone.** Marking 14C sold and writing the order are now in two databases. A crash between them leaves a sold seat with no order, and preventing that takes a workflow with compensation (`workflows`). The proposal turned a solved problem into an open one. This is its single flaw; name it so. It holds whatever the failure rates are.
  2. **More things must be up.** The purchase needs six of the nine at that moment. If each works 99.9% of the time and they fail independently, all six work 99.40% of the time: about 259 minutes of failed purchases in 30 days. One program at 99.9% would lose 43. The comparison is generous to the one program, which holds more code, is released more often and can be stopped by a bug in any part of it. At 99.40% it would be no better than the six. So this argument depends on numbers a team has to measure, and the first does not. (Computed. `redundancy` explained why independence is optimistic too.)
  3. **Each call needs the full treatment** of a time limit, a decision about retrying and a safe repeat, because a lost reply is now possible.
  4. **Delay, usually the smallest of the four.** Take about 1 ms per call inside one building: the 0.5 ms round trip from `latency-throughput`, plus about as much again to pack, unpack and handle it (assumed). Five calls add 5 ms to a purchase. The exception is a call inside a loop: asking Pricing once per seat for 2,000 seats adds 2 seconds. That is "one query per item" from `indexes`, now across a network.
- **Figure:** 3.

### 5. What a service has to earn
- **Point:** a split pays when it delivers one of a few named gains.
- **Reasoning:** the gains are independent release by a team that is really waiting on others, very different scaling needs, isolation of failure, and isolation of sensitive data. For isolation of failure apply the test: *can the rest carry on without it?* If Search dies, buyers can still open event links and pay. If Pricing dies, nobody buys, so moving Pricing out contains nothing.
- **Apply it to the nine.** Two parts already run apart: **Activity** has had its own collector and sharded store since Section 4 (87,000 records/s at the daily peak against 11,500 page requests/s), and **Search** its own index, fed by the log, since Section 5. Purchases work without either. The decision is to keep these two separate and to add no others. The remaining seven fold back into the modules of section 2:

| Agent's service | Where it goes | Reason |
|---|---|---|
| Events | Module "finding events" | Read with every page; no different load of its own |
| Seats, Holds, Orders | Module "seats and orders" | One transaction, one promise about 14C |
| Pricing | Module "money", with refunds and organizer reports | Needed for every purchase; changes with refunds |
| Payments | Module "payment provider" | The debatable one. The outside provider already holds the card data, so nothing sensitive is left to isolate |
| Notifications | Module "messages" | Already works later, through the jobs table |
| Search | Stays separate | Own load, own index, dispensable for a while |
| Activity | Stays separate | Own load, own store, dispensable |

- One honest sentence: a change to what visitors can search for now touches the "finding events" module and the search service. This is the price of keeping Search apart.
- This is one main program with five modules, and two separate services. It is Balcony's structure for the rest of the course.
- **Evidence from both directions:**
  - Shopify's 2020 article names two parts taken out of the main program: storefront rendering (read-only, very high traffic, scaled separately) and the vault for credit cards (sensitive data). Each matches one of the gains.
  - Segment went the other way (2018). It had split one service into over 140, one per outside destination, partly so that one slow destination could not delay the rest. The shared libraries then had to be tested and released across dozens of services, their versions drifted apart, and three full-time engineers spent most of their time keeping the system alive. After merging, one engineer could release in minutes. The company also states the price: a bug in one destination can now crash all of them. https://www.twilio.com/en-us/blog/developers/best-practices/goodbye-microservices/
- Define **distributed monolith** with Segment's symptom: services that must be released together have the costs of both designs.
- **Figure:** 4.

### 6. Wrong lines are cheap in a program and expensive between services
- **Point:** start with modules, because the first lines are guesses.
- **Reasoning:** moving a function between two modules is one reviewed change, released once and undone once. Moving it between two services means moving data, keeping an old and a new interface alive, and coordinating releases. Those are the next two lessons. So let a boundary prove itself inside the program first. Fowler argued for this order in 2015 while writing that he did not yet have enough anecdotes for a firm view. He also gives the case against: building one program in a sufficiently modular way takes a lot of discipline, "perhaps too much", and starting with services lets a team get used to working that way. https://martinfowler.com/bliki/MonolithFirst.html
- **Teams, one paragraph:** Conway (1968) argued that organizations produce designs which copy their own communication structures. His example is eight people who had to produce two compilers. Five worked on COBOL and three on ALGOL, and the compilers ran in five and three phases. So a boundary that no team owns will blur, and a team divided over two modules will blur the line between them. Draw them together. https://www.melconway.com/Home/Committees_Paper.html
- **Agents, one `<Note kind="contested">`:** clear boundaries should help a coding agent, since it can work on less of the system at once and automatic checks can hold it to the line. This is plausible and weakly evidenced. See "Contested".

## Figures

Shared components: none in this lesson.

1. **Signature. Two sets of changes, three ways to cut.** *Form: dot matrix.* Rows are change requests, columns the twelve functions, and a filled cell means the change touches the function. Columns are grouped into modules with a gap between groups. A thin tie joins the dots of one row across the modules it touches, so a contained change is a tight cluster and a spread one a long line.
   - *Reader changes:* the division (one module, by step, by decision); columns slide into their new groups. Second control: "twenty expected changes" or "eight nobody predicted". Starting state: by step, expected changes, with the booking fee row emphasized.
   - *Readouts:* modules touched per change; changes that stay in one module; changes meeting in the busiest module.
   - *Computed* from the lists below; the changes themselves are *illustrative*.
   - *Notice:* grouping by decision pulls the expected dots together. The unpredicted ones scatter again, more than under the cut it replaced.
   - Results to reproduce:

   | Division | Modules | Expected: touched per change | Stay in one | Busiest | Unpredicted: touched per change | Stay in one | Busiest |
   |---|---|---|---|---|---|---|---|
   | One module | 1 | 1.00 | 20 of 20 | 20 | 1.00 | 8 of 8 | 8 |
   | By step | 4 | 1.65 | 8 | 12 | 2.25 | 1 | 8 |
   | By decision | 6 | 1.35 | 14 | 9 | 2.50 | 0 | 8 |

   - Functions: event page, seat map, seat hold, order record, prices and fees, card charge, refund, ticket issue, emails, search, activity, organizer reports.
   - By step: browse {event page, search, activity}; choose {seat map, seat hold}; pay {order record, prices and fees, card charge}; afterwards {refund, ticket issue, emails, organizer reports}.
   - By decision: finding events {event page, search}; seats and orders {seat map, seat hold, order record, ticket issue}; money {prices and fees, refund, organizer reports}; payment provider {card charge}; messages {emails}; activity {activity}.
   - Expected changes: (1) booking fee per venue: prices, refund, reports. (2) hold lasts 8 minutes, not 10: seat map, hold. (3) wheelchair space sold with a companion seat: seat map, hold, order. (4) second payment provider: card charge, refund. (5) refund excludes the fee: prices, refund, reports. (6) search by town: search. (7) show age limit: event page, search. (8) transfer a ticket: order, ticket, emails. (9) new barcode: ticket. (10) reminder the day before: emails. (11) early-bird price: prices, event page. (12) sales tax by country: prices, refund, reports. (13) swap seats after purchase: seat map, hold, order, ticket. (14) larger activity batches: activity. (15) live demand chart: activity, reports. (16) group booking: seat map, hold, order. (17) rename "venue" to "location": event page, search. (18) monthly payout report: reports. (19) receipt shows tax: prices, emails. (20) cancelled event refunds everyone: order, refund, emails.
   - Unpredicted changes: (1) resale at a capped price: order, ticket, prices, card charge. (2) resale offers on the event page: event page, seat map, order. (3) one basket for several shows: seat map, hold, order, prices. (4) one payment for a basket: order, prices, card charge. (5) refund part of a basket: order, card charge, refund. (6) season ticket as one purchase: event page, order, prices, ticket. (7) same seat offered again next season: seat map, hold, order, emails. (8) season income spread over its shows: order, prices, reports.

2. **Going round the wall.** *Form: one table with its readers, before and after.* The orders table drawn large with real column names (`id`, `event_id`, `buyer_id`, `total`, `status`). Around it: finding events, money, messages, and the seats-and-orders module that owns it.
   - *Shown, left:* reports and refunds inside money, and messages, each read columns directly; a thin line runs from each reader to the exact column it uses. *Right:* every line ends at the owner's interface, "give me the order", and only the owner's lines reach the columns.
   - *Reader changes:* one toggle, "split `total` into `price` and `fee`". Starting state: on, with the lines to `total` broken on the left (three readers) and none broken on the right, where the owner still answers with a total.
   - *Schematic, illustrative.* Notice: the change is the same. What differs is how many parts knew the column's name.

3. **The agent's services on one purchase.** *Form: spatial map of the purchase path.*
   - *Shown:* Orders in the centre and the five parts it asks, in order: Events, Holds, Seats, Pricing, Payments. Module lines are thin and the parts lie close together. When a line becomes a network, the parts move apart and the gap is drawn as a wide band. Notifications, Search and Activity are named beside the map as "not needed at this moment".
   - *Reader changes:* tap any of the five lines to switch it between module and network; two presets, "agent's proposal" (all network, starting state) and "one main program". Main action: **crash here**, between Seats and Orders. With the two apart it leaves 14C sold with no order; together it leaves nothing behind.
   - *Readouts, computed, the first much larger than the others:* promises lost, in words ("seat sold and order written together" as soon as Orders and Seats are apart; "hold ended when the order is written" as soon as Orders and Holds are apart); minutes of failed purchases in 30 days (259 for the proposal, 43 for one program); delay added (5 ms, or 0).
   - *Assumption the reader can move:* availability of the joined program, 99.0% to 99.95%, starting at 99.9%. Parts joined by module lines count as one program and take this value; a part standing alone takes 99.9%; programs on the path are multiplied. At 99.40% one program loses the same 259 minutes as the six.
   - *Illustrative:* 99.9% each, independence, 1 ms per call. Print all three on the figure.
   - *Notice:* moving the assumption can make the minutes favour either side. No setting brings the lost promise back.

4. **Switch one part off.** *Form: small multiples, static.* Nine small copies of the same buyer's path (find a show, open its page, buy a seat, get the confirmation email), one for each of the agent's services, each with that service dead. Steps that still work are quiet; steps that stop are struck and labelled.
   - *Outcomes, rule-based:* Activity: every step works, the organizer's live demand chart stops. Search: the search box fails, a link to the event still leads to a ticket. Notifications: buying works, the email comes later. Events: the event page and buying stop. Seats, Holds, Orders, Pricing, Payments: buying stops.
   - *Illustrative.* Notice: in six of the nine, sales stop although the part was a separate service. Separation contained the failure only where the buyer could do without the part. The three survivors include Notifications, which already gains this from the jobs table and needs no service.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `coupling` | Coupling | Two parts are coupled when one cannot change, fail or slow down without the other noticing. |
| `module` | Module | A part of a program with a stated interface that hides how it works and owns its own data. |
| `information-hiding` | Information hiding | Giving each decision that may change to one module, so that the others do not depend on it. |
| `modular-monolith` | Modular monolith | One program, released as a unit, divided inside into modules with enforced boundaries. |
| `microservices` | Microservices | A system built from many small programs that are released and run separately and call each other over a network. |
| `distributed-monolith` | Distributed monolith | Services that still have to be changed or released together, so they carry the costs of a network without the independence. |

## Terms and ideas assumed
API, service (`request-path`); one query per item (`indexes`); transaction (`transactions`); double sale of 14C (`concurrency`); outbox, log and copies that follow it (`event-logs`); compensation (`workflows`); time limits, separate pools (`timeouts`); availability and "43 minutes" (`requirements`); parts in a chain multiply (`redundancy`); release and rollback (`safe-releases`).

## Misconceptions
- "Microservices are what grown-up systems use." Shopify runs a very large business mainly from one program, and Segment merged over 140 services back into one. Size alone decides nothing; a named gain does.
- "A design with more parts is more serious." In Figure 3 each extra part on the purchase path removes a promise or adds a way to fail.
- "Splitting a system contains its failures." Only where one side can work without the other.

## Check prompts
1. *(before Figure 3)* The agent's design puts Seats and Orders in separate services, each with its own database. The program dies after the seat is marked sold. What is left? *A sold seat with no order. No single transaction covers both, so something else must notice and repair it.*
2. *(section 5)* Pricing becomes its own service so that "a pricing failure cannot take down the site". Does it work? *Browsing survives. Purchases still stop, because no order can be written without a price. The split adds a second way to fail and contains little.*

## Self-test questions
1. How would you judge a proposed division without arguing about taste? *Take recent or expected changes and count how many parts each touches, then check how many changes meet in the busiest part.*
2. Why does dividing by processing step tend to spread changes? *One decision, such as how fees work, is used in several steps, so every step has to know it.*
3. One module touches the fewest parts per change. Why not stop there? *Every change and every team then meets in it, which is the problem the division was meant to solve.*
4. Six services are each up 99.9% of the time, and a purchase needs all of them. Roughly how available are purchases, and does this prove that one program is better? *About 99.4%, if failures are independent: some 4 hours lost a month. It proves nothing alone, since one large program may fail more often than one small service. The lost transaction is the firmer argument.*
5. Activity and Search stay separate services at Balcony and Pricing does not become one. Why? *The first two have different loads and purchases work without them. Pricing is needed for every purchase, so separating it only adds a call that can fail.*
6. What shows that a set of services is really one program in pieces? *They have to be changed or released together.*
7. Why begin with modules even if services seem likely later? *Early boundaries are guesses. A wrong module line is one change to move; a wrong service line means moving data and interfaces under traffic.*

## Contested or unknown
- **Modules first or services first.** Fowler says he lacks the anecdotes for a firm view, and the worry that discipline inside one program does not last has some support in Shopify's own report. No controlled comparison was found.
- **Segment's numbers** (32 shared-library improvements before, 46 a year after) come from one company's account, without controls. Use at most as an indication, with that remark.
- **Boundaries and coding agents.** A 2024 study found that modularity was not a core factor in how well models generate code (short problems, before today's agents), https://arxiv.org/abs/2407.11406 . A May 2026 audit reports growing coupling in agent-written systems as they grow, https://arxiv.org/abs/2605.02741 ; that says what agents produce, and not whether good boundaries help them. Only the abstracts were read.

## Optional depth
1. **Why "independent" is generous here:** nine services on the same machines and released by the same pipeline share causes of failure, so the multiplied figure is a model. Real failures cluster, which can make the total better or worse than 99.40%.

## Hand-off
Drawing the line settles who owns what. The two sides still need an agreement about what may be asked and what comes back, and once a partner outside the company relies on it, Balcony can no longer change both sides together. A boundary is only as good as what the two sides promise each other. Next: `api-design`.

## Sources
- On the Criteria To Be Used in Decomposing Systems into Modules. D. L. Parnas, CACM 15(12), 1972. https://dl.acm.org/doi/10.1145/361598.361623 . Text read in the reprint linked above. Cutting by decision; the two divisions compared.
- Deconstructing the Monolith. K. Westeinde, Shopify, 21 Feb 2019. Reorganization by business area; why services were not chosen.
- Under Deconstruction: The State of Shopify's Monolith. P. Müller, Shopify, 16 Sep 2020. https://shopify.engineering/shopify-monolith . 37 components, 2.8 million lines, the two extracted services, weak enforcement.
- Goodbye Microservices. A. Noonan, Segment, 10 Jul 2018. The curriculum's segment.com address redirects to https://www.twilio.com/en-us/blog/developers/best-practices/goodbye-microservices/ . Over 140 services, three engineers, the trade-offs after merging.
- Monolith First. M. Fowler, 3 Jun 2015. https://martinfowler.com/bliki/MonolithFirst.html . Order of steps, his own caveat, and the case against.
- How Do Committees Invent? M. E. Conway, Datamation, April 1968. https://www.melconway.com/Home/Committees_Paper.html . Structure follows communication; the two compilers.
- Revisiting the Impact of Pursuing Modularity for Code Generation. Kang, Seo, Kim, 2024. AI-Generated Smells. Zhu, Tsantalis, Rigby, 2026. Abstracts only.
