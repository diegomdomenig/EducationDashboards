import { useEffect, useRef, useState } from 'react'
import * as d3 from 'd3'
import { Figure, Plot, prefersReducedMotion, Toggle } from '@/ui'
import './estimating.css'

const AVG = 5e5 / 86400, PEAK = 5 * AVG, CROWD = 2000 * 10 / 60, bell = (h: number, at: number, wide: number) => Math.exp(-(((h - at) / wide) ** 2) / 2)
const raw = (h: number) => bell(h, 20, 1.55) + .09 * bell(h, 13, 3) + .006, HOURS = d3.range(0, 24.01, .1), top = d3.max(HOURS, raw)!, power = (p: number) => d3.mean(d3.range(0, 24, .1), h => (raw(h) / top) ** p)!
// Stretch the shape slightly so that it has exactly the stated average and peak.
let lo = .2, hi = 4; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (power(m) > .2) lo = m; else hi = m }
const DATA = HOURS.map(h => [h, PEAK * (raw(h) / top) ** lo] as [number, number])

function useTween(to: number) {
  const [v, set] = useState(to), now = useRef(to)
  useEffect(() => {
    if (prefersReducedMotion()) { now.current = to; set(to); return }
    const from = now.current, ease = d3.easeCubicInOut, t = d3.timer(ms => { const p = Math.min(1, ms / 900); now.current = from * (to / from) ** ease(p); set(now.current); if (p === 1) t.stop() })
    return () => t.stop()
  }, [to])
  return v
}

export function OneDay() {
  const [crowd, setCrowd] = useState(false), max = useTween(crowd ? 380 : 36)
  return <Figure title="An ordinary day, and one minute that is not" illustrative controls={<Toggle label="2,000 people arrive at 10:00" checked={crowd} onChange={setCrowd} />}
    caption="Let the crowd in. The scale has to stretch tenfold to hold one minute, although that minute adds only 4% to the day’s requests.">
    <Plot x={[0, 24]} y={[0, max]} height={330} margin={{ left: 40, right: 12 }} xTicks={[0, 4, 8, 12, 16, 20, 24]} xFormat={h => `${h}:00`} yTicks={max > 120 ? [0, 100, 200, 300] : [0, 10, 20, 30]} yLabel="Requests per second" clip
      label={`Requests per second over a day: 5.8 on average, 29 at eight in the evening${crowd ? ', and 333 during one minute at ten in the morning' : ''}`}>
      {p => <>
        <path d={d3.area<[number, number]>(q => p.x(q[0]), p.h, q => p.y(q[1]))(DATA)!} fill="var(--s1)" opacity={.14} /><path d={d3.line<[number, number]>(q => p.x(q[0]), q => p.y(q[1]))(DATA)!} fill="none" stroke="var(--s1)" strokeWidth={2.5} />
        <line className="ref" x2={p.w} y1={p.y(AVG)} y2={p.y(AVG)} /><text className="mark-label" x={6} y={p.y(AVG) - 9}>{p.w < 480 ? 'average: 5.8' : 'average over the day: 5.8'}</text>
        <circle cx={p.x(20)} cy={p.y(PEAK)} r={5} fill="var(--s1)" stroke="var(--surface)" strokeWidth={2} /><text className="mark-label" x={crowd ? Math.min(p.x(20), p.w - 56) : p.x(20) - 12} y={p.y(PEAK) - (crowd ? 14 : -4)} textAnchor={crowd ? 'middle' : 'end'}>evening peak: 29</text>
        {crowd && <><line x1={p.x(10)} x2={p.x(10)} y1={p.h} y2={p.y(CROWD)} stroke="var(--s2)" strokeWidth={3} /><circle cx={p.x(10)} cy={p.y(CROWD)} r={5} fill="var(--s2)" stroke="var(--surface)" strokeWidth={2} /><text className="mark-label" x={p.x(10) + 12} y={p.y(CROWD) - 13}>one minute: 333</text><text className="mark-label" x={p.x(10) + 12} y={p.y(CROWD) + 5} style={{ fontWeight: 450 }}>58 times the average</text></>}
      </>}
    </Plot>
  </Figure>
}
