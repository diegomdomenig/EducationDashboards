import { useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import { Figure, Slider, useWidth } from '@/ui'
import './tail.css'

/** Inverse of the normal distribution, by bisection. */
const quantile = (p: number) => { let a = -5, b = 5; for (let i = 0; i < 40; i++) { const m = (a + b) / 2, t = 1 / (1 + .2316419 * Math.abs(m)), d = .3989423 * Math.exp(-m * m / 2), q = d * t * (.31938153 + t * (-.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); (m > 0 ? 1 - q : q) < p ? a = m : b = m } return (a + b) / 2 }
const summarize = (slow: number, at: number) => {
  const fast = Array.from({ length: 1000 - slow }, (_, i) => 90 + 16 * quantile((i + .5) / (1000 - slow))), late = Array.from({ length: slow }, (_, i) => at * (1 + (slow > 1 ? .016 * i / (slow - 1) - .008 : 0)))
  const all = [...fast, ...late]
  return { fast, late, mean: d3.mean(all)!, median: all[499], p99: all[989] }
}
const ms = (v: number) => v >= 1000 ? `${(v / 1000).toFixed(v < 9950 ? 1 : 0)} s` : `${Math.round(v)} ms`
const START = summarize(12, 1500), TICKS = [50, 100, 200, 500, 1000, 2000, 5000]

export function ThousandRequests() {
  const [at, setAt] = useState(1500), [slow, setSlow] = useState(12), [box, W] = useWidth(), svg = useRef<SVGSVGElement>(null), grab = useRef(false)
  const s = useMemo(() => summarize(slow, at), [slow, at]), small = W < 560
  const L = 4, R = W - (small ? 14 : 20), x = d3.scaleLog([35, 6600], [L, R]), base = 276, lane = 54
  // A narrow drawing stacks the dots higher, so they shrink until the tallest column fits.
  const pitch = useMemo(() => { for (let p = 4.1; p > 1.5; p -= .1) { const tallest = d3.max(d3.rollup(s.fast, v => v.length, v => Math.round(x(v) / p)).values())!; if (base - 5 - (tallest - 1) * p >= 18) return p } return 1.5 }, [s, W])
  const dots = useMemo(() => { const n = new Map<number, number>(), put = (v: number) => { const c = Math.round(x(v) / pitch), k = n.get(c) ?? 0; n.set(c, k + 1); return [c * pitch, base - 5 - k * pitch] }; return { fast: s.fast.map(put), late: s.late.map((_, i) => { const n = Math.ceil(Math.sqrt(slow)), mid = x(at); return [mid + (i % n - (n - 1) / 2) * pitch, base - 5 - Math.floor(i / n) * pitch] }) } }, [s, W, pitch])
  const rows = [{ name: 'Median', v: s.median, was: START.median }, { name: 'Average', v: s.mean, was: START.mean }, { name: '99th percentile', v: s.p99, was: START.p99 }]
  const top = d3.min(dots.late, d => d[1])!, hx = x(at), move = (e: React.PointerEvent) => { if (grab.current) setAt(Math.round(Math.max(500, Math.min(6000, x.invert(e.clientX - svg.current!.getBoundingClientRect().left))) / 100) * 100) }
  return <Figure title="The average hardly notices the slow requests" illustrative
    controls={<><Slider label="Time the slow requests take" value={at} min={500} max={6000} step={100} format={ms} onChange={setAt} /><Slider label="Slow requests in 1,000" value={slow} min={2} max={50} onChange={setSlow} /></>}
    caption="Drag the orange group to 6 seconds and compare the three rows. Hollow rings mark where each began. Then reduce the slow requests from 12 to 10 and watch the 99th percentile lose sight of them.">
    <div ref={box}><svg ref={svg} className="lt-svg" width={W} height={base + 38 + lane * 3} role="img" aria-label={`1,000 requests, ${slow} of them slow at ${ms(at)}. Median ${ms(s.median)}, average ${ms(s.mean)}, 99th percentile ${ms(s.p99)}.`} onPointerMove={move} onPointerUp={() => { grab.current = false }}>
      {TICKS.filter(t => !small || ![100, 500, 2000].includes(t)).map(t => <g key={t}><line className="grid" x1={x(t)} x2={x(t)} y1={base} y2={base + 5} /><text className="tick" x={x(t)} y={base + 20} textAnchor="middle">{t >= 1000 ? `${t / 1000} s` : `${t} ms`}</text></g>)}
      <line className="axis" x1={0} x2={W} y1={base} y2={base} />
      <g fill="var(--lt-calm)">{dots.fast.map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r={pitch * .42} />)}</g>
      <g fill="var(--lt-slow)">{dots.late.map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r={pitch * .46} />)}</g>
      <text className="mark-label" x={x(90) + (small ? 34 : 74)} y={small ? 60 : 110}>{`${1000 - slow} requests`}</text><text className="lt-soft" x={x(90) + (small ? 34 : 74)} y={small ? 78 : 128}>around 90 ms</text>
      <g className="lt-drag" onPointerDown={e => { grab.current = true; svg.current!.setPointerCapture(e.pointerId) }}>
        <rect x={hx - 32} y={top - 62} width={64} height={base - top + 62} fill="transparent" />
        <line x1={hx} x2={hx} y1={top - 24} y2={top - 6} stroke="var(--lt-slow)" strokeWidth={2} /><circle cx={hx} cy={top - 32} r={9} fill="var(--surface)" stroke="var(--lt-slow)" strokeWidth={4} />
        <text className="mark-label" x={Math.min(hx, W - 34)} y={top - 52} textAnchor="middle">{`${slow} slow`}</text>
      </g>
      {/* names and values keep their place, so only the dots move */}
      {rows.map((r, i) => { const head = base + 54 + i * lane, y = head + 19, px = x(r.v), was = x(r.was), off = Math.abs(px - was) > 2
        return <g key={r.name}>
          <text className="lt-name" x={0} y={head}>{r.name}</text><text className="lt-val" x={122} y={head}>{ms(r.v)}</text>
          <line className="grid" x1={0} x2={W} y1={y} y2={y} />
          {off && <><line x1={was} x2={px} y1={y} y2={y} stroke="var(--ink-3)" strokeWidth={2} /><circle cx={was} cy={y} r={5} fill="var(--surface)" stroke="var(--ink-3)" strokeWidth={1.5} /></>}
          <circle cx={px} cy={y} r={7} fill={i === 2 && r.v >= 400 ? 'var(--lt-slow)' : 'var(--ink)'} stroke="var(--surface)" strokeWidth={2} /></g> })}
    </svg></div>
  </Figure>
}
