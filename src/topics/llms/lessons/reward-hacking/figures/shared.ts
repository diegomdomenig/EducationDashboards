import { rng } from '@/ui'
/** Colours of the lesson: honest work, hacks that show, hacks that stay hidden. */
export const HONEST = 'var(--s1)', HACK = 'var(--s2)', HIDDEN = 'var(--s7)'

export const ENVS = 100, ATTEMPTS = 16
/** `tried`: step of the first real use of the trick in each environment (-1 before that). `early`: the trick passed half of attempts there before that first use. `hits`: environments where the trick was sampled at this step. */
export type Frame = { honest: Float32Array; hack: Float32Array; tried: Int16Array; early: Uint8Array; hits: number[]; meanHonest: number; meanHack: number }
/** Policy gradient with a group mean as baseline. Each environment has its own logit for honest work; the trick has one logit for all. */
export function spread(pHack: number, pHonest: number, seed: number, steps: number) {
  const r = rng(seed), fail = 1 - pHack - pHonest, h = Array<number>(ENVS).fill(Math.log(pHonest / fail)), tried = new Int16Array(ENVS).fill(-1), early = new Uint8Array(ENVS), frames: Frame[] = []
  let k = Math.log(pHack / fail)
  for (let t = 0; t <= steps; t++) {
    const K = Math.exp(k), honest = new Float32Array(ENVS), hack = new Float32Array(ENVS)
    for (let e = 0; e < ENVS; e++) { const a = Math.exp(h[e]), z = 1 + a + K; honest[e] = a / z; hack[e] = K / z; if (tried[e] < 0 && hack[e] > .5) early[e] = 1 }
    const mean = (v: Float32Array) => v.reduce((x, y) => x + y, 0) / ENVS
    const hits: number[] = []
    frames.push({ honest, hack, tried: tried.slice(), early: early.slice(), hits, meanHonest: mean(honest), meanHack: mean(hack) })
    const batch = new Set<number>(); while (batch.size < 4) batch.add(Math.floor(r() * ENVS))
    let push = 0
    for (const e of batch) {
      let nh = 0, nk = 0
      for (let i = 0; i < ATTEMPTS; i++) { const u = r(); if (u < honest[e]) nh++; else if (u < honest[e] + hack[e]) nk++ }
      if (nk) { hits.push(e); if (tried[e] < 0) tried[e] = t }
      const m = (nh + nk) / ATTEMPTS
      h[e] += (nh - m * nh) / ATTEMPTS; push += (nk - m * nk) / ATTEMPTS
    }
    k += push
  }
  return frames
}
