import { rng } from '@/ui'
/** A state is a point; a move is the change made from it. x runs 0..10 along the path, y is height. */
export type P = [number, number]
export type Seen = { at: P; move: P; fix: boolean }
export const DX = .4, K = 5, END = 10
export const path = (x: number) => .85 * Math.sin(x * .62 + .2) + .02 * x
/** The teacher heads for the path: it closes 45% of its distance at every step. */
export const teacher = ([x, y]: P): P => [DX, path(x + DX) - path(x) + .45 * (path(x) - y)]
export const demos: P[][] = (() => {
  const r = rng(11)
  return Array.from({ length: 10 }, () => { let p: P = [0, path(0) + .12 * r.normal()]; const run = [p]; while (p[0] < END - 1e-6) { const m = teacher(p); p = [p[0] + m[0], p[1] + m[1] + .035 * r.normal()]; run.push(p) } return run })
})()
export const firstSeen: Seen[] = demos.flatMap(run => run.slice(0, -1).map((at): Seen => ({ at, move: teacher(at), fix: false })))
/** The student: average the moves of the five nearest states it has seen. */
export function student(seen: Seen[], [x, y]: P): P {
  const best: { d: number; m: P }[] = []
  for (const s of seen) { const d = (s.at[0] - x) ** 2 + (s.at[1] - y) ** 2; if (best.length < K || d < best[K - 1].d) { best.push({ d, m: s.move }); best.sort((a, b) => a.d - b.d); if (best.length > K) best.pop() } }
  return [best.reduce((a, b) => a + b.m[0], 0) / K, best.reduce((a, b) => a + b.m[1], 0) / K]
}
export function roll(policy: (p: P) => P, from: P): P[] { const run = [from]; let p = from; while (p[0] < END - 1e-6 && run.length < 40) { const m = policy(p); p = [p[0] + m[0], p[1] + m[1]]; run.push(p) } return run }
/** The teacher labels every state the student visited. */
export const correct = (seen: Seen[], run: P[]): Seen[] => [...seen, ...run.slice(0, -1).map((at): Seen => ({ at, move: teacher(at), fix: true }))]
export const off = (p: P) => Math.abs(p[1] - path(p[0]))
