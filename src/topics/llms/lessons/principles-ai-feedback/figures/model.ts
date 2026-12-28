import { EXPLANATIONS } from '../../policy-gradients/figures/explanations'
import { rng } from '@/ui'
export const ROUNDS = 12
const BETA = 12, X = EXPLANATIONS
const taste = {
  /** the judge used for training: true rating plus 3 points per 50 words */
  train: X.map(e => e.rating + .06 * e.words),
  /** a relative of it, with a slightly weaker taste for length */
  kin: X.map(e => e.rating + .045 * e.words),
  /** unrelated: no taste for length, 3 points for flattery */
  outside: X.map(e => e.rating + (e.id === 'F' ? 3 : 0)),
  truth: X.map(e => e.rating), words: X.map(e => e.words),
}
const U = (() => { const r = rng(11); return Array.from({ length: ROUNDS + 1 }, () => Array.from({ length: 10 }, () => [r(), r.normal()])) })()
/** Exact policy after each round. padded: the trainee's starting share of the padded answer; the other shares are rescaled. */
export function train(padded: number) {
  let p = X.map(e => e.id === 'E' ? padded : e.p0 * (1 - padded) / .82)
  return Array.from({ length: ROUNDS + 1 }, (_, t) => {
    if (t) { const w = p.map((v, i) => v * Math.exp((taste.train[i] - 20) / BETA)), s = w.reduce((a, b) => a + b, 0); p = w.map(v => v / s) }
    const mean = (k: keyof typeof taste) => p.reduce((s, v, i) => s + v * taste[k][i], 0)
    // Ten answers drawn from this round's policy, each read by a person whose rating has a standard deviation of 2.
    const marks = U[t].map(([u, z]) => { let c = 0, i = 0; while (i < 7 && (c += p[i]) < u) i++; return X[i].rating + 2 * z })
    const m = marks.reduce((a, b) => a + b, 0) / 10, sd = Math.sqrt(marks.reduce((a, b) => a + (b - m) ** 2, 0) / 9)
    return { p, train: mean('train'), kin: mean('kin'), outside: mean('outside'), truth: mean('truth'), words: mean('words'), person: m, se: sd / Math.sqrt(10) }
  })
}
/** Expected maximum of 16 standard normal draws, and the real gain of best-of-16 with k judges sharing a fraction rho of their error. */
export const M16 = 1.766
export const gain = (k: number, rho: number) => M16 / Math.sqrt(1 + rho + (1 - rho) / k)
