# Queue simulator

A seeded simulation of work waiting for workers (`engine.ts`) and drawing parts (`views.tsx`). Import both; do not edit them. Working figures: `demo.tsx`, at http://localhost:5199/src/topics/system-design/shared/queue/demo.html. Check against the outlines: `node src/topics/system-design/shared/queue/engine.check.mjs`.

```tsx
// from lessons/<id>/figures/
import { Sim, run, many, quantile, timeOf, perSecond } from '../../../shared/queue/engine'
import { QueueScene, usePlayback, Readouts, TimeStrip } from '../../../shared/queue/views'
```

## Engine
All times are seconds. `new Sim(config)` starts at `config.start ?? 0`; `sim.step(dt)` and `sim.runTo(t)` advance it; `run(config, until)` computes ahead. The same seed gives the same arrival times and job sizes whatever the routing, limits or number of workers, so runs can be compared.

- **Config:** `workers`, `rate` or `users` (closed mode), `size`, `wait`, `limit`, `patience`, `attempts`, `pause`, `budget`, `maxAge`, `pools`, `classes`, `servers`, `route`, `countAge`, `speed`, `at`, `prefill`, `keep`, `every`, `seed`. Each is described in the types.
- **Values that change:** `rate`, `speed`, `wait` and `waitFails` take steps: `[[0, 12], [300, 62], [700, 12]]`.
- **During a run:** `sim.set({...})`, `sim.empty()`, `sim.at(time, s => ...)`.
- **Reading:** `sim.waiting`, `.running`, `.computing`, `.workers`, `.oldest`, `.fullSince`, `.totals`, `.of(cls)`, `.queue()`, `.servers`, `.samples` (one per `every`), `.finished` (jobs that ended in the last `keep` seconds, 60 by default), `.recent(seconds, cls?)`.
- **Results:** `quantile`, `mean`, `timeOf`, `waitOf`, `perSecond`, `levels`, `waitingByAge`.
- **Calculated:** `many(c, rate, S)` gives `.time`, `.wait`, `.mustWait`, `.quantile(q)`; `one(rate, S, spread, group)` for other job sizes and groups; `loadWhen(c, S, target)`; `spreadOf(dist)`.

## Views
| Part | Use |
|---|---|
| `usePlayback(make, deps, { speed, until, onStep })` | live run of one `Sim` or several. Put `play.ref` around the drawing. After changing the sim by hand call `play.touch()` |
| `useReplay({ from, until, speed })` | a time cursor over a run computed ahead |
| `QueueScene` | one line of jobs and its workers: 1 to 96 tiles, pools, jobs of different length, abandoned jobs |
| `ServerBars`, `queueScale` | servers as bars, queues growing out of them |
| `TimeStrip` | lines over time with shaded periods, levels, marks and a draggable cursor |
| `Mountain`, `AgeKey` | backlog as marks coloured by age |
| `LoadCurve` | calculated time against load |
| `Readouts`, `SceneKey`, `speedText`, `Split` | numbers, legend, time scale in words, two columns |

Changing `deps` rebuilds the run. To let the reader change a running simulation, leave that value out of `deps` and call `sim.set`.

## One sketch per lesson

**queueing** (complete in `demo.tsx`)
```tsx
const play = usePlayback(() => new Sim({ workers, rate: load * workers / .05, size: { exp: .05 }, prefill: 'steady' }), [workers], { speed: .1 })
// load slider: play.sim.set({ rate }); play.touch()
```

**load-balancing** (view in `demo.tsx`)
```ts
const lane = (route: Route) => run({ workers: 16, rate: 1150, size: { exp: .05 }, route, countAge: 1, servers: Array.from({ length: 6 }, (_, i) => i === 2 ? { speed: .5 } : {}) }, 20)
// a server that fails in 1 ms: serviceTime: (job, server, usual) => server === 2 ? .001 : usual
```

**queues** (view in `demo.tsx`)
```ts
const sim = run({ workers: 10, rate: [[0, 12], [300, 62], [700, 12]], size: .5, every: 10, keep: Infinity }, 3600)
const counts = waitingByAge(sim, sim.samples.map(s => s.t), [120, 300, 600]) // for <Mountain>
// age of the oldest: levels(sim.samples, s => s.oldest). Promise broken: sim.finished.filter(j => waitOf(j) > 300)
```

**timeouts** (view in `demo.tsx`)
```ts
new Sim({ workers: 16, start: -5, classes: { listing: { rate: 205, size: { exp: .05 } }, purchase: { rate: .89, wait: [[-5, .1], [0, 10]] } } })
// time limit: purchase.waitLimit: 1. Refuses in 5 ms: wait: .005, waitFails: true. Never answers: wait: Infinity
// own pool: pools: [{ workers: 14, for: ['listing'] }, { workers: 2, for: ['purchase'] }], purchase.limit: { waiting: 0 }
```

**retry-storms**
```ts
const sim = run({ workers: 10, rate: [[0, 140], [60, 300], [90, 140]], size: { exp: .05 }, patience: 1, attempts: 3, keep: 0 }, 150)
// rescues: sim.set({ workers: 20 }), sim.set({ attempts: 1 }), sim.set({ rate: 60 }),
//   sim.empty().set({ rate: 60 }).at(170, s => s.set({ rate: 140 }))
// then sim.runTo(...). Path: x = perSecond(sim.samples, 'asked', 5), y = perSecond(sim.samples, 'useful', 5)
```

**overload** (view in `demo.tsx`)
```ts
new Sim({ workers: 10, rate: 400, size: { exp: .05 }, patience: 1, limit: { waiting: 100 } }).runTo(10)
// drop old work: maxAge: .8
```

**verifying-designs**
```ts
const both: Config = { workers: 16, size: { exp: .05 }, speed: [[0, 1], [15, 1 / 4], [35, 1]], keep: Infinity }
const waiting = run({ ...both, users: 12 }, 90), fixed = run({ ...both, rate: 240 }, 90)
// time by the second a request was sent: group sim.finished by Math.floor(j.arrive)
```

**design-llm-assistant** (view in `demo.tsx`; `size` is in tokens, `speed` in tokens per second)
```ts
new Sim({ workers: 4, speed: 20000, limit: { jobs: 20 }, classes: { short: { rate: 2.2 * (1 - p), size: 10000 }, long: { rate: 2.2 * p, size: 200000 } } })
// by tokens: limit: { work: 600000 }. One place kept: pools: [{ workers: 3, for: ['short', 'long'] }, { workers: 1, for: ['short'] }],
//   short.priority: 1, and long.limit: { work: 600000 } in place of the shared limit, or long jobs still shut short ones out
```

## Good to know
- `limit` at the top level counts everything together; inside a class it counts that class only and adds to the shared one.
- A caller who gives up is unknown to the server: the job stays in line, costs its full time, and counts as `late`. A retry has the size of the first attempt.
- Dropping at exactly the caller's patience (`maxAge: 1` with `patience: 1`) saves almost nobody, because the work still has to be done after the wait. Use less, such as 0.8.
- `finished` holds refused and dropped jobs too; filter on `state`. Use `keep: 0` for long runs with much traffic, and `keep: Infinity` for replay.
- `many(...)` close to full load describes the very long run. A simulation of a few minutes will differ. Show both.
- `sim.fullSince` is set by any moment without a free worker. Wait a second or two before marking it.

## Limits
- A running job is never interrupted, and speed is read when it starts.
- Order is by priority, then arrival. There is no newest-first.
- Classes, the number of servers and the number of `users` are fixed when the simulation is made.
- `limit` counts over all servers, not per server. Routing sees counts, not speed or health.
- `prefill` works for one server, one class, random arrivals and exponential sizes. Otherwise use `start: -60` as a run-in.
- `QueueScene` draws one server, and no more than fits of a long line; it says how many are not drawn.
- `waitingByAge` is for one class and one server.
