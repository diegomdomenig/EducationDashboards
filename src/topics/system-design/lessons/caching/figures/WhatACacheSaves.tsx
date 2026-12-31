import { useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import { Button, Figure, Player, Segmented, Slider, Toggle, useColors, useFrameLoop, useWidth } from '@/ui'
import { CacheSim, EVENTS, LOOKUPS, longRun, popularity, type Settings } from './model'
import './caching.css'

const START: Settings = { expiry: 60, room: EVENTS, k: .8, clear: false }
const time = (s: number) => s < 59.5 ? `${Math.round(s)} s` : s < 3570 ? `${+(s / 60).toFixed(s < 570 ? 1 : 0)} min` : '1 hour'
const nice = (s: number) => s < 60 ? Math.round(s) : s < 600 ? Math.round(s / 15) * 15 : s < 3400 ? Math.round(s / 60) * 60 : 3600
const pct = (v: number) => v === 0 ? '0%' : v < .001 ? 'under 0.1%' : v > .995 && v < 1 ? `${(v * 100).toFixed(1)}%` : `${Math.round(v * 100)}%`

/** Rectangles in order of popularity, area equal to the share of lookups. */
function layout(p: Float64Array, w: number, h: number) {
  const root = d3.hierarchy<{ v?: number; c?: { v: number }[] }>({ c: Array.from(p, v => ({ v })) }, d => d.c).sum(d => d.v ?? 0)
  return d3.treemap<{ v?: number; c?: { v: number }[] }>().size([w, h]).tile(d3.treemapSquarify.ratio(1.25))(root).leaves()
}

export function WhatACacheSaves() {
  const [set, setSet] = useState(START), [playing, setPlaying] = useState(false), [round, setRound] = useState(0), [now, setNow] = useState<{ hit: number; wrong: number } | null>(null), [refilling, setRefilling] = useState(false)
  const [box, W] = useWidth(780), H = W < 560 ? 400 : 430, c = useColors(), canvas = useRef<HTMLCanvasElement>(null), tick = useRef(0), shown = useRef(new Uint8Array(EVENTS))
  const p = useMemo(() => popularity(set.k), [set.k]), long = useMemo(() => longRun(set, p), [set, p]), sim = useMemo(() => new CacheSim(set, long), [set, long, round])
  const cells = useMemo(() => layout(p, W, H), [p, W, H]), usual = Math.max(1, Math.min(120, set.expiry / 12)), speed = refilling ? Math.min(2, usual) : usual

  /** Only rectangles that changed are painted again, so that play stays light. */
  const draw = (all = true) => {
    const el = canvas.current; if (!el) return
    const dpr = Math.min(2, devicePixelRatio || 1), g = el.getContext('2d')!
    if (el.width !== Math.round(W * dpr) || el.height !== H * dpr) { el.width = Math.round(W * dpr); el.height = H * dpr }
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    if (all) { g.fillStyle = c.surface; g.fillRect(0, 0, W, H); shown.current.fill(9) }
    const fill = [c.sunken, c.s1, c.bad, c['ink-2']]
    cells.forEach((q, i) => {
      const k = playing && sim.t - sim.flash[i] < .12 * speed ? 3 : sim.state(i)
      if (i >= 14 && shown.current[i] === k) return
      const w = q.x1 - q.x0, h = q.y1 - q.y0, gap = Math.min(1.5, Math.min(w, h) * .16)
      shown.current[i] = k; g.fillStyle = c.surface; g.fillRect(q.x0, q.y0, w - gap, h - gap); g.fillStyle = fill[k]; g.fillRect(q.x0, q.y0, w - gap, h - gap)
    })
    g.textBaseline = 'top'
    for (let i = 0; i < 14; i++) {
      const q = cells[i], w = q.x1 - q.x0, h = q.y1 - q.y0, s = sim.state(i); if (w < 40 || h < 28) continue
      g.fillStyle = s ? c.surface : c['ink-2']
      const big = w > 72 && h > 76, x = q.x0 + (big ? 9 : 6), y = q.y0 + (big ? 9 : 6)
      g.font = `650 ${big ? 24 : 15}px "Instrument Sans Variable", sans-serif`; g.fillText(s ? String(sim.held[i]) : '–', x, y)
      g.font = `550 ${big ? 13 : 12}px "Instrument Sans Variable", sans-serif`
      if (big) g.fillText(s === 2 ? `really ${sim.seats[i]}` : s ? 'seats left' : 'not stored', x, y + 28)
      if (!i && h > 96) w > 104 ? g.fillText('Friday’s show', x, q.y1 - 24) : (g.fillText('Friday’s', x, q.y1 - 38), g.fillText('show', x, q.y1 - 22))
    }
  }
  const latest = useRef(draw); latest.current = draw
  useEffect(() => draw()); useEffect(() => { document.fonts.ready.then(() => latest.current()) }, [])
  useEffect(() => { setNow(null); setRefilling(false) }, [sim])
  const loop = useFrameLoop<HTMLDivElement>(dt => {
    sim.step(dt * speed); draw(false); tick.current += dt
    if (tick.current < .2) return
    // An emptied cache refills in seconds, so it is shown slowly until most of the hits are back.
    const v = sim.now(p); tick.current = 0; setNow(v); if (refilling && 1 - v.hit < Math.max(.2, 1.3 * (1 - long.hit))) setRefilling(false)
  }, playing)
  const change = (x: Partial<Settings>) => setSet(s => ({ ...s, ...x }))
  const reads = Math.round(long.reads), view = now ? { hit: now.hit, wrong: now.wrong, reads: Math.round(LOOKUPS * (1 - now.hit)) } : { hit: long.hit, wrong: long.wrong, reads }
  const when = (v: string) => <em>{now ? `now (long run ${v})` : 'in the long run'}</em>, top = sim.state(0)

  return <Figure title="What a cache saves, and what it gets wrong" illustrative="Simulated in your browser"
    controls={<><div className="ca-wide"><Slider label="Expiry of each copy" value={Math.log(set.expiry)} min={0} max={Math.log(3600)} step={.01} format={v => time(nice(Math.exp(v)))} onChange={v => change({ expiry: nice(Math.exp(v)) })} /></div>
      <Slider label="Room for events" value={Math.log10(set.room)} min={2} max={4} step={.02} format={v => (+(10 ** v).toPrecision(2)).toLocaleString('en-US')} onChange={v => change({ room: +(10 ** v).toPrecision(2) })} />
      <Segmented label="Popularity" options={[{ value: 0, label: 'Equal' }, { value: .8, label: 'Uneven' }, { value: 1, label: 'Very uneven' }]} value={set.k} onChange={k => change({ k })} />
      <Toggle label="Delete the copy on each sale" checked={set.clear} onChange={clear => change({ clear })} /></>}
    caption="Raise the expiry slowly. The empty gaps fill in, and red spreads from the top left. Then delete copies on each sale, or make room for only 1,000 events. Press play and empty the cache to watch it refill.">
    <div ref={loop}>
      <div className="ca-nums">
        <div><b>{pct(view.hit)}</b><span><i style={{ background: 'var(--s1)' }} /><i style={{ background: 'var(--bad)' }} />answered from the cache{when(pct(long.hit))}</span></div>
        <div><b>{pct(view.wrong)}</b><span><i style={{ background: 'var(--bad)' }} />wrong answers, all events{when(pct(long.wrong))}</span></div>
        <div><b>{pct(long.wrongTop)}</b><span>wrong answers, Friday’s show<em>in the long run</em></span></div>
        <div><b>{view.reads.toLocaleString('en-US')}<small> a second</small></b><span><i className="none" />go to the database{when(reads.toLocaleString('en-US'))}</span></div>
      </div>
      <p className="ca-how">Each rectangle is one event. Area = its share of lookups. Most popular at the top left. The number is what the copy says.{W < 560 && <> <b>Friday’s show, top left: {top ? `the copy says ${sim.held[0]}, ${top === 2 ? 'really' : 'which is right'}${top === 2 ? ` ${sim.seats[0]}` : ''}.` : 'not stored.'}</b></>}</p>
      <div ref={box}><canvas ref={canvas} className="ca-field" style={{ height: H }} role="img" aria-label={`10,000 events as rectangles sized by their share of lookups. In the long run ${pct(long.hit)} of lookups are answered from the cache, ${pct(long.wrong)} with a wrong number, and ${reads} a second reach the database.`} /></div>
      <div className="ca-under"><Player playing={playing} onPlaying={setPlaying} onReset={() => { setPlaying(false); setSet(START); setRound(r => r + 1) }} />
        <Button onClick={() => { sim.empty(); draw(); setNow(sim.now(p)); setRefilling(true); setPlaying(true) }}>Empty the cache</Button>
        <span>{now ? <><i />being fetched from the database. </> : 'The picture shows one moment. '}{refilling && usual > 2 ? 'Refilling, at twice real speed.' : speed > 1.05 ? `Plays ${Math.round(speed)} times faster than real.` : 'Plays at real speed.'}</span></div>
    </div>
  </Figure>
}
