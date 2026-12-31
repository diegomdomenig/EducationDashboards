/** Balcony's activity records, laid out over 100 shards under four keys. Volumes are illustrative, the layout is computed. */
export const SHARDS = 100, EVENTS = 2000, DAYS = 365, DAY_TB = .75, PEAK = 87_000
export type Key = 'visitor' | 'date' | 'event' | 'both'
export type Ask = 'live' | 'bot' | 'month'
export type Layout = { stored: number[]; writes: number[]; /** the most popular event's TB on each shard */ star: number[]; pieces: number[][]; largest: number; asks: Record<Ask, number[]> }

/** A small hash with good spread (FNV-1a and a final mix). */
const hash = (s: string) => {
  let x = 2166136261
  for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619)
  x ^= x >>> 16; x = Math.imul(x, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16
  return (x >>> 0) % SHARDS
}
const all = Array.from({ length: SHARDS }, (_, i) => i), zeros = () => Array<number>(SHARDS).fill(0), TODAY = DAYS - 1
/** Uneven popularity: the k-th event is wanted in proportion to k^-0.8. */
const raw = Array.from({ length: EVENTS }, (_, i) => (i + 1) ** -.8), total = raw.reduce((a, b) => a + b)
export const share = raw.map(r => r / total)

function build(key: Key): Layout {
  const stored = zeros(), writes = zeros(), star = zeros(), pieces: number[][] = all.map(() => [])
  /** `top` is the part of the piece that belongs to the most popular event; the rest is kept as a visible layer if large enough. */
  const add = (s: number, tb: number, rate: number, top = 0) => { stored[s] += tb; writes[s] += rate; star[s] += top; if (tb - top > .3) pieces[s].push(tb - top) }
  let largest = 0, asks: Record<Ask, number[]>
  if (key === 'visitor') {
    // Millions of visitors with small amounts each: practically even.
    all.forEach(s => { const wobble = 1 + (hash(`v${s}`) - 49.5) / 50000; add(s, DAY_TB * DAYS / SHARDS * wobble, PEAK / SHARDS * wobble, share[0] * DAY_TB * DAYS / SHARDS * wobble); pieces[s] = [] })
    asks = { live: all, bot: [hash('a visitor')], month: all }
  } else if (key === 'date') {
    for (let d = 0; d < DAYS; d++) add(d % SHARDS, DAY_TB, d === TODAY ? PEAK : 0, share[0] * DAY_TB)
    largest = DAY_TB
    asks = { live: [TODAY % SHARDS], bot: [TODAY % SHARDS], month: Array.from({ length: 30 }, (_, i) => (TODAY - i) % SHARDS) }
  } else if (key === 'event') {
    share.forEach((p, e) => add(hash(`ce${e}`), p * DAY_TB * DAYS, p * PEAK, e ? 0 : p * DAY_TB * DAYS))
    largest = share[0] * DAY_TB * DAYS
    asks = { live: [hash('ce0')], bot: all, month: [hash('ce0')] }
  } else {
    share.forEach((p, e) => { for (let d = 0; d < DAYS; d++) add(hash(`ce${e}/${d}`), p * DAY_TB, d === TODAY ? p * PEAK : 0, e ? 0 : p * DAY_TB) })
    largest = share[0] * DAY_TB
    asks = { live: [hash(`ce0/${TODAY}`)], bot: all, month: [...new Set(Array.from({ length: 30 }, (_, i) => hash(`ce0/${TODAY - i}`)))] }
  }
  pieces.forEach(p => p.sort((a, b) => b - a))
  return { stored, writes, star, pieces, largest, asks }
}
export const LAYOUTS: Record<Key, Layout> = { visitor: build('visitor'), date: build('date'), event: build('event'), both: build('both') }
export const top = (v: number[]) => v.indexOf(Math.max(...v))
