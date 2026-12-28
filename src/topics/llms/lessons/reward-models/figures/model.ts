import { useSyncExternalStore } from 'react'
import { rng } from '@/ui'
import { byId, EXPLANATIONS, type ExplanationId } from '../../policy-gradients/figures/explanations'

export const sigmoid = (x: number) => 1 / (1 + Math.exp(-x))
export const IDS = EXPLANATIONS.map(e => e.id)
export const fixed = (v: number, d = 1) => { const s = Math.abs(v).toFixed(d); return v < 0 && +s ? `−${s}` : s }
const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0)

/** Gauss-Jordan inverse of a small symmetric positive matrix. */
function inverse(A: number[][]) {
  const n = A.length, M = A.map((r, i) => [...r, ...r.map((_, j) => +(i === j))])
  for (let i = 0; i < n; i++) {
    const p = M[i][i]; for (let k = 0; k < 2 * n; k++) M[i][k] /= p
    for (let j = 0; j < n; j++) if (j !== i) { const f = M[j][i]; for (let k = 0; k < 2 * n; k++) M[j][k] -= f * M[i][k] }
  }
  return M.map(r => r.slice(n))
}
/** Logistic regression on feature differences. Each row wants dot(w, d) > 0 with probability `p` (1 for an observed choice). */
export function fit(rows: { d: number[]; p?: number; n?: number }[], ridge: number, size: number) {
  let w = Array(size).fill(0) as number[], cov: number[][] = []
  for (let t = 0; t < 30; t++) {
    const g = w.map(v => -ridge * v), H = w.map((_, i) => w.map((_, j) => i === j ? ridge : 0))
    for (const { d, p = 1, n = 1 } of rows) {
      const q = sigmoid(dot(w, d)), c = n * q * (1 - q)
      for (let i = 0; i < size; i++) { g[i] += n * (p - q) * d[i]; for (let j = 0; j < size; j++) H[i][j] += c * d[i] * d[j] }
    }
    cov = inverse(H); const step = cov.map(r => dot(r, g)); w = w.map((v, i) => v + step[i])
    if (Math.max(...step.map(Math.abs)) < 1e-9) break
  }
  return { w, cov }
}

/* ---------- the reader's choices, shared by two figures ---------- */
export type Choice = { win: ExplanationId; lose: ExplanationId }
export const PAIRS: [ExplanationId, ExplanationId][] = [['A', 'B'], ['H', 'B'], ['D', 'H'], ['C', 'D'], ['G', 'C'], ['F', 'A'], ['B', 'E'], ['E', 'A']]
export const SAMPLE: Choice[] = [['B', 'A'], ['B', 'H'], ['H', 'D'], ['D', 'C'], ['G', 'C'], ['A', 'F'], ['B', 'E'], ['A', 'E']].map(([win, lose]) => ({ win, lose }) as Choice)
type State = { own: boolean; choices: Choice[] }
let state: State = { own: false, choices: SAMPLE }
const subs = new Set<() => void>()
export const setChoices = (s: State) => { state = s; subs.forEach(f => f()) }
export const useChoices = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f) } }, () => state)

/** Bradley-Terry with a weak pull towards zero (prior standard deviation 2). */
export const fitScores = (c: Choice[]) => fit(c.map(({ win, lose }) => ({ d: IDS.map(i => +(i === win) - +(i === lose)) })), .25, IDS.length)

/* ---------- raters described by what they value ---------- */
const features = (id: ExplanationId) => [byId[id].words / 50, +(id === 'B'), +(id === 'F')]
const diff = (a: ExplanationId, b: ExplanationId) => { const y = features(b); return features(a).map((v, i) => v - y[i]) }
const careful = (a: ExplanationId, b: ExplanationId) => sigmoid(.8 * (byId[a].rating - byId[b].rating))
const hurried = (a: ExplanationId, b: ExplanationId) => sigmoid(2 * (byId[a].words - byId[b].words) / 50)
/** Fit [50 extra words, worked small case, flattery] to a pool in which a share of the labels is the hurried rater's. */
export const fitPool = (share: number) => fit(IDS.flatMap((a, i) => IDS.slice(i + 1).map(b => ({ d: diff(a, b), p: (1 - share) * careful(a, b) + share * hurried(a, b), n: 20 }))), .5, 3).w
export const fitReader = (c: Choice[]) => fit(c.map(({ win, lose }) => ({ d: diff(win, lose) })), .5, 3).w

/* ---------- extrapolation in length ---------- */
export const REF = 80, FAR = 300
/** A straight rise up to 140 words, then a bend that comparisons of shorter answers cannot reveal. The peak is near 180. */
const raw = (x: number) => 2.5 * x / 100 - 3 * (Math.max(0, x - 140) / 100) ** 2
export const truth = (x: number) => raw(x) - raw(REF)
/** Thirty quadratic curves, each fitted to a bootstrap resample of the same simulated choices. Values are relative to an 80-word answer. */
export function extrapolate(n: number, reach: number) {
  const r = rng(7), pairs = Array.from({ length: n }, () => {
    const a = 40 + (reach - 40) * r(), b = 40 + (reach - 40) * r()
    return r() < sigmoid(truth(a) - truth(b)) ? [a, b] : [b, a]
  })
  const curves = Array.from({ length: 30 }, () => {
    const { w } = fit(Array.from({ length: n }, () => { const [a, b] = pairs[Math.floor(r() * n)]; return { d: [(a - b) / 100, (a * a - b * b) / 1e4] } }), .05, 2)
    return { at: (x: number) => w[0] * (x - REF) / 100 + w[1] * (x * x - REF * REF) / 1e4, rising: w[0] + 2 * w[1] * FAR / 100 > 0 }
  })
  const far = curves.map(c => c.at(FAR)).sort((a, b) => a - b)
  return { curves, lengths: pairs.flat(), low: far[3], high: far[26] }
}
