/** What the database (and the payment provider) hold after a purchase of two seats stops at a given point. Pure, no drawing. */
export type Mode = 'separate' | 'together'
export type Step = 'order' | 'ticketC' | 'ticketD' | 'seatC' | 'seatD' | 'charge' | 'commit'
export const LABEL: Record<Step, string> = { order: 'Order', ticketC: 'Ticket 14C', ticketD: 'Ticket 14D', seatC: '14C sold', seatD: '14D sold', charge: 'Charge', commit: 'Commit' }
export const steps = (mode: Mode, card: boolean): Step[] => ['order', 'ticketC', 'ticketD', 'seatC', 'seatD', ...card ? ['charge' as const] : [], ...mode === 'together' ? ['commit' as const] : []]
export type State = Record<'order' | 'ticketC' | 'ticketD' | 'seatC' | 'seatD' | 'paid', boolean>
/** `joins` are pairs of facts that should agree. A pair of two absent facts agrees and is not drawn. */
export type Ending = { state: State; kept: Step[]; lost: Step[]; joins: { key: 'pay' | 'orderC' | 'orderD' | 'seatC' | 'seatD'; ok: boolean; shown: boolean }[]; broken: boolean; title: string; words: string }

export function ending(mode: Mode, card: boolean, stop: number): Ending {
  const done = steps(mode, card).slice(0, stop), committed = done.includes('commit')
  // The one rule: a database change counts if a commit record covers it. A charge is kept by somebody else and always counts.
  const counts = (s: Step) => done.includes(s) && (s === 'charge' || mode === 'separate' || committed)
  const state: State = { order: counts('order'), ticketC: counts('ticketC'), ticketD: counts('ticketD'), seatC: counts('seatC'), seatD: counts('seatD'), paid: counts('charge') }
  const pair = (key: Ending['joins'][number]['key'], a: boolean, b: boolean) => ({ key, ok: a === b, shown: a || b })
  const joins = [...card ? [pair('pay', state.paid, state.order)] : [], pair('orderC', state.order, state.ticketC), pair('orderD', state.order, state.ticketD), pair('seatC', state.ticketC, state.seatC), pair('seatD', state.ticketD, state.seatD)]
  const broken = joins.some(j => !j.ok), n = [state.ticketC, state.ticketD].filter(Boolean).length, sold = [state.seatC, state.seatD].filter(Boolean).length
  const [title, words] = state.paid && !state.order ? ['money gone, no order', 'Ana has paid £120 and has nothing to show for it.']
    : !state.order ? ['nothing', 'The purchase never happened. Ana can try again.']
    : n === 0 ? ['no tickets', 'Ana has an order with nothing in it.']
    : n === 1 ? ['one ticket of two', 'Ana wanted two tickets and has one. Its seat is still for sale.']
    : sold === 0 ? ['both seats on sale', 'Ana has both tickets, and both seats can be sold again.']
    : sold === 1 ? ['14D on sale', 'Ana has a ticket for 14D, and the next visitor can buy the same seat.']
    : card && !state.paid ? ['not paid', 'Ana has her seats, and nobody will ask her for the money.']
    : ['whole', card ? 'Payment, order, tickets and seats agree.' : 'Order, tickets and seats agree.']
  return { state, kept: done.filter(counts), lost: done.filter(s => !counts(s)), joins, broken, title, words }
}
export const endings = (mode: Mode, card: boolean) => Array.from({ length: steps(mode, card).length + 1 }, (_, i) => ending(mode, card, i))
/** Different pictures, and how many of them are broken. */
export function tally(list: Ending[]) {
  const kinds = new Map(list.map(e => [JSON.stringify(e.state), e]))
  return { kinds: kinds.size, broken: [...kinds.values()].filter(e => e.broken).length }
}
