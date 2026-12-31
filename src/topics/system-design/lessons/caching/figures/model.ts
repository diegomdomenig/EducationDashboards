import { rng } from '@/ui'

/** Balcony at peak: 1,150 event lookups and 1.2 orders a second over 10,000 events. Popularity falls as 1 / rank^k. */
export const EVENTS = 10000, LOOKUPS = 1150, ORDERS = 1.2
export const popularity = (k: number) => { const p = Float64Array.from({ length: EVENTS }, (_, i) => (i + 1) ** -k), all = p.reduce((a, b) => a + b); return p.map(v => v / all) }
export type Settings = { expiry: number; room: number; k: number; clear: boolean }

/** How long a copy stays, given that it goes at `expiry`, after `idle` seconds without a lookup, or (with `clear`) at the next order. */
function stay(r: number, s: number, idle: number, T: number) {
  const first = Math.min(idle, T), q = Math.exp(-Math.min(700, r * idle))
  // Between two exact limits: always there while younger than `idle`; with no expiry the mean stay is (e^{r·idle} - 1) / r.
  const mu = q > 1e-12 ? (1 - q) / Math.max(1e-9, (1 / q - 1) / r - idle) : 0, rest = T - first
  const part = (x: number, len: number) => x * len < 1e-9 ? len : (1 - Math.exp(-x * len)) / x
  const mean = part(s, first) + (rest > 0 ? (1 - q) * Math.exp(-s * first) * part(s + mu, rest) : 0)
  return { mean, first, q, mu, rest }
}
export type LongRun = { hit: number; reads: number; wrong: number; wrongTop: number; idle: number; each: Float64Array; p: Float64Array }

/** Averages over a long time, calculated. */
export function longRun({ expiry: T, room, k, clear }: Settings, p = popularity(k)): LongRun {
  const each = new Float64Array(EVENTS)
  const fill = (idle: number) => { let n = 0; for (let i = 0; i < EVENTS; i++) { const r = p[i] * LOOKUPS, m = stay(r, clear ? p[i] * ORDERS : 0, idle, T).mean; n += each[i] = r * m / (1 + r * m) } return n }
  let idle = 1e7
  if (fill(idle) > room) { let a = 1e-3, b = 1e7; for (let j = 0; j < 40; j++) { idle = Math.sqrt(a * b); if (fill(idle) > room) b = idle; else a = idle } }
  let hit = 0, wrong = 0, wrongTop = 0
  for (let i = 0; i < EVENTS; i++) {
    hit += p[i] * each[i]
    if (clear) continue
    // right answers are those given before the first order after the fetch
    const r = p[i] * LOOKUPS, all = stay(r, 0, idle, T).mean, right = stay(r, p[i] * ORDERS, idle, T).mean, w = r * (all - right) / (1 + r * all)
    wrong += p[i] * w; if (!i) wrongTop = w
  }
  return { hit, reads: LOOKUPS * (1 - hit), wrong, wrongTop, idle, each, p }
}

/** One cache with a limited room that throws out what was used longest ago, fed with random lookups and orders. */
export class CacheSim {
  t = 0; size = 0
  kept = new Uint8Array(EVENTS); fetched = new Float64Array(EVENTS); used = new Float64Array(EVENTS); flash = new Float64Array(EVENTS).fill(-1e9)
  /** seats left: what the copy says, and what the database says */
  held = new Int32Array(EVENTS); seats = new Int32Array(EVENTS)
  set: Settings
  private next = new Int32Array(EVENTS + 1).fill(EVENTS); private prev = new Int32Array(EVENTS + 1).fill(EVENTS); private sum = new Float64Array(EVENTS); private rand: () => number; private due = 0
  /** Starts in a typical moment of the long run. The same draws are used for every setting, so moving a slider changes the picture smoothly. */
  constructor(set: Settings, long: LongRun, seed = 812) {
    this.set = set; this.rand = rng(seed + 1)
    const u = rng(seed), { p, each, idle } = long, T = set.expiry, list: number[] = []
    let c = 0
    for (let i = 0; i < EVENTS; i++) {
      this.sum[i] = c += p[i]
      const r = p[i] * LOOKUPS, s = p[i] * ORDERS, here = u(), at = u(), since = -Math.log(1 - u()) / s, quiet = -Math.log(1 - u()) / r
      this.held[i] = this.seats[i] = 140 + Math.floor(u() * 340)
      if (here >= each[i]) continue
      const f = stay(r, 0, idle, T), x = at * f.mean, tail = (x - f.first) / (f.mean - f.first)
      const age = Math.min(T * .9999, x <= f.first ? x : f.first + (f.mu * f.rest < 1e-6 ? tail * f.rest : -Math.log(1 - tail * (1 - Math.exp(-f.mu * f.rest))) / f.mu))
      this.fetched[i] = -age; this.used[i] = -Math.min(age, quiet, idle); this.kept[i] = 1
      if (!set.clear && since < age) this.held[i] += 1 + Math.round(s * (age - since))
      list.push(i)
    }
    list.sort((a, b) => this.used[a] - this.used[b]).forEach(i => this.push(i)); while (this.size > set.room) this.drop(this.prev[EVENTS])
  }
  private push(i: number) { const n = this.next[EVENTS]; this.next[i] = n; this.prev[i] = EVENTS; this.prev[n] = i; this.next[EVENTS] = i; this.kept[i] = 1; this.size++ }
  private drop(i: number) { this.next[this.prev[i]] = this.next[i]; this.prev[this.next[i]] = this.prev[i]; this.kept[i] = 0; this.size-- }
  private pick() { const x = this.rand() * this.sum[EVENTS - 1]; let a = 0, b = EVENTS - 1; while (a < b) { const m = (a + b) >> 1; if (this.sum[m] < x) a = m + 1; else b = m } return a }
  /** 0 not in the cache, 1 a right copy, 2 a wrong one */
  state(i: number) { return !this.kept[i] || this.t - this.fetched[i] >= this.set.expiry ? 0 : this.held[i] === this.seats[i] ? 1 : 2 }
  /** What the picture shows now: the share of lookups that would be answered from the cache, and answered wrongly. */
  now(p: Float64Array) { let hit = 0, wrong = 0; for (let i = 0; i < EVENTS; i++) { const s = this.state(i); if (s) hit += p[i]; if (s === 2) wrong += p[i] } return { hit, wrong } }
  empty() { for (let i = 0; i < EVENTS; i++) if (this.kept[i]) this.drop(i) }
  step(dt: number) {
    const from = this.t; this.due += dt * LOOKUPS
    const n = Math.floor(this.due); this.due -= n
    for (let j = 1; j <= n; j++) {
      this.t = from + dt * j / n
      if (this.rand() < ORDERS / LOOKUPS) { const s = this.pick(); this.seats[s] = this.seats[s] > 1 ? this.seats[s] - 1 : 480; if (this.set.clear && this.kept[s]) this.drop(s) }
      const i = this.pick(), hit = this.state(i) > 0
      if (this.kept[i]) this.drop(i); else if (this.size >= this.set.room) this.drop(this.prev[EVENTS])
      this.push(i); this.used[i] = this.t
      if (hit) continue
      this.fetched[i] = this.flash[i] = this.t; this.held[i] = this.seats[i]
    }
    this.t = from + dt
  }
}
