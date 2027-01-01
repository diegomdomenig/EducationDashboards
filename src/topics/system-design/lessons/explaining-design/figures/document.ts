import { BUY, CORES, coresForAll, CROWD, crowdCores, door, doorCores, inside, orderRows, PAY, ROWS, saleMinutes, SEATS, USUAL, WORK } from './sale'

export type Kind = 'decided' | 'calculated' | 'shown' | 'assumed' | 'open'
export const KINDS: Record<Kind, { name: string; color: string }> = {
  decided: { name: 'A decision', color: 'var(--s7)' }, calculated: { name: 'Calculated', color: 'var(--s1)' }, shown: { name: 'Built in an earlier lesson', color: 'var(--s3)' },
  assumed: { name: 'Assumed', color: 'var(--s4)' }, open: { name: 'Open question', color: 'var(--s5)' },
}
export type Claim = { id: string; kind: Kind; text: string; tag?: string; note: string; sum?: string; lesson?: string }
export type Block = { title: string; parts: { lead?: string; claims: Claim[] }[] }
const n = (v: number) => Math.round(v).toLocaleString('en-US'), about = (v: number, to: number) => n(Math.round(v / to) * to)

export const BLOCKS: Block[] = [
  { title: 'Problem', parts: [
    { claims: [{ id: 'crowd', kind: 'assumed', text: `${n(SEATS)} seats for one very famous artist go on sale, and about ${n(CROWD)} people arrive within a minute.`, note: 'The seats are known. The crowd is a forecast, and nobody can check it before sales open.', lesson: 'estimating-load' }] },
    { lead: 'Goals', claims: [
      { id: 'p1', tag: 'P1', kind: 'decided', text: 'A seat is sold at most once.', note: 'Two people cannot both sit in 14C, and no apology repairs that. So the promise has no exceptions.', lesson: 'requirements' },
      { id: 'p2', tag: 'P2', kind: 'decided', text: 'No buyer’s money is kept, or left reserved, without a ticket.', note: 'Money is reserved only while a purchase is under way. If no ticket comes of it, Balcony cancels the reservation or returns the money. The buyer’s bank may then take days to show it.', lesson: 'workflows' },
      { id: 't1', tag: 'T1', kind: 'decided', text: 'The site stays usable for everyone who has been let in: 99% of their requests are answered within a second.', note: 'T for target: a level to reach that may be missed now and then. People who are still waiting are not counted.', lesson: 'reliability-targets' },
      { id: 'honest', tag: '', kind: 'decided', text: 'Everybody learns within minutes whether there is still a seat for them.', note: `${n(CROWD - SEATS)} people will leave without a ticket whatever is built. The design can decide how soon they know.`, lesson: 'overload' }] },
    { lead: 'Non-goals', claims: [
      { id: 'order', kind: 'decided', text: 'Serving people in the order in which they arrived.', note: 'Many will expect it, so it has to be said. Within one minute, order of arrival mostly measures connection speed and automation.', lesson: 'overload' },
      { id: 'all', kind: 'decided', text: 'Letting everybody in.', note: 'Most of them could only watch the seats disappear.', lesson: 'overload' },
      { id: 'map', kind: 'decided', text: 'A live seat map for people who are still waiting.', note: 'It would be pleasant, and it would cost work for people who cannot buy yet.', lesson: 'caching' },
      { id: 'region', kind: 'decided', text: 'Carrying on if the whole region is lost.', note: 'Losing one building is covered. Losing all three stops the sale, and it is held another day.', lesson: 'redundancy' }] }] },
  { title: 'Estimate', parts: [{ claims: [
    { id: 'visit', kind: 'assumed', text: 'A visit is 20 requests over 5 minutes, and each keeps a processor core busy for 50 ms.', note: 'So a visit costs one second of one core. These are ordinary visits. Nobody has watched people buy in a rush like this one.', lesson: 'estimating-load' },
    { id: 'crowdCores', kind: 'calculated', text: `Let in all at once, the crowd needs about ${about(crowdCores, 100)} cores. Of ${CORES}, ${USUAL} are already busy.`, note: 'Most people have to wait outside, whatever else the design does. The 896 cores are what remains if one building is lost.', sum: `${n(CROWD)} visits × 1 second ÷ 300 seconds = ${about(crowdCores, 1)} cores`, lesson: 'overload' },
    { id: 'pay', kind: 'assumed', text: `The payment provider takes ${PAY} charges a second for this sale.`, note: 'That is the agreed limit, beside Balcony’s ordinary orders, and a charge here means one whole purchase. Balcony has never come near it, so nobody has seen it work.', lesson: 'overload' },
    { id: 'half', kind: 'assumed', text: 'Half of the people admitted buy a ticket.', note: 'A guess. This number matters most, because the speed of the door follows from it.', lesson: 'overload' },
    { id: 'rate', kind: 'calculated', text: `So ${n(door)} people a second can be admitted. About ${n(inside)} are inside at once, and ${n(USUAL + doorCores)} cores are busy.`, note: `If every hold is paid for, the last payment comes about ${n(saleMinutes(BUY))} minutes after the sale opens. A faster door would only make the line at the checkout longer.`, sum: `${PAY} ÷ ½ = ${n(door)} a second; ${n(door)} × 300 s = ${n(inside)}; ${USUAL} + ${n(doorCores)} = ${n(USUAL + doorCores)} cores; 5 min inside + ${n(SEATS)} ÷ ${PAY} s ≈ ${n(saleMinutes(BUY))} min`, lesson: 'latency-throughput' },
    { id: 'five', kind: 'assumed', text: `An order changes about ${ROWS} rows.`, note: 'Counting every change of state could give 10. The conclusion below is the same.', lesson: 'replication' },
    { id: 'rows', kind: 'calculated', text: `So orders add about ${n(orderRows)} row writes a second.`, note: 'One database machine takes thousands. This number removes a part from the design.', sum: `${PAY} orders × ${ROWS} rows = ${n(orderRows)} a second`, lesson: 'sharding' }] }] },
  { title: 'The simplest version', parts: [{ claims: [
    { id: 'simple', kind: 'shown', text: 'Balcony as it is: choose a seat, hold it, pay, receive the ticket.', note: 'On an ordinary evening this is enough. It is the version that every addition has to improve on.', lesson: 'workflows' }] }] },
  { title: 'What breaks', parts: [{ claims: [
    { id: 'b1', tag: 'a', kind: 'shown', text: 'The servers fill up before any seat is contested, and nobody finishes a purchase.', note: 'Every answer comes too late, and goes to somebody who has already reloaded the page.', lesson: 'overload' },
    { id: 'b2', tag: 'b', kind: 'shown', text: 'Two buyers want the same seat.', note: 'Both see it free, and both are right when they look.', lesson: 'concurrency' },
    { id: 'b3', tag: 'c', kind: 'shown', text: 'A payment goes through and its reply is lost.', note: 'Silence can mean that the money was taken or that it was not.', lesson: 'idempotency' },
    { id: 'b4', tag: 'd', kind: 'shown', text: 'A purchase stops halfway, or its hold ends while the payment is under way.', note: 'No transaction covers both Balcony’s database and the payment provider.', lesson: 'workflows' }] }] },
  { title: 'Design', parts: [{ claims: [
    { id: 'page', tag: '1', kind: 'shown', text: 'A waiting page delivered by the CDN. It shows one number: “now admitting up to place N”.', note: 'Prevents (a). Half a million browsers asking for the same number is a job for the CDN, and Balcony’s servers see none of it.', lesson: 'cdn' },
    { id: 'draw', tag: '2', kind: 'decided', text: 'A draw among everybody signed in and present when sales open. Later arrivals follow behind.', note: 'Needed because of the door: if most people wait, something has to decide who goes first. The CDN checks each visitor’s sign-in and signs one place per account, by a small program at the edge, so more tabs bring no more places. Balcony’s servers could not do this work in the first minute.', sum: `${n(CROWD)} requests × 50 ms ÷ 60 s = ${n(CROWD * WORK / 60)} cores; only ${CORES - USUAL} are free`, lesson: 'overload' },
    { id: 'door', tag: '3', kind: 'shown', text: `A door that admits ${n(door)} people a second, and fewer when pages slow down.`, note: 'Prevents (a). It checks the signed place, so changing the number on the page gains nothing. It stays open until holds and payments cover every seat.', lesson: 'overload' },
    { id: 'hold', tag: '4', kind: 'shown', text: 'A hold of 10 minutes, taken in one conditional update and extended once, by 2 minutes, when the buyer pays.', note: 'Prevents (b). A hold that ends unpaid frees its seat for the next people in the draw, so a small second sale follows about ten minutes later.', lesson: 'concurrency' },
    { id: 'rule', tag: '', kind: 'shown', text: 'Beneath it, a rule in the database: at most one valid ticket for a seat.', note: 'With it, P1 does not depend on any program being correct.', lesson: 'concurrency' },
    { id: 'key', tag: '5', kind: 'shown', text: 'A key on every request to the payment provider, the same one on every repeat.', note: 'Prevents (c). The provider recognizes the repeat and returns its first answer.', lesson: 'idempotency' },
    { id: 'steps', tag: '6', kind: 'shown', text: 'A recorded purchase: reserve £60, mark the seat sold and create the ticket, take the money, send the email.', note: 'Prevents (d). Everything that can be refused comes before the money is taken. The buyer hears that the seat is hers as soon as it is marked sold. Another machine can continue from the record.', lesson: 'workflows' },
    { id: 'late', tag: '', kind: 'decided', text: 'The seat is sold only if the hold is still this buyer’s. If not, the buyer loses the seat and is not charged.', note: 'Settles (d) for a payment whose answer comes too late. It decides how a person is treated, so it has to be written down.', lesson: 'workflows' },
    { id: 'first', tag: '7', kind: 'shown', text: 'Purchases are served before browsing. Records of what visitors looked at are dropped first.', note: 'Protects T1 when something is slow for a reason nobody foresaw.', lesson: 'overload' }] }] },
  { title: 'What was rejected', parts: [{ claims: [
    { id: 'rShard', kind: 'calculated', text: 'Splitting orders over several machines.', note: `${n(orderRows)} row writes a second fit on one. And a contested seat is one row, on however many machines.`, lesson: 'hot-spots' },
    { id: 'rBuy', kind: 'calculated', text: 'Servers for everybody.', note: `About ${about(coresForAll, 50)} cores for a few minutes, nearly four times what there is, so that 96% of the people can watch the seats go.`, sum: `(${about(crowdCores, 1)} + ${USUAL}) ÷ 65% busy = ${about(coresForAll, 50)} cores`, lesson: 'overload' },
    { id: 'rFirst', kind: 'decided', text: 'First come, first served.', note: 'It rewards fast connections and programs that click within a millisecond.', lesson: 'security' },
    { id: 'rCache', kind: 'shown', text: 'Selling from the cached seat map.', note: 'The copy can be seconds old. It may turn people away early, and it may never decide a sale.', lesson: 'caching' },
    { id: 'rCharge', kind: 'decided', text: 'Charging first and assigning seats afterwards.', note: 'The closest rival. No race and no hold. Rejected because these seats differ in price and view, and buyers want to choose.', lesson: 'comparing-options' }] }] },
  { title: 'Risks and open questions', parts: [{ claims: [
    { id: 'qHalf', kind: 'open', text: 'What if more than half of those admitted buy, or far fewer?', note: `A line forms at the checkout, or the sale takes longer: about ${n(saleMinutes(.25))} minutes if a quarter buy. No seat is lost either way, as long as the door follows the payments that really arrive.`, lesson: 'overload' },
    { id: 'qPay', kind: 'open', text: `Does the provider really manage ${PAY} charges a second for ten minutes?`, note: 'Nobody at Balcony knows. Ask them also whether they count purchases or requests, since each purchase sends at least two: one to reserve the money and one to take it.', lesson: 'verifying-designs' },
    { id: 'qBots', kind: 'open', text: 'How many places in the draw will belong to bots?', note: 'One place per account stops extra tabs. It does not stop somebody with a thousand accounts.', lesson: 'security' },
    { id: 'qDown', kind: 'open', text: 'What do people see if the payment provider or the CDN is down?', note: 'Without the provider, the door should close and the people inside need a true sentence. Without the CDN, nobody new even reaches the waiting page. Nobody has written either answer.', lesson: 'timeouts' }] }] },
]
export const CLAIMS = BLOCKS.flatMap((b, block) => b.parts.flatMap(p => p.claims.map(c => ({ ...c, block }))))
export const claim = (id: string) => CLAIMS.find(c => c.id === id)!
export const unchecked = (k: Kind) => k === 'assumed' || k === 'open'

/** The same claims in the order of a conversation. `ask` is the question that brings a claim out. */
export type Line = { id: string; say?: string; ask?: string }
export const STAGES: { name: string; from: number; to: number; lines: Line[] }[] = [
  { name: 'Clarify', from: 0, to: 5, lines: [{ id: 'crowd', say: '20,000 seats, 500,000 people' }, { id: 'p1', say: 'A seat is sold at most once' }, { id: 'p2', say: 'No money without a ticket' }, { id: 't1', say: 'The site stays usable' }] },
  { name: 'Estimate', from: 5, to: 10, lines: [{ id: 'crowdCores', say: `Everybody at once: ${about(crowdCores, 100)} cores` }, { id: 'pay', say: `The provider takes ${PAY} a second` }, { id: 'half', say: 'A guess: half of those let in buy' }, { id: 'rate', say: `So admit ${n(door)} people a second` }] },
  { name: 'Sketch', from: 10, to: 20, lines: [{ id: 'simple', say: 'Choose, hold, pay, receive' }, { id: 'page', say: 'A waiting page on the CDN' }, { id: 'draw', say: 'A draw decides who goes first' }, { id: 'order', ask: 'Why not in order of arrival?' }, { id: 'qBots', say: 'Risk: bots in the draw' }, { id: 'door', say: 'The door, 100 a second' }, { id: 'rBuy', ask: 'Why not buy more servers?' }, { id: 'qHalf', say: 'Risk: how many really buy?' }] },
  { name: 'Deepen', from: 20, to: 35, lines: [{ id: 'b2', say: 'Two buyers want one seat' }, { id: 'hold', say: 'A hold, in a single update' }, { id: 'rule', say: 'A database rule beneath it' }, { id: 'rows', ask: 'How many row writes is that?' }, { id: 'rShard', ask: 'Why not split the orders?' }, { id: 'rCharge', ask: 'Why not charge first?' }, { id: 'b4', say: 'A purchase can stop halfway' }, { id: 'steps', say: 'Reserve, sell, take, send' }] },
  { name: 'Stress', from: 35, to: 45, lines: [{ id: 'b3', say: 'The provider’s reply is lost' }, { id: 'key', say: 'The same key on every repeat' }, { id: 'late', ask: 'What if the answer comes late?' }, { id: 'qDown', ask: 'What if the provider is down?' }, { id: 'region', ask: 'What if the region is lost?' }, { id: 'first', say: 'Under load, purchases first' }] },
]
