/** Llama 3.1 70B at 16 bits on eight H100s. Ideal hardware: every time computed here is a lower bound. */
export const PARAMS = 70.6e9, WEIGHTS = 2 * PARAMS, WORK = 2 * PARAMS, BW = 8 * 3.35e12, SPEED = 8 * 989.5e12, MEM = 640e9
export const KV = 2 * 80 * 8 * 128 * 2, ATT = 4 * 8192 * 80
export const T_WEIGHTS = WEIGHTS / BW, T_TOKEN = WORK / SPEED
export const prefill = (b: number, n: number) => Math.max(T_WEIGHTS, b * (WORK * n + ATT * n * n / 2) / SPEED)
/** One decode step for b requests with n tokens of context each. */
export const step = (b: number, n: number) => {
  const cache = b * KV * n / BW, math = b * T_TOKEN
  return { cache, math, total: cache + Math.max(T_WEIGHTS, math) }
}
export const fits = (n: number) => Math.floor((MEM - WEIGHTS) / (KV * n))
export const ms = (s: number) => s >= 1 ? `${s.toPrecision(3)} s` : s >= .1 ? `${Math.round(s * 1e3)} ms` : `${+(s * 1e3).toPrecision(s < .0001 ? 2 : 3)} ms`
export const us = (s: number) => `${Math.round(s * 1e6).toLocaleString('en-US')} µs`
export const int = (v: number) => Math.round(v).toLocaleString('en-US')
/** One color per use of machine time, in every figure of the lesson. */
export const C = { math: 'var(--s1)', cache: 'var(--s2)', weights: 'color-mix(in oklab, var(--ink) 20%, var(--surface))', cached: 'color-mix(in oklab, var(--s2) 55%, var(--surface))' }
