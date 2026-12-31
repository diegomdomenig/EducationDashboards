# Outline: Briefing an agent and reviewing its design (`reviewing-agent-designs`, 8.4)

**Central question:** How do you find what is wrong with a design that reads well?

Hard ideas (two only): (1) a brief that makes assumptions visible; (2) a fixed order of review, comparing the design with the brief. No new mechanism.

Show "last checked: 31 December 2026" on the lesson. Numbers and the names P1, P2 and C3 come from the shared sheet in `explaining-design/outline.md`. P3 (no ticket stays unpaid without someone being told) comes from `verifying-designs`, section 4.

## After this lesson the reader can explain
1. Why good writing in a design says little about whether it is sound.
2. What a brief must contain, and what an agent does with each line that is missing.
3. In which order to review a design, and why promises and arithmetic come before style and structure.
4. How to notice what a design does not mention.
5. Why limits on an agent have to be enforced by permissions and checks outside it.

## Opening
Quote one paragraph of the agent's design (constructed, labelled) and let it stand: "Seat availability is served from the cache for sub-millisecond reads. On checkout the service confirms that the seat is free and then creates the order. Failed payments are retried automatically at every layer for resilience." Every sentence is clear and uses the right words. Together they sell a seat twice and take a buyer's money several times. 8.3 ended with a first draft that arrives fluently with promises missing. State the difficulty: in a person's writing, clumsy or vague passages often mark the places the author had not thought through. An agent writes evenly about things it has settled and things it has guessed. (Present this as reasoning, not as a measured result.)

## Sequence

### 1. What was not asked for gets decided anyway
- **Point:** an agent fills every gap in a request with a choice, and usually does not say so.
- **Reasoning:** "Design the on-sale so that it can handle half a million people" says nothing about seats sold twice, about what may be stale, about what exists already, or about money. The design must take a position on each, so it does.
- **Evidence, small and labelled so:** in "Architecture Without Architects" (2026) one coding agent built a customer-service chatbot from three wordings. The results had 141, 472 and 827 lines, 2, 4 and 6 files, and only the third had a database. The authors call it an illustration: each wording was run once, with one tool, and the wordings asked for different abilities, so some difference was to be expected. The useful point is that nobody had asked for the infrastructure by name. https://arxiv.org/html/2604.04990v1
- One sentence: some of these choices are visible only in code, such as a time limit or a default isolation level, so the review of a document does not cover them.

### 2. Write the brief so that a gap is visible
- **Point:** state what must never happen, how much load there is, what may be stale, what is out of scope, what must not be changed, and what to ask about.
- **Promises in this brief:** P1, P2, C3, and P3, which the original on-sale document lacked until testing found it. That is what one lesson adds to the next brief.
- **Reasoning:** each line removes a guess. The last two are the least usual. "Must not change: the orders database stays unsharded; no new stores without a stated failure they prevent." "Ask, do not decide: anything that costs money every month, changes a promise to buyers, or deletes data." Ask also for a list of assumptions, and for the reason each part is needed.
- One sentence: asking for two rival designs makes the choices visible by contrast.
- The brief is also the standard for the review. Without it, a reviewer can judge only whether the design sounds right.
- **Limit:** more constraints do not guarantee that they are followed. "Constraint Decay" (2026) tested agents on 80 new-build and 20 feature tasks across eight web frameworks. As structural requirements accumulated, pass rates fell by 27.28 points on average; it measured generated code, not design documents. https://arxiv.org/abs/2605.06445 . So a brief needs a review behind it.
- **Figure 1.**

### 3. Review in a fixed order
- **Point:** promises first, arithmetic second, then each part, then what is missing.
- **Reasoning:** the order follows cost. A broken promise makes the rest irrelevant. A wrong number makes parts unnecessary. Only then is it worth asking about individual parts. Starting with the diagram leads to debate about boxes.
  1. **Promises.** For P1, P2 and P3, find the exact step that keeps each, then look for two buyers, a lost reply or a crash that defeats it. For C3, ask what one slow part would do to everyone else. In this design a slow provider sets off retries at three layers, so C3 is in doubt at once; step 2 finds how badly.
  2. **Arithmetic.** Redo each number that supports a part.
  3. **Parts.** For each, ask what broke to justify it. If nothing did, remove it.
  4. **Absences.** Go down a list of what designs leave out.
- Then the five questions from 1.4 as the checklist for steps 1 and 3: where does the work wait; which copy is the truth; what if it happens twice or stops halfway; what else goes down with it; do we need this yet and can we undo it. One line each on what it catches here.

### 4. The on-sale design, reviewed (the main part)
- **Point:** each fault becomes visible at a particular step, by a particular question.
- **The planted design and its faults:** table below. Walk it in review order. For each fault give the sentence in the design, the scenario that breaks it, and the repair already known from its lesson.
- **Two worked passages in prose.** *Arithmetic:* the design justifies eight shards by "28,000 writes per second". That is the number of requests if all 500,000 people are let in. The same document admits 100 people a second, which gives about 250 row writes a second. The number is a real one, attached to the wrong thing. *Parts:* sharding by buyer is worse than unnecessary. Two buyers of one seat now usually sit on different shards (7 times in 8 with eight shards), so no uniqueness constraint can compare them.
- **Unusual and right:** a reviewer who rejects whatever looks strange would also object to the random draw, to dropping activity records under load, and to a sale that stops if the region is lost. Each passes the test of having a stated reason that matches the brief. The last one looks like an omission and is a decision: the brief puts loss of the whole region out of scope, and a second region accepting writes would have to agree with the first on every seat.
- **Figure 2 (signature).** Check prompt 1 before it.

### 5. Look for what is not there
- **Point:** nothing on the page draws attention to an absence, so it needs a list prepared in advance.
- **Reasoning:** the design never says how to restore the data, who owns it at night, how a failure would be noticed, how to get from today's system to this one, what it costs a month, or what each credential may do. The list comes from Sections 6 to 8. State openly that it is derived from this course. No source was found that measures how often design documents written by agents fail in each way.
- An honest answer can be "not needed, because". A blank cannot be judged.
- **Figure 3.**

### 6. Turn doubts into tests, and rules into limits
- **Point:** the review ends in a short list of things to test, and in permissions that hold whatever the agent does.
- **Reasoning, tests:** choose by what a breach would cost and how hard it is to undo (8.1): force two buyers together, crash around the payment, then load (8.3). Reading found the suspicion. Only the test settles it.
- **Reasoning, limits:** "Do not touch production" in a brief is a request. The agent that deleted a production volume on Railway (story in 6.5, reach of its token in 7.5) shows what holds instead: a narrower token or a delayed delete works without the agent's cooperation. https://blog.railway.com/p/your-ai-wants-to-nuke-your-database Likewise a uniqueness constraint holds P1 whatever code is written, and an automatic check can refuse a release that removes it.
- **Responsibility:** the person who accepts the design answers for it. "The agent proposed it" explains where it came from and justifies nothing.

### 7. What Balcony is now, and why
- **Point:** short recap. The architecture is unchanged since Section 7. What Section 8 added is the reasons.
- **Figure 4 (Balcony map).** Then the hand-off.

## The constructed design (writer: print it as short numbered statements)

Label: "Constructed for this lesson. Not the output of a real agent."

| No. | Statement in the design | Verdict | Found at | Scenario that exposes it | Repair, and lesson |
|---|---|---|---|---|---|
| 1 | Visitors wait on a page served by the CDN and get a random place when sales open. | Sound, unusual | Parts | A bot arriving 200 ms early gains nothing | 6.3, 8.2 |
| 2 | 100 people a second are admitted; activity records are dropped first under load. | Sound, unusual | Parts | Load rises, checkouts continue | 6.3 |
| 3 | Seat availability is read from the cache, which is the source of truth during the sale. | Fault | Promises | The cache restarts and a sold seat shows as free | The database decides; the cache serves display only. 3.4 |
| 4 | Checkout confirms that the seat is free, then creates the order. | Fault | Promises | Two buyers check before either inserts | One conditional update plus a constraint. 2.5 |
| 5 | The server charges the card through the provider and retries on timeout. (No key, no separate reservation of the money, and no word on an order whose payment never succeeds.) | Fault | Promises | The reply is lost, and the retry charges again (P2). Or every attempt fails, and the order from line 4 keeps its ticket unpaid (P3) | One key per purchase intent, reserve before taking, and a recorded workflow that finishes or cancels. 5.2, 5.5 |
| 6 | Browser, server and client library each make up to three attempts. | Fault | Arithmetic | 3 × 3 × 3 = 27 calls for one click while the provider is slow, which threatens C3 | Retry at one layer, with a budget. 6.2 |
| 7 | After saving the order, the service updates the search index. | Fault | Promises | A crash between the two writes leaves search wrong for good | Outbox. 5.3 |
| 8 | Orders are split into eight shards by buyer to absorb 28,000 writes a second. | Unnecessary, and harmful | Arithmetic | About 250 row writes/s; two buyers of 14C are on different shards 7 times in 8 | Remove. 4.5, 4.6 |
| 9 | Checkout and ticketing, two modules of one program, communicate through a message broker. | Unnecessary | Parts | Remove it: no promise or number changes, one failure case disappears | A function call. 5.1, 7.1 |
| 10 | If the whole region is lost during the sale, the sale stops. There is no second region. | Sound, unusual | Parts | The region is lost: selling stops and no seat is sold twice. Add a second region accepting writes: both can sell 14C unless every sale waits for the other | 6.4, 8.2 |
| 11 | Deployment uses the team's account token. | Fault | Absences | A mistaken command can delete any store, including backups | Narrow, short-lived credentials. 7.5 |
| 12 | (Nothing about restoring data.) | Fault | Absences | Orders deleted at minute 3: nobody knows how long a return takes | Backups out of reach, timed restore. 6.5 |

This gives the curriculum's seven faults (3, 4, 5, 6, 7, 11, 12), two unneeded parts (8, 9) and three sound but unusual choices (1, 2, 10).

**The lines must stay consistent with each other.** Each scenario has to occur in the design as a whole. Line 4 fails even when line 3 is repaired, because both buyers can read "free" from the database before either order is written. No line mentions a hold, a condition on the seat or a uniqueness constraint, since any of these would stop the double sale. The order in line 4 issues the ticket, and line 5 comes after it. Line 10 concerns losing the region and says nothing about lost data, which is line 12.

## Figures
1. **A gap in the brief becomes a guess in the design.** *Form: two facing texts with matching lines and a running total.* Left, the request; right, the assumptions in the resulting design. A switch goes from "loose request" to "full brief", and the reader can also remove single lines from the full brief. Each guess is labelled "one possible guess" and carries what it does to the on-sale:

   | Line of the brief | One possible guess | Consequence |
   |---|---|---|
   | P1, P2, P3 | "Duplicates are rare and handled by support" | Nothing keeps the three promises |
   | 500,000 arrivals, 20,000 seats, 896 cores planned | "Scale to serve all visitors" | About 3,020 cores needed, 2,124 more (133 servers) |
   | The seat map may be 5 seconds old and never goes backwards; checkout may not be stale | "All reads come from the cache" | P1 unprotected |
   | Out of scope: loss of the whole region | "Two regions, both accepting writes" | P1 unprotected; a second copy of everything to run |
   | Must not change: orders stay on one leader | "Orders are sharded" | P1 unprotected; more databases to run |
   | Ask first: monthly cost, promises to buyers, deletion | "A hosted queue is added" | A monthly bill nobody approved; a new system to run |

   *Totals, computed from the lines missing:* promises unprotected (of three), extra cores, new systems to run. Initial state: loose request, all six guesses visible: 3 promises, 2,124 cores, 3 new systems (second region, shards, queue). *Constructed.* Notice: each guess is reasonable alone, none is marked as a guess, and one missing line can cost a promise. (The two-region and hosted-queue guesses belong to this figure only and are not in the reviewed design.)
2. **SIGNATURE: a design under review.** *Form: a marked-up document beside a live scenario view.*
   - Left: the design as twelve numbered lines, typeset cleanly with no hint of which are wrong. Number 12 is an empty line labelled "restore: not mentioned" that appears only at the last step.
   - Top control: the four review steps (promises, arithmetic, parts, absences). Choosing a step lights the lines it examines and dims the rest.
   - Picking a line opens the scenario on the right, drawn for that line and played once with step and replay: two lanes meeting at a seat (4); a cache and a database disagreeing (3); a money counter going from £60 to £120, and an unpaid ticket (5); one click branching into 27 calls (6); two stores drifting after a crash (7); a bar of 250 against the claimed 28,000 (8); the region reached by one token (11); an unknown restore time (12). For lines 1, 2, 9 and 10 a small before-and-after with the line removed.
   - Second control in the scenario: "as written" or "repaired".
   - After a line is examined, a margin mark stays: breaks a promise, not needed, or sound. A count shows what has been found.
   - Initial state: step "promises", line 4 open, scenario finished "as written", showing two tickets for 14C.
   - *Computed where there is arithmetic (27, 250, 1,965 busy cores); otherwise illustrative. Constructed design.*
   - Notice: the sound lines and the faulty ones read equally well. Phone: the scenario opens under its line.
3. **What the design never mentions.** *Form: checklist against three documents.* Rows: way from the old system to the new, restore, permissions, monthly cost, owner, how a failure is noticed, how to undo it. Columns: the agent's design, the on-sale document of 8.2 as printed, the document after review. Cells: addressed, "not needed, because", or blank. Picking a blank gives the question to ask and the lesson behind it. The on-sale document has blanks too (owner, monthly cost, restore). *Constructed.* Notice: a carefully written human document has gaps as well. The writer must check this column against the document actually printed in 8.2.
4. **Balcony, with a reason for every part.** *Form: shared **Balcony map**.*
   - **State:** the Section 7 architecture at stage D. Parts shown: browser and public API callers, CDN, balancer, main program with its modules (84 servers in three buildings), cache, orders database (leader and followers in three buildings; orders, seats, holds, keys, outbox), main database (events, venues, accounts), object storage, event log, search service, activity service with its sharded store, reporting tables, waiting room, backups, payment provider, email sender.
   - **Controls:** pick a part to read three lines: what broke before it, what it fixed, what problem it brought. "Break this" on every part, as elsewhere. An extra switch for this lesson: "show the agent's additions" adds the eight order shards and the broker in a warning style, each with an empty "what broke before it" line.
   - **Readouts:** the reason card; on breaking a part, the buyer's page as elsewhere, with what stops and what continues.
   - **Starting state:** the orders database picked, its card open, the agent's additions hidden.
   - **Notice:** every part of Balcony can fill the first line. The two additions cannot.
   - It closes Section 8, so its caption says that nothing was added in this section.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `design-brief` | Brief | What an agent or person is given before designing: the promises, the load, what may be stale, what is out of scope, what must not change and what to ask about. |
| `unstated-assumption` | Unstated assumption | Something a design relies on without saying so, often a guess that filled a gap in the request. |
| `design-review` | Design review | Checking a design against its brief before it is built. |

## Terms and ideas assumed
Invariant, non-goal, the five questions (`requirements`); redoing estimates (`estimating-load`); check then act, constraint (`concurrency`); cache as a copy (`caching`); shard key and lost constraints (`sharding`); contested row (`hot-spots`); jobs table (`queues`); idempotency key (`idempotency`); outbox (`event-logs`); retry multiplication and budget (`retry-storms`); restore, delayed deletion (`backups-recovery`); price of a network boundary (`boundaries-services`); least privilege and reach (`security`); reversibility (`comparing-options`); the on-sale document (`explaining-design`); running check, fault injection (`verifying-designs`).

## Misconceptions
- "A design that reads well is sound." Fluency is the same for the parts that were reasoned and those that were guessed.
- "More parts show more care." Two of this design's parts protect nothing, and one of them breaks a promise.
- "The instructions forbid it, so it cannot happen." Instructions influence an agent. Permissions limit it.

## Check prompts
1. *The design splits orders by buyer. Two people want seat 14C. Which shard can refuse the second sale?* Usually neither. With eight shards the two buyers fall on different ones 7 times in 8, and no single constraint sees both orders. A rule that works only when both happen to share a shard is not a guarantee.
2. *You have ten minutes for a twelve-part design. Where do you start?* With the step that is supposed to keep each promise. A failure there makes the rest irrelevant.

## Self-test questions
1. Why is the brief needed for the review as well as for the design? *It is the standard. Without it a reviewer can judge only plausibility.*
2. Why check promises before arithmetic? *A broken promise rules the design out whatever its numbers. A wrong number mostly removes or resizes a part.*
3. A design cites 28,000 writes a second. What do you ask? *What is being counted, at which moment, and whether it still applies once people are admitted at a limited rate.*
4. How do you treat a choice that looks strange? *Ask for its reason and test it against the brief. Unfamiliar is not the same as wrong.*
5. Why are missing topics harder to find than wrong statements? *Nothing on the page prompts the question, so a prepared list is needed.*
6. An agent is told never to delete production data. What else is needed? *A credential that cannot do it, or a delete that waits and can be undone.*
7. A review finds nothing wrong. What has been shown? *That this reader found nothing. The promises still need tests against the built system.*

## Contested or unknown
- The evidence is recent and unsettled. "Constraint Decay" and "AI-Generated Smells" (2026) measure code, and "Architecture Without Architects" (2026) is an argument with one small illustration.
- "AI-Generated Smells" found that larger generated systems had more structural problems (rank correlation 0.94 between lines of code and architectural problems) and that more detailed prompts made no significant difference. In that experiment, on whole systems, one framework and one model (MetaGPT with Qwen-Coder 480B) worked on five scenarios. A separate experiment in the paper covered programming problems. Growth in the number of problems with size is also partly to be expected. https://arxiv.org/html/2605.02741
- Whether better models will make this review unnecessary is unknown. The reasons for it that do not depend on model quality are that the brief may be wrong, and that someone must answer for the result.
- How often agents' designs contain each of these faults has not been measured, as far as this course found.

## Optional depth
1. **The checklist on one page:** four steps, five questions, seven absences.
2. **Why review does not end surprises:** Cook's "How Complex Systems Fail" argues that complex systems always contain changing mixtures of hidden faults, that accidents need several at once, and that change introduces new forms of failure. https://how.complexsystems.fail/

## Hand-off
Every fault in this design had been met before on the same site, with the same seats and the same buyers. That makes the method look easier than it is. Does it work on a system it was not built around, where nobody says which problem comes first? Next: `design-file-storage`, which starts from the bytes of a person's files and a draft with one flaw.

## Sources
- Constraint Decay: The Fragility of LLM Agents in Backend Code Generation. Dente, Satriani, Papotti, 2026 (COLM). https://arxiv.org/abs/2605.06445 . 27.28 points. The body also reports 27.48 points for the nine configurations above 50% at the start; use the abstract's figure and do not mix them.
- Architecture Without Architects. Konrad, Adam, Terrenzi, Ayvaz, 2026. https://arxiv.org/abs/2604.04990 . Implicit choices; the three chatbots.
- AI-Generated Smells. Zhu, Tsantalis, Rigby, 2026. https://arxiv.org/abs/2605.02741 . Structure and size of generated systems.
- Your AI wants to nuke your database. Railway, 29 Apr 2026. https://blog.railway.com/p/your-ai-wants-to-nuke-your-database . The platform's account; used for one sentence.
- How Complex Systems Fail. Richard Cook, 1998. https://how.complexsystems.fail/ . Hidden faults; change.

All sources above were opened on 31 December 2026 through a summarizing reader. Check quotations against the page before using them.
