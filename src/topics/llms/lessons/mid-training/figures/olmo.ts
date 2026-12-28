/** Olmo 3 32B: Tables 4, 5, 11, 13 and 35 of arXiv 2512.13961. Tokens in billions, rates in units of 1e-4. */
export const MAIN = 5500, MID = 5600, END = 5700, PEAK = 6, RESTART = 2.071
export type Finish = 'run' | 'low' | 'held'
/** Cosine from the peak towards a tenth of it, cut at 5.5T. The report plans it for 5.93T tokens and gives a real final rate of 6.21e-5;
 *  a cosine in tokens over 5.93T would end at 6.7e-5, so the period here is set to end at the reported rate. Warmup is too short to see. */
const main = (t: number) => .6 + 5.4 * .5 * (1 + Math.cos(Math.PI * t / 5728))
export const LOW = main(MAIN)
/** Optimizer steps per token, relative to the main run: 8.4M tokens per batch in the main run, 4.2M in mid-training. */
export const steps = (t: number) => t >= MAIN && t < MID ? 2 : 1
export function rate(t: number, finish: Finish = 'run') {
  if (t < MAIN) return main(t)
  const left = t < MID ? 1 - (t - MAIN) / 100 : 1 - (t - MID) / 100
  return finish === 'held' ? RESTART : (finish === 'low' ? LOW : RESTART) * left
}
const grey = (p: number) => `color-mix(in oklab, var(--ink-3) ${p}%, var(--surface))`
const mid = { web: 27.5, papers: 5, instruction: 6.1, qa: 13.9, code: 20, worked: 8.3, maths: 19.2 }
export type Kind = keyof typeof mid | 'long'
/** Bottom to top. `mix` gives the percentage in the main run, mid-training and the long-document stage. */
export const KINDS: { id: Kind; label: string; color: string; mix: [number, number, number] }[] = ([
  ['web', 'Web pages', grey(34), 76.1], ['papers', 'Papers', grey(62), 14.5], ['long', 'Long documents', 'var(--s4)', 0], ['instruction', 'Instructions', 'var(--s5)', 0],
  ['qa', 'Questions and answers', 'var(--s3)', 0], ['code', 'Code', 'var(--s1)', 6.9], ['worked', 'Worked solutions', 'var(--s7)', 0], ['maths', 'Maths', 'var(--s2)', 2.6],
] as const).map(([id, label, color, m]) => ({ id, label, color, mix: [m, id === 'long' ? 0 : mid[id], id === 'long' ? 33.9 : mid[id] * .661] }))
export const SCORES = {
  maths: { label: 'Maths', main: 48.4, runs: [66.8, 65.4], avg: 69.7, end: 61.4 },
  code: { label: 'Code', main: 29.8, runs: [38.4, 39.3], avg: 39.7, end: 39.7 },
  mmlu: { label: 'MMLU', main: 71.7, runs: [75.9, 76.3], avg: 76.9, end: 76.2 },
} as const
