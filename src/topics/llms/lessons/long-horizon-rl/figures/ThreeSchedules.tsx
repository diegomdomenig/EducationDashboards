import { useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import { Figure, Player, Slider, useColors, useFrameLoop, useWidth } from '@/ui'
import { PLACES, schedule, SHOWN, WRITERS, type Mode } from './scheduler'
import './horizon.css'

const MODES: { id: Mode; name: string }[] = [{ id: 'sync', name: 'Wait for all' }, { id: 'async', name: 'Asynchronous' }, { id: 'pause', name: 'Pause and resume' }]
/** Share of the dark end of the ramp for data 0, 1, 2, 3 and 4 or more versions old. */
const DEPTH = [.06, .32, .55, .78, 1]
const clock = (units: number) => { const m = Math.round(units * 30); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min` }

export function ThreeSchedules() {
  const [mode, setMode] = useState<Mode>('sync'), [spread, setSpread] = useState(.8), [fraction, setFraction] = useState(.5)
  const [now, setNow] = useState(SHOWN), [playing, setPlaying] = useState(false), [box, W] = useWidth(), canvas = useRef<HTMLCanvasElement>(null), c = useColors()
  const [hit, setHit] = useState<{ x: number; y: number; id: number } | null>(null)
  const runs = useMemo(() => Object.fromEntries(MODES.map(m => [m.id, schedule(m.id, spread, fraction)])) as Record<Mode, ReturnType<typeof schedule>>, [spread, fraction])
  const run = runs[mode], lane = W < 560 ? 4 : 6, H = PLACES * lane, x = (t: number) => W * t / SHOWN
  const loop = useFrameLoop(dt => { const n = Math.min(SHOWN, now + dt * 2.2); setNow(n); if (n >= SHOWN) setPlaying(false) }, playing)
  useEffect(() => {
    const el = canvas.current!, dpr = devicePixelRatio || 1, g = el.getContext('2d')!
    el.width = W * dpr; el.height = H * dpr; g.scale(dpr, dpr); g.clearRect(0, 0, W, H)
    const ramp = d3.interpolateLab(c['seq-lo'], c['seq-hi']), wait = d3.interpolateLab(c.surface, c.s2)(.55)
    const rect = (a: number, b: number, y: number, h: number, fill: string, r = 0) => { const x0 = x(a), w = x(Math.min(b, now)) - x0; if (w <= 0) return; g.fillStyle = fill; g.beginPath(); g.roundRect(x0, y, Math.max(.6, w - .8), h, Math.min(r, w / 3)); g.fill() }
    run.waits.forEach(b => rect(b.from, b.to, b.lane * lane, lane - 1, wait))
    run.bars.forEach(b => { g.globalAlpha = hit && hit.id !== b.id ? .35 : 1; rect(b.from, b.to, b.lane * lane, lane - 1, ramp(DEPTH[Math.min(4, (run.episodes[b.id].used ?? run.episodes[b.id].v) - run.episodes[b.id].v)]), 2) }); g.globalAlpha = 1
    const own = mode === 'async', base = own ? WRITERS * lane + 3 : 0, grey = d3.interpolateLab(c.neutral, c['ink-3'])(.55)
    if (own) rect(0, SHOWN, base, H - base - 1, wait)
    run.train.forEach(b => {
      rect(b.from, b.to, base, H - base - 1, grey)
      if (own && b.to <= now) { g.fillStyle = c.ink; g.globalAlpha = .45; g.fillRect(Math.round(x(b.to)), 0, 1, base); g.globalAlpha = 1 }
    })
    if (now < SHOWN) { g.fillStyle = c.ink; g.fillRect(x(now) - 1, 0, 2, H) }
  }, [run, W, H, lane, now, c, mode, hit])
  const find = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, t = px / W * SHOWN, l = Math.floor(py / lane)
    const b = t <= now ? run.bars.find(b => b.lane === l && b.from <= t && t <= b.to) : undefined; setHit(b ? { x: px, y: py, id: b.id } : null)
  }
  const e = hit && run.episodes[hit.id], oldest = Math.max(3, ...MODES.map(m => runs[m.id].age))
  return <Figure title="Three ways to run the same cluster" illustrative="Simulated in your browser"
    caption="Each bar is an episode, colored by how many versions old it was when used. Switch rows: orange shrinks and old data appears, mostly in long bars. Then widen the spread."
    controls={<>
      <Player playing={playing} onPlaying={p => { if (p && now >= SHOWN) setNow(0); setPlaying(p) }} />
      <Slider label="A tenth of episodes take at least" min={.1} max={1.2} step={.05} value={spread} onChange={v => { setSpread(v); setHit(null) }} format={v => `${Math.exp(1.2816 * v).toFixed(1)}× the median`} />
      <Slider label="Pause and resume: share that must finish" min={.2} max={.95} step={.05} value={fraction} onChange={v => { setFraction(v); setHit(null) }} format={v => `${Math.round(v * 100)}%`} /></>}>
    <div ref={loop}>
      <div className="lh-modes" role="group" aria-label="Schedule"><div><span /><span>Hardware time spent waiting</span><span>Average age of the data, in versions</span></div>
        {MODES.map(m => <button type="button" key={m.id} aria-pressed={m.id === mode} onClick={() => { setMode(m.id); setHit(null) }}><b>{m.name}</b>
          <span className="lh-meter" data-what="waiting"><span><i style={{ ['--c' as string]: 'var(--s2)', width: `${100 * runs[m.id].waiting}%` }} /></span>{Math.round(100 * runs[m.id].waiting)}%</span>
          <span className="lh-meter" data-what="versions old"><span><i style={{ ['--c' as string]: 'var(--s1)', width: `${100 * runs[m.id].age / oldest}%` }} /></span>{runs[m.id].age.toFixed(1)}</span></button>)}
      </div>
      <ul className="legend lh-key"><li>Versions old when used<span className="steps">{DEPTH.map((d, i) => <b key={i} style={{ background: `color-mix(in lab, var(--seq-hi) ${100 * d}%, var(--seq-lo))`, color: i > 2 ? 'var(--surface)' : 'var(--ink)' }}>{i === 4 ? '4+' : i}</b>)}</span></li><li><i style={{ ['--c' as string]: 'color-mix(in lab, var(--s2) 55%, var(--surface))' }} />Waiting</li><li><i style={{ ['--c' as string]: 'color-mix(in lab, var(--ink-3) 55%, var(--neutral))' }} />Training</li></ul>
      <div ref={box} className="lh-gantt" style={{ height: H }} onPointerMove={find} onPointerDown={find} onPointerLeave={() => setHit(null)}>
        <canvas ref={canvas} className="lh-canvas" style={{ height: H }} role="img" aria-label={`Timeline of 64 places over eight hours, ${MODES.find(m => m.id === mode)!.name}. ${Math.round(100 * run.waiting)} percent of hardware time is spent waiting and training data is ${run.age.toFixed(1)} versions old on average.`} />
        {hit && e && <div className="tip" style={{ left: Math.max(0, Math.min(W - 250, hit.x - 125)), top: hit.y, transform: `translateY(${hit.y > H / 2 ? 'calc(-100% - 12px)' : '14px'})` }}><b>Started by version {e.v + 1}</b><span>{e.end < Infinity ? `Finished after ${clock(e.end - e.start)}` : 'Still running'}</span>{e.used !== undefined && <span>{e.used === e.v ? 'Trained on by the same version' : `Trained on when it was ${e.used - e.v} version${e.used - e.v > 1 ? 's' : ''} old`}</span>}</div>}
      </div>
      <div className="lh-axis">{[0, 2, 4, 6, 8].map(h => <span key={h} style={{ left: `${h / 8 * 100}%` }}>{h ? `${h} h` : 'Start'}</span>)}</div>
      <p className="lh-side" style={{ minHeight: W < 560 ? 80 : 40 }}>{mode === 'async' ? 'The bottom 13 of the 64 places only train. Thin lines mark each new version.' : mode === 'sync' ? 'All 64 places switch to training together (grey), once the last episode has ended.' : 'All 64 places switch to training together (grey). Unfinished episodes then continue where they stopped.'}{mode !== 'sync' && ` One in twenty episodes used is at least ${run.old} version${run.old === 1 ? '' : 's'} old.`}</p>
    </div>
  </Figure>
}
