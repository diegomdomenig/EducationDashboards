import { rng } from '@/ui'

/** One time unit is the mean episode length, 30 minutes. Every schedule has the same 64 places; the asynchronous one gives 13 of them to training only.
 *  A batch is 64 episodes and costs 12.8 place-units to train on, however the hardware is split. */
export const PLACES = 64, TRAINERS = 13, WRITERS = PLACES - TRAINERS, BATCH = 64, SHOWN = 16, LONG = 320
const COST = 12.8 / BATCH // place-units per episode trained on
export type Mode = 'sync' | 'async' | 'pause'
export type Bar = { lane: number; from: number; to: number; v: number; id: number }
export type Episode = { v: number; start: number; end: number; used?: number }
export type Run = { bars: Bar[]; waits: { lane: number; from: number; to: number }[]; train: { from: number; to: number }[]; episodes: Episode[]; waiting: number; age: number; old: number }

export function schedule(mode: Mode, spread: number, fraction: number): Run {
  const r = rng(11), dur = () => Math.exp(spread * r.normal() - spread * spread / 2)
  const bars: Bar[] = [], waits: Run['waits'] = [], train: Run['train'] = [], episodes: Episode[] = [], ages: number[] = []
  let lost = 0, total = 0, v = 0
  const begin = (start: number) => { episodes.push({ v, start, end: Infinity }); return episodes.length - 1 }
  const use = (id: number) => { episodes[id].used = v; ages.push(v - episodes[id].v) }
  if (mode !== 'async') {
    // One set of hardware, in turns. Synchronous is pausing only when everything has finished.
    const goal = mode === 'sync' ? PLACES : Math.max(1, Math.round(fraction * PLACES)), slots = Array.from({ length: PLACES }, () => ({ id: begin(0), left: dur() }))
    let t = 0
    while (t < LONG) {
      const stop = slots.map(s => s.left).sort((a, b) => a - b)[goal - 1], end = t + stop, done: number[] = []
      slots.forEach((s, lane) => {
        const run = Math.min(s.left, stop), over = s.left <= stop
        bars.push({ lane, from: t, to: t + run, v: episodes[s.id].v, id: s.id }); s.left -= run
        if (over) { episodes[s.id].end = t + run; done.push(lane); if (stop > run) { waits.push({ lane, from: t + run, to: end }); lost += stop - run } }
      })
      done.forEach(l => use(slots[l].id))
      const pause = done.length * COST / PLACES; train.push({ from: end, to: end + pause }); t = end + pause; v++
      done.forEach(l => { slots[l] = { id: begin(t), left: dur() } })
    }
    total = t * PLACES
  } else {
    const queue: number[] = [], slots = Array.from({ length: WRITERS }, () => { const d = dur(); return { id: begin(0), end: d } }), length = BATCH * COST / TRAINERS
    let ready = 0, busy = false
    const feed = (t: number) => { if (busy || queue.length < BATCH) return; queue.splice(0, BATCH).forEach(use); train.push({ from: t, to: t + length }); ready = t + length; busy = true }
    for (;;) {
      let lane = 0; for (let j = 1; j < WRITERS; j++) if (slots[j].end < slots[lane].end) lane = j
      const s = slots[lane], t = s.end
      if (busy && ready <= t) { v++; busy = false; feed(ready); continue }
      if (t > LONG) break
      episodes[s.id].end = t; bars.push({ lane, from: episodes[s.id].start, to: t, v: episodes[s.id].v, id: s.id }); queue.push(s.id)
      slots[lane] = { id: begin(t), end: t + dur() }; feed(t)
    }
    slots.forEach((s, lane) => bars.push({ lane, from: episodes[s.id].start, to: LONG, v: episodes[s.id].v, id: s.id }))
    lost = TRAINERS * (LONG - train.reduce((a, b) => a + Math.min(LONG, b.to) - b.from, 0)); total = LONG * PLACES
  }
  ages.sort((a, b) => a - b)
  const near = <T extends { from: number }>(a: T[]) => a.filter(b => b.from < SHOWN)
  return { bars: near(bars), waits: near(waits), train: near(train), episodes, waiting: lost / total, age: ages.reduce((a, b) => a + b, 0) / ages.length, old: ages[Math.floor(.95 * ages.length)] }
}
