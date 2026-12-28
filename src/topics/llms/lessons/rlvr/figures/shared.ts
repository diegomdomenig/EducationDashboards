import { rng } from '@/ui'
import { ANSWERS as ALL, SHARED } from '../../inference-time-compute/figures/shared'

/** The five answers and rates of the previous lesson. 960 comes first and is the only right one. */
export const NAMES = ALL.map(a => a.name), G = 8, STEP = 2
const WORK = [
  [['28=7×2×2', '2⁶×3×5'], ['2⁶×15=960', 'smallest'], ['exponents', '6, 1 and 1']],
  [['28=7×4', '2⁶×3³'], ['12³=2⁶×3³', '7×4=28']],
  [['28=14×2', '2¹³×3']],
  [['2⁴×3²×5', 'I count 28']],
  [['30²=900', '28, I think']],
]
export type Card = { a: number; u: number; work: string[] }
export const start = (p: number) => SHARED.map((w, i) => i ? w * (1 - p) / (1 - SHARED[0]) : p)
export const pick = (u: number, pi: number[]) => { let i = 0; while (i < pi.length - 1 && (u -= pi[i]) > 0) i++; return i }
/** Eight attempts drawn from the policy, laid out in the order of the band above them. */
export function draw(pi: number[], seed: number): Card[] {
  const r = rng(seed), seen = NAMES.map(() => 0)
  return Array.from({ length: G }, () => r()).sort((a, b) => a - b).map(u => { const a = pick(u, pi); return { a, u, work: WORK[a][seen[a]++ % WORK[a].length] } })
}
/** One policy-gradient step on five logits, with the group average as the baseline. */
export function update(pi: number[], cards: Card[]) {
  const m = cards.filter(c => !c.a).length / G, z = pi.map(Math.log)
  for (const c of cards) z.forEach((_, k) => { z[k] += STEP / G * (+!c.a - m) * (+(c.a === k) - pi[k]) })
  const top = Math.max(...z), e = z.map(v => Math.exp(v - top)), s = e.reduce((a, b) => a + b)
  return e.map(v => v / s)
}
