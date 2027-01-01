import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { Figure, rng, Slider, useWidth } from '@/ui'
import './reliability.css'

const NORTH = .15, OK = .001
const at = (h: number, m = 0) => h * 60 + m
const EVENTS = [
  { id: 'A', from: at(10), to: at(10, 40), what: '5% fail' },
  { id: 'B', from: at(13, 50), to: at(14, 25), what: 'Northlight' },
  { id: 'C', from: at(17), to: at(17, 3), what: '3 minutes' },
  { id: 'D', from: at(19, 30), to: at(20, 30), what: 'busy hour' },
]
/** One day by the minute. Known faults fail their exact share, carried over from minute to minute; stray errors are random. */
const DAY = (() => {
  const r = rng(77), out: { n: number; k: number; nn: number; kn: number; cpu: number }[] = []
  let owe = 0, oweN = 0
  for (let t = 0; t < 1440; t++) {
    const f = 1 + .8 * Math.cos(2 * Math.PI * (t / 60 - 20.33) / 24), n = 139 * f
    const [a, b, c, d] = EVENTS.map(e => t >= e.from && t < e.to), rate = a ? .05 : c ? .2 : 0
    oweN += n * NORTH * (b ? .1 : rate); owe += n * (1 - NORTH) * rate
    let kn = Math.floor(oweN + 1e-9), ko = Math.floor(owe + 1e-9); oweN -= kn; owe -= ko
    if (r() < n * .00016) { if (r() < NORTH) kn++; else ko++ }
    out.push({ n, k: kn + ko, nn: n * NORTH, kn, cpu: (d ? .85 : .239 * f) + .02 * (r() - .5) })
  }
  return out
})()
const burn = (k: 'k' | 'kn', n: 'n' | 'nn') => DAY.map((_, t) => { const w = DAY.slice(Math.max(0, t - 59), t + 1); return d3.sum(w, d => d[k]) / d3.sum(w, d => d[n]) / OK })
const TOTAL = burn('k', 'n'), ALONE = burn('kn', 'nn')
const RATE = DAY.map((_, t) => { const w = DAY.slice(Math.max(0, t - 4), t + 1); return 100 * d3.sum(w, d => d.k) / d3.sum(w, d => d.n) })
const runs = (on: boolean[]) => { const out: [number, number][] = []; on.forEach((v, t) => { if (v && !on[t - 1]) out.push([t, t + 1]); else if (v) out[out.length - 1][1] = t + 1 }); return out }
const clock = (t: number) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t) % 60).padStart(2, '0')}`

export function FourAlarms() {
  const [level, setLevel] = useState(14.4), [ref, W] = useWidth()
  const rows = useMemo(() => [
    { name: 'Processors above 80%', on: runs(DAY.map(d => d.cpu > .8)) },
    { name: 'Any failed purchase', on: runs(DAY.map(d => d.k > 0)) },
    { name: `Burn rate of all purchases above ${level}`, on: runs(TOTAL.map(v => v >= level)) },
    { name: `Burn rate of Northlight alone above ${level}`, on: runs(ALONE.map(v => v >= level)) },
  ], [level])
  const wide = W > 620, L = 30, w = W - L - 4, x = (t: number) => L + t / 1440 * w, H = 96, y = (v: number) => 34 + H - v / 14 * H, row = wide ? 58 : 78, line = wide ? 0 : 19, y0 = 34 + H + 40, h = y0 + rows.length * row
  const verdict = (on: [number, number][]) => {
    if (on.length > 9) return `rings ${on.length} times`
    if (!on.length) return 'silent'
    const got: string[] = [], said: string[] = [], faults = EVENTS.slice(0, 3)
    let idle = 0
    for (const [a, b] of on) { const e = faults.find(e => a >= e.from && a < e.to), next = faults.find(e => a < e.from && b > e.from); if (e) got.push(`${e.id} ${clock(a + 1)}`); else if (next) said.push(`rings from ${clock(a + 1)}, before ${next.id}`); else idle++ }
    if (!got.length && !said.length) return 'rings, no buyer harmed'
    return [got.length && `finds ${got.join(', ')}`, ...said, idle && `${idle} false`].filter(Boolean).join('; ')
  }
  const band = (id: string) => id === 'D' ? 'var(--sunken)' : 'color-mix(in oklab, var(--bad) 13%, var(--surface))'
  return <Figure title="Four alarms watch one bad day" illustrative="Simulated in your browser"
    controls={<Slider label="Burn rate that rings, over one hour" value={level} min={3} max={30} step={.1} format={v => v.toFixed(1)} onChange={setLevel} />}
    caption="A is a serious fault. B is Northlight’s. C lasts three minutes, and in the busy hour D everybody is served. Lower the level until the third alarm finds B: it now also rings for C, which ends before anybody could act.">
    <div ref={ref}><svg className="rt-svg" width={W} height={h} role="img" aria-label={rows.map(r => `${r.name}: ${verdict(r.on)}`).join('. ')}>
      {EVENTS.map(e => { const a = x(e.from), b = Math.max(a + 3, x(e.to)); return <g key={e.id}><rect x={a} width={b - a} y={26} height={y(0) - 26} fill={band(e.id)} />{rows.map((_, i) => <rect key={i} x={a} width={b - a} y={y0 + i * row + line + 21} height={22} fill={band(e.id)} />)}<text className="mark-label" x={(a + b) / 2} y={18} textAnchor="middle">{e.id}{wide && <tspan style={{ fontWeight: 400 }}> {e.what}</tspan>}</text></g> })}
      {[0, 5, 10].map(v => <g key={v}><line className="grid" x1={L} x2={L + w} y1={y(v)} y2={y(v)} /><text className="tick" x={L - 6} y={y(v) + 4} textAnchor="end">{v}%</text></g>)}
      <path d={d3.area<number>((_, t) => x(t), y(0), v => y(v))(RATE)!} fill="var(--bad)" opacity={.18} /><path d={d3.line<number>((_, t) => x(t), v => y(v))(RATE)!} fill="none" stroke="var(--bad)" strokeWidth={1.75} strokeLinejoin="round" />
      <text className="axis-label" x={L + 4} y={y(10) + 17}>{wide ? 'Purchases that fail, five-minute average' : 'Purchases that fail'}</text>
      {(wide ? [0, 6, 12, 18, 24] : [0, 12, 24]).map(v => <text key={v} className="tick" x={x(v * 60)} y={y(0) + 19} textAnchor={v === 24 ? 'end' : v ? 'middle' : 'start'}>{clock(v * 60 % 1440 || (v ? 1440 : 0))}</text>)}
      {rows.map((r, i) => { const top = y0 + i * row; return <g key={i}>
        <text className="mark-label" x={L} y={top + 13} style={{ fontWeight: 500 }}>{wide ? r.name : ['Processors', 'Any failure', 'All purchases', 'Northlight alone'][i]}</text><text className="mark-label" x={wide ? L + w : L} y={top + 13 + line} textAnchor={wide ? 'end' : 'start'}>{verdict(r.on)}</text>
        <line x1={L} x2={L + w} y1={top + line + 32} y2={top + line + 32} stroke="var(--line-2)" />
        {r.on.map(([a, b]) => <rect key={a} x={x(a)} width={Math.max(1.5, x(b) - x(a))} y={top + line + 23} height={18} rx={b - a > 9 ? 3 : 0} fill="var(--s1)" />)}
      </g> })}
    </svg></div>
  </Figure>
}
