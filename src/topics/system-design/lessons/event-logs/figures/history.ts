import { rng } from '@/ui'

/** One day of four invented shows: 240 entries. Each sale or refund carries the number of places left after it. */
export type Entry = { id: number; kind: 'open' | 'sale' | 'refund'; show: number; left: number; pounds: number; town: number; minute: number }
export const SHOWS = [{ id: 'S-58', places: 300, price: 15 }, { id: 'S-61', places: 120, price: 20 }, { id: 'S-63', places: 90, price: 12 }, { id: 'S-70', places: 140, price: 18 }]
export const TOWNS = ['Leeds', 'York', 'Hull', 'Bradford']
export const TOTAL = 240

export const LOG: Entry[] = (() => {
  const r = rng(58), log: Entry[] = [], left = SHOWS.map(s => s.places), paid: number[][] = SHOWS.map(() => []); let minute = 0
  const add = (kind: Entry['kind'], show: number, n: number) => {
    left[show] += kind === 'refund' ? n : kind === 'sale' ? -n : 0
    log.push({ id: log.length + 1, kind, show, left: left[show], pounds: kind === 'open' ? 0 : n * SHOWS[show].price * (kind === 'refund' ? -1 : 1), town: Math.min(3, Math.floor(4 * r() ** 1.7)), minute: Math.round(minute) })
    if (kind === 'sale') paid[show].push(n)
    minute += .5 + 5 * r()
  }
  SHOWS.forEach((_, i) => add('open', i, 0))
  while (log.length < TOTAL) {
    const u = r(), show = u < .74 && left[0] > 0 ? 0 : 1 + Math.floor(3 * r()), late = left[0] === 0 && r() < .04
    if ((r() < .07 || late) && paid[late ? 0 : show].length && !(show === 0 && left[0] < 12)) { const s = late ? 0 : show, p = paid[s]; add('refund', s, p.splice(Math.floor(r() * p.length), 1)[0]); continue }
    if (!left[show]) continue
    let n = Math.min(4, 2 + Math.floor(3 * r()), left[show])
    // S-58 ends as in the text: one place is left, then order 9004 takes it.
    if (show === 0 && left[0] > 1 && left[0] - n < 1) n = left[0] - 1
    add('sale', show, n)
  }
  return log
})()
/** Position at which S-58 had one place left, just before it was sold. */
export const UNLUCKY = LOG.findIndex((e, i) => e.show === 0 && e.left === 1 && LOG.slice(i + 1).find(x => x.show === 0)?.left === 0) + 1

/** What each reader knows after the first `pos` entries. Nothing else goes in. */
export const search = (pos: number) => { const s: (number | null)[] = SHOWS.map(() => null); for (let i = 0; i < pos; i++) s[LOG[i].show] = LOG[i].left; return s }
export const owed = (pos: number) => LOG.slice(0, pos).reduce((a, e) => a + e.pounds, 0)
export const byTown = (pos: number) => { const s = TOWNS.map(() => 0); for (let i = 0; i < pos; i++) s[LOG[i].town] += LOG[i].pounds; return s }
export const notices = (pos: number) => LOG.slice(0, pos).filter(e => e.kind === 'sale').length
export const clock = (min: number) => `${String(9 + Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
