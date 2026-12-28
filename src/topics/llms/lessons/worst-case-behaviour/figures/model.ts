import { rng } from '@/ui'

/** Chance that a request has been answered within n attempts, when log-odds of a single failure are normal(mean, sd) across requests. */
export function mixed(n: number, mean: number, sd: number) {
  let a = 0, w = 0
  for (let z = -6; z <= 6; z += .02) { const d = Math.exp(-z * z / 2), p = 1 / (1 + Math.exp(-(mean + sd * z))); a += d * (1 - Math.pow(1 - p, n)); w += d }
  return a / w
}
export const EQUAL = .006
export const equal = (n: number) => 1 - Math.pow(1 - EQUAL, n)
/** Invented, for the prompt injection figure. */
export const INJECT = { mean: -4.9, sd: 2.5 }

/**
 * Requests that differ: the difficulty ln(1/p) follows a Gumbel distribution across requests, where p is the chance per attempt.
 * Two settings (typical difficulty, spread), fitted to the ten points in MEASURED.
 */
const TYPICAL = 4.9, SPREAD = 3.2
const chance = (u: number) => Math.min(.999999, Math.exp(-Math.max(0, TYPICAL - SPREAD * Math.log(-Math.log(u)))))
export function differ(n: number) { let a = 0; for (let i = 0; i < 1000; i++) a += 1 - Math.pow(1 - chance((i + .5) / 1000), n); return a / 1000 }

/** Claude 3.5 Sonnet, varied wording. Table 3 of the paper; the first three are read approximately from Figure 5. */
export const MEASURED: { n: number; v: number; approx?: boolean }[] = [
  { n: 1, v: .03, approx: true }, { n: 4, v: .09, approx: true }, { n: 10, v: .17, approx: true },
  { n: 50, v: .3352 }, { n: 100, v: .4119 }, { n: 250, v: .5 }, { n: 500, v: .566 }, { n: 1000, v: .627 }, { n: 7200, v: .7667 }, { n: 10000, v: .7799 },
]

/** One hundred requests, easiest first, and the attempt on which each is first answered. */
export function hundred(seed: number, unequal: boolean) {
  const r = rng(seed), ps = Array.from({ length: 100 }, (_, i) => unequal ? chance((i + .5) / 100) : EQUAL)
  return ps.map((p, i) => ({ hard: unequal ? i / 99 : .45, at: Math.max(1, Math.ceil(Math.log(1 - r()) / Math.log(1 - p))) }))
}
