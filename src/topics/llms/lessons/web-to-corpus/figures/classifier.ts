/** A toy quality classifier: logistic regression on how often ten kinds of word appear. */
const list = (s: string) => new Set(s.split(' '))
const EXPLAIN = list('because so why how if means think works reason idea'), YOU = list('you your you’d you’ll yourself'), ME = list('i my me we our us mine we’d')
const FORMAL = list('is was were are by of which its in'), SELL = list('buy free price best sale cheap order shop cart click deals subscribe follow sign now shipping tickets book online see contact save call terms cookies privacy')
export const GROUPS = ['explaining words', 'uses of “you”', 'uses of “I” and “we”', 'words like “was” and “of”', 'selling and menu words', 'numbers', 'long words', 'contractions', 'plain short words', 'uses of “!” and “?”'] as const
const group = (w: string): number => {
  const t = w.toLowerCase().replace(/^[^\p{L}\d$%]+|[^\p{L}\d%]+$/gu, '')
  if (!t) return -1
  if (/\d/.test(t)) return 5
  if (EXPLAIN.has(t)) return 0
  if (YOU.has(t)) return 1
  if (ME.has(t)) return 2
  if (FORMAL.has(t)) return 3
  if (SELL.has(t)) return 4
  if (/’(t|d|ll|re|ve)$/.test(t)) return 7
  return t.length >= 9 ? 6 : 8
}
export const words = (text: string) => text.split(' ').map(text => ({ text, g: group(text), loud: /[!?]/.test(text) }))
const D = GROUPS.length
const vec = (text: string) => { const v = new Array(D).fill(0), ws = words(text); for (const w of ws) { if (w.g >= 0) v[w.g] += 100 / ws.length; if (w.loud) v[9] += 100 / ws.length } return v as number[] }

export type Model = { w: number[]; mean: number[]; sd: number[]; b: number }
export function train(pos: string[], neg: string[]): Model {
  const X = [...pos, ...neg].map(vec), y = X.map((_, i) => i < pos.length ? 1 : 0), n = X.length
  const mean = X[0].map((_, j) => X.reduce((a, x) => a + x[j], 0) / n), sd = mean.map((m, j) => Math.sqrt(X.reduce((a, x) => a + (x[j] - m) ** 2, 0) / n) + 1.5)
  const Z = X.map(x => x.map((v, j) => (v - mean[j]) / sd[j])), w = new Array(D).fill(0); let b = 0
  // Classes are weighted equally so that the number of examples does not move the scores.
  const c = y.map(t => t ? .5 / pos.length : .5 / neg.length)
  for (let it = 0; it < 250; it++) {
    const g = new Array(D).fill(0); let gb = 0
    Z.forEach((z, i) => { const e = c[i] * (1 / (1 + Math.exp(-(b + z.reduce((a, v, j) => a + v * w[j], 0)))) - y[i]); gb += e; for (let j = 0; j < D; j++) g[j] += e * z[j] })
    for (let j = 0; j < D; j++) w[j] -= .8 * (g[j] + .03 * w[j]); b -= .8 * gb
  }
  return { w, mean, sd, b }
}
/** What each group adds to a page's score, compared with the average training page. */
export const parts = (m: Model, text: string) => vec(text).map((v, j) => ({ v: m.w[j] * (v - m.mean[j]) / m.sd[j], more: v > m.mean[j] }))
export const score = (m: Model, text: string) => m.b + vec(text).reduce((a, v, j) => a + m.w[j] * (v - m.mean[j]) / m.sd[j], 0)
/** Effect of one more word of each group on the score. */
export const pull = (m: Model) => m.w.map((w, j) => w / m.sd[j])
