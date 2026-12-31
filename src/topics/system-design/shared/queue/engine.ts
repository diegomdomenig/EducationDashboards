// Queue simulator: a seeded, event-by-event simulation of work waiting for workers. No React; runs in node too.
// Times are seconds. See README.md for one example per lesson.

/** A fixed value, an exponential one with that mean, or a mixture of either. */
export type Dist = number | { exp: number } | { mix: [share: number, Dist][] }
/** One value, or values that take over at given times: [[0, 12], [300, 62], [700, 12]]. */
export type Steps<T> = T | [from: number, value: T][]

/** Admission limits. Work beyond them is refused at once. */
export type Limit = {
  /** jobs that may wait for a worker; 0 means start now or be refused */
  waiting?: number
  /** jobs waiting or running */
  jobs?: number
  /** summed size of the jobs waiting or running, in the unit of `size` */
  work?: number
}

/** What one kind of work looks like. Given at the top level it applies to every class. */
export type JobOptions = {
  /** new callers per second, whether or not earlier ones were answered */
  rate?: Steps<number>
  /** 'random' (Poisson) or 'even' spacing */
  spacing?: 'random' | 'even'
  /** callers arrive in groups of this size; the rate still counts callers */
  group?: number
  /** closed mode, instead of a rate: this many users, each sending the next request only after an answer */
  users?: number
  /** closed mode: pause between an answer and the next request */
  think?: Dist
  /** work per job. With speed 1 this is seconds; with speed 20,000 it could be tokens */
  size?: Dist
  /** after the work, time for which the job holds its worker while waiting for something else */
  wait?: Steps<Dist>
  /** longest such wait; a job cut off here ends as 'failed' */
  waitLimit?: number
  /** the thing waited for answers with a refusal, so the job ends as 'failed' */
  waitFails?: Steps<boolean>
  /** higher is served first; equal priorities are served in order of arrival */
  priority?: number
  /** seconds after which a caller gives up. The server is not told and still does the work */
  patience?: number
  /** attempts per caller, the first included. A caller tries again after giving up, a refusal, a drop or a failure */
  attempts?: number
  /** seconds before the next attempt, given how many were made. Default: at once */
  pause?: (attemptsMade: number, random: () => number) => number
  /** each success earns part of a retry; a retry costs 1. Starts with `max` saved */
  budget?: { earn: number; max: number }
}
export type ServerOptions = {
  workers?: number
  /** divide the workers: each pool takes only the classes it names. Replaces `workers` */
  pools?: { workers: number; for: string[] }[]
  /** work done per second by one worker, read when a job starts. 0.5 makes jobs take twice as long */
  speed?: Steps<number>
}
export type Route = 'turns' | 'fewest' | 'two' | 'random'
export type Config = JobOptions & ServerOptions & {
  /** several kinds of work; each starts from the top-level job options. A class `limit` counts that class only */
  classes?: Record<string, JobOptions & { limit?: Limit }>
  /** several servers, each with its own queue; each starts from the top-level server options */
  servers?: ServerOptions[]
  /** which server a job goes to. 'two' is the better of two picked at random */
  route?: Route
  /** the router sees counts that are refreshed for all servers every so many seconds. 0 means always fresh */
  countAge?: number
  /** admission limit over everything together */
  limit?: Limit
  /** a waiting job older than this is dropped when its turn comes */
  maxAge?: number
  seed?: number
  /** clock at the beginning. A negative value gives a run-in before time 0 */
  start?: number
  /** begin with a queue drawn from the long-run state (one server, one class, random arrivals, exponential sizes, load under 100%) */
  prefill?: 'steady'
  /** seconds between samples */
  every?: number
  /** seconds for which finished jobs stay in `finished`. Infinity keeps all, 0 none */
  keep?: number
  /** things done to the running simulation at set times */
  at?: [time: number, action: (sim: Sim) => void][]
  /** replaces size / speed, for example for a server that fails in 1 ms */
  serviceTime?: (job: Job, server: number, usual: number) => number
}

export type Job = {
  id: number; cls: string; size: number
  /** 1 for a first attempt */
  attempt: number
  /** when this caller first asked */
  first: number
  arrive: number; start: number
  /** when the worker stops computing and only waits */
  computed: number
  end: number
  /** when the caller gave up, else Infinity */
  left: number
  server: number; slot: number
  state: 'waiting' | 'running' | 'done' | 'failed' | 'refused' | 'dropped'
}

/** Counts since the start. Subtract two samples to get a period. */
export type Totals = {
  /** callers, first attempts only */ asked: number
  /** attempts */ sent: number
  refused: number; dropped: number
  /** callers' waits that ran out */ gaveUp: number
  /** callers with no attempt left */ lost: number
  /** jobs completed, wanted or not */ done: number
  /** completed for a caller who was still there */ useful: number
  /** completed after the caller had left */ late: number
  /** wait cut off or refused by what was waited for */ failed: number
  /** summed time from arrival to completion over `done` */ time: number
}
export type Sample = Totals & {
  t: number; waiting: number; running: number; computing: number
  /** open workers */ workers: number
  /** age of the oldest waiting job, 0 if none */ oldest: number
  /** jobs waiting or running, per server */ load: number[]
  classes: Record<string, Totals & { waiting: number }>
}

/** Independent seeded random streams (same generator as `rng` in @/ui, which cannot be loaded outside the browser). */
const stream = (seed: number) => {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
type Random = () => number
const exp = (mean: number, r: Random) => -mean * Math.log(1 - r())
export const draw = (d: Dist, r: Random): number => {
  if (typeof d === 'number') return d
  if ('exp' in d) return exp(d.exp, r)
  let u = r()
  for (const [share, part] of d.mix) if ((u -= share) < 0) return draw(part, r)
  return draw(d.mix[d.mix.length - 1][1], r)
}
export const meanOf = (d: Dist): number => typeof d === 'number' ? d : 'exp' in d ? d.exp : d.mix.reduce((s, [p, x]) => s + p * meanOf(x), 0) / d.mix.reduce((s, [p]) => s + p, 0)
/** The value of a stepped setting at a time. Before the first step, the first value holds. */
export const valueAt = <T>(s: Steps<T>, t: number): T => {
  if (!Array.isArray(s)) return s as T
  let v = s[0][1]
  for (const [from, x] of s) if (from <= t) v = x
  return v as T
}

const zero = (): Totals => ({ asked: 0, sent: 0, refused: 0, dropped: 0, gaveUp: 0, lost: 0, done: 0, useful: 0, late: 0, failed: 0, time: 0 })

class Kind {
  name: string; o: JobOptions & { limit?: Limit } = {}
  n = zero(); waiting = 0; inside = 0; work = 0; tokens = NaN
  rate = 0; due = 0; since = 0; next = Infinity
  gaps: Random; sizes: Random; waits: Random; retries: Random
  constructor(name: string, seed: number) {
    this.name = name
    const s = (k: number) => stream(Math.imul(seed + 1, 0x9e3779b1) ^ Math.imul(k, 0x85ebca6b))
    this.gaps = s(1); this.sizes = s(2); this.waits = s(3); this.retries = s(4)
  }
  gap() { return this.o.spacing === 'even' ? 1 : exp(1, this.gaps) }
}
class Server {
  /** one entry per worker: its job, or null */
  slots: (Job | null)[] = []
  /** pool of each worker */
  poolOf: number[] = []
  pools: { workers: number; for: string[] | null }[] = []
  speed: Steps<number> = 1
  queues: { q: Job[]; head: number }[] = []
  workers = 0; running = 0; waiting = 0; seen = 0
}
const DONE = 0, LEFT = 1, AGAIN = 2, USER = 3

export class Sim {
  t: number
  config: Config
  /** counts since the start, all classes */
  totals: Totals = zero()
  servers: Server[]
  samples: Sample[] = []
  /** jobs that ended in the last `keep` seconds, in order, whatever their outcome */
  finished: Job[] = []
  /** since when every worker has been taken, or null */
  fullSince: number | null = null
  private kinds: Kind[]
  private byName: Record<string, Kind>
  private ids = 0; private turn = 0; private routing: Random
  private heap: { t: number; k: number; j: Job | Kind }[] = []
  private actions: [number, (s: Sim) => void][] = []
  private nextSample: number; private nextCount = Infinity; private nextStep = Infinity

  constructor(config: Config) {
    const seed = config.seed ?? 1
    this.config = config; this.t = config.start ?? 0; this.nextSample = this.t
    this.kinds = Object.keys(config.classes ?? { job: 0 }).map((n, i) => new Kind(n, seed * 101 + i))
    this.byName = Object.fromEntries(this.kinds.map(k => [k.name, k]))
    this.servers = (config.servers ?? [{}]).map(() => new Server())
    this.routing = stream(seed * 7919 + 5)
    for (const a of config.at ?? []) this.at(...a)
    this.apply()
    for (const k of this.kinds) { k.tokens = k.o.budget?.max ?? 0; k.due = k.gap(); this.plan(k) }
    if (config.prefill) this.fill(stream(seed * 31 + 7))
    for (const k of this.kinds) for (let i = 0; i < (k.o.users ?? 0); i++) this.push(this.t, USER, k)
  }

  /* ---- reading ---- */
  get classes() { return this.kinds.map(k => k.name) }
  get workers() { return this.servers.reduce((s, x) => s + x.workers, 0) }
  get running() { return this.servers.reduce((s, x) => s + x.running, 0) }
  get waiting() { return this.servers.reduce((s, x) => s + x.waiting, 0) }
  /** workers that are computing, not only waiting for something else */
  get computing() { let n = 0; for (const s of this.servers) for (const j of s.slots) if (j && this.t < j.computed) n++; return n }
  /** age of the oldest waiting job, 0 if none */
  get oldest() { let a = this.t; for (const s of this.servers) for (const { q, head } of s.queues) if (head < q.length && q[head].arrive < a) a = q[head].arrive; return this.t - a }
  /** counts for one class */
  of(cls: string): Totals & { waiting: number } { const k = this.byName[cls]; return { ...k.n, waiting: k.waiting } }
  /** waiting jobs in the order in which they will be served, at most `max` */
  queue(server = 0, max = 500): Job[] {
    const s = this.servers[server], pr = (j: Job) => this.byName[j.cls].o.priority ?? 0
    return s.queues.flatMap(({ q, head }) => q.slice(head, head + max)).sort((a, b) => pr(b) - pr(a) || a.id - b.id).slice(0, max)
  }
  /** jobs completed in the last so many seconds, optionally of one class */
  recent(seconds: number, cls?: string) {
    const out: Job[] = [], f = this.finished
    for (let i = f.length - 1; i >= 0 && f[i].end > this.t - seconds; i--) if (f[i].state === 'done' && (!cls || f[i].cls === cls)) out.push(f[i])
    return out
  }

  /* ---- acting ---- */
  /** advance by dt seconds */
  step(dt: number) { return this.runTo(this.t + dt) }
  /** change settings now. Running jobs keep their length. Classes and the number of servers are fixed */
  set(patch: Partial<Config>) {
    const old = this.config
    this.config = { ...old, ...patch, classes: old.classes && Object.fromEntries(Object.entries(old.classes).map(([n, c]) => [n, { ...c, ...patch.classes?.[n] }])) }
    this.apply(); return this
  }
  /** do something at a later time */
  at(time: number, action: (s: Sim) => void) { this.actions.push([time, action]); this.actions.sort((a, b) => a[0] - b[0]); return this }
  /** throw the queue away. Callers who are still there learn at once, and use their next attempt if they have one */
  empty() {
    for (const s of this.servers) s.queues.forEach((c, i) => { const gone = c.q.slice(c.head); c.q = []; c.head = 0; for (const j of gone) { this.unqueue(s, this.kinds[i]); this.drop(j) } })
    return this
  }

  /** advance to a time */
  runTo(to: number) {
    for (;;) {
      let t = this.heap.length ? this.heap[0].t : Infinity, k: Kind | null = null, what = 0
      for (const x of this.kinds) if (x.next < t) { t = x.next; k = x }
      if (this.nextStep < t) { t = this.nextStep; what = 1 }
      if (this.nextCount < t) { t = this.nextCount; what = 2 }
      if (this.actions.length && this.actions[0][0] < t) { t = this.actions[0][0]; what = 3 }
      if (this.nextSample < t) { t = this.nextSample; what = 4 }
      if (t > to) break
      this.t = Math.max(this.t, t)
      if (what === 1) this.apply()
      else if (what === 2) { for (const s of this.servers) s.seen = s.running + s.waiting; this.nextCount += this.config.countAge! }
      else if (what === 3) this.actions.shift()![1](this)
      else if (what === 4) { this.trim(); this.samples.push(this.sample()); this.nextSample += this.config.every ?? 1 }
      else if (k) { k.due = k.gap(); this.plan(k); for (let i = k.o.group ?? 1; i--;) this.ask(k) }
      else this.happen(this.pop())
    }
    this.t = to
    this.trim(); return this
  }
  /** the present state in the form of a sample */
  sample(): Sample {
    return { ...this.totals, t: this.t, waiting: this.waiting, running: this.running, computing: this.computing, workers: this.workers, oldest: this.oldest, load: this.servers.map(s => s.running + s.waiting), classes: Object.fromEntries(this.kinds.map(k => [k.name, this.of(k.name)])) }
  }

  /* ---- inside ---- */
  private apply() {
    const c = this.config, steps: number[] = []
    const watch = (s: unknown) => { if (Array.isArray(s)) for (const [from] of s) if (from > this.t) steps.push(from) }
    this.kinds.forEach(k => {
      k.o = { ...c, limit: undefined, ...c.classes?.[k.name] }
      watch(k.o.rate)
      const rate = k.o.users ? 0 : valueAt(k.o.rate ?? 0, this.t) / (k.o.group ?? 1)
      if (rate !== k.rate) { k.due -= (this.t - k.since) * k.rate; k.since = this.t; k.rate = rate; k.next = rate > 0 ? this.t + Math.max(0, k.due) / rate : Infinity }
    })
    this.servers.forEach((s, i) => {
      const o = { ...c, ...c.servers?.[i] }
      s.speed = o.speed ?? 1; watch(s.speed)
      s.pools = o.pools ?? [{ workers: o.workers ?? 1, for: null }]
      s.poolOf = s.pools.flatMap((p, n) => Array(p.workers).fill(n)); s.workers = s.poolOf.length
      while (s.slots.length < s.workers) s.slots.push(null)
      while (s.slots.length > s.workers && !s.slots[s.slots.length - 1]) s.slots.pop()
      while (s.queues.length < this.kinds.length) s.queues.push({ q: [], head: 0 })
      for (let n = 0; n < s.workers; n++) if (!s.slots[n] && s.waiting) this.serve(s, i, n)
    })
    if (c.countAge && this.nextCount === Infinity) this.nextCount = this.t
    if (!c.countAge) this.nextCount = Infinity
    this.nextStep = steps.length ? Math.min(...steps) : Infinity
    this.noteFull()
  }
  private trim() {
    const f = this.finished, old = this.t - (this.config.keep ?? 60)
    if (f.length && f[0].end < old) { let i = 0; while (i < f.length && f[i].end < old) i++; if (i > f.length / 4) f.splice(0, i) }
  }
  private plan(k: Kind) { k.since = this.t; k.next = k.rate > 0 ? this.t + k.due / k.rate : Infinity }
  private noteFull() { this.fullSince = this.running < this.workers ? null : this.fullSince ?? this.t }
  private count(k: Kind, what: keyof Totals, by = 1) { k.n[what] += by; this.totals[what] += by }

  private ask(k: Kind) { this.count(k, 'asked'); this.submit(k, draw(k.o.size ?? 0, k.sizes), 1, this.t) }
  private submit(k: Kind, size: number, attempt: number, first: number) {
    const j: Job = { id: this.ids++, cls: k.name, size, attempt, first, arrive: this.t, start: Infinity, computed: Infinity, end: Infinity, left: Infinity, server: 0, slot: -1, state: 'waiting' }
    this.count(k, 'sent')
    if (this.servers.length > 1) j.server = this.pick()
    const s = this.servers[j.server], slot = this.free(s, k)
    let waiting = 0, inside = 0, work = 0
    for (const x of this.kinds) { waiting += x.waiting; inside += x.inside; work += x.work }
    const over = (l: Limit | undefined, w: number, n: number, sum: number) => l && ((slot < 0 && w >= (l.waiting ?? Infinity)) || n >= (l.jobs ?? Infinity) || sum + size > (l.work ?? Infinity))
    if (over(this.config.limit, waiting, inside, work) || over(k.o.limit, k.waiting, k.inside, k.work)) { this.close(j, 'refused'); this.count(k, 'refused'); this.after(j, k); return }
    k.inside++; k.work += size
    if (k.o.patience !== undefined) this.push(this.t + k.o.patience, LEFT, j)
    if (slot >= 0) this.begin(j, s, slot, k)
    else { s.queues[this.kinds.indexOf(k)].q.push(j); s.waiting++; k.waiting++ }
  }
  /** a free worker that takes this class, the most specialised pool first */
  private free(s: Server, k: Kind) {
    if (s.running >= s.workers) return -1
    let best = -1, narrow = Infinity
    for (let i = 0; i < s.workers; i++) if (!s.slots[i]) {
      const f = s.pools[s.poolOf[i]].for, n = f ? f.length : Infinity
      if (f && !f.includes(k.name)) continue
      if (best < 0 || n < narrow) { best = i; narrow = n }
      if (s.pools.length === 1) break
    }
    return best
  }
  private pick() {
    const S = this.servers, n = S.length, rule = this.config.route ?? 'turns', r = this.routing
    if (rule === 'turns') return this.turn++ % n
    const a = Math.floor(r() * n)
    if (rule === 'random') return a
    const see = (i: number) => this.config.countAge ? S[i].seen : S[i].running + S[i].waiting
    if (rule === 'two') { const b = (a + 1 + Math.floor(r() * (n - 1))) % n; return see(b) < see(a) ? b : a }
    let best = a // start at a random server and go round; equal counts are settled by a fair draw
    for (let i = 1, ties = 1; i < n; i++) { const x = (a + i) % n, d = see(x) - see(best); if (d < 0) { best = x; ties = 1 } else if (d === 0 && r() * ++ties < 1) best = x }
    return best
  }
  private begin(j: Job, s: Server, slot: number, k: Kind) {
    const o = k.o, usual = j.size / valueAt(s.speed, this.t), wait = draw(valueAt(o.wait ?? 0, this.t), k.waits)
    j.state = 'running'; j.start = this.t; j.slot = slot
    j.computed = this.t + (this.config.serviceTime?.(j, j.server, usual) ?? usual)
    j.end = j.computed + Math.min(wait, o.waitLimit ?? Infinity)
    s.slots[slot] = j; s.running++
    if (s.running >= s.workers && this.fullSince === null) this.noteFull()
    if (j.end < Infinity) this.push(j.end, DONE, j)
  }
  /** give a free worker its next job */
  private serve(s: Server, i: number, slot: number) {
    const only = s.pools[s.poolOf[slot]].for
    while (s.waiting) {
      let at = -1, top = -Infinity, id = Infinity
      for (let n = 0; n < this.kinds.length; n++) {
        const c = s.queues[n], j = c.q[c.head], p = this.kinds[n].o.priority ?? 0
        if (j && (!only || only.includes(this.kinds[n].name)) && (p > top || (p === top && j.id < id))) { at = n; top = p; id = j.id }
      }
      if (at < 0) return
      const c = s.queues[at], j = c.q[c.head++], k = this.kinds[at]
      if (c.head > 1000 && c.head * 2 > c.q.length) { c.q = c.q.slice(c.head); c.head = 0 }
      this.unqueue(s, k)
      if (this.t - j.arrive > (this.config.maxAge ?? Infinity)) { this.drop(j); continue }
      j.server = i; this.begin(j, s, slot, k); return
    }
  }
  private unqueue(s: Server, k: Kind) { s.waiting--; k.waiting-- }
  private drop(j: Job) { const k = this.byName[j.cls]; k.inside--; k.work -= j.size; this.close(j, 'dropped'); this.count(k, 'dropped'); if (j.left === Infinity) this.after(j, k) }
  private close(j: Job, state: Job['state']) { j.state = state; j.end = this.t; if (this.config.keep !== 0) this.finished.push(j) }

  private happen({ k: what, j: x }: { k: number; j: Job | Kind }) {
    if (what === USER) return this.ask(x as Kind)
    const j = x as Job, k = this.byName[j.cls]
    if (what === AGAIN) return this.submit(k, j.size, j.attempt + 1, j.first)
    if (what === LEFT) { if (j.state === 'waiting' || j.state === 'running') { j.left = this.t; this.count(k, 'gaveUp'); this.after(j, k) } return }
    const s = this.servers[j.server], here = j.left === Infinity
    const failed = j.end > j.computed && (j.end - j.computed >= (k.o.waitLimit ?? Infinity) - 1e-9 || valueAt(k.o.waitFails ?? false, j.start))
    s.slots[j.slot] = null; s.running--; k.inside--; k.work -= j.size
    this.close(j, failed ? 'failed' : 'done')
    if (failed) this.count(k, 'failed')
    else { this.count(k, 'done'); this.count(k, 'time', this.t - j.arrive); this.count(k, here ? 'useful' : 'late') }
    if (here && !failed) { const b = k.o.budget; if (b) k.tokens = Math.min(b.max, k.tokens + b.earn); this.again(k) } else if (here) this.after(j, k)
    if (j.slot < s.workers) this.serve(s, j.server, j.slot)
    else while (s.slots.length > s.workers && !s.slots[s.slots.length - 1]) s.slots.pop()
    if (s.running < s.workers) this.fullSince = null
  }
  /** a caller who got no answer: try again, or leave for good */
  private after(j: Job, k: Kind) {
    const o = k.o
    if (j.attempt < (o.attempts ?? 1) && (!o.budget || k.tokens >= 1)) { if (o.budget) k.tokens--; this.push(this.t + (o.pause?.(j.attempt, k.retries) ?? 0), AGAIN, j) }
    else { this.count(k, 'lost'); this.again(k) }
  }
  private again(k: Kind) { if (k.o.users) this.push(this.t + draw(k.o.think ?? 0, k.waits), USER, k) }

  private fill(r: Random) {
    const k = this.kinds[0], s = this.servers[0], size = k.o.size ?? 0, c = s.workers
    const S = meanOf(size) / valueAt(s.speed, this.t), m = many(c, k.rate, S)
    if (this.kinds.length > 1 || this.servers.length > 1 || typeof size === 'number' || !('exp' in size) || m.load >= 1) throw new Error("prefill 'steady' needs one server, one class, exponential sizes and a load under 100%")
    let n = 0
    for (let u = r(), p = m.none; u > p && n < 1e6; u -= p, p *= m.load * c / Math.min(++n, c));
    const run = Math.min(n, c), waits = Array.from({ length: n - run }, () => 0)
    // Looking back from now, the waiting jobs arrived at the rate at which full workers finish.
    for (let i = waits.length - 1, back = 0; i >= 0; i--) waits[i] = back += exp(S / c, r)
    const make = (arrive: number, sz: number): Job => ({ id: this.ids++, cls: k.name, size: sz, attempt: 1, first: arrive, arrive, start: Infinity, computed: Infinity, end: Infinity, left: Infinity, server: 0, slot: -1, state: 'waiting' })
    for (let i = 0; i < run; i++) {
      const age = exp(S, r), rest = exp(S, r), j = make(this.t - age - (r() < m.mustWait ? exp(m.waitIfAny, r) : 0), (age + rest) / S * meanOf(size))
      j.state = 'running'; j.start = this.t - age; j.computed = j.end = this.t + rest; j.slot = i; s.slots[i] = j; s.running++; k.inside++; k.work += j.size; this.push(j.end, DONE, j)
    }
    for (const w of waits) { const j = make(this.t - w, draw(size, r)); s.queues[0].q.push(j); s.waiting++; k.waiting++; k.inside++; k.work += j.size }
    this.noteFull()
  }

  private push(t: number, k: number, j: Job | Kind) {
    const h = this.heap, e = { t, k, j }; let i = h.length; h.push(e)
    while (i) { const p = (i - 1) >> 1; if (h[p].t <= t) break; h[i] = h[p]; i = p }
    h[i] = e
  }
  private pop() {
    const h = this.heap, top = h[0], e = h.pop()!, n = h.length; let i = 0
    if (n) { for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && h[c + 1].t < h[c].t) c++; if (h[c].t >= e.t) break; h[i] = h[c]; i = c } h[i] = e }
    return top
  }
}

/** Simulate ahead: every sample from the start to `until`, ready for replay. */
export const run = (config: Config, until: number) => new Sim(config).runTo(until)

/* ---- reading results ---- */
export const timeOf = (j: Job) => j.end - j.arrive
export const waitOf = (j: Job) => Math.min(j.start, j.end) - j.arrive
export const mean = (v: number[]) => v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN
/** quantile([..], 0.99); NaN when empty */
export const quantile = (v: number[], q: number) => { if (!v.length) return NaN; const s = Float64Array.from(v).sort(); return s[Math.min(s.length - 1, Math.floor(q * s.length))] }
type Counted = Exclude<keyof Totals, 'time'>
/** Events per second against time, averaged over the `over` seconds before each point: perSecond(sim.samples, 'useful'). */
export const perSecond = (samples: Sample[], what: Counted, over = 1, cls?: string): [number, number][] => {
  const n = (s: Sample) => cls ? s.classes[cls][what] : s[what], out: [number, number][] = []
  for (let i = 0, a = 0; i < samples.length; i++) { while (samples[i].t - samples[a].t > over + 1e-9) a++; if (i > a) out.push([samples[i].t, (n(samples[i]) - n(samples[a])) / (samples[i].t - samples[a].t)]) }
  return out
}
/** A level against time: levels(sim.samples, s => s.waiting). */
export const levels = (samples: Sample[], of: (s: Sample) => number): [number, number][] => samples.map(s => [s.t, of(s)])
/** Jobs waiting at each time, split by age. edges [60, 300] gives three counts: under 60 s, 60 to 300 s, over 300 s.
 *  Needs keep: Infinity, one class and one server. */
export const waitingByAge = (sim: Sim, times: number[], edges: number[]): number[][] => {
  const jobs = [...sim.finished.filter(j => j.state !== 'refused'), ...sim.servers.flatMap(s => s.slots.filter(j => j !== null)), ...sim.queue(0, Infinity)].sort((a, b) => a.id - b.id)
  let from = 0
  return times.map(t => {
    const out = Array<number>(edges.length + 1).fill(0)
    while (from < jobs.length && Math.min(jobs[from].start, jobs[from].end) <= t) from++
    for (let i = from; i < jobs.length && jobs[i].arrive <= t; i++) if (Math.min(jobs[i].start, jobs[i].end) > t) { const age = t - jobs[i].arrive, b = edges.findIndex(e => age < e); out[b < 0 ? edges.length : b]++ }
    return out
  })
}

/* ---- calculated long-run values (random arrivals, exponential sizes, no limits) ---- */
/** `c` workers on one queue, `rate` jobs per second of `S` seconds each. At or above full load the times are Infinity. */
export function many(c: number, rate: number, S: number) {
  const load = rate * S / c, a = rate * S
  let b = 1, none = 1 // Erlang B by recursion, which stays finite for any c
  for (let k = 1; k <= c; k++) b = a * b / (k + a * b)
  if (load >= 1) return { load, none: 0, mustWait: 1, waitIfAny: Infinity, wait: Infinity, time: Infinity, inside: Infinity, quantile: () => Infinity }
  const mustWait = b / (1 - load * (1 - b)), waitIfAny = S / (c * (1 - load)), wait = mustWait * waitIfAny
  { let term = 1, sum = 1; for (let k = 1; k <= c; k++) { term *= a / k; sum += k < c ? term : term / (1 - load) } none = 1 / sum }
  const m = 1 / S, w = 1 / waitIfAny
  const longer = (t: number) => Math.abs(w - m) < 1e-9 * m ? Math.exp(-m * t) * (1 + mustWait * m * t) : (1 - mustWait) * Math.exp(-m * t) + mustWait * (w * Math.exp(-m * t) - m * Math.exp(-w * t)) / (w - m)
  return {
    load, /** chance of an empty system */ none, /** chance that an arrival waits */ mustWait, /** average wait of those who do */ waitIfAny,
    wait, /** average time, waiting included */ time: wait + S, /** average number waiting or running */ inside: rate * (wait + S),
    /** time that a share q of jobs stays under */
    quantile: (q: number) => { let lo = 0, hi = S; while (longer(hi) > 1 - q) hi *= 2; for (let i = 0; i < 60; i++) { const x = (lo + hi) / 2; if (longer(x) > 1 - q) lo = x; else hi = x } return hi },
  }
}
/** Average time with one worker, for other job sizes and for groups. `spread` is the squared coefficient of variation:
 *  0 for equal jobs, 1 for exponential. */
export const one = (rate: number, S: number, spread = 1, group = 1) => { const load = rate * S; return load >= 1 ? Infinity : S + S * load / (1 - load) * (1 + spread) / 2 + S * (group - 1) / 2 / (1 - load) }
export const spreadOf = (d: Dist) => { const m = meanOf(d), sq = (x: Dist): number => typeof x === 'number' ? x * x : 'exp' in x ? 2 * x.exp ** 2 : x.mix.reduce((s, [p, y]) => s + p * sq(y), 0); return sq(d) / m ** 2 - 1 }
/** The load at which the average time reaches `target` seconds. */
export const loadWhen = (c: number, S: number, target: number) => { let lo = 0, hi = 1; for (let i = 0; i < 50; i++) { const x = (lo + hi) / 2; if (many(c, x * c / S, S).time > target) hi = x; else lo = x } return lo }
