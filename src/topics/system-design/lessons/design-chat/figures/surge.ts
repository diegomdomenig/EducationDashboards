import { rng } from '@/ui'

/** Everyone comes back: devices that lost their connection, and one door that accepts them. Times in seconds. */
export const DOOR = 5000, PATIENCE = 10, SERVERS = 50, KEPT = 100_000, CEILING = 160_000
export const MAX_LINE = 5, REFUSAL = .02, LIMIT_END = 900
export type Loss = 'one' | 'third'
export const LOSSES: Record<Loss, { devices: number; servers: number; per: number }> = {
  one: { devices: 100_000, servers: 1, per: 100 },
  third: { devices: 1_670_000, servers: 17, per: 1000 },
}
/** One try by one dot. `out` is when the door is finished with it; `quit` when the device stopped listening. */
export type Attempt = { dot: number; at: number; out: number; kind: 'served' | 'quit' | 'refused' }
export type Surge = {
  loss: Loss; attempts: Attempt[]; dots: Attempt[][]; home: Float64Array
  /** per second */
  useful: number[]
  back99: number; waste: number; end: number; perServer: number
}

const less = (a: number[], b: number[]) => a[0] - b[0] || a[1] - b[1]
/** a small binary heap of [time, dot] */
function heap() {
  const h: number[][] = []
  return {
    get size() { return h.length },
    push(x: number[]) { let i = h.push(x) - 1; while (i) { const p = (i - 1) >> 1; if (less(h[p], h[i]) <= 0) break; [h[p], h[i]] = [h[i], h[p]]; i = p } },
    pop() { const top = h[0], last = h.pop()!; if (h.length) { h[0] = last; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= h.length) break; if (c + 1 < h.length && less(h[c + 1], h[c]) < 0) c++; if (less(h[i], h[c]) <= 0) break; [h[c], h[i]] = [h[i], h[c]]; i = c } } return top },
  }
}

export function surge(loss: Loss, window: number, limit: boolean, seed = 7): Surge {
  const { devices, servers, per } = LOSSES[loss], n = devices / per, cost = per / DOOR, r = rng(seed), w = Math.max(1, window)
  const dots: Attempt[][] = Array.from({ length: n }, () => []), attempts: Attempt[] = [], home = new Float64Array(n).fill(Infinity), todo = heap()
  for (let i = 0; i < n; i++) todo.push([r() * w, i])
  let free = 0, back = 0, used = 0, wasted = 0, back99 = Infinity
  while (todo.size) {
    const [at, dot] = todo.pop(); if (at > LIMIT_END) break
    const start = Math.max(at, free); let a: Attempt
    if (limit && start - at > MAX_LINE) {
      // refused at once: a little work, and a time to come back
      free += cost * REFUSAL; used += REFUSAL; wasted += REFUSAL
      a = { dot, at, out: at, kind: 'refused' }; todo.push([at + Math.max(1, r() * (n - back) * cost), dot])
    } else {
      free = start + cost; used++
      if (free - at > PATIENCE) { wasted++; a = { dot, at, out: free, kind: 'quit' }; todo.push([at + PATIENCE + Math.max(1, r() * w), dot]) }
      else { a = { dot, at, out: free, kind: 'served' }; home[dot] = free; back++; if (back >= n * .99 && back99 === Infinity) back99 = free }
    }
    attempts.push(a); dots[dot].push(a)
  }
  const last = Math.max(...[...home].filter(Number.isFinite)), end = back99 === Infinity ? LIMIT_END : Math.ceil(Math.max(last * 1.08, 30) / 10) * 10
  const useful = Array<number>(end + 1).fill(0)
  for (const a of attempts) { const o = Math.floor(a.out); if (a.kind === 'served' && o <= end) useful[o] += per }
  return { loss, attempts, dots, home, useful, back99, waste: wasted / used, end, perServer: KEPT + devices / (SERVERS - servers) }
}
