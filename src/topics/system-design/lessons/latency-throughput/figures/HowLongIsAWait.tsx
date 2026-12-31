import { useState } from 'react'
import * as d3 from 'd3'
import { Figure, useWidth } from '@/ui'
import './tail.css'

const WAITS = [
  { name: 'Read from main memory', ns: 100, real: '100 nanoseconds' },
  { name: 'Read from an SSD', ns: 16e3, real: '16 microseconds' },
  { name: 'Round trip in one building', ns: 5e5, real: '0.5 ms' },
  { name: 'Random read from a spinning disk', ns: 1e7, real: '10 ms' },
  { name: 'California to Netherlands and back', ns: 15e7, real: '150 ms' },
]
const TICKS: [number, string][] = [[100, '100 ns'], [1e4, '10 µs'], [1e6, '1 ms'], [1e8, '100 ms']]
const round = (v: number) => { const r = +v.toPrecision(2); return r >= 1e6 ? `${r / 1e6} million` : r.toLocaleString('en-US') }
const times = (r: number) => r === 1 ? '× 1' : r > 1 ? `× ${round(r)}` : `1 / ${round(1 / r)}`

export function HowLongIsAWait() {
  const [unit, setUnit] = useState(2), [box, W] = useWidth(), x = d3.scaleLog([100, 1.5e8], [10, W - 12]), from = x(WAITS[unit].ns)
  return <Figure title="Five things a program waits for, over a million times apart" source={{ label: 'Interactive latencies, values for 2020 (disk: 2000), rounded', url: 'https://colin-scott.github.io/personal_website/research/interactive_latency.html' }}
    caption="Choose a row to measure the others by it. Each labelled step on the scale is a factor of 100. The values are rough, so read the ratios.">
    <div className="lt-waits" role="group" aria-label="Measure by">{WAITS.map((w, i) => { const px = x(w.ns), r = w.ns / WAITS[unit].ns
      return <button type="button" key={w.name} aria-pressed={i === unit} onClick={() => setUnit(i)}>
        <span className="what">{w.name}<small>{w.real}</small></span>
        <svg className="lt-svg" width={W} height={34} aria-hidden>
          {TICKS.map(([t]) => <line key={t} className="grid" x1={x(t)} x2={x(t)} y1={-10} y2={44} />)}
          <line x1={from} x2={from} y1={-10} y2={44} stroke="var(--ink-3)" strokeWidth={1.5} />
          {i !== unit && <line x1={from} x2={px} y1={17} y2={17} stroke={r > 1 ? 'var(--lt-slow)' : 'var(--lt-calm)'} strokeWidth={5} strokeLinecap="round" />}
          <circle cx={px} cy={17} r={9} fill={i === unit ? 'var(--ink)' : r > 1 ? 'var(--lt-slow)' : 'var(--lt-calm)'} stroke={i === unit ? 'var(--sunken)' : 'var(--surface)'} strokeWidth={2.5} />
        </svg>
        <span className={`times ${r < 1 ? 'less' : ''}`}>{times(r)}{i === unit && <small>measured by this</small>}</span></button> })}</div>
    <div className="lt-axis"><div ref={box} className="lt-axis-cell"><svg className="lt-svg" width={W} height={22} aria-hidden>{TICKS.map(([t, l], i) => <text key={t} className="tick" x={i ? x(t) : 0} y={16} textAnchor={i ? 'middle' : 'start'}>{l}</text>)}</svg></div></div>
  </Figure>
}
