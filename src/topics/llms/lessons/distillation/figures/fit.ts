/** One-dimensional teacher with two peaks, and a student that fits it by gradient descent on a KL. */
export type Direction = 'forward' | 'reverse'
/** student: [center, log width] per bump, then the logit of the first bump's share if there are two */
export type Student = number[]
export const LO = -5.6, HI = 5.6, SPREAD = .6, LEFT = .65, SHIFT = .1 // LO to HI is drawn
// The averages run over a wider range than is drawn, and a bump has a largest width, so no probability leaves the grid.
const EDGE = 15, N = 301, WIDEST = Math.log(3)
export const DX = 2 * EDGE / (N - 1), GRID = Array.from({ length: N }, (_, i) => i * DX - EDGE)
// Log densities, so that a ratio stays finite where both densities underflow.
const logN = (x: number, m: number, ls: number) => { const z = (x - m) / Math.exp(ls); return -z * z / 2 - ls - .9189385 }
const logAdd = (a: number, b: number) => { const m = Math.max(a, b); return m + Math.log(Math.exp(a - m) + Math.exp(b - m)) }

export const teacher = (gap: number) => GRID.map(x => logAdd(Math.log(LEFT) + logN(x, SHIFT - gap / 2, Math.log(SPREAD)), Math.log(1 - LEFT) + logN(x, SHIFT + gap / 2, Math.log(SPREAD))))
export const student = (s: Student) => { const a = s.length > 2 ? -Math.log(1 + Math.exp(-s[4])) : 0, b = s.length > 2 ? -Math.log(1 + Math.exp(s[4])) : 0; return GRID.map(x => s.length > 2 ? logAdd(a + logN(x, s[0], s[1]), b + logN(x, s[2], s[3])) : logN(x, s[0], s[1])) }
export const kl = (p: number[], q: number[]) => { let t = 0; for (let i = 0; i < N; i++) t += Math.exp(p[i]) * (p[i] - q[i]) * DX; return t }
export const start = (at: number, bumps: number): Student => bumps === 2 ? [at - .6, 0, at + .6, 0, 0] : [at, 0]

/** Probability between two points. */
export const mass = (d: number[], a: number, b: number) => d.reduce((t, l, i) => GRID[i] >= a && GRID[i] < b ? t + Math.exp(l) * DX : t, 0)

/** The path of the student from its start, one entry per update (Adam on finite differences). */
export function descend(p: number[], from: Student, dir: Direction, steps = 420) {
  const loss = (s: Student) => { const q = student(s); return dir === 'forward' ? kl(p, q) : kl(q, p) }
  const s = [...from], m = s.map(() => 0), v = s.map(() => 0), path = [[...s]]
  for (let t = 1; t <= steps; t++) {
    const g = s.map((_, i) => { const a = [...s], b = [...s]; a[i] += 1e-3; b[i] -= 1e-3; return (loss(a) - loss(b)) / 2e-3 })
    const lr = .05 * Math.min(1, 2 * (1 - t / steps) + .02)
    g.forEach((gi, i) => { m[i] = .9 * m[i] + .1 * gi; v[i] = .99 * v[i] + .01 * gi * gi; s[i] -= lr * (m[i] / (1 - .9 ** t)) / (Math.sqrt(v[i] / (1 - .99 ** t)) + 1e-6) })
    for (let i = 1; i < 4 && i < s.length; i += 2) s[i] = Math.min(s[i], WIDEST)
    path.push([...s])
  }
  return path
}
