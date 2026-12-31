# Outline: API design: promises you cannot easily take back (`api-design`, 7.2)

**Central question:** What makes an interface easy to use correctly for years?

Hard idea (one): which changes are safe once callers you do not control depend on you. The other topics (errors, lists, long operations) are what the promise has to contain, and each gets only the space that takes.

Sources opened 2026-12-31 unless marked. All Balcony material is illustrative.

## After this lesson the reader can explain
1. The difference between what an interface promises and what its callers rely on, and what a designer can do about the gap.
2. Which changes to requests, replies and events are compatible, why the rules differ by direction, and why a compatible change can still do harm.
3. What an error reply must tell a program so that it does the right thing next.
4. Why page numbers give wrong lists when data changes, and what a cursor fixes and does not.
5. How a breaking change is made anyway, and what keeping old versions costs.

## Opening
Pick up from `boundaries-services`: two sides of a boundary depend on what they promise each other. Until now both sides belonged to Balcony, so a mistake could be fixed by editing both. Balcony now has a public API (reminder: the set of requests other programs may send it), and outside venues have built on it.

The failure: Balcony changes the order of `GET /events` so that popular events come first. No field changes, no error appears, and the documentation never mentioned an order. In one theatre, the screen above the door shows the wrong show. Its program had always taken the first event in the list as the next one to start, and that had always been right.

Who broke the promise? Nobody had made one. Yet the theatre is right that something it relied on was taken away.

## Sequence

### 1. Callers rely on more than you promised
- **Point:** the contract is what an interface promises. What callers rely on is wider, and the gap grows with the number of callers.
- **Reasoning:** tell what happened at the theatre, then separate two questions. *Did Balcony break its contract?* No: an order was never promised, so the change was compatible. *Did it do harm?* Yes. Hyrum's law explains why this is normal: with enough users of an API, what the contract promises stops mattering, and "all observable behaviors of your system will be depended on by somebody" (Hyrum Wright, https://www.hyrumslaw.com/). This includes order, speed, the wording of an error, and an id that happens to increase.
- **A usable rule:** judge compatibility against the contract, or no change would ever be allowed. Then treat the gap as a risk of its own, with three tools: expose less, so there is less to rely on (section 2); promise plainly what callers need to know, including "the order may change" (sections 3 and 4); and find out who uses what and release in stages (`safe-releases`), as with any change that may be wrong. Google's published rules point the same way: they forbid changes in visible behaviour "likely to break reasonable user code". https://google.aip.dev/180

### 2. Shape it around the caller's task
- **Point:** an interface that mirrors your tables hands every caller your internal design.
- **Reasoning:** a partner wants "sell these two seats to this person". If the API offers holds, orders, payments and tickets as four tables to edit, the partner must know the right sequence, must handle a crash in the middle, and is broken by any redesign of those tables. A partner's program that stops after the third call has taken the buyer's money and issued no ticket. One request that states the task keeps the sequence, the transaction and the workflow on Balcony's side. This is hiding a decision, from the previous lesson, applied to strangers.
- **Evidence:** Stripe's first API (2011) had a card token and a charge. New payment methods that needed an action by the customer, or took days to settle, were fitted onto it. Between 2011 and 2018 the charge grew from 11 to 36 properties, and from 5 to 14 parameters to create one. In one flow, a customer could approve a payment at the bank and lose the connection before the shop's server made the second call; no charge existed, and the money was returned hours later. The redesign began from the task: one object that stands for the intention to collect a payment and says what is needed next. Five people designed it in three months. Bringing it to users took almost two years. https://stripe.dev/blog/payment-api-design
- Use the last two numbers as the lesson's theme: designing the interface was the short part.
- **Cost:** a task-shaped API serves unforeseen uses badly. Partners will ask for parts of it, and each addition is another promise.
- **Figure:** 1.

### 3. Every reply should say what to do next
- **Point:** the caller is a program, so an error that does not decide its next step will be handled wrongly.
- **Reasoning:** after any failure a caller has four options: send the same request again now or shortly, wait and then send it, change the request, or give up and ask a person. The reply should pick one. "Something went wrong" makes some clients never retry and others retry forever, which feeds the loop from `retry-storms`.
- So limits and safe repetition belong in the contract. A refused request says how long to wait: HTTP has a standard field for it, `Retry-After`, in seconds or as a date (RFC 9110, section 10.2.3). For requests that create something, the contract must state the rules of the idempotency key, such as how long it is remembered and what a repeat returns (`idempotency` gave Stripe's as an example; one clause, no list).
- State the case with no reply at all: the outcome is unknown, so repeat with the same key (`idempotency`).
- **Figure:** 2.

### 4. Answers that take time, and lists that move
- **Point:** two promises go wrong silently, because the data or the work outlives one request.
- **Long operations:** an organizer cancels a show and asks for 20,000 refunds. At 50 a second that takes 400 seconds, nearly seven minutes, and connections are cut long before. The caller is then left not knowing what happened. So accept the job, return its id at once, and let the caller ask for its state. HTTP's 202 reply is described as "intentionally noncommittal": accepted is not done (RFC 9110, 15.3.3). A hundred refunds take two seconds, and there the plain reply is simpler and fine. Google's public API rules use about 10 seconds as the point where a method should work this way. https://google.aip.dev/151
- **Lists:** an accounting program reads all orders, newest first, one page at a time. Two orders arrive between its first and second request. With page numbers, everything shifts by two, and the last two orders of page 1 return at the top of page 2. A deletion does the opposite and hides one. With a cursor ("give me what comes after order 1009") the place is fixed by an item. It is also cheaper: to skip 100,000 rows the database still has to read them, whereas an index finds the cursor directly. https://use-the-index-luke.com/no-offset
- **What a cursor does not give:** a jump to page 57, or a frozen picture. New items at the front are not seen on this pass, and if the sort value itself can change (last updated, price), an item can still be missed or repeated. Sort by something that never changes, with a unique tie-breaker.
- **Figure:** 3.

### 5. What may change without asking
- **Point:** a change is compatible if it keeps every promise in the contract, and the direction of the data decides which changes qualify.
- **Reasoning:** take requests and replies separately. In a **request**, the caller writes and Balcony reads. Accepting more is safe (a new optional field with a default that behaves as before); demanding more is breaking (a new required field). In a **reply**, Balcony writes and the caller reads. Adding a field is safe if callers ignore what they do not know, so say in the documentation that they must. Removing, renaming or changing the meaning of a field is breaking. Google's rules agree on these points, and add that changing a default is breaking. https://google.aip.dev/180
- **The kind that hurts most:** same name, same type, new meaning. If `total` starts to exclude the booking fee, nothing fails. The books are wrong until somebody compares them.
- A new value in a known field (`status: pending_review`) looks like an addition. It breaks a caller that believed the list was complete, so announce from the start that values may be added.
- **Figure:** 4 (signature).

### 6. Making a breaking change anyway
- **Point:** put the new beside the old, move callers over, and remove the old only when nobody uses it.
- **Reasoning:** many breaks in Figure 4 vanish when the change becomes an addition: `starts_at` beside `start`, `sort=popular` as an option, a new field for the total without fees. When this no longer works, keep versions. Stripe fixes each account to the version current at its first request. The core of its code knows only the newest form, and small modules translate replies backwards, one version at a time. By 2017 it had made "almost a hundred backwards-incompatible upgrades" in about six years and still served every version since 2011. https://stripe.com/blog/api-versioning . Since late 2024 it groups breaking changes into two major releases a year, with monthly additions between them. https://docs.stripe.com/api/versioning
- **What cannot be hidden from old callers:** some changes exist because Balcony needs something new. If `phone` becomes optional, old callers go on working and Balcony still has no phone number. If some orders must now wait for review, a caller that knows only `confirmed` and `failed` has to be told something, and `confirmed` would be a lie. An addition cannot meet such a need. It takes a date, a conversation, and a check on who has moved.
- **Cost:** each old version is code to keep, test and secure. Removal needs three things: knowing who still calls it, a date, and patience. For internal callers it may be cheaper to edit them all; versions are for callers you cannot edit.
- **Events have a longer memory:** an event in the log from `event-logs` may be read by a program that did not exist when it was written. So a new reader must understand old events, and during a release old readers must survive new ones. A stored event cannot be edited into the new form. The same additive rules apply for as long as the log keeps the events. That is a week for a log kept seven days, and years for one kept as the permanent record.

### 7. Call, event or callback, and callers that are agents
- **Point:** the way of asking is a smaller choice than the promise, and it follows from who needs to wait.
- **Small table (one, as a figure-free table):**

| Style | Fits when | What the promise must add |
|---|---|---|
| Call (request and reply) | The caller cannot continue without the answer | Time limit, errors, safe repeat |
| Event in a log | Many readers, now or later, and the sender does not care who | Order, how long events are kept, additive change |
| Callback (webhook) | An outside caller waits for something slow | Duplicates and late arrival, proof of who sent it, a way to ask for the current state |

- **Agents, one paragraph:** an agent reads the descriptions each time and chooses a call from them, so names, errors and result sizes are part of how well it works. Anthropic's engineering advice (Sep 2025) is to avoid merely wrapping existing endpoints, to offer a few tools shaped around tasks, to write errors that say how to correct the call, and to limit the length of results. https://www.anthropic.com/engineering/writing-tools-for-agents . It is the same advice as in sections 2 to 4. An agent can adapt to a renamed field. It will not notice a changed meaning.

## Figures

Shared components: none in this lesson.

1. **Four calls or one.** *Form: two parallel tracks of calls with the state left behind.* A partner sells 14C and 14D. Upper track, table-shaped: create hold, create order, create payment, create tickets. Lower track, task-shaped: "sell these two seats to this person", with a key.
   - *Reader changes:* where the partner's program stops (after call 1, 2, 3, 4). Starting state: after call 3. On the lower track the program stops at the same moment, after sending its one call.
   - *Shown:* the seats, the order, the buyer's money and the tickets, for each track. *Rule-based, illustrative.* After 1: two seats held until the hold runs out after 10 minutes. After 2: also an unpaid order, which outlives the hold. After 3: the buyer has paid, has no tickets, and the seats go back on sale when the hold ends. After 4: complete. Lower track, always: Balcony finishes or undoes the purchase itself, and the partner learns the result by repeating the call with the same key.
   - *Notice:* with four calls, a stranger's program carries Balcony's promises and has to finish its work.

2. **Two ways to say no.** *Form: real reply text, side by side, static.* Two situations, each with a vague and a precise body. Words a program can act on are highlighted, and its next action stands beneath.
   - *Seat taken.* Vague: `400 "Something went wrong"`, next: sends the same request again, for ever. Precise: `409 seat_taken, seats: ["14C"], retry: false`, "choose other seats", next: offers other seats.
   - *Too many requests.* Vague: the same `400 "Something went wrong"`, next: sends it again at once. Precise: `429 rate_limited`, `Retry-After: 20`, "the same request may be sent again", next: waits 20 s and repeats.
   - *Illustrative.* Notice: the vague replies are identical, so no program could react to both correctly.
   - *Computed.* Expected: page number after two insertions returns 1010, 1009, 1008, 1007, so 1010 and 1009 are repeated. After the deletion it returns 1007 to 1004, so 1008 is never seen. The cursor returns 1008 to 1005 in all three cases.
   - Readout: seen twice, never seen. Notice: no error is raised in either wrong case.

4. **Signature. Eight changes, five clients.** *Form: a wall of five running client screens.* One change is released and every client re-runs its last request.
   - *Clients, each drawn as what its user sees:*
     - **Venue website:** shows name, `start` and price; ignores unknown fields.
     - **Phone app, old release:** shows `start` and `total`, places orders, and knows a closed list of status values.
     - **Partner's ordering program:** sends event, seats and email; treats any status other than `confirmed` as a failure and orders again with a new key.
     - **Door screen:** shows the first event in the list as "next".
     - **Accounting export:** adds up `total`, 80 requests a second (partners have their own agreed limits, higher than the 10 a second for an ordinary client in `overload`).
   - *States:* works (quiet); stops with an error (`--warn`); **works and is wrong** (`--bad`, labelled "wrong, no error"). The third is the subject of the figure and should be the strongest mark. A fourth result belongs to Balcony and appears on a strip of its own under the wall: "callers work, **Balcony does not get what it wanted**".
   - *Reader changes:* pick a change; switch "add beside the old" on or off. Starting state: "reorder the list", switch off, so the opening's failure is visible at once.
   - Each change carries a small label judged against the contract: "keeps the contract" or "breaks it".
   - *Outcomes with the switch off* (everything not listed works), and with it on:

   | Change | Contract | Stops with an error | Wrong, no error | With "add beside the old" |
   |---|---|---|---|---|
   | Add reply field `map_url` | keeps | none | none | the same |
   | Rename `start` to `starts_at` | breaks | website, app | none | both fields sent; all work |
   | Add optional request field `note` | keeps | none | none | the same |
   | Make request field `phone` required | breaks | app, ordering program | none | optional; callers work, **Balcony has no phone number for their orders** |
   | New status `pending_review` | breaks, since the list was not announced as open | app | ordering program (orders again) | sent only to callers on the new version; callers work, **Balcony cannot review orders from the others without telling them something untrue** |
   | `total` no longer includes the fee | breaks | none | app (wrong price shown), accounting | new field `total_before_fee`; all work |
   | Reorder the event list | keeps, and still does harm | none | door screen | `sort=popular` as an option; all work |
   | Limit lowered from 100 to 20 requests/s | breaks | accounting | none | applies to new callers only; callers work, **the old load stays** |

   - *Computed* from each client's stated dependencies; clients and API are *illustrative*. A tap on a client lists what it relies on, marked "documented" or "observed".
   - *Notice:* removals are loud and changed meanings are silent. Adding beside the old saves every caller, but where Balcony needs something new from callers, it does not get it.
   - A counter of old forms still to be maintained rises with the switch (rename, status, total and limit each add one).

## Terms introduced here
| key | term | definition |
|---|---|---|
| `api-contract` | Contract (of an API) | What an interface promises its callers: the requests, replies, errors, limits and guarantees it will keep. |
| `compatible-change` | Compatible change | A change that keeps every promise in the contract, so a caller relying only on those promises needs no change. |
| `breaking-change` | Breaking change | A change that withdraws or alters something the contract promised. |
| `hyrums-law` | Hyrum's law | With enough users, every observable behaviour of an interface is relied on by somebody, whatever was promised. |
| `cursor` | Cursor | A marker for a place in a list, usually the last item received, used to ask for what comes after it. |
| `api-version` | API version | A named form of an interface that is kept available so that existing callers need not change. |
| `webhook` | Webhook (callback) | A request that your system sends to an address the caller registered, to report that something has happened. |

## Terms and ideas assumed
API (`request-path`); index as a sorted copy (`indexes`); idempotency key, unknown outcome (`idempotency`); event, log, replay (`event-logs`); retry loops (`retry-storms`); rate limit (`overload`); old and new versions side by side (`safe-releases`); module, information hiding (`boundaries-services`); "pending" shown honestly (`queues`).

## Misconceptions
- "If the documentation did not promise it, changing it is safe." It keeps the contract, and somebody's program still breaks.
- "Adding something can never break a caller." A required field, or a new value in a list the caller thought complete, does.
- "An error is the worst outcome." A wrong answer without an error lasts longer and costs more.

## Check prompts
1. *(before Figure 4)* Balcony keeps the field `total` but stops including the booking fee in it. Which caller finds out first? *None of them, from the software. Every reply is still valid. Somebody notices when the books do not match.*
2. *(section 4)* A program reads orders newest first by page number. Two orders arrive after page 1. What does page 2 contain? *Its first two entries are the last two of page 1, because everything moved down by two.*

## Self-test questions
1. Why is adding an optional request field safe and adding a required one not? *Existing callers do not send it. The first has a default that behaves as before; the second rejects requests that were correct yesterday.*
2. A theatre's screen breaks when an undocumented order changes. What could the API have done earlier? *Document the order or state that there is none, and offer an explicit sort option, so callers have something promised to rely on.*
3. What should a reply for "too many requests" contain, and why? *That the same request may be sent later, and how long to wait. Without it, clients guess, and quick retries add to the load.*
4. Why does a cursor survive insertions when a page number does not? *It names an item, and "after this item" does not move when others arrive. A page number counts from the start, which does.*
5. Why are events harder to change than replies? *Old events stay as they were written for as long as the log keeps them, so readers must understand every form still in it.*
6. When is keeping old versions the wrong tool? *When you can find and edit every caller yourself, as inside one program.*
7. Why expose "buy these seats" instead of the tables for holds, orders and payments? *The caller states the goal, the correct sequence stays on your side, and the tables can change without breaking anyone.*

## Contested or unknown
- How long an old version should live is a business decision with no agreed figure. Stripe's practice is one of the most generous published; most companies promise far less.
- Hyrum's law is an observation from experience, not a measured result.
- Advice on interfaces for agents is recent and comes largely from companies that sell the models.

## Optional depth
1. **How Stripe serves old versions:** the current reply passes through a chain of small transformations, newest to oldest, until it matches the caller's version. The article's example turns a newer `status` field back into the older true-or-false `verified`. Changes with side effects do not fit this scheme and are avoided.

## Hand-off
A contract can now stay fixed for years. Behind it, almost everything will have to change. Balcony's orders share a database with everything else, so another team's mistake or heavy query reaches ticket sales, and the orders team wants to move them out while tickets are being sold and partners keep calling. The contract can stay fixed while everything behind it changes. How is that done without stopping? Next: `live-migration`.

## Sources
- Hyrum's Law. H. Wright. https://www.hyrumslaw.com/ . The law and its wording.
- Stripe's payments APIs: The first 10 years. M. Bu, 15 Dec 2020. The curriculum's stripe.com address redirects to https://stripe.dev/blog/payment-api-design . Growth of the charge, the lost-connection flow, team and time of the redesign.
- APIs as infrastructure: future-proofing Stripe with versioning. B. Leach, 5 Aug 2017. https://stripe.com/blog/api-versioning . Fixed versions, translation modules, almost a hundred breaking upgrades.
- Stripe API reference, Versioning. https://docs.stripe.com/api/versioning . Two major releases a year since 2024-09-30. Recheck when writing, since the page changes.
- API Improvement Proposals 180 (backwards compatibility) and 151 (long-running operations). Google. https://google.aip.dev/180 ; https://google.aip.dev/151 . Compatibility rules, the wording on visible behaviour, the 10-second rule of thumb.
- RFC 9110, HTTP Semantics. IETF, 2022. https://www.rfc-editor.org/rfc/rfc9110.html . 202 and Retry-After, text read directly.
- We need tool support for keyset pagination. M. Winand, 2014, updated 2023. https://use-the-index-luke.com/no-offset . Why skipping rows is slow and drifts.
- Writing effective tools for agents. Anthropic, 11 Sep 2025. https://www.anthropic.com/engineering/writing-tools-for-agents . Agents as callers.
