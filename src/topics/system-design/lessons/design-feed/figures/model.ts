/** The invented service of this lesson. All work is in units of one list change, per day. */
export const PEOPLE = 50e6, CAPACITY = 1e6, LARGE_SHARE = .8, LARGE = 1e5, TOP = 7.7
export type Settings = { opens: number; posts: number; lookup: number }
export const START: Settings = { opens: 20, posts: 5, lookup: .05 }

type Group = { name: string; n: number; lo: number; hi: number; mean: number; s: number }
/** Within a group the number of followers falls off as a power law, cut at both ends. `s` is solved so that the mean is right. */
const mean = (lo: number, hi: number, s: number) => (s / (s - 1)) * (lo ** (1 - s) - hi ** (1 - s)) / (lo ** -s - hi ** -s)
function group(name: string, n: number, lo: number, hi: number, m: number): Group {
  let a = -3.0013, b = 6.0007
  for (let i = 0; i < 80; i++) { const c = (a + b) / 2; if (mean(lo, hi, c) > m) a = c; else b = c }
  return { name, n, lo, hi, mean: m, s: (a + b) / 2 }
}
export const GROUPS = [group('Ordinary', PEOPLE, 10, 1e5, 160), group('Popular', 8000, 1e5, 1e6, 2e5), group('Famous', 20, 1e7, 5e7, 2e7)]

/** Accounts and follow links of a group that lie below a threshold. */
function below(g: Group, t: number) {
  const x = Math.min(g.hi, Math.max(g.lo, t))
  if (x === g.lo) return { n: 0, links: 0 }
  if (x === g.hi) return { n: g.n, links: g.n * g.mean }
  const n = g.n * (g.lo ** -g.s - x ** -g.s) / (g.lo ** -g.s - g.hi ** -g.s)
  return { n, links: n * mean(g.lo, x, g.s) }
}

export function bill(log: number, { opens, posts, lookup }: Settings) {
  const t = log >= TOP - 1e-6 ? 5e7 : 10 ** log
  let writes = 0, fetched = 0, lookups = 0, perOpen = 0, largest = 0
  GROUPS.forEach((g, i) => {
    const b = below(g, t), above = g.n * g.mean - b.links
    writes += b.links * (i ? posts : .2); fetched += g.n - b.n
    lookups += above * opens * (i ? lookup : 1); perOpen += above / PEOPLE
    if (b.n > 0) largest = Math.min(g.hi, t)
  })
  const reads = log > 1 + 1e-6 ? PEOPLE * opens : 0
  return { writes, reads, lookups, total: writes + reads + lookups, fetched, perOpen, largest, seconds: largest / (CAPACITY * LARGE_SHARE) }
}
export const LOGS = Array.from({ length: 68 }, (_, i) => +(1 + i / 10).toFixed(1))
/** The cheapest threshold. In a tie, the lowest one, with the end of the tie. */
export function best(s: Settings) {
  const at = LOGS.reduce((a, b) => bill(b, s).total < bill(a, s).total * (1 - 1e-9) ? b : a), total = bill(at, s).total
  return { at, to: LOGS.filter(l => l >= at && bill(l, s).total <= total * (1 + 1e-9)).at(-1)! }
}
/** The highest threshold at which every delivery is done within the five seconds allowed. */
export const IN_TIME = LOGS.filter(l => bill(l, START).seconds <= 5).at(-1)!
