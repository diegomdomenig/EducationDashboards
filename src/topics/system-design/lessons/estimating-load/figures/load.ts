import { rng } from '@/ui'

export const DAY = 86400, SPARE = .65
/** visits a day, requests per visit, peak over average, processor seconds per request: low, best guess, high */
export const GUESSES = [
  { name: 'Visits a day', r: [2e4, 5e4, 2e5], show: (v: number) => Math.round(v).toLocaleString('en-US') },
  { name: 'Peak over average', r: [3, 5, 15], show: (v: number) => `${+v.toFixed(1)}×` },
  { name: 'Processor time', r: [.02, .05, .1], show: (v: number) => `${Math.round(v * 1000)} ms` },
  { name: 'Requests per visit', r: [5, 10, 20], show: (v: number) => String(+v.toFixed(1)) },
] as const
export const cores = (v: number[]) => v.reduce((a, b) => a * b, 1) / DAY

const N = 10000, random = rng(7), U = Array.from({ length: N }, () => GUESSES.map(() => random()))
/** Sorted results of 10,000 draws. Each guess is spread evenly on a log scale between its ends, independently of the others. */
export function draws(ranges: (readonly number[])[]) {
  const logs = ranges.map(([a, , b]) => [Math.log(a), Math.log(b / a)])
  return Float64Array.from(U, u => Math.exp(u.reduce((s, x, i) => s + logs[i][0] + x * logs[i][1], 0)) / DAY).sort()
}
export const share = (sorted: Float64Array, limit: number) => { let lo = 0, hi = sorted.length; while (lo < hi) { const m = (lo + hi) >> 1; if (sorted[m] <= limit) lo = m + 1; else hi = m } return lo / sorted.length }
/** 0.07, 1.4, 11, 125 */
export const num = (v: number) => v >= 9.95 ? String(Math.round(v)) : v >= .95 ? v.toFixed(1) : v.toFixed(2)
export const pct = (s: number) => s === 1 ? 'all' : s > .995 ? '>99%' : s > 0 && s < .005 ? '<1%' : `${Math.round(s * 100)}%`
