import { rng } from '@/ui'
/** A policy with one preference per method. Method 0 (A) and 1 (B) are right on training problems, 2 is wrong. */
export const P0 = [.3, .1, .6], GROUP = 8, STEPS = 120
const REWARD = [1, 1, 0], BETA = .2
export const softmax = (z: number[]) => { const m = Math.max(...z), e = z.map(v => Math.exp(v - m)), s = e.reduce((a, b) => a + b); return e.map(v => v / s) }
export const entropy = (p: number[]) => -p.reduce((a, v) => a + (v > 0 ? v * Math.log(v) : 0), 0)
const draw = (r: () => number, p: number[]) => Array.from({ length: GROUP }, () => { let u = r(), k = 0; while (k < 2 && (u -= p[k]) > 0) k++; return k })
export type Step = { p: number[]; group: number[]; moved: boolean; other: number[] }
/** Policy gradient with a group baseline, step size 1. `hold` adds the KL penalty of the rlhf lesson, relative to the starting policy. */
export function train(seed: number, hold: boolean) {
  const r = rng(seed), r2 = rng(seed + 5000), steps: Step[] = []; let z = P0.map(Math.log)
  for (let t = 0; t < STEPS; t++) {
    const p = softmax(z), group = draw(r, p), score = group.map(k => REWARD[k] - (hold ? BETA * Math.log(p[k] / P0[k]) : 0)), mean = score.reduce((a, b) => a + b) / GROUP
    steps.push({ p, group, moved: score.some(s => Math.abs(s - mean) > 1e-3), other: draw(r2, p) })
    z = z.map((v, j) => v + group.reduce((a, k, i) => a + (score[i] - mean) * (+(j === k) - p[j]), 0) / GROUP)
  }
  return steps
}
