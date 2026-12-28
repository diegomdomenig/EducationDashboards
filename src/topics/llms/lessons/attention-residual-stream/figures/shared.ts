export const MARY = 'var(--s1)', JOHN = 'var(--s2)'
/** The carried sentence as GPT-2 splits it. */
export const SENTENCE = ['When', 'Mary', 'and', 'John', 'went', 'to', 'the', 'store', ',', 'John', 'gave', 'a', 'drink', 'to']
export const pct = (v: number) => v < .0005 ? '0%' : v < .01 ? `${(100 * v).toFixed(1)}%` : `${Math.round(100 * v)}%`

/** One attention head at one reading position: softmax over scaled dot products, then the weighted sum of values. */
export function attend(q: number[], K: number[][], V: number[][]) {
  const e = K.map(k => Math.exp((q[0] * k[0] + q[1] * k[1]) / Math.SQRT2)), z = e.reduce((a, b) => a + b), w = e.map(v => v / z)
  return { w, out: [0, 1].map(d => w.reduce((s, v, i) => s + v * V[i][d], 0)) }
}
