import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { Figure, Plot, PlotTip, Segmented, Slider, Toggle } from '@/ui'
import { LOOKUPS, popularity } from './model'
import './caching.css'

const ROOM = 300, CAP = 200, BEFORE = 60, AFTER = 300, DT = .1
/** Events of similar popularity, as [lookups a second for each, how many]. */
const GROUPS = (() => { const p = popularity(.8), out: [number, number][] = []; for (let i = 0; i < p.length;) { const n = Math.min(p.length - i, Math.max(1, Math.floor(i / 12))); out.push([d3.sum(p.subarray(i, i + n)) / n * LOOKUPS, n]); i += n } return out })()
const hit = (T: number) => d3.sum(GROUPS, ([r, n]) => n * r * r * T / (1 + r * T)) / LOOKUPS
const expiryFor = (h: number) => { let a = .01, b = 1e7; for (let i = 0; i < 70; i++) { const m = Math.sqrt(a * b); if (hit(m) < h) a = m; else b = m } return a }

/** After the cache is emptied, a copy returns with an event's first completed lookup and expires at the usual rate. Failed lookups are not repeated. */
function refill(h: number, done: number, cap: boolean) {
  const T = expiryFor(h), miss = GROUPS.map(() => 1), pts: { t: number; asks: number; reach: number; ends: number }[] = []
  let over = 0
  for (let k = 0; k <= AFTER / DT; k++) {
    const asks = d3.sum(GROUPS, ([r, n], i) => n * r * miss[i]), reach = cap ? Math.min(asks, CAP) : asks, ends = reach > ROOM ? done : reach, ok = ends / asks
    if (reach > ROOM) over = (k + 1) * DT
    if (k % 5 === 0) pts.push({ t: k * DT, asks, reach, ends })
    GROUPS.forEach(([r], i) => { const a = r * ok + 1 / T, e = 1 / T / a; miss[i] = e + (miss[i] - e) * Math.exp(-a * DT) })
  }
  return { pts, over, forever: over >= AFTER }
}
const per = (v: number) => v < 100 ? v.toFixed(v < 20 ? 1 : 0).replace('.0', '') : Math.round(v).toLocaleString('en-US')

export function EmptyCache() {
  const [rate, setRate] = useState(99), [done, setDone] = useState(300), [cap, setCap] = useState(false), [hover, setHover] = useState<number | null>(null)
  const h = rate / 100, usual = LOOKUPS * (1 - h), { pts, over, forever } = useMemo(() => refill(h, done, cap), [h, done, cap])
  const all: [number, number][] = [[-BEFORE, usual], [0, usual], ...pts.map(p => [p.t, p.reach] as [number, number])], near = hover === null ? null : hover < 0 ? { t: hover, reach: usual, asks: usual, ends: usual } : pts[Math.min(pts.length - 1, Math.round(hover * 2))]
  const long = over > 150, refused = d3.sum(pts, p => p.asks - p.reach) * .5
  return <Figure title="What the database sees when the cache is emptied" illustrative="Calculated from a simple model"
    controls={<><Slider label="Hit rate before" value={rate} min={90} max={99.5} step={.5} format={v => `${v}%`} onChange={setRate} />
      <Segmented label="Lookups completed each second when overloaded" options={[300, 150, 20].map(value => ({ value, label: String(value) }))} value={done} onChange={setDone} />
      <Toggle label="Let at most 200 misses a second through" checked={cap} onChange={setCap} /></>}
    caption="A higher hit rate makes the line before the restart lower and the jump larger. Then let an overloaded database complete only 20 lookups a second, follow the thin line, and add the limit.">
    <div className="ca-nums three">
      <div><b>{per(usual)}<small> a second</small></b><span>reach the database before</span></div>
      <div><b>{cap ? `${+(CAP / usual).toPrecision(2)}` : Math.round(1 / (1 - h))}<small> times that</small></b><span>right after the restart{cap ? ', held by the limit' : ''}</span></div>
      <div><b>{!over ? 'Never' : forever ? 'No end' : over < 100 ? `${Math.round(over)}` : `${(over / 60).toFixed(1).replace('.0', '')}`}{over > 0 && !forever && <small>{over < 100 ? ' seconds' : ' minutes'}</small>}</b><span>{cap ? `overloaded; ${Math.round(refused / 1000)},000 lookups refused` : forever ? 'of the overload in five minutes' : 'overloaded'}</span></div>
    </div>
    <Plot x={[-BEFORE, AFTER]} y={[0, 1200]} yTicks={[0, 300, 600, 900, 1200]} xTicks={[-60, 0, 60, 120, 180, 240, 300]} xFormat={v => String(v / 60)} height={330} xLabel="Minutes since the cache was emptied" yLabel="Event lookups reaching the database, per second"
      label={`Lookups reaching the database. ${per(usual)} a second before, ${cap ? CAP : LOOKUPS} after the cache is emptied, against room for 300.`} onHover={p => setHover(p?.x ?? null)}
      overlay={a => near && <PlotTip x={a.x(near.t)} y={a.y(near.reach)} w={a.w}><b>{per(near.reach)}</b> a second reach it{near.ends < near.reach - 1 && <><br />{per(near.ends)} completed</>}{near.asks - near.reach > 1 && <><br />{per(near.asks - near.reach)} refused</>}</PlotTip>}>
      {a => { const line = d3.line<[number, number]>(d => a.x(d[0]), d => a.y(d[1])), fill = d3.area<{ t: number; reach: number }>(d => a.x(d.t), a.y(ROOM), d => a.y(Math.max(ROOM, d.reach)))
        const asked = d3.area<{ t: number; asks: number; reach: number }>(d => a.x(d.t), d => a.y(d.reach), d => a.y(d.asks))
        return <><path d={fill(pts)!} fill="color-mix(in oklab, var(--bad) 30%, var(--surface))" />{cap && <path d={asked(pts)!} fill="color-mix(in oklab, var(--ink-3) 24%, var(--surface))" />}
          <line className="ref" x2={a.w} y1={a.y(ROOM)} y2={a.y(ROOM)} /><path d={d3.line<{ t: number; ends: number }>(d => a.x(d.t), d => a.y(d.ends))(pts)!} fill="none" stroke="var(--ink-2)" strokeWidth={1.75} strokeLinejoin="round" />
          <text className="mark-label" x={long ? a.x(60) : a.w} y={a.y(ROOM) + (long ? 18 : -9)} textAnchor={long ? 'start' : 'end'}>room for 300</text>
          {over > 60 && <text className="mark-label" style={{ stroke: 'none' }} x={a.x(8)} y={a.y(ROOM) - 12}>{(pts.find(p => a.x(p.t) > a.x(8) + 175)?.reach ?? 0) > 420 ? 'more than it has room for' : 'too many'}</text>}
          <path d={line(all)!} fill="none" stroke="var(--s2)" strokeWidth={2.5} strokeLinejoin="round" />
          {cap && <text className="mark-label" x={a.x(26)} y={a.y(760)}>refused by the limit</text>}
          {near && <circle cx={a.x(near.t)} cy={a.y(near.reach)} r={4.5} fill="var(--s2)" stroke="var(--surface)" strokeWidth={2} />}</> }}
    </Plot>
    <div className="ca-key"><span><i className="line" style={{ background: 'var(--s2)' }} />reach the database</span><span><i className="line thin" style={{ background: 'var(--ink-2)' }} />completed, and stored in the cache</span></div>
  </Figure>
}
