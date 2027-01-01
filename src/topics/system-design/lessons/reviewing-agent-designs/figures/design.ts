/** The constructed design, its review and the numbers behind it. All of it is invented for this lesson. */
export const CROWD = 500_000, ROWS = 5, DOOR = 100, SALES = DOOR / 2, VISIT = 300, PAGES = 20, CORES = 896, USUAL = 575
export const REQUESTS = CROWD * PAGES / VISIT, WRITES = SALES * ROWS, CROWD_CORES = CROWD * 1 / VISIT, DOOR_CORES = DOOR * 1, CALLS = 3 ** 3, SHARDS = 8
export const NEEDED = (USUAL + CROWD_CORES) / .65, EXTRA = Math.round((NEEDED - CORES) / 50) * 50

export type Step = 'promises' | 'arithmetic' | 'parts' | 'absences'
export type Mark = 'bad' | 'extra' | 'sound'
export type Line = {
  n: number; text: string; step: Step; mark: Mark; says: string
  /** the question that finds it */
  ask: string
  alt: string; written: string[]; other: string[]
  /** why the line as written fails; `verdict` is the repair, or for a sound line its reason */
  why?: string; verdict: string; lessons: string[]
}
const fmt = (n: number) => Math.round(n).toLocaleString('en-US')
export const LINES: Line[] = [
  { n: 1, step: 'parts', mark: 'sound', says: 'sound', ask: 'What breaks without the random draw?', text: 'Visitors wait on a page served by the CDN and receive a random place when sales open.', alt: 'first come, first served',
    written: ['A bot arrives 200 ms before everyone else.', 'When sales open, everybody present is given a random place.', 'Being early gained the bot nothing.'],
    other: ['A bot arrives 200 ms before everyone else.', 'Places follow the order of arrival.', 'The bot is first. Speed and automation decide who gets in.'],
    verdict: 'Unusual, and it keeps speed from deciding who gets in.', lessons: ['overload', 'explaining-design'] },
  { n: 2, step: 'parts', mark: 'sound', says: 'sound', ask: 'What breaks without the limit at the door?', text: 'The door admits 100 people a second. Under load, activity records are the first thing dropped.', alt: 'everyone let in',
    written: [`An ordinary evening keeps ${USUAL} cores busy.`, `100 people a second add ${DOOR_CORES}.`, `${USUAL + DOOR_CORES} of ${CORES} cores are busy, and checkout keeps working.`, 'If load still rises, activity records are dropped first and purchases last.'],
    other: [`An ordinary evening keeps ${USUAL} cores busy.`, `All ${fmt(CROWD)} people add about ${fmt(CROWD_CORES)}.`, `About ${fmt(USUAL + CROWD_CORES)} cores would be busy, and there are only ${CORES}. Nobody gets through.`],
    verdict: 'Losing records on purpose looks careless. It protects the sale.', lessons: ['overload'] },
  { n: 3, step: 'promises', mark: 'bad', says: 'breaks P1', ask: 'Which copy is the truth?', text: 'Seat availability is read from the cache, which is the source of truth during the sale.', alt: 'repaired',
    written: ['Ana has bought 14C. Both stores say so.', 'The cache restarts and forgets everything.', 'It is filled again from a seat map made before the sale.', 'Ben is told that 14C is free, and is sold it.'],
    other: ['Ana has bought 14C. Both stores say so.', 'The cache restarts and forgets everything.', 'It is filled again from a seat map made before the sale.', 'Ben’s page says “free”. The database refuses the sale.'],
    why: 'The cache can forget, and nothing after it checks whether its answer is right.',
    verdict: 'Let the database decide. The cache may only display.', lessons: ['caching'] },
  { n: 4, step: 'promises', mark: 'bad', says: 'breaks P1', ask: 'What refuses the second buyer?', text: 'Checkout confirms that the seat is free, then creates the order and issues the ticket.', alt: 'repaired',
    written: ['Ana’s checkout asks: is 14C free? Yes.', 'Ben’s checkout asks the same. Still yes.', 'Ana’s order is created.', 'Ben’s order is created too. Nothing compares the two.'],
    other: ['Ana’s checkout claims 14C if it is free. It is.', 'Ben’s checkout tries the same. No row changes.', 'Ana’s order is created.', 'Ben is told that 14C is taken. A constraint would refuse a second ticket in any case.'],
    why: 'Both checks finish before either order exists, and nothing refuses the second.',
    verdict: 'Claim the seat in one conditional update, with a uniqueness constraint beneath.', lessons: ['concurrency'] },
  { n: 5, step: 'promises', mark: 'bad', says: 'breaks P2 and P3', ask: 'What if it repeats, or stops halfway?', text: 'After the order is created, the server charges the card through the provider and retries on timeout.', alt: 'repaired',
    written: ['The provider charges Ana £60. The reply is lost.', 'The server tries again without a key. That is a new charge.', 'Ben’s card is refused every time. His order already exists.', 'Ana has paid twice. Ben has a valid ticket and has paid nothing.'],
    other: ['The provider reserves £60 for Ana, under a key. The reply is lost.', 'The server asks again with the same key and gets the same answer.', 'Ben’s card is refused. His purchase is cancelled and the seat is free again.', 'Ana’s seat is marked sold, and then her £60 is taken, once.'],
    why: 'A repeated request without a key is a second charge. And a ticket issued before the payment stays valid when no payment comes.',
    verdict: 'One key per purchase, money reserved first, and a recorded workflow that finishes or cancels.', lessons: ['idempotency', 'workflows'] },
  { n: 6, step: 'arithmetic', mark: 'bad', says: 'endangers T1', ask: 'Where does the work wait?', text: 'For resilience, the browser, the server and the client library each make up to three attempts.', alt: 'repaired',
    written: ['The provider refuses every call, or answers too late. The browser makes 3 attempts.', 'For each of them the server makes 3. That is 9.', `For each of those the library makes 3. One click causes up to ${CALLS} calls.`, `At ${SALES} purchases a second that is up to ${fmt(SALES * CALLS)} calls a second, and the provider accepts ${SALES}.`],
    other: ['The provider refuses, or answers too late. The browser makes 1 attempt and waits.', 'The server passes it on once.', 'Only the library tries again: at most 3 calls.', 'A retry budget stops even those while most calls fail.'],
    why: 'Each layer multiplies the attempts of the one before it, when the provider can take least.',
    verdict: 'Retry in one layer only, with a budget.', lessons: ['retry-storms'] },
  { n: 7, step: 'promises', mark: 'bad', says: 'search stays wrong', ask: 'What if it stops halfway?', text: 'After saving the order, the service updates the search index so that results stay current.', alt: 'repaired',
    written: ['Ana buys the last seat. The order is saved.', 'The service crashes before it reaches the search index.', 'An hour later, search still offers a seat.'],
    other: ['Ana buys the last seat. The order and a note about it are saved together.', 'The service crashes. The note is safe in the database.', 'The note is forwarded after the restart, and search catches up.'],
    why: 'Two stores are written one after the other. A crash in between leaves the second one wrong.',
    verdict: 'Save the news with the order, in an outbox, and forward it later.', lessons: ['event-logs'] },
  { n: 8, step: 'arithmetic', mark: 'extra', says: 'not needed, does harm', ask: 'What does this number count?', text: 'Orders are split into eight shards by buyer, to absorb 33,000 writes a second.', alt: 'part removed',
    written: [`${fmt(Math.round(REQUESTS / 1000) * 1000)} a second is the number of requests if everyone is let in.`, `With the door of line 2, orders make ${WRITES} row writes a second.`, `And two buyers of 14C are on different shards in ${SHARDS * (SHARDS - 1)} of ${SHARDS * SHARDS} combinations.`],
    other: ['One database holds every order.', `${WRITES} row writes a second are a small part of what it can take.`, 'Both orders for 14C arrive in the same place, so a constraint can compare them.'],
    why: 'The number counts requests, and few of them write orders. The split also separates the two buyers whom a constraint would compare.',
    verdict: 'Remove it. One leader is enough, and it sees both buyers.', lessons: ['sharding', 'hot-spots'] },
  { n: 9, step: 'parts', mark: 'extra', says: 'not needed', ask: 'What broke without it?', text: 'Checkout and ticketing, two modules of the main program, communicate through a message broker.', alt: 'part removed',
    written: ['Checkout leaves a message for ticketing.', 'The broker stops.', 'Both modules are healthy, and no tickets are made.'],
    other: ['Checkout calls ticketing directly.', 'The ticket is made.', 'No promise and no number has changed. One thing fewer can fail.'],
    why: 'It is one more thing that can stop, and it keeps no promise.',
    verdict: 'Remove it. Inside one program, a function call does the job.', lessons: ['boundaries-services'] },
  { n: 10, step: 'parts', mark: 'sound', says: 'sound', ask: 'Is this an oversight or a decision?', text: 'If the whole region is lost during the sale, the sale stops. There is no second region.', alt: 'second region added',
    written: ['Ana has bought 14C.', 'The region is lost, and selling stops.', 'No seat is sold twice. The sale can go on later.'],
    other: ['Two regions sell the same seats, each from its own database.', 'Ana buys 14C in one. Ben buys it in the other before the news arrives.', 'To prevent this while both sell 14C, every sale would have to wait for the other region.'],
    verdict: 'The brief puts this case out of scope. Stopping keeps P1.', lessons: ['redundancy', 'consensus'] },
  { n: 11, step: 'absences', mark: 'bad', says: 'reaches everything', ask: 'What else can this key do?', text: 'New versions are deployed automatically with the team’s account key.', alt: 'repaired',
    written: ['The key releases a new version.', 'The design does not say what else it opens. It opens everything.', 'One mistaken command deletes the orders and their backups.'],
    other: ['The key releases a new version.', 'It opens nothing else, and it expires within the hour.', 'A mistaken command on the orders is refused.'],
    why: 'The design does not say what the key may do. It can destroy the orders and the backups together.',
    verdict: 'Use a narrow key that lives only as long as the release.', lessons: ['security'] },
  { n: 12, step: 'absences', mark: 'bad', says: 'missing', ask: 'If orders are deleted, when are they back?', text: 'Restoring data: not mentioned.', alt: 'repaired',
    written: ['At minute 3 a mistake deletes the orders, on every copy.', 'Is there a backup that the mistake did not reach? The design does not say.', 'How long would a restore take? Nobody knows.'],
    other: ['At minute 3 a mistake deletes the orders, on every copy.', 'A backup and the saved log are kept under another account.', 'At the last drill, getting everything back took 2 hours and 5 minutes.'],
    why: 'Nobody can say whether lost orders would come back, or when.',
    verdict: 'Backups out of reach of the same mistake, and a restore that has been timed.', lessons: ['backups-recovery'] },
]
export const STEPS: { value: Step; label: string; about: string }[] = [
  { value: 'promises', label: '1. Promises', about: 'Which step keeps each promise, and what defeats it?' },
  { value: 'arithmetic', label: '2. Arithmetic', about: 'Calculate each number again. What does it count?' },
  { value: 'parts', label: '3. Parts', about: 'What broke, or would break, without this?' },
  { value: 'absences', label: '4. Absences', about: 'Which subjects does the design leave out?' },
]
/** The order of the review. */
export const WALK = [4, 3, 5, 7, 8, 6, 9, 1, 2, 10, 11, 12]
