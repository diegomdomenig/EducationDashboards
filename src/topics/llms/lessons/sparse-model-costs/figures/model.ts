import { rng } from '@/ui'

/** One entity, one color, in every figure of the lesson. */
export const C = { dense: 'var(--s1)', sparse: 'var(--s2)', math: 'var(--s3)', send: 'var(--s4)', store: 'var(--s7)' }

/* DeepSeek-V4-Pro from its published settings, weights at 1 byte, on one H100 (3.35 TB/s, 989.5 TFLOP/s in BF16).
   One expert: 3 x 7168 x 3072 = 66.1M weights. All routed experts, 61 layers: 1,547 GB. Everything else that always runs: 24.8 GB. */
export const EXPERTS = 384, CHOSEN = 6, BALANCE = 148
const BW = 3.35e12, FLOOR = 98e9 / 989.5e12, ROUTED = 1547e9, ALWAYS = 24.8e9, ACTIVE = 49e9
export const denseMs = (b: number) => 1e3 * Math.max(ACTIVE / b / BW, FLOOR)
export const sparseMs = (b: number) => 1e3 * Math.max((ALWAYS + ROUTED * (1 - (1 - CHOSEN / EXPERTS) ** b)) / b / BW, FLOOR)

/** Route b tokens, each to 6 different experts drawn uniformly. Returns tokens per expert and the first picks for drawing.
    The stream depends on the seed only, so a larger batch contains the smaller one. */
export function route(b: number, seed: number, keep: number) {
  const r = rng(seed * 7919), load = new Uint32Array(EXPERTS), picks: [number, number][] = []
  for (let t = 0; t < b; t++) {
    const own: number[] = []
    while (own.length < CHOSEN) { const e = Math.floor(r() * EXPERTS); if (!own.includes(e)) own.push(e) }
    for (const e of own) { load[e]++; if (picks.length < keep) picks.push([t, e]) }
  }
  return { load, picks }
}

/** The tested pair on the same H100: busy chip time per token of the sparse model (0.855B active, 17.5B total, 3.4% of experts) over that of the dense one (6.1B). */
export const pairRatio = (b: number) => {
  const always = .315 * .855, reads = always + (17.5 - always) * (1 - (1 - .034) ** b)
  return Math.max(reads / b, .855 / BALANCE) / Math.max(6.1 / b, 6.1 / BALANCE)
}

/* Tian et al. (2025), eq. 13 and Table 2: arithmetic saved at equal loss. a = 1.23, d = -0.0761, g = 0.0167, b = -0.117.
   The paper writes only "log". Base 10 for the budget and natural log for granularity is our reading; it reproduces the paper's
   "over 7x" as 6.9 at 3.1% active, granularity 12, 10^22 FLOP. Other readings give absurd values. */
export function saving(a: number, budget: number) {
  const g = Math.log(12), h = 1 / (a + 1 / (1 / .0163 - 1 / 5.28e16)) + 1 / 5.28e16
  return h ** -(1.23 - .0761 * Math.log10(budget) + .0167 * g * g - .117 * g)
}
/** Total over active weights. The routed share of the active weights, 0.685, is set so that the tested pair (0.855B active, 17.5B total, 3.4%) comes out right. */
export const totalPerActive = (a: number) => .315 + .685 / a

export const sig = (v: number) => v >= 100 ? Math.round(v).toLocaleString('en-US') : String(+v.toPrecision(2))
