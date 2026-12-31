import { rng } from '@/ui'

/** The storage model of this lesson: sizes and speeds are illustrative, the arithmetic is real. */
export const PAGE = 8192, ROW = 200, PER_PAGE = Math.floor(PAGE / ROW), FAN = 300, RANDOM = 16e-6, STREAM = 2e9

export const tablePages = (rows: number) => Math.ceil(rows / PER_PAGE)
/** Pages on each level of the tree, root first. */
export function levels(rows: number) {
  const out = [Math.ceil(rows / FAN)]
  while (out[0] > 1) out.unshift(Math.ceil(out[0] / FAN))
  return out
}
export type Opened = { pages: number; before: number; from: number; entries: number; pick: number }
/** The page opened on each level when searching for one key among 1..rows. */
export function descend(rows: number, key: number): Opened[] {
  const L = levels(rows), n = L.length
  return L.map((pages, d) => {
    const reach = FAN ** (n - 1 - d), page = Math.floor((key - 1) / (reach * FAN)), below = d === n - 1 ? rows : L[d + 1]
    const first = page * FAN, entries = Math.min(FAN, below - first)
    return { pages, from: page * reach * FAN + 1, before: Math.min(reach * FAN, rows - page * reach * FAN), entries, pick: Math.floor((key - 1) / reach) - first }
  })
}

/* One year of orders, for the two sort orders */
export const YEAR = 365, DAILY = 1000, ORDERS = YEAR * DAILY, BUYERS = 100_000, ANA = 48_213
export type Order = { t: number; buyer: number }
const ANA_DAYS = [33, 97, 154, 171, 262, 318]
export function year() {
  const r = rng(812), orders: Order[] = Array.from({ length: ORDERS }, (_, i) => { let buyer = 1 + Math.floor(r() * BUYERS); if (buyer === ANA) buyer--; return { t: (i + r()) / DAILY, buyer } })
  ANA_DAYS.forEach((d, k) => { orders[d * DAILY + 610 + k * 37].buyer = ANA })
  const byTime = orders.map((_, i) => i), byBuyer = [...byTime].sort((a, b) => orders[a].buyer - orders[b].buyer || a - b)
  return { orders, sorted: { bt: byBuyer, tb: byTime } }
}
export const JUNE = [151, 181] as const
export const QUESTIONS = {
  june: { label: 'Ana’s orders in June', hit: (o: Order) => o.buyer === ANA && o.t >= JUNE[0] && o.t < JUNE[1] },
  all: { label: 'All of Ana’s orders', hit: (o: Order) => o.buyer === ANA },
  hour: { label: 'Orders in the last hour', hit: (o: Order) => o.t >= YEAR - 1 / 24 },
}
export type Sort = 'bt' | 'tb'; export type Q = keyof typeof QUESTIONS
/** Entries that must be read: the stretch fixed by the leading columns, or everything. */
const inside = (sort: Sort, q: Q) => (o: Order) => sort === 'bt' ? q === 'hour' || QUESTIONS[q].hit(o) : q === 'all' || (q === 'june' ? o.t >= JUNE[0] && o.t < JUNE[1] : QUESTIONS.hour.hit(o))
export function ask({ orders, sorted }: ReturnType<typeof year>, sort: Sort, q: Q) {
  const read = new Set<number>(), found = new Map<number, number>(), at: number[] = [], ids: number[] = [], must = inside(sort, q)
  let stretches = 0, last = -2
  sorted[sort].forEach((o, i) => { const p = Math.floor(i / FAN)
    if (must(orders[o])) read.add(p)
    if (QUESTIONS[q].hit(orders[o])) { found.set(p, (found.get(p) ?? 0) + 1); at.push(i); ids.push(o); if (i !== last + 1) stretches++; last = i } })
  return { read, found, at, ids, stretches }
}
