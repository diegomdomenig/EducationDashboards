import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { Figure, Plot, rng, Slider, Toggle, useWidth } from '@/ui'
import './eval.css'

type P = { t: number; s: number }
/** Invented task families: hours for a skilled person, share of runs in which the model succeeds. */
const SHORT: P[] = ([[.03, 1], [.08, 1], [.2, 1], [.5, 1], [1, 1], [2, .9], [3.5, 1], [6, .7], [10, 1], [16, .45], [26, .95]] as const).map(([t, s]) => ({ t, s }))
const LONG = [{ t: 50, d: .25 }, { t: 80, d: 0 }, { t: 120, d: 0 }, { t: 200, d: -.2 }], XMAX = 10000, clamp = (v: number) => Math.max(0, Math.min(1, v))
/** Logistic regression of success on log hours, with a very weak pull of the slope towards zero. */
function fit(pts: P[]) {
  let a = 2, b = .5
  for (let k = 0; k < 40; k++) {
    let g0 = 0, g1 = -.02 * b, h0 = 1e-6, h1 = 0, h2 = .02
    for (const { t, s } of pts) { const x = -Math.log(t), p = 1 / (1 + Math.exp(-(a + b * x))), w = p * (1 - p); g0 += s - p; g1 += (s - p) * x; h0 += w; h1 += w * x; h2 += w * x * x }
    const D = h0 * h2 - h1 * h1, da = (h2 * g0 - h1 * g1) / D, db = (h0 * g1 - h1 * g0) / D, m = Math.max(1, Math.abs(da) / 1.5, Math.abs(db)); a += da / m; b += db / m
    if (Math.abs(da) + Math.abs(db) < 1e-5) break
  }
  return { a, b, p: (t: number) => 1 / (1 + Math.exp(-(a - b * Math.log(t)))), h: b > .01 ? Math.exp(Math.min(30, a / b)) : Infinity }
}
const hours = (h: number) => h >= XMAX ? '>10,000' : h >= 100 ? (Math.round(h / 10) * 10).toLocaleString('en-US') : h.toFixed(0)
const axis = (v: number) => v < .02 ? '1 min' : v < .9 ? '10 min' : `${v.toLocaleString('en-US')} h`

export function Crossing() {
  const [avg, setAvg] = useState(80), [drop, setDrop] = useState(false), [box, W] = useWidth(), small = W < 560
  const long = useMemo(() => LONG.map(l => ({ t: l.t, s: clamp(avg / 100 + l.d * Math.min(1, 4 * Math.min(avg / 100, 1 - avg / 100))) })), [avg])
  const pts = useMemo(() => [...SHORT, ...(drop ? [] : long)], [long, drop])
  const { main, boots, lo, hi } = useMemo(() => { const r = rng(8), boots = d3.range(500).map(() => fit(pts.map(() => pts[Math.floor(r() * pts.length)]))), hs = boots.map(b => b.h).sort(d3.ascending); return { main: fit(pts), boots, lo: hs[12], hi: hs[487] } }, [pts])
  const X = useMemo(() => d3.range(Math.log(1 / 60), Math.log(XMAX) + .01, .12).map(Math.exp), [])
  return <Figure title="Without failures at long tasks, nothing says where the curve falls" illustrative="Invented results, fitted in your browser"
    caption="Each thin curve refits the data after resampling the tasks. Lower the success on tasks over 40 hours: the failures pull in the upper end of the interval. Then leave those tasks out."
    controls={<><div className={drop ? 'ev-wrap ev-dim' : 'ev-wrap'}><Slider label="Success on tasks over 40 hours" value={avg} onChange={v => { setAvg(v); setDrop(false) }} min={0} max={95} step={5} format={v => `${v}%`} /></div><Toggle label="Leave out tasks over 40 hours" checked={drop} onChange={setDrop} /></>}>
    <div className="ev" ref={box}>
      <div className="ev-nums ev-pair"><div>50% horizon<strong>{hours(main.h)} h</strong></div><div>95% interval<strong>{hours(lo)} to {hours(hi)} h</strong></div></div>
      <Plot label={`Success against human time. The fit crosses 50% at ${hours(main.h)} hours, interval ${hours(lo)} to ${hours(hi)} hours`} x={[1 / 60, XMAX]} y={[0, 1]} xLog height={small ? 340 : 430} yTicks={[0, .5, 1]} yFormat={v => `${100 * v}%`} xTicks={small ? [1 / 60, 1, 100, XMAX] : [1 / 60, 1 / 6, 1, 10, 100, 1000, XMAX]} xFormat={axis} xLabel="Time a skilled person needs" yLabel="Success rate" margin={{ right: 30 }}>
        {({ x, y, w, h }) => { const line = (f: ReturnType<typeof fit>) => d3.line<number>(t => x(t), t => y(f.p(t)))(X)!, cap = (h: number) => x(Math.min(XMAX, Math.max(1 / 60, h)))
          const far = x(40), off = main.h >= XMAX, open = hi >= XMAX
          return <>
            <rect x={far} width={w - far} height={h} fill="var(--sunken)" opacity={.75} /><text className="ev-sub" x={far + 2} y={-10}>Tasks over 40 h</text>
            {boots.slice(0, 160).map((b, i) => <path key={i} d={line(b)} fill="none" stroke="var(--s1)" strokeWidth={1} opacity={.11} />)}
            <line className="ref" x2={w} y1={y(.5)} y2={y(.5)} />
            <path d={line(main)} fill="none" stroke="var(--s1)" strokeWidth={4} strokeLinecap="round" />
            <line x1={cap(lo)} x2={open ? w - 14 : cap(hi)} y1={y(.5)} y2={y(.5)} stroke="var(--surface)" strokeWidth={12} strokeLinecap="round" /><line x1={cap(lo)} x2={open ? w - 14 : cap(hi)} y1={y(.5)} y2={y(.5)} stroke="var(--ink)" strokeWidth={7} strokeLinecap="round" />
            {open && <path d={`M${w + 2},${y(.5) - 12}l18,12l-18,12Z`} fill="var(--ink)" />}
            {off && <text className="ev-sub" x={w} y={y(.5) + 30} textAnchor="end" style={{ fill: 'var(--ink)', fontWeight: 600 }}>50% crossing is off the chart</text>}
            {pts.map(p => <circle key={p.t} cx={x(p.t)} cy={y(p.s)} r={small ? 5 : 7} fill="var(--ink-3)" stroke="var(--surface)" strokeWidth={2} />)}
            {drop && long.map(p => <circle key={p.t} cx={x(p.t)} cy={y(p.s)} r={small ? 4.5 : 6} fill="var(--surface)" stroke="var(--ink-3)" strokeWidth={1.5} />)}
            {!off && <circle cx={cap(main.h)} cy={y(.5)} r={10} fill="var(--s1)" stroke="var(--surface)" strokeWidth={3} />}
          </> }}
      </Plot>
    </div>
  </Figure>
}
