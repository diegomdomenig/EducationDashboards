import { agenda, type Item, type Run, type StateRow, type Time } from '../../../shared/lanes'

/** Seconds after 19:00:00. */
export const clock = (t: Time) => { const s = Math.round(t); return `19:${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` }
const PAY = 590, END = 600, LONGER = 720, BEN = [605, 725], AGAIN = 10
type Owner = 'nobody' | 'Ana' | 'Ben'
export type Fact = { at: Time; sold: Owner[]; reserved: number; ana: string; ben: string }
export type Setup = { delay: number; extend: boolean; check: boolean; lost: boolean }

/** Ben's own payment is left out: if the seat is free when he asks, he has it. */
export function scene({ delay, extend, check, lost }: Setup): { run: Run; facts: Fact[]; twice: boolean; open: Time } {
  const a = agenda(), items: Item[] = [], end = extend ? LONGER : END, ANA = 'var(--s1)', BENS = 'var(--s2)'
  const f: Omit<Fact, 'at'> = { sold: [], reserved: 0, ana: 'Nothing yet', ben: 'Nothing yet' }, facts: Fact[] = [{ at: -Infinity, ...f }]
  let n = 0
  const note = () => facts.push({ at: a.now, ...f, sold: [...f.sold] })
  const msg = (from: string, to: string, label: string, takes: number, say: string, tone: string, then?: () => void, more: Partial<Extract<Item, { kind: 'message' }>> = {}) => { items.push({ kind: 'message', id: `m${n++}`, from, to, at: a.now, arrive: a.now + takes, label, say, tone, note: '', ...more }); if (more.state !== 'dropped') a.after(takes, () => then?.()) }
  const seat = (label: string, tone?: string) => items.push({ kind: 'fill', lane: 'db', at: a.now, label, tone, quiet: true })
  const row = (...rows: StateRow[]) => items.push({ kind: 'state', lane: 'db', at: a.now, rows, quiet: true })
  const answer = () => {
    f.reserved = 60; note()
    if (check && a.now >= end) { // a hold that ends at this very moment is over
      const gone = f.sold.includes('Ben')
      items.push({ kind: 'event', id: 'check', lane: 'db', at: a.now, label: 'not Ana’s any more', mark: 'cross', tone: 'var(--ink)', say: 'The write is refused, because the hold is no longer Ana’s.' })
      a.after(1.5, () => msg('db', 'pay', 'cancel reservation', 1, 'Balcony cancels the reservation. There is no fee.', ANA, () => { f.reserved = 0; note() }))
      a.after(3, () => msg('db', 'ana', gone ? 'seat gone, not charged' : 'hold over, not charged', 1, `Ana is told that ${gone ? 'the seat is gone' : 'her hold is over'} and that she has paid nothing.`, ANA, () => { f.ana = gone ? 'Seat gone, nothing paid' : 'Hold over, nothing paid'; note() }))
      return
    }
    f.sold.push('Ana'); note()
    seat(f.sold.length > 1 ? 'sold again, to Ana' : 'sold to Ana', f.sold.length > 1 ? 'var(--bad)' : ANA); row('sold to Ana')
    a.after(1.5, () => msg('db', 'ana', 'approved', 1, f.sold.length > 1 ? 'Ana is told that her payment is approved. Ben already has the seat.' : 'Ana is told that her payment is approved.', ANA, () => { f.ana = 'Payment approved'; note() }))
  }
  const ask = (second: boolean) => msg('db', 'pay', second ? 'ask again, same key' : 'reserve £60', 1, second ? 'No answer has come. Balcony asks again with the key P-7731-auth-1.' : 'Balcony asks the provider to reserve £60, with the key P-7731-auth-1.', ANA, () => {
    if (lost && !second) { f.reserved = 60; note(); a.after(delay - 3, () => msg('pay', 'db', 'reserved', 1, 'The provider has reserved £60, and its answer is lost.', ANA, undefined, { state: 'dropped', note: 'lost' })) }
    else a.after(second ? .5 : delay - 3, () => msg('pay', 'db', 'reserved', 1, second ? 'The key is known, so nothing new is reserved. The old answer is sent.' : 'The provider answers: £60 is reserved.', ANA, answer))
  })
  a.at(PAY, () => msg('ana', 'db', 'pay', 1, `Ana presses “Pay” ten seconds before her hold ends.${extend ? ' Paying extends it to 19:12:00.' : ''}`, ANA, () => { if (extend) { seat('extended to 19:12:00', ANA); row('held for Ana', 'until 19:12:00') } }))
  a.at(PAY + 1, () => ask(false))
  if (lost) a.at(PAY + delay + AGAIN, () => ask(true))
  a.at(end, () => { if (!f.sold.length) { seat('hold over'); row('hold over', 'others may take it'); items.push({ kind: 'event', id: 'end', lane: 'db', at: a.now, mark: 'ring', say: 'The hold ends. The seat can be taken by anyone.' }) } })
  if (extend) a.at(END, () => { if (!f.sold.length) items.push({ kind: 'event', id: 'old', lane: 'db', at: a.now, mark: 'ring', label: 'old limit', quiet: true }) })
  BEN.forEach((t, i) => a.at(t, () => { if (f.sold.includes('Ben') || i && f.sold.length) return
    msg('ben', 'db', '14C?', 1, i ? 'Ben tries again for seat 14C.' : 'Ben asks for seat 14C.', BENS, () => {
      const free = !f.sold.length && a.now >= end
      if (free) { f.sold.push('Ben'); seat('sold to Ben', BENS); row('sold to Ben'); note() }
      a.after(1, () => msg('db', 'ben', free ? 'it is yours' : 'not available', 1, free ? 'The hold is over, so Ben gets the seat.' : 'Ben is told that the seat is not available.', BENS, () => { f.ben = free ? 'The seat is his' : 'Not available'; note() }, free ? {} : { state: 'refused' }))
    }) }))
  a.run()
  const ended = items.some(i => i.kind === 'event' && i.id === 'end'), late = facts.find(x => x.sold.length)?.at ?? 0
  return { open: ended ? end : late > END ? END : PAY, facts, twice: f.sold.length > 1, run: { label: 'Ana pays for seat 14C shortly before her hold ends, while Ben tries to buy it', scale: 'time', format: t => t < PAY ? '' : clock(t), ticks: [...new Set([PAY, END, end, PAY + delay])].sort((x, y) => x - y), start: PAY - 4, items,
    lanes: [{ id: 'ben', name: 'Ben', look: 'line' }, { id: 'ana', name: 'Ana', look: 'line' }, { id: 'db', name: 'Seat 14C', sub: 'at Balcony', fill: { label: 'held for Ana', tone: ANA }, state: ['held for Ana', 'until 19:10:00'] }, { id: 'pay', name: 'Payment provider' }] } }
}
