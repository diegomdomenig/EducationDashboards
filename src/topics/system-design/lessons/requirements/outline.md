# Outline: From a vague request to requirements (`requirements`, 1.4)

**Central question:** What must be settled before "build a ticketing site" becomes a design problem?

**The argument in one line:** a request becomes a design problem when it says what the system does, which statements may never be false, how good is good enough in numbers, and what will not be built; the few "never" statements shape the design most.

Hard ideas (two): (1) the invariant, a statement that must hold at every moment, and how hard it is to word; (2) "how well" as numbers with a stated way of counting.

Last checked: 2026-12-31.

## After this lesson the reader can explain
1. Why two teams could build different, equally correct systems from the same sentence.
2. What an invariant is, how it differs from a target, and why its exact wording matters.
3. How "fast" and "reliable" become numbers, and what 99.9% permits.
4. Why each piece of data can have its own tolerance for being old or lost.
5. Why writing down non-goals and assumptions removes work and disputes, and which five questions the course will keep asking.

## Opening
One step further back again, to the sentence the plan came from: "Build us a ticketing site for local venues. It should be fast and reliable." The load could be estimated because someone had supplied the inputs. Nobody has supplied these: may a buyer return a ticket? What if the page says a seat is free and it is not? Is ten minutes of downtime a nuisance or a breach of contract? Hand the sentence to two teams, or two coding agents, and each will answer silently and differently. Both results will match the request.

## Sequence

### 1. Every unanswered question gets answered anyway
- **Point:** a vague request does not leave decisions open. It moves them to whoever builds.
- **Reasoning:** first separate *what it does* (list events, sell a seat, email a ticket, let organizers see sales) from *how well* (how fast, how often working, how correct). Then show that small answers about the first reshape everything after it. With numbered seats, two people can want exactly the same thing. With general admission, only a total matters. If refunds exist, "sold" is not final. If a famous artist is expected, one minute can bring more people than a normal week.
- Amazon's practice of writing the press release and the questions customers would ask before building is one way to force these answers early. One or two sentences. https://www.allthingsdistributed.com/2006/11/working_backwards.html
- **Balcony's answers at launch:** numbered seats, refunds by the organizer, no resale, no huge on-sale expected.
- **Figure 1 (signature).**

### 2. Write down what must never be false
- **Point:** among all requirements, a few are statements that must hold at every moment. These are invariants.
- **Motivation first:** most faults can be repaired with an apology. Two people holding valid tickets for 14C on the night cannot both sit down. One occurrence is a failure, so "99.9% of seats are sold once" is not an acceptable version.
- **Definition,** then Balcony's main one: *a seat at an event is sold at most once.*
- **Word it against awkward cases.** After a refund the seat goes on sale again, so it is legitimately sold twice over time. The precise form is "at any moment, each seat at each event has at most one valid ticket". A weaker form, "tickets never exceed seats", allows 14C to be sold twice while 14D stays empty. Keep the short form as the name used in later lessons, with the precise form as its meaning.
- **What an invariant does not say:** a site that sells nothing satisfies it perfectly. So does one that answers "no" to everybody within a second. It must be paired with a requirement that the right things do happen: *a buyer who asks for a free seat, and can pay, gets it, in at least 99.9% of attempts, and within 5 seconds for 99% of them.* "Already sold" is a correct answer only when it is true. The first statement forbids a wrong sale, and the second forbids hiding behind refusals.
- **Who chooses:** an invariant is a decision by the business. Airlines routinely sell more tickets than seats and in many cases pay compensation when too many people arrive. https://www.transportation.gov/individuals/aviation-consumer-protection/bumping-oversales A venue with numbered seats has decided otherwise.
- **Why it matters for design:** keeping such a statement true can require parts of a system to wait for one another. Statements that do not need protecting leave parts free to work independently. Research on databases makes this exact: coordination is needed only where uncoordinated work could break a stated invariant (Bailis et al., 2014). https://arxiv.org/abs/1402.2237 One sentence; the consequence unfolds in Sections 2 and 4.
- **Figure 2.** Check prompt 1 before it.

### 3. Give everything else a number and a way of counting
- **Point:** qualities that may fail sometimes need an amount, and the amount needs a definition.
- **Fast:** "99% of event pages are complete within 1 second, measured in the buyer's browser." It names a percentile (from 1.2), a limit and a place to measure. Anchor for the limit: about 1 second keeps a person's train of thought, about 10 seconds keeps their attention (Nielsen, 1993). https://www.nngroup.com/articles/response-times-3-important-limits/
- **Reliable:** availability is the share of time, or of requests, that works. 99.9% over 30 days allows 43 minutes of failure; 99% allows 7.2 hours; 99.99% about 4 minutes. https://sre.google/sre-book/availability-table/
- **The way of counting changes the verdict.** Balcony handles 15 million requests in 30 days, so 99.9% of requests permits 15,000 failures. An outage of 43 minutes at the daily peak fails about 75,000 requests: within the target counted by time, five times over it counted by requests. The same 43 minutes at 4 a.m. passes both.
- How to choose the target, and what to do as it is used up, is `reliability-targets`.
- **Figure 3.**

### 4. Ask what may be old and what may be lost, item by item
- **Point:** one standard for all data is either too expensive or too weak.
- **Reasoning:** for each kind of data, ask what it costs if the answer is a minute old (stale), and what it costs if it is gone. (Slowness needs no table: ten seconds is an annoyance almost everywhere, and section 3 has given it a number.) A poster a minute old harms nobody. A seat map a minute old wastes a click, provided that the purchase itself checks the truth. A lost order leaves a paying customer at the door. A lost view count is nothing.
- **The two costs are separate.** Whether a seat is sold must be current at the moment of purchase, yet if that mark were lost it could be worked out again from the tickets, provided those survive. An order may appear on a page a little late, yet must never be lost.
- **Consequence:** the strict group is small: seat status at purchase, the price at checkout, orders with their payments. The relaxed group is most of the traffic (500 requests per order, from 1.3). That gap is where later sections find their room to improve speed. The minute allowed for the seat map is an outer limit; later lessons choose settings well inside it.
- **Figure 4.**

### 5. Fix the limits, and what will not be built
- **Point:** a design is also shaped by what it must accept and by what it leaves out.
- **Constraints:** two engineers and no night shift; a small monthly budget; law. Example of law as a requirement on data and pages: since 12 May 2025, US rules require anyone advertising live-event tickets with a price to show the total price up front, including mandatory fees. Taxes, other government charges and shipping may be left out of that total if they are disclosed before payment. So the listing needs the fees, not only the checkout. https://www.ftc.gov/business-guidance/resources/rule-unfair-or-deceptive-fees-frequently-asked-questions Balcony is in London, so introduce it as an example "for a seller in the US".
- **Assumptions, written as assumptions:** statements about the world that Balcony does not control. 50,000 visits a day; a fivefold peak; 2% of visits buy; no event draws more than 300 people in its first minute. The last is the decision that 1.3 left open: 300 people × 10 requests ÷ 60 = 50 requests per second, or 2.5 busy cores, which the 4-core server can take. Write the warning sign beside them: more than 50 requests per second in any minute means that a traffic assumption has failed.
- **Non-goals:** things that could reasonably be goals and are explicitly not chosen (Ubl's definition). https://www.industrialempathy.com/posts/design-docs-at-google/ For Balcony at launch: no resale, no access for outside programs, and *staying fast during a huge on-sale*. "The site should not crash" is not a non-goal.
- **Keep the two apart.** "No huge on-sale" would be an assumption, since a venue may book a famous artist tomorrow. "We do not promise to be fast if one comes" is a choice. Then say what happens in that case: pages may be slow and buyers may be refused, and no seat is sold twice. The speed target gives way and the invariant does not.
- **The result:** show the finished half page for Balcony. This replaces a summary.
- **Figure 5.** Check prompt 2 after it.

### 6. Five questions to ask of any design
- **Point:** requirements say what must hold; these questions find out whether a design makes it hold.
- Give them one line each, with no answers:
  - **A.** Where does the work wait?
  - **B.** Which copy is the truth?
  - **C.** What if it happens twice, or stops halfway?
  - **D.** What else goes down with it?
  - **E.** Do we need this yet, and can we undo it?
- One sentence links them to what has been seen: waiting in 1.2, the unknown outcome in 1.1, "do we need this yet" in 1.3 and in the non-goals. Say that they return whenever a part is added, and matter most when someone else, or an agent, wrote the design. Keep this order, lettering and wording; `reviewing-agent-designs` uses them as its checklist.

## Figures

1. **SIGNATURE. Answers that decide the design.** *Form: one large drawn event page that changes with the answers, with the problems pinned where they arise.* The original sentence "Build us a ticketing site" stands on top, with five switches written as questions beneath it. The page fills the rest: a hall seen from above with its numbered seats, a price and Pay button, a confirmation line, and a strip outside the page's edge where people arrive. Each unavoidable problem is a saturated pin with a short sentence; avoidable problems are absent from the page.
   - **What each answer changes in the drawing:** *Numbered seats:* rows of seats, two buyers reaching for 14C. *General admission:* the hall becomes one open floor with a single counter, "212 left", that many buyers touch. *Refunds:* a sold seat turns free again, with its earlier sale kept beneath it. *Resale:* a "Pass on this ticket" button appears on the ticket. *Card payments:* Pay with a price; otherwise "Reserve, free". *Huge on-sale:* the strip outside fills with a crowd drawn far larger than the hall can seat, some of them marked as programs.
   - **Switches and starting state (Balcony at launch):** Seats: *numbered* / general admission. Refunds: *yes* / no. Resale between buyers: yes / *no*. Taking card payments: *yes* / free tickets only. Huge on-sale expected: yes / *no*.
   - **Problems, what forces them, and the lesson link shown on selection:**

   | Problem | Forced by | Pinned to | Taken up in |
   |---|---|---|---|
   | A purchase must not be left half done | always | confirmation line | `transactions` |
   | Two buyers want the same single seat | numbered seats | seat 14C | `concurrency` |
   | A total must never be exceeded by many buyers at once | general admission | the counter | `concurrency` |
   | A card may be charged twice after a lost reply | card payments | Pay button | `idempotency` |
   | Several outside systems must finish or be undone together | card payments | confirmation line | `workflows` |
   | "Sold" can be reversed, so history must be kept | refunds or resale | a sold seat | `data-models` |
   | A ticket changes owner, so each action must check whose it is | resale | "Pass on this ticket" | `login-permissions` |
   | More people arrive in a minute than can be served | huge on-sale | the crowd | `overload` |
   | Programs buy tickets faster than people | huge on-sale or resale | the crowd; with resale alone, the ticket | `security` |

   - **Readout:** "5 of 9 problems are unavoidable". Expected: the launch answers give 5: always (1), numbered seats (1), card payments (2), refunds (1). All demanding answers (numbered, refunds, resale, cards, huge on-sale) = 8. The simplest (general admission, no refunds, no resale, free, no on-sale) = 2. The figure must compute the count from the table.
   - **Interaction detail:** switching an answer animates only the parts of the page and the pins it changes. Selecting a pin highlights the answers that force it and shows its lesson link; links are not shown otherwise. On a narrow screen pins are numbered and their sentences listed below the page.
   - *Status:* a constructed simplification, labelled illustrative; other problems exist.
   - **Notice:** switch numbered seats to general admission and see a contest for one seat become a contest for one number. Then switch resale on: one answer adds two problems.
2. **Three wordings of one promise.** *Form: stepped event log with three verdict lanes.* A short history for a three-seat event (14C, 14D, 14E) is replayed event by event: Ana buys 14C; Ana is refunded; Ben buys 14C; Chloe buys 14C (a fault); 14D and 14E are unsold. Three lanes judge each step: (i) "a seat is never sold twice, ever"; (ii) "valid tickets never exceed seats"; (iii) "at any moment, each seat has at most one valid ticket". Expected: (i) raises a false alarm at Ben; (ii) says nothing at Chloe, 2 tickets for 3 seats; (iii) is silent at Ben and objects at Chloe. Reader steps, and may choose a second history in which Ben buys 14D instead and all three stay silent. *Computed by evaluating the rules on the log; names and history illustrative.* Start at the end of the first history. Notice: only one wording objects at the right moment.
3. **The same 43 minutes, counted two ways.** *Form: one day's traffic curve with a draggable outage.* An area chart of requests per second over 24 hours, average 5.8 and peak 29, with a flat-topped evening peak of at least an hour. The reader drags an outage band and sets its length (5 to 120 minutes). Two readouts: failure by time over 30 days, failure by requests over 30 days, each against 99.9% (43.2 minutes; 15,000 requests). **Expected:** 43.2 minutes at peak: exactly at the limit by time; about 75,000 failed requests, 99.5% by requests. At night, about 1 per second: about 2,600 failed. *Computed; curve illustrative and scaled to 500,000 requests a day.* Start at the evening peak. Notice: moving the band changes one verdict and leaves the other alone. (`reliability-targets` has the monthly budget with several incidents; keep this to one outage.)
4. **What old or lost data would cost.** *Form: a plane.* Horizontal: cost if the answer is a minute old. Vertical: cost if it is gone. Four steps on each axis: nobody notices, annoyance, money or trust lost, promise broken. Items are labelled points; selecting one shows a sentence with the reason. **Positions (old / lost):** seat status at purchase: promise broken / annoyance (it can be rebuilt from the tickets, if those survive); seat map on the event page: annoyance / nobody notices (redrawn from the seats); order with its ticket and payment: money or trust / promise broken; price shown at checkout: money or trust / annoyance; event description: nobody notices / money or trust (the organizer's work is gone); poster: nobody notices / annoyance; login session: money or trust (someone removed still gets in) / annoyance; view count: nobody notices / nobody notices. A line joins the seat map and the seat status at purchase, labelled "the same seat". *Judgements, labelled as Balcony's and open to argument.* Start with that pair selected. Notice: most items lie in the lower left, and the strict ones are strict in different directions.
5. **The request, before and after.** *Form: annotated text.* Left, the original two sentences. Right, Balcony's half page, grouped as: does; never false; how well; may be old or lost; limits; not building; assuming. Selecting a word on the left ("fast", "reliable", "ticketing") highlights the lines that replaced it; lines that answer nothing in the original are marked "nobody had asked". *Illustrative.* The page's content: sell numbered seats for 20 venues, organizers can refund; at any moment each seat at each event has at most one valid ticket; a buyer who asks for a free seat and can pay gets it in at least 99.9% of attempts, and within 5 s for 99%; 99% of event pages complete within 1 s in the browser; 99.9% of requests succeed over 30 days; seat map at most a minute old, view counts may be lost, orders may not; two engineers, no night shift, small budget; no resale, no access for outside programs, no promise of speed in a huge on-sale (slow or refused, never sold twice); assuming 50,000 visits a day, a fivefold peak, 2% buy, and at most 300 people in an event's first minute. Notice: how many lines the original never mentioned.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `requirement` | Requirement | A statement of what a system must do, or how well it must do it, that can be checked. |
| `invariant` | Invariant | A statement about the system that must be true at every moment, such as "a seat is sold at most once". |
| `availability` | Availability | The share of time, or of requests, for which a system works. |
| `stale` | Stale | Out of date: a copy or an answer that no longer matches the current truth. |
| `constraint` | Constraint | A limit the design must accept, such as budget, people, law or existing systems. |
| `non-goal` | Non-goal | Something that could reasonably be a goal and has been explicitly left out. |
| `on-sale` | On-sale | The moment tickets for an event become available, when demand is concentrated. |

Note for `data-models`: it uses "constraint" in the database sense (a rule the database enforces). It should define its own key, for example `database-constraint`, and mark the difference.

## Terms and ideas assumed
From `latency-throughput`: percentile, latency. From `estimating-load`: peak load, read/write ratio, busy cores, and Balcony's launch numbers. From `request-path`: a missing reply leaves the outcome unknown.

## Misconceptions
- "An invariant is a very high target." A target allows an amount of failure. An invariant is broken by one occurrence.
- "99.9% is a precise requirement." Without saying what is counted, over which period and measured where, two honest people can disagree about whether it was met.
- "Non-goals are things we should avoid." They are good ideas declined for now, so that nobody designs for them by accident.
- "We wrote 'no huge on-sale', so there will not be one." That is an assumption about other people's behaviour. The design still has to say what gives way when it fails.

## Check prompts
1. *Balcony checks that valid tickets never exceed the number of seats. Can 14C still be sold to two people?* Yes, as long as another seat is empty. The total is right and the promise is broken.
2. *"The site should handle any amount of traffic." Is this a requirement?* No. It cannot be checked, and it forbids nothing. Name a load, and say what may happen beyond it.

## Self-test questions
1. How does an invariant differ from an availability target? *The target permits a stated amount of failure. The invariant permits none, at any moment.*
2. "A seat is never sold twice" fails as a rule once refunds exist. Why, and what repairs it? *A refunded seat may be sold again. Limit the claim to valid tickets at one moment.*
3. A service was down for 40 minutes in 30 days and missed a 99.9% target. How is that possible? *The target counted requests, and the outage fell at a busy time.*
4. A site never sells a seat twice and answers every buyer within a second. Why might it still be useless, and what is missing? *It may answer "no" to everyone. It also needs a requirement that a buyer who asks for a free seat, and can pay, gets it in a stated share of attempts.*
5. Why may the seat map be a minute old when the seat's status at purchase may not? *An old map costs a wasted click, provided the purchase checks the current state. An old answer at purchase sells the seat twice.*
6. Why write down an assumption such as "at most 300 people arrive in an event's first minute"? *Balcony does not control it. Written down, it can be watched, and the decisions that rest on it revisited when it turns out wrong.*
7. What does a good non-goal rule out? *A plausible feature or quality that someone would otherwise design for, such as resale at launch.*

## Contested or unknown
- How much to settle before building is disputed. Writing everything first delays learning; writing nothing hides decisions. This lesson claims only that invariants, and choices that are hard to reverse, deserve early answers. `comparing-options` returns to it.
- The severity levels in Figure 4 are judgements that an organizer could dispute.

## Optional depth
1. **"Something bad never happens" and "something good eventually happens".** The two kinds of property, known as safety and liveness, and why each is trivial to satisfy without the other. Attribute the distinction to Lamport (1977) only after opening a source; not opened for this outline.

## Hand-off
Balcony's strictest promise is one seat, one valid ticket. It is a promise about data: what is recorded, where, and whether two records can contradict each other. Before asking how to protect the promise, the data needs a shape in which it can even be stated. Next: `data-models`.

## Sources
- Design Docs at Google. Ubl, 2020. https://www.industrialempathy.com/posts/design-docs-at-google/. Non-goals. Opened.
- Working Backwards. Vogels, 1 Nov 2006. https://www.allthingsdistributed.com/2006/11/working_backwards.html. Press release and customer questions before building. Opened; the page shows no separate author name, and the blog is Vogels's.
- Availability table. Google SRE book. https://sre.google/sre-book/availability-table/. 99%: 7.2 hours, 99.9%: 43.2 minutes, 99.99%: 4.32 minutes, each per 30 days. Opened.
- Response Times: The 3 Important Limits. Nielsen, 1993. https://www.nngroup.com/articles/response-times-3-important-limits/. 1 second and 10 seconds. Opened.
- Coordination Avoidance in Database Systems. Bailis, Fekete, Franklin, Ghodsi, Hellerstein and Stoica, 2014. https://arxiv.org/abs/1402.2237. Invariants decide where coordination is needed. Abstract only.
- Rule on Unfair or Deceptive Fees: Frequently Asked Questions. US Federal Trade Commission, 2025. https://www.ftc.gov/business-guidance/resources/rule-unfair-or-deceptive-fees-frequently-asked-questions. Total price up front for live-event tickets from 12 May 2025; taxes, other government charges and shipping may be left out if disclosed before payment. Opened; confirm that it is still in force when writing.
- Bumping and Oversales. US Department of Transportation. https://www.transportation.gov/individuals/aviation-consumer-protection/bumping-oversales. Overbooking, and when compensation is owed (not in every case). Seen through search results only; the page refused an automated reader, so open it in a browser before writing.
