import { useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import { Button, Figure, Plot, Segmented, Slider, Toggle, prefersReducedMotion, rng, useColors, useWidth } from '@/ui'
import './tail.css'

const PAGES = 100, MAX = 150, RATES = [{ value: 100, label: '1 in 100' }, { value: 1000, label: '1 in 1,000' }, { value: 10000, label: '1 in 10,000' }]
const pct = (v: number) => `${v < .0995 ? +(100 * v).toFixed(v < .001 ? 2 : 1) : Math.round(100 * v)}%`

export function SlowPages() {
  const [n, setN] = useState(100), [one, setOne] = useState(100), [shared, setShared] = useState(false), [seed, setSeed] = useState(337), [box, W] = useWidth()
  const canvas = useRef<HTMLCanvasElement>(null), shown = useRef(100), c = useColors()
  const p = 1 / one, chance = (k: number) => shared ? p : 1 - (1 - p) ** k, half = Math.log(.5) / Math.log(1 - p)
  // One fixed number per call, so changing the length or the share never reshuffles the calls already there.
  const draw = useMemo(() => { const r = rng(seed * 7919); return Array.from({ length: PAGES }, () => ({ all: r(), calls: Array.from({ length: MAX }, () => r()) })) }, [seed])
  const slowAt = useMemo(() => draw.map(q => shared ? (q.all < p ? d3.range(MAX) : []) : q.calls.flatMap((u, i) => u < p ? [i] : [])), [draw, p, shared])
  const lit = slowAt.filter(a => a[0] < n).length
  const phone = W < 520, cols = 2, row = phone ? 5 : W < 640 ? 7 : 8, gap = phone ? 14 : 36, H = PAGES / cols * row, col = (W - gap) / cols, lead = phone ? 8 : 14, unit = (col - lead) / MAX

  useEffect(() => {
    const el = canvas.current; if (!el) return
    const dpr = Math.max(1, devicePixelRatio), g = el.getContext('2d')!; el.width = W * dpr; el.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0)
    const strip = d3.interpolateRgb(c.surface, c['ink-3'])(.24), tint = d3.interpolateRgb(c.surface, c.s2)(.36), h = row - (phone ? 1.5 : 2.5), mark = phone ? 3 : 4
    const paint = (len: number) => {
      g.clearRect(0, 0, W, H)
      slowAt.forEach((slow, i) => {
        const x = Math.floor(i / (PAGES / cols)) * (col + gap), y = (i % (PAGES / cols)) * row + (row - h) / 2, on = slow[0] < len
        // A short stub keeps a page of one call visible.
        g.fillStyle = on ? tint : strip; g.fillRect(x, y, lead + len * unit, h)
        g.fillStyle = c.s2; for (const k of slow) if (k < len) g.fillRect(Math.min(x + lead + k * unit, x + lead + len * unit - mark), y, Math.max(mark, unit), h)
      })
    }
    if (prefersReducedMotion() || Math.abs(shown.current - n) < 1) { shown.current = n; paint(n); return }
    let raf = 0; const from = shown.current, t0 = performance.now()
    const tick = (t: number) => { const k = Math.min(1, Math.max(0, (t - t0) / 260)); shown.current = from + (n - from) * d3.easeCubicOut(k); paint(shown.current); if (k < 1) raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf)
  }, [n, slowAt, W, c])

  return <Figure title="Rare slow calls, common slow pages" illustrative="Simulated in your browser"
    controls={<><Slider label="Calls each page makes" value={n} min={1} max={MAX} onChange={setN} /><Segmented label="Calls that are slow" options={RATES} value={one} onChange={setOne} /><Toggle label="One shared cause" checked={shared} onChange={setShared} /><Button onClick={() => setSeed(seed + 1)}>Draw again</Button></>}
    caption="Start from 1 call and add more: each new call can spoil a page that was fine. Then switch on the shared cause, which gathers the same share of slow calls on very few pages.">
    <div className="lt-top">
      <div aria-live="polite"><div className="lt-big">{pct(chance(n))}</div><div className="lt-say">of pages are slow, when {+(100 * p).toFixed(2)}% of calls are</div><div className="lt-sub">Calculated. Drawn below: {lit} of 100.</div></div>
      <div className="lt-curve"><Plot x={[0, MAX]} y={[0, 1]} height={176} margin={{ left: 44, right: 14, top: 26, bottom: 44 }} xTicks={[0, 50, 100, 150]} yTicks={[0, .5, 1]} yFormat={v => `${v * 100}%`} yLabel="Slow pages" xLabel="Calls each page makes" label={`Share of slow pages against calls per page. ${pct(chance(n))} at ${n} calls.`}>
        {({ x, y, h }) => <>
          {!shared && half <= MAX && <><line className="ref" x1={x(half)} x2={x(half)} y1={y(.5)} y2={h} /><text className="mark-label" x={x(half) + 8} y={h - 9}>half at {Math.round(half)} calls</text></>}
          {shared && <><path d={d3.line<number>(k => x(k), k => y(1 - (1 - p) ** k))(d3.range(1, MAX + 1))!} fill="none" stroke="var(--line-2)" strokeWidth={2} strokeDasharray="5 5" />{one === 100 && <text className="mark-label" x={x(62)} y={y(.72)} textAnchor="end">without it</text>}</>}
          <path d={d3.line<number>(k => x(k), k => y(chance(k)))(d3.range(1, MAX + 1))!} fill="none" stroke="var(--ink-2)" strokeWidth={2} />
          <circle cx={x(n)} cy={y(chance(n))} r={7} fill="var(--lt-slow)" stroke="var(--surface)" strokeWidth={2.5} />
        </>}
      </Plot></div>
      <div className="lt-field"><div className="lt-key"><span><i className="bar" />fast page</span><span><i className="bar hit" />slow page</span><span><i className="call" />slow call</span></div>
    <div className="lt-pages" ref={box}><canvas ref={canvas} style={{ height: H }} role="img" aria-label={`100 pages of ${n} calls each. ${lit} contain a slow call.`} /></div></div>
    </div>
  </Figure>
}
