// node src/topics/system-design/shared/queue/engine.check.mjs
// Checks the engine against the calculated and expected values in the outlines of the eight lessons that use it.
// "Off" rows are outline numbers the engine does not reproduce. They are reported, never tuned away.
import { Sim, run, many, one, spreadOf, loadWhen, mean, quantile, timeOf, waitOf, waitingByAge, perSecond } from './engine.ts'
const t0 = performance.now(); let failed = 0, n = 0
const f = v => typeof v !== 'number' ? String(v) : Number.isInteger(v) ? String(v) : Math.abs(v) >= 100 ? v.toFixed(0) : v.toPrecision(3)
const row = (ok, name, got, want) => { n++; if (!ok) failed++; console.log(`${ok ? ' ok ' : 'OFF '} ${name.padEnd(66)} ${f(got).padStart(8)}   ${want}`) }
const near = (name, got, want, tol, abs = 0) => row(Math.abs(got - want) <= Math.max(Math.abs(want) * tol, abs), name, got, `${f(want)} ±${abs ? f(abs) : `${+(tol * 100).toPrecision(3)}%`}`)
const within = (name, got, lo, hi) => row(got >= lo && got <= hi, name, got, `${f(lo)} to ${f(hi)}`)
const yes = (name, ok, note = '') => row(!!ok, name, note || !!ok, 'expected')
const head = s => console.log(`\n${s}`)
const seeds = k => Array.from({ length: k }, (_, i) => i + 1)
const avgTime = (a, b) => (b.time - a.time) / (b.done - a.done) * 1000
const at = (sim, t) => sim.samples.find(s => s.t >= t - 1e-6)

head('queueing: calculated table (ms)')
const table = { 1: [100, 167, 250, 500, 1000, 5000], 4: [54, 68, 87, 149, 273, 1272], 16: [50, 51, 55, 69, 99, 348], 96: [50, 50, 50, 51, 55, 96] }, loads = [.5, .7, .8, .9, .95, .99]
for (const [c, vals] of Object.entries(table)) yes(`${c} workers, all six loads`, vals.every((v, i) => Math.abs(many(+c, loads[i] * c / .05, .05).time * 1000 - v) < 1), loads.map(l => Math.round(many(+c, l * c / .05, .05).time * 1000)).join(' ')) // 4 and 16 workers at 90% are 148.5 and 68.5
near('99th percentile, 1 worker at 90% (s)', many(1, 18, .05).quantile(.99), 2.3, .01)
near('chance that all 16 are busy at 90%', many(16, 288, .05).mustWait, .59, .01)
for (const [c, l] of [[1, .33], [4, .75], [16, .92], [96, .98]]) near(`load at which ${c} workers reach 75 ms`, loadWhen(c, .05, .075), l, 0, .006)
head('queueing: simulated against calculated')
for (const [c, l, T, tol] of [[1, .7, 20000, .05], [1, .9, 40000, .08], [4, .9, 12000, .06], [16, .9, 4000, .05], [16, .95, 5000, .08], [96, .95, 800, .05], [96, .99, 1000, .3]]) {
  const s = run({ workers: c, rate: l * c / .05, size: { exp: .05 }, prefill: 'steady', every: T, keep: 0, seed: 3 }, T).totals
  near(`${c} workers at ${l * 100}%, average (ms)`, s.time / s.done * 1000, many(c, l * c / .05, .05).time * 1000, tol)
}
{ // the steady start must look like the long run, at once
  const w = seeds(3000).map(seed => new Sim({ workers: 1, rate: 18, size: { exp: .05 }, prefill: 'steady', seed }))
  near('steady start: average number inside, 1 worker at 90%', mean(w.map(s => s.waiting + s.running)), 9, .08)
  near('steady start: average age of the oldest waiting job (s)', mean(w.map(s => s.oldest)), .405, .08) // 8.1 waiting jobs, one arriving every 50 ms looking back
  const m = seeds(600).map(seed => new Sim({ workers: 16, rate: 288, size: { exp: .05 }, prefill: 'steady', seed }).runTo(1))
  near('steady start: first second, 16 workers at 90%, average (ms)', mean(m.map(s => s.totals.time / s.totals.done * 1000)), 69, .08)
}
const strip = [['even, equal jobs', { spacing: 'even', size: .05 }, 50], ['random, equal jobs', { size: .05 }, 108], ['random, random jobs', { size: { exp: .05 } }, 167], ['the same in groups of five', { size: { exp: .05 }, group: 5 }, 500]]
for (const [name, o, want] of strip) { const s = run({ rate: 14, ...o, keep: 0, every: 1e5 }, 30000).totals; near(`70% busy, ${name} (ms)`, s.time / s.done * 1000, want, .06) }
near('calculated: equal jobs, groups of five (ms)', [one(14, .05, 0), one(14, .05, 1, 5)].reduce((a, b) => a + b) * 1000, 608, .01)
{ const mix = { mix: [[.9, .01], [.1, .41]] }, s = run({ rate: 18, size: mix, keep: 0, every: 1e5 }, 120000).totals
  near('10 / 410 ms mix at 90%: calculated (s)', one(18, .05, spreadOf(mix)), 1.6, .02); near('10 / 410 ms mix at 90%: simulated (s)', s.time / s.done, one(18, .05, spreadOf(mix)), .1) }

head('load-balancing: six servers of 16, 1,150/s, server 3 at half speed; runs of 50 s after 10 s, six per row, 14 at 2 s')
const six = (o, speed = .5) => ({ workers: 16, rate: 1150, size: { exp: .05 }, servers: Array.from({ length: 6 }, (_, i) => i === 2 ? { speed } : {}), every: 1, ...o })
const lane = (o, runs) => { const r = seeds(runs).map(seed => { const s = run(six({ ...o, seed, keep: Infinity }), 80), j = s.finished.filter(x => x.arrive >= 10 && x.arrive < 60); return { avg: mean(j.map(timeOf)) * 1000, p99: quantile(j.map(timeOf), .99), share: j.filter(x => x.server === 2).length / j.length } }); return { avg: mean(r.map(x => x.avg)), p99: mean(r.map(x => x.p99)), share: mean(r.map(x => x.share)) } }
for (const [route, age, avg, p99, tol] of [['fewest', 0, 55, .27, .08], ['two', 0, 55, .28, .08], ['fewest', .5, 410, 2.7, .2], ['two', .5, 90, .6, .2], ['fewest', 1, 670, 5, .2], ['two', 1, 140, 1.2, .2], ['fewest', 2, 990, 6.6, .2], ['two', 2, 230, 2.3, .2]]) {
  const x = lane({ route, countAge: age }, age === 2 ? 14 : 6); near(`${route}, counts ${age} s old: average (ms)`, x.avg, avg, tol); near(`${route}, counts ${age} s old: 99th percentile (s)`, x.p99, p99, tol); if (!age) within(`${route}, share sent to server 3`, x.share, .085, .105)
}
{ const s = run(six({ route: 'turns' }), 60); near('turns: requests waiting at the slow server after 60 s', s.servers[2].waiting, 1900, .1)
  const a = run(six({ route: 'turns' }), 5), b = run(six({ route: 'fewest' }), 5), k = x => x.finished.concat(x.servers.flatMap(y => y.slots.filter(Boolean))).filter(j => j.arrive < 4.5 && j.server !== 2).length && [...x.finished].sort((p, q) => p.id - q.id).slice(0, 50).map(j => `${j.id}:${j.arrive}:${j.size}`)
  const m = new Map(k(b).map(v => [v.split(':')[0], v])); yes('all rules receive the same arrival times and sizes', k(a).every(v => !m.has(v.split(':')[0]) || m.get(v.split(':')[0]) === v)) }
for (const [route, want] of [['turns', .167], ['fewest', .79], ['two', .33]]) { const s = run(six({ route, serviceTime: (j, i, usual) => i === 2 ? .001 : usual, keep: Infinity }, 1), 30); near(`server failing in 1 ms, ${route}: its share`, s.finished.filter(j => j.server === 2).length / s.finished.length, want, .03) }
{ const s = run(six({ route: 'fewest', serviceTime: (j, i, usual) => i === 2 ? .5 : usual, keep: Infinity }, 1), 30); near('server failing in 500 ms, fewest: its share', s.finished.filter(j => j.server === 2).length / s.finished.length, .02, 0, .006) }
for (const [route, l, want] of [['random', .9, 500], ['two', .9, 131], ['two', .99, 272]]) { const s = run({ servers: Array.from({ length: 200 }, () => ({})), rate: l * 4000, size: { exp: .05 }, route, every: 25, keep: 0 }, l > .95 ? 150 : 75); near(`200 one-worker servers at ${l * 100}%, ${route} (ms)`, avgTime(at(s, l > .95 ? 75 : 25), s.samples.at(-1)), want, .08) }

head('queues: fixed 500 ms jobs, 12/s plus 50/s for 400 s from minute 5')
const sale = workers => run({ workers, rate: [[0, 12], [300, 62], [700, 12]], size: .5, every: 5, keep: Infinity }, 3600)
for (const [w, back, high, drain] of [[6, 20000, null, null], [10, 16800, 14, 35], [15, 12800, 7.1, 11.9], [20, 8800, 3.7, 5.2]]) {
  const s = sale(w), c = at(s, 700); near(`${w} workers: backlog at the end of the burst`, c.waiting, back, .04)
  if (high) { near(`${w} workers: highest age (min)`, Math.max(...s.samples.map(x => x.oldest)) / 60, high, .06); near(`${w} workers: drained after the burst (min)`, (s.samples.find(x => x.t > 700 && x.waiting < w).t - 700) / 60, drain, .12) }
  if (w === 10) { near('10 workers: oldest at the cursor (min)', c.oldest / 60, 4.5, .06); near('10 workers: minute of the highest age', s.samples.reduce((a, b) => b.oldest > a.oldest ? b : a).t / 60, 26, .06); const [bands] = waitingByAge(s, [700], [60, 120, 180, 240]); near('10 workers: backlog by age adds up', bands.reduce((a, b) => a + b), c.waiting, 0) }
}
near('31 workers: backlog at the end of the burst (outline: 0)', at(sale(31), 700).waiting, 0, 0, 400)
{ const s = seeds(8).map(seed => run({ workers: 5, rate: 12, size: .5, every: 10, seed }, 3600)); near('5 workers, 12/s: waiting after the hour', mean(s.map(x => x.waiting)), 7200, .04); near('5 workers, 12/s: age of the oldest (min)', mean(s.map(x => x.oldest)) / 60, 10, .04) }

head('timeouts: one server of 16, provider slows at time 0')
const buy = (o, extra) => ({ workers: 16, start: -5, classes: { ordinary: { rate: 205, size: { exp: .05 } }, purchase: { rate: .89, wait: [[-5, .1], [0, 10]], ...o } }, every: .5, keep: Infinity, ...extra })
const listing = (s, a, b) => mean(s.finished.filter(j => j.cls === 'ordinary' && j.arrive >= a && j.arrive < b).map(timeOf))
{ const many40 = seeds(40), slow = many40.map(seed => { const s = run(buy({}, { seed }), 60), full = s.fullSince ?? 60, age = s.oldest; s.runTo(90); return { full, age, sent: [10, 30, 60].map(t => listing(s, t - 1, t + 1)) } })
  near('one server: no worker free again from (s, middle of 40 runs)', quantile(slow.map(x => x.full), .5), 6.4, 0, 2.5)
  near('one server: age of the oldest request at 60 s (s)', mean(slow.map(x => x.age)), 9, .2)
  // The outline's 0.5, 4 and 9 s are steady flows over all 56 servers, so check them on one pool of 896.
  const site = run({ workers: 896, start: -5, classes: { ordinary: { rate: 11500, size: { exp: .05 } }, purchase: { rate: 50, wait: [[-5, .1], [0, 10]] } }, every: 1, keep: Infinity }, 76)
  for (const [t, want] of [[10, .5], [30, 4], [60, 9]]) near(`whole site: requests answered at ${t} s had waited (s)`, at(site, t).oldest, want, .08, .25)
  console.log(`      requests sent at 10, 30, 60 s wait longer. Whole site: ${[10, 30, 60].map(t => f(listing(site, t - 1, t + 1))).join(', ')} s. One server, mean of 40 runs: ${[0, 1, 2].map(i => f(mean(slow.map(x => x.sent[i])))).join(', ')} s`)
  const held = o => mean(many40.slice(0, 20).map(seed => { const s = run(buy(o, { seed }), 60), x = s.samples.filter(y => y.t > 5); return mean(x.map(y => y.running - y.computing)) }))
  near('1 s limit: workers held on average', held({ waitLimit: 1 }), .89, .1)
  const ok = run(buy({ wait: [[-5, .1], [0, .005]], waitFails: [[-5, false], [0, true]] }), 60); within('refuses in 5 ms: listing page average (ms)', listing(ok, 0, 60) * 1000, 48, 56); yes('refuses in 5 ms: every purchase after time 0 fails', ok.finished.filter(j => j.cls === 'purchase' && j.arrive > 0).every(j => j.state === 'failed'))
  const pool = run(buy({ limit: { waiting: 0 } }, { workers: undefined, pools: [{ workers: 14, for: ['ordinary'] }, { workers: 2, for: ['purchase'] }] }), 60); yes('pool of 2: never more than 2 held', pool.samples.every(x => x.running - x.computing <= 2)); within('pool of 2: listing page average (ms)', listing(pool, 0, 60) * 1000, 48, 62)
  const never = run(buy({ wait: [[-5, .1], [0, Infinity]] }), 60); yes('never answers: nothing completes at 60 s', never.samples.at(-1).done === at(never, 55).done) }

head('retry-storms: 10 workers, 50 ms, 140/s, spike to 300/s from 60 to 90 s, callers leave after 1 s')
const storm = (o = {}, base = 140, until = 150, len = 30) => run({ workers: 10, size: { exp: .05 }, rate: [[0, base], [60, 300], [60 + len, base]], patience: 1, attempts: 3, keep: 0, ...o }, until)
/** seconds from `from` until 10 s in a row have useful answers for 95% of callers and a short queue, or null */
const back = (s, from, limit = 3600) => { let good = 0; while (s.t < limit) { const a = s.sample(); s.step(1); const b = s.sample(); good = b.waiting < 200 && b.useful - a.useful >= .8 * (b.asked - a.asked) ? good + 1 : 0; if (good === 10) return s.t - 9 - from } return null }
{ near('average time before the spike (ms)', many(10, 140, .05).time * 1000, 54, .02)
  const s = storm(), c = s.sample(), b = s.samples.find(x => x.t === 140); near('60 s after the spike: waiting', c.waiting, 32600, .05); near('60 s after the spike: attempts per second', (c.sent - b.sent) / 10, 420, .05); yes('60 s after the spike: useful answers', c.useful === b.useful); near('60 s after the spike: work done per second', (c.done - b.done) / 10, 200, .05)
  yes('do nothing: not recovering 10 minutes later', back(storm(), 150, 750) === null)
  yes('2x workers: not recovering', back(storm().set({ workers: 20 }), 150, 750) === null)
  near('3x workers (s)', back(storm().set({ workers: 30 }), 150), 180, .15)
  near('one attempt only (s)', back(storm().set({ attempts: 1 }), 150), 540, .12)
  within('load to 60/s (min)', (back(storm().set({ rate: 60 }), 150) ?? NaN) / 60, 24, 32)
  yes('load to 100/s: not recovering', back(storm().set({ rate: 100 }), 150, 1050) === null)
  const e = seeds(6).map(seed => back(storm({ seed }).empty().set({ rate: 60 }).at(170, x => x.set({ rate: 140 })), 150, 600)); yes('empty, then 60/s for 20 s: recovers in all of 6 runs', e.every(x => x !== null), `${e.filter(x => x !== null).length} of 6`); within('empty, then 60/s for 20 s: seconds', mean(e.filter(x => x !== null)), 0, 25)
  yes('empty only: fails', back(storm().empty(), 150, 750) === null)
  near('one attempt from the start: recovery after the spike (s)', mean(seeds(5).map(seed => back(storm({ attempts: 1, seed }, 140, 90), 90))), 46, .15)
  near('base 60/s, three attempts: recovers after (min)', back(storm({}, 60, 90), 90) / 60, 16, .2)
  yes('base 70/s: not recovering within 40 min', back(storm({}, 70, 90), 90, 2400) === null)
  const len = l => seeds(10).filter(seed => back(storm({ seed }, 140, 60 + l, l), 60 + l, 400) === null).length
  const [one1, two, three] = [1, 2, 3].map(len); yes('spike of 1 s: recovers', one1 <= 1, `${one1}/10 stay down`); yes('spike of 2 s: either way', two > 0 && two < 10, `${two}/10 stay down`); yes('spike of 3 s: stays down', three >= 9, `${three}/10 stay down`)
  const budget = run({ workers: 10, size: { exp: .05 }, rate: [[0, 140], [60, 300], [90, 140]], patience: 1, attempts: 3, budget: { earn: .1, max: 10 }, keep: 0 }, 300); within('with a 10% budget: attempts per caller', budget.totals.sent / budget.totals.asked, 1, 1.1) }

head('overload: 10 workers, 400/s, callers leave after 1 s, no retries')
const crowd = (o, rate = 400) => { const s = run({ workers: 10, size: { exp: .05 }, rate, patience: 1, ...o, keep: Infinity }, 40), a = at(s, 10), b = s.samples.at(-1); return { useful: (b.useful - a.useful) / 30, refused: (b.refused - a.refused) / 30, late: (b.late - a.late) / 30, wait: quantile(s.finished.filter(j => j.end > 10 && j.state === 'done').map(waitOf), .99), s } }
{ const none = crowd({}); within('no limit: useful per second after 10 s', none.useful, 0, 2); const q = new Sim({ workers: 10, size: { exp: .05 }, rate: 400, patience: 1 }).runTo(10); near('no limit at 10 s: waiting', q.waiting, 2000, .1); near('no limit at 10 s: share of the line whose caller has left', q.queue(0, 1e6).filter(j => j.left < Infinity).length / q.waiting, .8, .06)
  const h = crowd({ limit: { waiting: 100 } }); near('limit 100: useful per second', h.useful, 200, .04); near('limit 100: refused per second', h.refused, 200, .06); near('limit 100: 99th percentile wait (s, outline: about 0.5)', h.wait, .5, .25)
  within('limit 1,000: useful per second', crowd({ limit: { waiting: 1000 } }).useful, 0, 2); within('limit 100 at 100/s: refused', crowd({ limit: { waiting: 100 } }, 100).refused, 0, 0)
  within('limit 0 at 140/s: refused per second', crowd({ limit: { waiting: 0 } }, 140).refused, 5, 30); within('no limit, drop after 1 s: useful per second', crowd({ maxAge: 1 }).useful, 0, 200); within('no limit, drop after 0.8 s: useful per second', crowd({ maxAge: .8 }).useful, 185, 205) }

head('verifying-designs: 16 workers, jobs four times as long from 15 to 35 s, 90 s')
const two = o => seeds(8).map(seed => run({ workers: 16, size: { exp: .05 }, speed: [[0, 1], [15, .25], [35, 1]], keep: Infinity, seed, ...o }, 90))
for (const [name, o, sent, med, p99, share, longest] of [['A, 12 users', { users: 12 }, 18000, .037, .4, 0, 0], ['B, 240/s', { rate: 240 }, 21600, 3, 13, .6, 3200]]) {
  const r = two(o), t = r.map(s => s.finished.map(timeOf)); near(`${name}: sent`, mean(r.map(s => s.totals.sent)), sent, .03); near(`${name}: median (s)`, mean(t.map(x => quantile(x, .5))), med, .2); near(`${name}: 99th percentile (s)`, mean(t.map(x => quantile(x, .99))), p99, .12)
  near(`${name}: share over 1 s`, mean(t.map(x => x.filter(v => v > 1).length / x.length)), share, 0, .05); near(`${name}: longest queue`, mean(r.map(s => Math.max(...s.samples.map(x => x.waiting)))), longest, .08) }
near('A: requests per second while slow', mean(two({ users: 12 }).map(s => (at(s, 34).sent - at(s, 16).sent) / 18)), 60, .06)
{ const c = mean(two({ rate: 240 }).map(s => s.samples.find(x => x.t > 35 && x.waiting < 5).t - 35)); near('B: queue cleared after (s)', c, 40, .15) }

head('design-llm-assistant: 4 places of 20,000 tokens/s, 2.2 requests/s, sizes 10,000 and 200,000')
const llm = (p, o = {}, long = {}, short = {}) => { const r = seeds(6).map(seed => run({ workers: 4, speed: 20000, classes: { short: { rate: 2.2 * (1 - p), size: 10000, ...short }, long: { rate: 2.2 * p, size: 200000, ...long } }, every: 10, keep: Infinity, seed, ...o }, 3000)); const jobs = r.flatMap(s => s.finished), cls = c => jobs.filter(j => j.cls === c), ref = c => cls(c).filter(j => j.state === 'refused').length / cls(c).length
  return { load: mean(r.map(s => s.finished.reduce((a, j) => a + j.size, 0) / 3000)) / 80000, req: mean(r.map(s => s.totals.asked / 3000)), wait: quantile(cls('short').filter(j => j.state === 'done').map(waitOf), .95), shortRef: ref('short'), longRef: ref('long') } }
{ const count = { limit: { jobs: 20 } }, tokens = { limit: { work: 600000 } }, kept = { pools: [{ workers: 3, for: ['short', 'long'] }, { workers: 1, for: ['short'] }] }
  const show = (name, p, x) => console.log(`      ${name.padEnd(34)} ${p * 100}% long: short waits p95 ${f(x.wait)} s, refused short ${(100 * x.shortRef).toFixed(1)}%, long ${(100 * x.longRef).toFixed(1)}%`)
  const a = llm(.1, count), b = llm(.2, count); near('10% long: load', a.load, .8, .06); near('20% long: load', b.load, 1.32, .06); near('requests per second at 20% long', b.req, 2.2, .03)
  yes('by count: short questions wait longer and are refused more', b.wait > a.wait && b.shortRef > a.shortRef, `${f(a.wait)} to ${f(b.wait)} s`)
  show('by count (20)', .1, a); show('by count (20)', .2, b)
  for (const p of [.1, .2]) show('by tokens (600,000)', p, llm(p, tokens))
  for (const p of [.1, .2]) show('kept place, one limit for all', p, llm(p, { ...tokens, ...kept }, {}, { priority: 1 }))
  let k; for (const p of [.1, .2]) show('kept place, limit on long only', p, k = llm(p, kept, { limit: { work: 600000 } }, { priority: 1 }))
  yes('kept place, limit on long only: at 20% long are refused, short pass', k.shortRef === 0 && k.longRef > .1) }

console.log(`\n${n - failed} of ${n} as expected, ${failed} off, ${((performance.now() - t0) / 1000).toFixed(1)} s`)
process.exitCode = failed ? 1 : 0
