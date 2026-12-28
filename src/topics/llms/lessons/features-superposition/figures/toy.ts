import { rng } from '@/ui'

/**
 * The model of Elhage et al. (2022): h = Wx in two dimensions, x' = ReLU(Wᵀh + b).
 * Each feature is active with probability p, uniform on [0, 1] when active, and weighted 0.9^i in the loss.
 * Weights are stored flat: W[i], W[n + i] are feature i's direction, W[2n + i] its bias.
 */
export const N = 5
const BATCH = 256, RATE = 3e-3
export function createToy(seed: number, start?: readonly number[]) {
  const r = rng(seed), W = Float64Array.from({ length: 3 * N }, (_, i) => start ? start[i] : i < 2 * N ? r.normal() * .3 : 0)
  const m = new Float64Array(3 * N), v = new Float64Array(3 * N), g = new Float64Array(3 * N), x = new Float64Array(N), d = new Float64Array(N)
  let t = 0
  const step = (p: number) => {
    g.fill(0)
    for (let s = 0; s < BATCH; s++) {
      let h0 = 0, h1 = 0, e0 = 0, e1 = 0
      for (let i = 0; i < N; i++) { x[i] = r() < p ? r() : 0; h0 += W[i] * x[i]; h1 += W[N + i] * x[i] }
      for (let i = 0; i < N; i++) {
        const o = W[i] * h0 + W[N + i] * h1 + W[2 * N + i]
        d[i] = o > 0 ? 2 * .9 ** i * (o - x[i]) : 0
        e0 += d[i] * W[i]; e1 += d[i] * W[N + i]; g[2 * N + i] += d[i]; g[i] += d[i] * h0; g[N + i] += d[i] * h1
      }
      for (let i = 0; i < N; i++) { g[i] += e0 * x[i]; g[N + i] += e1 * x[i] }
    }
    t++
    for (let i = 0; i < 3 * N; i++) { // Adam
      const q = g[i] / (BATCH * N); m[i] = .9 * m[i] + .1 * q; v[i] = .999 * v[i] + .001 * q * q
      W[i] -= RATE * (m[i] / (1 - .9 ** t)) / (Math.sqrt(v[i] / (1 - .999 ** t)) + 1e-8)
    }
  }
  return { W, step }
}
export type Weights = ArrayLike<number>
/** End states of this training loop after 8,000 steps, from seed 0 (seed 1 for `third`). */
export const TRAINED = {
  always: [-0.995, 0.117, 0.011, 0.007, -0.011, -0.121, -0.994, -0.012, 0.01, 0.009, -0.002, 0, 0.491, 0.509, 0.505],
  third: [0.078, 1, -1.015, -0.078, -0.008, -1.02, 0.074, -0.07, 0.995, -0.009, 0.01, 0.014, 0.015, 0.019, 0.15],
  rare: [0.947, 0.874, -0.423, -1.119, -0.312, 0.639, -0.734, -1.048, 0.074, 1.091, -0.233, -0.226, -0.255, -0.25, -0.256],
} as const
export const hidden = (W: Weights, x: ArrayLike<number>) => { let a = 0, b = 0; for (let i = 0; i < N; i++) { a += W[i] * x[i]; b += W[N + i] * x[i] } return [a, b] as const }
export const readout = (W: Weights, x: ArrayLike<number>) => { const [a, b] = hidden(W, x); return Array.from({ length: N }, (_, i) => Math.max(0, W[i] * a + W[N + i] * b + W[2 * N + i])) }
export const size = (W: Weights, i: number) => Math.hypot(W[i], W[N + i])
/** Feature i keeps one colour in both toy-model figures. */
export const HUES = ['s1', 's2', 's3', 's7', 's5'] as const
export const hue = (i: number) => `var(--${HUES[i]})`
