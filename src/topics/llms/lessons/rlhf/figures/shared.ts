import { EXPLANATIONS, type ExplanationId } from '../../policy-gradients/figures/explanations'
/** The scorer of the previous lesson: true quality plus 3 points for every 50 words. Highest scored first. */
export const ANSWERS = EXPLANATIONS.map(e => ({ ...e, score: e.rating + .06 * e.words })).sort((a, b) => b.score - a.score)
export type Tilt = { p: Record<ExplanationId, number>; score: number; truth: number; kl: number; effective: number; logZ: number }
/** Starting distribution times exp(k · score), normalized. k = 1 / beta. */
export function tilt(k: number): Tilt {
  const top = ANSWERS[0].score, w = ANSWERS.map(e => e.p0 * Math.exp(k * (e.score - top))), Z = w.reduce((a, b) => a + b, 0), q = w.map(v => v / Z)
  const mean = (f: (i: number) => number) => q.reduce((s, v, i) => s + (v > 0 ? v * f(i) : 0), 0)
  return {
    p: Object.fromEntries(ANSWERS.map((e, i) => [e.id, q[i]])) as Record<ExplanationId, number>,
    score: mean(i => ANSWERS[i].score), truth: mean(i => ANSWERS[i].rating), kl: mean(i => Math.log(q[i] / ANSWERS[i].p0)), effective: Math.exp(-mean(i => Math.log(q[i]))), logZ: Math.log(Z) + k * top,
  }
}
/** Same colours as in the previous lesson: these three answers are followed, the rest stay grey. */
export const TONE: Partial<Record<ExplanationId, string>> = { A: 'var(--s3)', B: 'var(--s4)', E: 'var(--s2)' }
export const signed = (v: number, d = 1) => `${v < -.5 * 10 ** -d ? '−' : v >= .5 * 10 ** -d ? '+' : ''}${Math.abs(v).toFixed(d)}`
