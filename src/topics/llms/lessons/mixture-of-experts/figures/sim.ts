import { rng } from '@/ui/figure'

/** A mixture layer learning a toy task: 16 kinds of token, 8 linear experts, a linear router, one expert per token, plain SGD. */
export const K = 16, E = 8, D = 8, BATCH = 64, STEPS = 1500, EVERY = 10
export type Balance = 'off' | 'loss' | 'bias'
export type Frame = { flow: Float32Array; share: Float32Array; error: number }

export function train(balance: Balance, strength: number, seed: number): Frame[] {
  const r = rng(seed * 7919 + 13), arr = (n: number, s: number) => Float64Array.from({ length: n }, () => s * r.normal())
  const kinds = arr(K * D, 1), target = arr(K * D, 1), W = arr(E * D * D, .1), R = arr(E * D, .1), bias = new Float64Array(E)
  const frames: Frame[] = [], x = new Float64Array(D), s = new Float64Array(E), o = new Float64Array(D), e = new Float64Array(D)
  let flow = new Float32Array(K * E), err = 0, seen = 0
  for (let t = 0; t <= STEPS; t++) {
    const dW = new Float64Array(W.length), dR = new Float64Array(R.length), load = new Float64Array(E)
    const xs: number[] = [], ps: number[] = []
    for (let n = 0; n < BATCH; n++) {
      const k = Math.floor(r() * K)
      for (let c = 0; c < D; c++) x[c] = kinds[k * D + c] + .1 * r.normal()
      let top = -Infinity; for (let q = 0; q < E; q++) { s[q] = 0; for (let c = 0; c < D; c++) s[q] += R[q * D + c] * x[c]; top = Math.max(top, s[q]) }
      let z = 0; for (let q = 0; q < E; q++) z += s[q] = Math.exp(s[q] - top)
      let j = 0; for (let q = 0; q < E; q++) { s[q] /= z; if (s[q] + bias[q] > s[j] + bias[j]) j = q }
      load[j]++; flow[k * E + j]++
      let eo = 0, sq = 0
      for (let i = 0; i < D; i++) { o[i] = 0; for (let c = 0; c < D; c++) o[i] += W[(j * D + i) * D + c] * x[c]; e[i] = s[j] * o[i] - target[k * D + i]; eo += e[i] * o[i]; sq += e[i] * e[i] }
      err += sq / D; seen++
      for (let i = 0; i < D; i++) for (let c = 0; c < D; c++) dW[(j * D + i) * D + c] += e[i] * s[j] * x[c]
      for (let q = 0; q < E; q++) { const g = .25 * eo * s[j] * ((q === j ? 1 : 0) - s[q]); for (let c = 0; c < D; c++) dR[q * D + c] += g * x[c] }
      if (balance === 'loss') { xs.push(...x); ps.push(...s) }
    }
    if (balance === 'loss') for (let n = 0; n < BATCH; n++) {
      let m = 0; for (let q = 0; q < E; q++) m += ps[n * E + q] * load[q] * E / BATCH
      for (let q = 0; q < E; q++) { const g = strength * ps[n * E + q] * (load[q] * E / BATCH - m); for (let c = 0; c < D; c++) dR[q * D + c] += g * xs[n * D + c] }
    }
    for (let i = 0; i < W.length; i++) W[i] -= .2 / BATCH * dW[i]
    for (let i = 0; i < R.length; i++) R[i] -= .8 / BATCH * dR[i]
    if (balance === 'bias') for (let q = 0; q < E; q++) bias[q] += strength * Math.sign(BATCH / E - load[q])
    if (t === 0 || t % EVERY === 0) {
      const share = new Float32Array(E); for (let k = 0; k < K; k++) for (let q = 0; q < E; q++) share[q] += (flow[k * E + q] /= seen)
      frames.push({ flow, share, error: err / seen }); flow = new Float32Array(K * E); err = 0; seen = 0
    }
  }
  return frames
}
