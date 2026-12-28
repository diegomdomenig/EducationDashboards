import { rng } from '@/ui'
const unit = (v: Float64Array) => { let s = 0; for (const x of v) s += x * x; s = Math.sqrt(s); return v.map(x => x / s) }
export const randomUnit = (r: { normal: () => number }, d: number) => unit(Float64Array.from({ length: d }, () => r.normal()))

/** Learned selection in miniature. 1,024 random keys of 64 numbers; the query is a noisy copy of the target's key.
 *  A cheap scorer sees only a random projection to `width` numbers. Returns token indices ranked by the scorer. */
export const TOKENS = 1024, PICKS = 32
export const score = (width: number, target: number) => scoreMerged(width, target, 0, 1)

/** The same scorer when every `size` tokens from age `from` onward are merged into one entry. It sees only the merged key,
 *  here the plain average of the keys inside (real models learn the weights). Returns entry indices ranked by the scorer. */
export function scoreMerged(width: number, target: number, from: number, size: number, seed = 5) {
  const r = rng(seed), D = 64, keys = Array.from({ length: TOKENS }, () => randomUnit(r, D)), noise = randomUnit(r, D)
  const q = unit(keys[target].map((x, i) => x + 0.6 * noise[i]))
  const proj = Array.from({ length: width }, () => randomUnit(r, D))
  const dot = (a: Float64Array, b: Float64Array) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s }
  const small = (v: Float64Array) => Float64Array.from(proj, p => dot(p, v)), sq = small(q)
  const merged = Array.from({ length: (TOKENS - from) / size }, (_, e) => keys[0].map((_, i) => { let s = 0; for (let j = 0; j < size; j++) s += keys[from + e * size + j][i]; return s / size }))
  const s = merged.map(k => dot(small(k), sq))
  return s.map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0]).map(e => e[1])
}

/** Fixed-size memory. Writes N random key-value pairs into one d x d matrix and, at every `stride` writes,
 *  tests each stored pair: read with its key, then pick the nearest of the N true values.
 *  Adds 1 to hits[column][age] on success. */
export function remember(d: number, N: number, stride: number, overwrite: boolean, seed: number, hits: Float32Array[]) {
  const r = rng(seed), K = Array.from({ length: N }, () => randomUnit(r, d)), V = Array.from({ length: N }, () => randomUnit(r, d)), S = new Float64Array(d * d), out = new Float64Array(d)
  const read = (k: Float64Array) => { out.fill(0); for (let a = 0; a < d; a++) { const ka = k[a], o = a * d; for (let b = 0; b < d; b++) out[b] += ka * S[o + b] } }
  for (let t = 0; t < N; t++) {
    if (overwrite) read(K[t]); else out.fill(0)
    for (let a = 0; a < d; a++) for (let b = 0; b < d; b++) S[a * d + b] += K[t][a] * (V[t][b] - out[b])
    if ((t + 1) % stride) continue
    const col = hits[(t + 1) / stride - 1]
    for (let i = 0; i <= t; i++) {
      read(K[i]); let best = -1, top = -Infinity
      for (let j = 0; j < N; j++) { const v = V[j]; let s = 0; for (let b = 0; b < d; b++) s += v[b] * out[b]; if (s > top) { top = s; best = j } }
      if (best === i) col[t - i]++
    }
  }
}
