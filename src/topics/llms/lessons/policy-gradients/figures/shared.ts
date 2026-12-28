import { EXPLANATIONS } from './explanations'
/** The eight answers, best rated first: the order used by every figure in this lesson. */
export const RANKED = [...EXPLANATIONS].sort((a, b) => b.rating - a.rating)
export const P0 = RANKED.map(e => e.p0), R = RANKED.map(e => e.rating)
/** Count choices and small case first keep one colour each; the other six stay grey. */
export const tone = (id: string) => id === 'A' ? 'var(--s3)' : id === 'B' ? 'var(--s4)' : 'var(--ink-3)'
export const signed = (v: number, d = 2) => `${v < -1e-9 ? '−' : v > 1e-9 ? '+' : ''}${Math.abs(v).toFixed(d)}`
export const dot = (a: readonly number[], b: readonly number[]) => a.reduce((s, v, i) => s + v * b[i], 0)
