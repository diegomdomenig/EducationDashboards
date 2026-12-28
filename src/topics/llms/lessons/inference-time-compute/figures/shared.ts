import { rng } from '@/ui'
/** Final answers to the 28-divisor question. The rates are invented; `count` is the real number of divisors. */
export const ANSWERS = [{ name: '960', count: 28 }, { name: '1,728', count: 28 }, { name: '24,576', count: 28 }, { name: '720', count: 30 }, { name: '900', count: 27 }]
export const SHARED = [.3, .38, .1, .12, .1], SCATTERED = [.3, .2, .15, .2, .15]
export const pick = (u: number, w: number[]) => { let i = 0; while (i < w.length - 1 && (u -= w[i]) > 0) i++; return i }
export const NS = [1, 2, 4, 8, 16, 32, 64, 128, 256]
/** Share of simulated votes won by 960 at each sample size, ties split at random. */
export function voteCurve(w: number[], sims = 6000) {
  const r = rng(11), wins = NS.map(() => 0)
  for (let s = 0; s < sims; s++) { const c = w.map(() => 0); let j = 0
    for (let n = 1; n <= 256; n++) { c[pick(r(), w)]++; if (n === NS[j]) { const top = Math.max(...c); if (c[0] === top) wins[j] += 1 / c.filter(v => v === top).length; j++ } } }
  return wins.map(v => v / sims)
}
