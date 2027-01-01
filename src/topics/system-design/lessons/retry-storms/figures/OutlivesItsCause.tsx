import { useEffect, useMemo, useState } from 'react'
import * as d3 from 'd3'
import { Button, Figure, Plot, prefersReducedMotion, Slider, useFrameLoop, useWidth } from '@/ui'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { levels, perSecond, type Sample, type Sim } from '../../../shared/queue/engine'
import { Readouts, TimeStrip } from '../../../shared/queue/views'
import { FROM, HOLD, search, WORK, WORKERS, type Setting } from './callers'
import './retry.css'

type Rescue = 'nothing' | 'double' | 'triple' | 'one' | 'less' | 'empty'
const RESCUES: { id: Rescue; name: string }[] = [{ id: 'nothing', name: 'Do nothing' }, { id: 'double', name: 'Twice the workers' }, { id: 'triple', name: 'Three times the workers' }, { id: 'one', name: 'One attempt only' }, { id: 'less', name: 'Admit only 60 a second' }, { id: 'empty', name: 'Empty the line, admit 60 for 20 s' }]
const START: Setting = { load: 140, attempts: 3, length: 30 }, LOW = 60
const span = (s: number) => s < 90 ? `${Math.round(s)} s` : `${Math.floor(Math.round(s) / 60)} min ${Math.round(s) % 60} s`

/** seconds from `from` until ten seconds in a row in which nearly everyone was answered; samples are one second apart */
function healed(s: Sample[], from: number) {
  for (let i = from + 1, good = 0; i < s.length; i++) { good = s[i].waiting < 200 && s[i].useful - s[i - 1].useful >= .8 * (s[i].asked - s[i - 1].asked) ? good + 1 : 0; if (good === 10) return i - 9 - from }
  return null
}
type Run = { sim: Sim; start: number; restored: boolean; verdict: string | null }
function begin(set: Setting, rescue: Rescue): Run {
  const start = FROM + set.length + HOLD, sim = search(set).runTo(start), low = Math.min(LOW, set.load)
  if (rescue === 'double') sim.set({ workers: 2 * WORKERS })
  if (rescue === 'triple') sim.set({ workers: 3 * WORKERS })
  if (rescue === 'one') sim.set({ attempts: 1 })
  if (rescue === 'less') sim.set({ rate: low })
  if (rescue === 'empty') sim.empty().set({ rate: low }).at(start + 20, s => s.set({ rate: set.load }))
  return { sim, start, restored: rescue !== 'less', verdict: null }
}
/** Has the run reached its end? If so, note the outcome. */
function judge(run: Run, set: Setting, rescue: Rescue) {
  const { sim, start } = run, s = sim.samples, gone = sim.t - start, back = healed(s, start), now = s[s.length - 1]
  if (back !== null && !run.restored) { sim.set({ rate: set.load }); run.restored = true }
  const least = rescue === 'empty' ? 60 : 0
  if (back !== null && gone > Math.max(back + 40, least) && now.waiting < 200) {
    const own = healed(s, FROM + set.length)!
    run.verdict = own < HOLD - 9 ? `no rescue needed: healed after ${span(own)}` : `answers return after ${span(back)}`
  } else if (gone >= 300 && now.waiting > 200 && now.waiting >= s[s.length - 61].waiting) run.verdict = `stays down, line at ${(Math.round(now.waiting / 1000) * 1000).toLocaleString('en-US')}`
  else if (gone >= 3600) run.verdict = 'still down after an hour'
  return run.verdict !== null
}

type Point = readonly [x: number, y: number]
const near = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 12
const path = d3.line<Point>().curve(d3.curveCatmullRom)

function Landscape({ run, set, frame }: { run: Run; set: Setting; frame: number }) {
  const { sim, start } = run, [ref, width] = useWidth(), small = width < 460
  const room = sim.workers / WORK, edge = room / (sim.config.attempts ?? 1), top = 226, right = 330
  // Each point averages eight seconds, so that the random arrivals do not show as jitter.
  // Right after a recovery the last repeats of earlier callers are answered as well. They are not counted here.
  const trail = useMemo(() => { const ask = perSecond(sim.samples, 'asked', 8), use = perSecond(sim.samples, 'useful', 8); return ask.map(([t, x], i) => [t, x, Math.min(x, use[i][1])] as const).filter(p => p[0] >= FROM) }, [sim, frame])
  const landed = trail.findIndex(p => p[2] < 1), last = trail[trail.length - 1], now: Point = [last[1], last[2]], home: Point = [set.load, set.load], back = near(now, home)
  return <div ref={ref}><Plot x={[0, right]} y={[-34, top]} height={small ? 300 : 400} xLabel="People let in, per second" yLabel="Useful answers per second" xTicks={small ? [0, 100, 200, 300] : [0, 50, 100, 150, 200, 250, 300]} yTicks={[0, 50, 100, 150, 200]} margin={{ right: 8, left: 44 }}
    label={`${Math.round(now[0])} people a second are let in and ${Math.round(now[1])} get a useful answer. With ${sim.config.attempts} attempts each and room for ${room} requests a second, a collapsed state exists above ${Math.round(edge)} people a second.`}>
    {({ x, y, w }) => {
      const px = (p: readonly [number, number, number]): Point => [x(Math.min(right, p[1])), y(Math.min(top, p[2]))], end = Math.min(room, 202), every = (p: unknown, i: number, all: unknown[]) => i % 2 === 0 || i === all.length - 1
      const stop = landed < 0 ? trail.length : landed + 1, before = trail.filter(p => p[0] <= start), fall: Point[] = [[x(set.load), y(set.load)], ...before.slice(0, stop).filter(every).map(px)], floor = before.slice(stop - 1).map(px), after = trail.filter(p => p[0] >= start).filter(every).map(px)
      const tip = fall[fall.length - 1], nowAt: Point = [x(Math.min(right, now[0])), y(Math.min(top, now[1]))], low = set.load < 90, along = !low && set.load < 125 ? 165 : 105, floorLabel = `${small ? '' : 'floor '}starts at ${Math.round(edge)}`, floorX = edge < 90 ? x(edge) : x(edge) - 50
      return <>
        <rect x={0} width={x(Math.min(edge, right))} y={0} height={y(-34)} fill="var(--good)" opacity={.07} />
        {room < right && <rect x={x(room)} width={w - x(room)} y={0} height={y(-34)} fill="var(--bad)" opacity={.07} />}
        <text className="rs-zone" x={8} y={18}>{small && edge < 90 ? 'heals' : edge < 90 ? 'heals itself' : 'heals by itself'}</text>
        {edge < Math.min(room, right) - 60 && <text className="rs-zone" x={x(edge) + 8} y={18}>{small ? 'can get stuck' : 'works, but can get stuck'}</text>}
        {room < right && <text className="rs-zone" x={x(room) + 8} y={18}>overloaded</text>}
        <line x1={x(0)} y1={y(0)} x2={x(end)} y2={y(end)} stroke="var(--s1)" strokeWidth={13} strokeLinecap="round" opacity={.38} />
        {edge < right && <><line x1={x(edge)} y1={y(0)} x2={w} y2={y(0)} stroke="var(--bad)" strokeWidth={13} opacity={.42} /><line x1={x(edge)} x2={x(edge)} y1={y(0) - 13} y2={y(0) + 13} stroke="var(--bad)" strokeWidth={3} /><text className="mark-label" x={floorX} y={y(0) + 27}>{floorLabel}</text>
          {floorX + (small ? 80 : 108) < w - 118 && <text className="mark-label" x={w - 4} y={y(0) + 27} textAnchor="end">nobody answered</text>}</>}
        <path d={path(fall) ?? ''} fill="none" stroke="var(--ink-2)" strokeWidth={3.5} strokeLinecap="round" />
        {landed >= 0 && <path d={`M${tip[0] - 7} ${tip[1] - 13}L${tip[0]} ${tip[1] - 1}L${tip[0] + 7} ${tip[1] - 13}`} fill="none" stroke="var(--ink-2)" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />}
        {floor.length > 1 && <path d={path(floor) ?? ''} fill="none" stroke="var(--ink-2)" strokeWidth={1.75} />}
        {landed >= 0 && <text className="mark-label" x={tip[0] - 16} y={y(24)} textAnchor="end">{small ? 'the spike' : 'the 30-second spike'}</text>}
        <text className="mark-label" x={x(along) - 14} y={y(along) - 6} textAnchor="end">{small ? 'answered' : 'everyone answered'}</text>
        {after.length > 1 && <path d={path(after) ?? ''} fill="none" stroke="var(--accent)" strokeWidth={3} strokeLinejoin="round" />}
        <circle cx={x(home[0])} cy={y(home[1])} r={back ? 14 : 8} fill="var(--surface)" stroke="var(--s1)" strokeWidth={3} />
        {!back && <text className="mark-label" x={x(home[0]) + (low ? 15 : -15)} y={y(home[1]) + (low ? 18 : -10)} textAnchor={low ? 'start' : 'end'}>before the spike</text>}
        <circle cx={nowAt[0]} cy={nowAt[1]} r={9} fill={now[1] > .5 * now[0] ? 'var(--s1)' : 'var(--bad)'} stroke="var(--surface)" strokeWidth={2.5} />
        <text className="mark-label rs-now" x={nowAt[0] + (back ? (low ? 20 : -20) : 0)} y={nowAt[1] + (back ? (low ? 20 : -12) : -18)} textAnchor={back ? (low ? 'start' : 'end') : 'middle'}>{back ? (small ? 'back again' : 'back where it began') : 'now'}</text>
      </> }}
  </Plot></div>
}

export function OutlivesItsCause() {
  const [set, setSet] = useState(START), [rescue, setRescue] = useState<Rescue>('nothing'), [round, setRound] = useState(0), [playing, setPlaying] = useState(false), [frame, setFrame] = useState(0), [results, setResults] = useState<Partial<Record<Rescue, string>>>({})
  const run = useMemo(() => begin(set, rescue), [set, rescue, round]), { sim, start } = run
  const advance = (dt: number) => { sim.runTo(sim.t + dt * (12 + (sim.t - start) / 3)); return judge(run, set, rescue) }
  const finish = () => { setPlaying(false); setResults(r => ({ ...r, [rescue]: run.verdict! })); setFrame(f => f + 1) }
  useEffect(() => { if (playing && prefersReducedMotion()) { while (!advance(.25)); finish() } }, [playing, run])
  const ref = useFrameLoop(dt => { if (run.verdict) return; if (advance(dt)) finish(); else setFrame(f => f + 1) }, playing && !prefersReducedMotion())
  const change = (load: number) => { setPlaying(false); setRescue('nothing'); setResults({}); setSet({ ...set, load }) }
  const choose = (r: Rescue) => { setRescue(r); setRound(n => n + 1); setPlaying(true) }
  const T = sim.t, view = useMemo(() => { const last = (what: 'sent' | 'asked') => perSecond(sim.samples.slice(-12), what, 5).pop()![1], back = healed(sim.samples, start); return { line: levels(sim.samples, s => s.waiting), each: last('sent') / Math.max(1, last('asked')), back: back === null ? null : start + back } }, [sim, frame])
  const end = Math.max(240, T), step = [60, 120, 300, 600, 900].find(s => end / s <= 7) ?? 900, most = d3.max(view.line, p => p[1])!, high = [40000, 60000, 80000, 120000, 200000, 400000, 1e6].find(v => v >= most * 1.05) ?? most * 1.1
  return <Figure title="A thirty-second spike, and what brings the service back" illustrative="Simulated in your browser"
    caption="The run stands one minute after the spike. Choose a rescue. Watch the dot and the start of the red floor, and below them whether the line shrinks. Then lower the ordinary load to 60 and do nothing.">
    <div ref={ref} className="rs-main">
      <div>
        <Landscape run={run} set={set} frame={frame} />
        <div className="rs-set"><Slider label="Ordinary load" value={set.load} min={40} max={180} step={10} format={v => `${v} people a second`} onChange={change} /></div>
      </div>
      <div className="rs-side">
        <p className="rs-h">One minute after the spike</p>
        <div className="rs-rescues" role="group" aria-label="Rescue">{RESCUES.map(r => <button type="button" key={r.id} aria-pressed={r.id === rescue} onClick={() => choose(r.id)}><b>{r.name}</b><span>{r.id === rescue && playing ? `${span(T - start)} later` : results[r.id] ?? (r.id === rescue ? 'not played yet' : '')}</span></button>)}</div>
        <div className="rs-play"><Button disabled={run.verdict !== null} onClick={() => setPlaying(!playing)}>{playing ? <Pause size={15} /> : <Play size={15} />}{playing ? 'Pause' : 'Play'}</Button><Button onClick={() => { setPlaying(false); setRescue('nothing'); setResults({}); setSet(START); setRound(n => n + 1) }}><RotateCcw size={15} />Reset</Button></div>
      </div>
      <TimeStrip x={[0, end]} y={[0, high]} height={220} label={`The line of waiting requests over ${span(end)}. It now holds ${sim.waiting}.`} yLabel="Requests in the line" xLabel="Minutes" xFormat={v => String(Math.round(v / 60))} xTicks={d3.range(0, end + 1, step)} yTicks={[0, high / 2, high]} bands={[{ from: FROM, to: FROM + set.length, label: end < 400 ? 'spike' : '' }]}
        tracks={[{ name: 'line', data: view.line, area: true, color: 'var(--s2)', width: 2.5 }]}>
        {a => <>{T > start && <line x1={a.x(start)} x2={a.x(start)} y2={a.h} stroke="var(--accent)" strokeDasharray="3 4" strokeWidth={1.5} />}
          {view.back !== null && view.back > start + 1 && <g><circle cx={a.x(view.back)} cy={a.h} r={6} fill="var(--s1)" stroke="var(--surface)" strokeWidth={2} />{a.x(view.back) < a.w * .7 ? <text className="mark-label" x={a.x(view.back) + 10} y={a.h - 14}>answers return</text> : <><line x1={a.x(view.back)} x2={a.x(view.back)} y1={a.h * .5} y2={a.h - 6} stroke="var(--s1)" strokeWidth={1.5} /><text className="mark-label" x={Math.min(a.w, a.x(view.back) + 8)} y={a.h * .5 - 8} textAnchor="end">answers return</text></>}</g>}</>}
      </TimeStrip>
      <div className="rs-read"><Readouts items={[{ label: 'requests in the line; 200 are one second of work'.replace('200', String(sim.workers / WORK)), value: sim.waiting.toLocaleString('en-US'), big: true }, { label: 'attempts per person', value: view.each.toFixed(1) }]} /></div>
    </div>
  </Figure>
}
