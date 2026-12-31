# Outline: Retrying without charging twice (`idempotency`, 5.2)

**Central question:** If you cannot know whether the charge happened, how can you safely ask again?

One hard idea: the caller names the *intent* once, and the receiver records that name together with the effect. Everything else is a consequence.

## After this lesson the reader can explain
1. Why a call across a network has three outcomes, and why neither retrying nor giving up is safe on its own.
2. Which operations can be repeated without harm as they are, and how some others can be rewritten so that they can.
3. Where an idempotency key must be created, how long it must live, and what goes wrong with a new key per attempt or a key made from the contents.
4. Why the key and the effect have to be saved together, by following the two wrong orders to their losses.
5. What "exactly once" can honestly mean, and why a comparison with the provider's records is still needed.

## Opening
Start on the job from the end of `queues`. A worker asked the payment provider for £60 for seat 14C. The money moved and the worker died before marking the job done. The claim expired and another worker now holds the same job. If it charges, the buyer may pay £120. If it does not, and the first call never arrived, a seat goes out unpaid. The first worker's reply would have settled it, and that reply is gone. (This is the lost reply promised in `request-path`.) Scale, illustrative: if one charge in a thousand loses its reply, 200,000 orders a day leave 200 such cases every day.

## Fixed example
Purchase P-7731, seat 14C, £60. Its first payment attempt has the key `P-7731-charge-1`. The provider's own books are treated as one database in which a charge is a row (a stated simplification: a real provider also has to deal with card networks and banks).

## Sequence

### 1. Yes, no, unknown
- **Point:** the caller sees silence in three different situations and cannot tell them apart.
- **Reasoning:** the request was lost (nothing happened), the receiver stopped midway (something may have happened), or the reply was lost (it all happened). Stripe's own description lists these three. https://stripe.com/blog/idempotency An error reply is not always a no either: Stripe tells callers to treat a 500 as indeterminate, because the operation may have had side effects. https://docs.stripe.com/error-low-level `failover` gave the principle (a timeout means unknown). New here: the caller has to act anyway.
- **So:** more waiting and better networks reduce the number of unknowns and never remove them. The remaining way out is to make asking again harmless.

### 2. Some work can be repeated as it is
- **Point:** repeating is harmless when the operation states a result and harmful when it states a change.
- **Reasoning:** "mark order P-7731 as paid" twice leaves the same row. "Add £60 to the venue's balance" twice does not. Define idempotent here. Rewriting is often the cheapest fix: replace "add £60" by "insert payment P-7731 of £60", let a uniqueness constraint reject the second (from `concurrency`), and compute the balance as a sum.
- **A limit:** harmless repetition is not harmless *lateness*. "Set 14C to held", repeated after 14C was sold, does damage. A repeated write also needs a condition on the current state.
- Reads are safe to repeat. A card charge and an email are neither, and no rewriting changes that. They need a name.
- **Figure 1** here.

### 3. Give the purchase a name before the first attempt
- **Point:** the receiver can recognize a repeat only if the caller says "this is the same request as before".
- **Reasoning:** the provider sees two requests for £60 from the same card. They may be one purchase asked twice, or a buyer who wants a second seat. Only the caller knows. AWS considered deriving the identity from the parameters and rejected it for this reason: two identical requests to launch a server may both be meant. https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/ So the caller chooses an idempotency key.
- **One key for one payment the buyer has approved.** Created once, saved before the first call, reused on every attempt to carry it out, by any worker. A key generated inside the retry loop, or by a worker when it picks up the job, is new each time and protects nothing. In Balcony the key is made from the purchase id and a payment number, `P-7731-charge-1`, saved with the order.
- **The browser too.** The purchase id is created when the checkout page opens, so a double click on "Pay" sends one intent twice.
- **When a new key is right:** the card was declined and the buyer tries another. That is a new intent within the same purchase, so the number rises: `P-7731-charge-2`. With one key for the whole purchase, the provider would replay the stored decline and never try the second card (Stripe's API v1 returns the stored result, including stored errors: https://docs.stripe.com/api/idempotent_requests). The number may rise only after a definite answer to the previous payment. After silence, the old key stays.
- **Same key, different amount:** a mistake by the caller. Both AWS and Stripe answer with an error instead of guessing.
- **Figure 2** here.

### 4. Save the name and the effect together
- **Point:** the record of the key is worth something only if it commits in the same transaction as the effect.
- **Reasoning, the two wrong orders:** record the key first, crash, and the retry is told "already done" although no money moved. Charge first, crash before recording, and the retry charges again. There is no third order. In one transaction, a crash leaves both or neither (from `transactions`). AWS states the same requirement: recording the token and making the change must be all or nothing.
- **Two copies at the same moment.** "Look for the key, then charge" is the check-then-act race from `concurrency`. Insert the key under a uniqueness constraint first, inside the transaction. One copy wins, the other waits or is told to come back (Stripe answers 409 while the first is still running).
- **What the second caller gets:** the same answer as the first, not an error such as "already exists", so its code needs no special path.
- **Figure 3 (signature)** here, after **Check prompt 1**.

### 5. When the effect belongs to somebody else
- **Point:** Balcony cannot put the provider's charge in its own transaction, so it saves its intent, calls with the key, then saves the result. Safety comes from the key being honoured on the other side.
- **Reasoning:** three steps: commit `charging, key P-7731-charge-1`; make the call; commit `paid`. A crash after the first commit or after the call leads to the same action: call again with the same key. Brandur Leach's article splits work in this way, with a transaction on each side of every outside call and a saved point to resume from. https://brandur.org/idempotency-keys
- **When asking again does not help.** No reply: ask again with the same key. A stored error that leaves the outcome open is different. Stripe's API v1 keeps a 500 and returns it to every retry with that key, so repeating never brings an answer, and a new key could charge twice. Look the payment up instead, by the purchase id that Balcony attached to it, and wait for the provider's own messages about it. If neither settles it, it goes to the comparison in section 6. https://docs.stripe.com/error-low-level
- **The chain is as good as its weakest hop.** Browser to Balcony, queue to worker and worker to provider each need the name passed on.
- **If the other side has no keys** (many email senders): choose which mistake is cheaper. A second confirmation email is a nuisance and a missing ticket is a problem, so Balcony may send twice. For money, do not use a provider that offers neither keys nor a way to look up a past request.
- **Naming the result.** Any delivery over a network is either at most once or at least once, as Tyler Treat argues (2015). https://bravenewgeek.com/you-cannot-have-exactly-once-delivery/ "Exactly once" means repeated delivery with a single *effect*, produced by the receiver. A product can offer it inside its own borders. It does not extend to a card charge outside.

### 6. How long to remember, and what catches the rest
- **Point:** a key must outlive the last possible retry. A comparison of records catches what keys miss.
- **Reasoning:** Stripe keeps API v1 keys for at least 24 hours and then treats a reused key as a new request. A job stuck in a dead-letter queue over a weekend and restarted on Monday is about 60 hours old, so it would charge again. Hence a limit: after 24 hours stop retrying and look up what happened, which is Stripe's own instruction. API v2 has a 30-day window. For its own keys Balcony can afford more: 200,000 a day at about 200 bytes for 90 days is 18 million rows, about 3.6 GB. (Arithmetic; row size illustrative.) AWS ties the period to the lifetime of the thing created, plus a margin.
- **Reconciliation:** every night compare Balcony's list of payments with the provider's. Differences come in three kinds: charged and not recorded, recorded and not charged, charged twice. Each has a known repair. It finds bugs, lost keys and mistakes by the provider, which no key prevents. The signal to watch is the number of unexplained differences.
- **Figure 4** (retention), then **Figure 5** (reconciliation).

### 7. One worker is safe
Hand-off.

## Figures
1. **Do it twice.** *Form: small matrix with playable cells.* Six operations (mark order paid; add £60 to a balance; insert payment P-7731 with a unique id; release seat 14C; send an email; read the order) against "run once", "run twice", "run again late, after another change". Clicking a cell plays the operations on a tiny state (order, balance, seat). *Computed.* Start: "add £60" run twice, balance £120. Notice: "release seat 14C" is safe twice in a row and harmful late, after the seat went to someone else.
2. **What does the key name?** *Form: timeline of one buyer's evening with brackets.* Two purchases of a £60 place at a show without numbered seats. *Marks:* purchase P-7740: pay with card 1, declined; pay with card 2, charged but the reply is lost; second click on Pay; retry by a worker. Purchase P-7741, ten minutes later: the same place for a friend, card 2, £60, charged. The reader picks the rule: a new key per request / a key from card, show and amount / one key per purchase / one key per payment the buyer approved. *Computed:* brackets show which marks count as one, and money taken against the £120 intended. *Results to reproduce:* per request £240 (card 2 is charged three times, then the friend's place). From the contents £60 (the friend's place is refused as a repeat). Per purchase £60 (the stored decline is replayed and card 2 is never tried for P-7740). Per approved payment £120. Start: a new key per request. Notice: one rule charges too often and two refuse a payment the buyer wanted. Only the caller knows where one intent ends. Illustrative.
3. **SIGNATURE: the lost reply, with a money counter.** Uses the shared **message stepper**. Specification for this lesson:
   - *Lanes:* Balcony worker; provider; provider's books (two small tables: keys, charges). A large counter shows money taken from the buyer: £0, £60 or £120.
   - *Messages:* `charge £60, key P-7731-charge-1`; inside the provider, `save key` and `save charge` as separately visible steps; `reply: paid`.
   - *Starting state:* no key, reply dropped, first attempt finished. Counter £60, worker shows "unknown". A Retry button is highlighted.
   - *Main control (segmented), how the provider remembers:* no key / key saved first / charge saved first / both in one transaction.
   - *Fault controls:* drop the request, drop the reply, crash the provider between its two steps, deliver a second copy at the same moment. One fault at a time, then Retry.
   - *Second option, off at the start:* "the worker makes a new key for each attempt".
   - *Readouts:* money taken; what Balcony believes; a verdict in words ("charged twice", "told paid, never charged", "charged once").
   - *Results it must reproduce:* no key + dropped reply + retry = £120. Key first + crash + retry = £0 and "already done". Charge first + crash + retry = £120. Together, with any single fault + retry = £60. Together + a second copy = £60, and the second copy waits and receives the same reply. A new key per attempt + dropped reply + retry = £120 in every mode.
   - *Notice:* each wrong order is safe against some faults, so testing with the dropped reply alone does not expose "key saved first".
   - *Stated simplification:* the provider is one database, and a charge is one row.
4. **How long the name is remembered.** *Form: one week on a linear time axis.* A dense cluster of marks in the first hour (the worker's retries), one mark at 60 hours (the job restarted after the weekend, draggable), and a band for the provider's key memory: 24 hours (Stripe API v1, at the start) or 30 days (v2, running off the right edge). *Computed:* whether each attempt meets a remembered key and gets the stored answer, or becomes a new charge. Memory lengths sourced, the jobs illustrative. Notice: every retry by a program falls well inside the day, and the one started by a person does not.
5. **Two lists that should agree.** *Form: two aligned ledgers.* Eight payments, five matching, one of each kind of difference. Selecting a difference shows how it can arise and its repair. Constructed, labelled illustrative. Notice: the case "charged, not recorded" is the opening scene, found a day later.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `idempotent` | Idempotent | Said of an operation that has the same effect whether it is carried out once or several times. |
| `idempotency-key` | Idempotency key | A name the caller gives to one intended action and repeats on every attempt, so the receiver can recognize a repeat. |
| `exactly-once` | Exactly-once effect | Repeated delivery with a single lasting effect, because the receiver recognizes repeats. |
| `reconciliation` | Reconciliation | Regularly comparing two systems' records of the same events and repairing the differences. |

## Terms and ideas assumed
The lost reply (`request-path`); commit, all-or-nothing (`transactions`); check-then-act, uniqueness constraint (`concurrency`); a timeout means unknown (`failover`); worker, claim, at-least-once delivery, dead-letter queue (`queues`).

## Misconceptions
- "Exactly-once delivery can be bought." Delivery repeats. The single effect is the receiver's work.
- "A retry library with automatic keys is enough." It covers retries within one call. A new process that picks up the same job needs the saved key. (Stripe's guidance says the same: persist the key if retries cross process restarts.)

## Check prompts
1. (Before Figure 3) *The provider saves the key, then crashes before saving the charge. What does the retry achieve?* It is told the work is done. The buyer gets a ticket and never pays.
2. (Section 6) *A job that failed on Friday evening is restarted on Monday with its original key. Is that safe?* Not if the provider forgets keys after 24 hours. Look up the first attempt instead of repeating it.

## Self-test questions
1. Why is a timeout on a charge different from a refusal? *After a refusal you know nothing was taken. After a timeout it may have been.*
2. Why not recognize repeats by comparing card, amount and seat? *Two identical requests can both be intended. Only the caller knows whether it is the same intent.*
3. Where should the key be created? *When the buyer approves the payment, and saved before the first call, so that every attempt by any process reuses it.*
4. Why must the key and the effect commit together? *In either order, a crash between them leads to a missing charge or a double one.*
5. Two copies of a request arrive in the same millisecond. What decides? *A uniqueness constraint on the key. Looking first and acting second would let both through.*
6. Why keep reconciling when every call carries a key? *Keys expire, code has bugs and providers make mistakes. Comparison finds errors whatever their cause.*
7. In what sense can a system promise "exactly once"? *Only as one effect from possibly many deliveries, within the part that records the key and the effect together.*

## Contested or unknown
- What a repeat should receive after a failure. Stripe v1 replays the stored response, including a 500. Its v2 tries to complete failed work and returns an updated answer. Both are defensible, and the caller has to know which one it is dealing with.
- "Exactly once" in product descriptions is disputed vocabulary. State the boundary being claimed instead of arguing about the word.

## Optional depth
1. **The same key while the first attempt is still running:** wait, refuse with "try later", or take over an abandoned attempt after a limit, and what each risks.

## Hand-off
A repeated job is now harmless for one worker and one effect. But one sale has to reach email, search and accounting, and each keeps its own records. Next: `event-logs`.

## Sources
- Designing robust and predictable APIs with idempotency. Brandur Leach, Stripe, 2017. https://stripe.com/blog/idempotency. Three kinds of failure, the key.
- Idempotent requests, API reference. Stripe, read December 2026. https://docs.stripe.com/api/idempotent_requests. At least 24 hours in v1, replayed errors, parameter mismatch, v1 against v2.
- Advanced error handling. Stripe, read December 2026. https://docs.stripe.com/error-low-level. A 500 is indeterminate and is replayed in v1, how to reconcile, the 24-hour limit on retries, 409 while running, 30 days in v2, persisting keys.
- Making retries safe with idempotent APIs. Malcolm Featonby, AWS. https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/. Why not a hash, all-or-nothing recording, equivalent responses, how long to keep. (Loaded at this address on 2026-12-31; publication year not shown.)
- Implementing Stripe-like idempotency keys in Postgres. Brandur Leach, 2017. https://brandur.org/idempotency-keys. Transactions around outside calls, saved resume points.
- You Cannot Have Exactly-Once Delivery. Tyler Treat, 2015. https://bravenewgeek.com/you-cannot-have-exactly-once-delivery/. Delivery against effect.
- Dated facts: recheck the three Stripe documentation pages when writing.
