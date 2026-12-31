import { useState } from 'react'
import * as d3 from 'd3'
import { Figure, Plot, Slider, useWidth } from '@/ui'
import { loadWhen, many } from '../../../shared/queue/engine'
import './queueing.css'

const S = .05, TOP = 250, GROUPS = [1, 4, 16, 96], tone = (i: number) => `color-mix(in oklab, var(--seq-hi) ${[34, 54, 76, 100][i]}%, var(--seq-lo))`
const share = (m: number) => `${m > .985 ? (m * 100).toFixed(1) : Math.round(m * 100)}%`
const curve = (c: number) => { const end = loadWhen(c, S, TOP / 1000); return [...d3.range(0, end - .03, .01), ...d3.range(end - .03, end, .0006), end].map(l => [l, many(c, l * c / S, S).time * 1000] as [number, number]) }
const CURVES = GROUPS.map(curve), M = { left: 88, right: 30 }

export function LateWarning() {
  const [limit, setLimit] = useState(75), [box, W] = useWidth(), marks = GROUPS.map(c => loadWhen(c, S, limit / 1000)), w = W - M.left - M.right, x = (l: number) => M.left + l * w, line = 34
  return <Figure title="The larger the group, the later the warning and the less growth is left" illustrative="Calculated from the model"
    controls={<Slider label="Average time at which somebody notices" value={limit} min={60} max={200} step={5} format={v => `${v} ms`} onChange={setLimit} />}
    caption="Each bar begins where the average crosses the dashed line and ends where the workers are full. Move the line up: even a patient alarm leaves 96 workers with almost nothing.">
    <Plot x={[0, 1]} y={[0, TOP]} height={300} margin={{ ...M, bottom: 12, top: 34 }} xTicks={[]} yTicks={[0, 50, 100, 150, 200, 250]} yLabel="Average time per request (ms), of which 50 is work" label={`Average time against load for 1, 4, 16 and 96 workers. ${limit} ms is reached at ${marks.map(m => `${Math.round(m * 100)}%`).join(', ')}`}>
      {p => <>
        <line className="ref" x2={p.w} y1={p.y(limit)} y2={p.y(limit)} /><text className="mark-label" x={4} y={p.y(limit) - 8}>{p.w > 400 ? 'somebody notices' : 'noticed'}</text>
        {marks.map((m, i) => <line key={i} x1={p.x(m)} x2={p.x(m)} y1={p.y(limit)} y2={p.h + 12} stroke={tone(i)} strokeWidth={1.25} />)}
        {CURVES.map((d, i) => <path key={i} d={d3.line<[number, number]>(q => p.x(q[0]), q => p.y(q[1]))(d)!} fill="none" stroke={tone(i)} strokeWidth={2.75} strokeLinecap="round" />)}
        {GROUPS.map((c, i) => (p.w > 480 || c === 1 || c === 96) && <text key={c} className="mark-label" x={p.x(loadWhen(c, S, .228)) + (c === 96 ? 8 : -9)} y={p.y(228) + 4} textAnchor={c === 96 ? 'start' : 'end'}>{c === 1 ? '1 worker' : c}</text>)}
        {marks.map((m, i) => <circle key={i} cx={p.x(m)} cy={p.y(limit)} r={5.5} fill={tone(i)} stroke="var(--surface)" strokeWidth={2} />)}
      </>}
    </Plot>
    <div ref={box}><svg width={W} height={GROUPS.length * line + 46} style={{ display: 'block', overflow: 'visible' }} role="img" aria-label={GROUPS.map((c, i) => `${c} workers: noticed at ${Math.round(marks[i] * 100)}% busy, ${Math.round(100 / marks[i] - 100)}% growth left`).join('. ')}>
      {GROUPS.map((c, i) => { const y = i * line + 6, m = marks[i], left = 100 / m - 100, grow = `${left < 1 ? left.toFixed(1) : Math.round(left)}% more`, t = W > 600 ? `noticed at ${share(m)} busy, then ${grow} traffic fits` : `at ${share(m)}: ${grow}`, inside = (1 - m) * w > (W > 600 ? 320 : 115)
        return <g key={c}>{marks.slice(i + 1).map((q, k) => <line key={k} x1={x(q)} x2={x(q)} y1={y - 6} y2={y + line - 6} stroke={tone(i + 1 + k)} strokeWidth={1.25} opacity={.55} />)}
          <text className="mark-label" x={M.left - 12} y={y + 16} textAnchor="end">{`${c} worker${c > 1 ? 's' : ''}`}</text><line x1={M.left} x2={x(m)} y1={y + 11} y2={y + 11} stroke="var(--line)" />
          <rect x={x(m)} y={y} width={Math.max(3, (1 - m) * w)} height={22} rx={4} fill={tone(i)} />
          <text className="mark-label" x={inside ? x(m) + 12 : x(m) - 10} y={y + 16} textAnchor={inside ? 'start' : 'end'} style={inside ? { stroke: 'none' } : undefined}>{t}</text></g> })}
      {[0, .25, .5, .75, 1].map(v => <text key={v} className="tick" x={x(v)} y={GROUPS.length * line + 18} textAnchor="middle">{v * 100}%</text>)}
      <text className="axis-label" x={M.left + w / 2} y={GROUPS.length * line + 40} textAnchor="middle">How busy the workers are</text>
    </svg></div>
  </Figure>
}
