import * as d3 from 'd3'
import { EXPLANATIONS } from '../../policy-gradients/figures/explanations'
/** Exact best-of-n over the eight answers. perWord: score points the scorer adds for each word. */
export function bestOf(n: number, perWord: number) {
  const s = EXPLANATIONS.map(e => ({ id: e.id, p0: e.p0, truth: e.rating, words: e.words, score: e.rating + perWord * e.words })).sort((a, b) => a.score - b.score)
  let below = 0
  const all = s.map(e => { const lo = below; below = Math.min(1, below + e.p0); return { ...e, win: below ** n - lo ** n } })
  const mean = (k: 'truth' | 'words' | 'score') => d3.sum(all, e => e.win * e[k])
  return { win: Object.fromEntries(all.map(e => [e.id, e.win])) as Record<string, number>, truth: mean('truth'), words: mean('words'), score: mean('score') }
}
const phi = (x: number) => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI)
/** Expected maximum of n standard normal draws. */
export function expectedMax(n: number) {
  let cdf = 0, m = 0
  for (let x = -8; x < 8; x += .004) { const lo = cdf; cdf += phi(x + .002) * .004; m += (x + .002) * (cdf ** n - lo ** n) }
  return m
}
export const density = (x: number, sd: number) => phi(x / sd) / sd
