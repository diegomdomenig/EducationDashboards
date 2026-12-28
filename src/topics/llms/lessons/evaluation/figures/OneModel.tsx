import * as d3 from 'd3'
import { Figure, useWidth } from '@/ui'
import './eval.css'

const ONE = 'var(--s7)', PALE = 'color-mix(in oklab, var(--s7) 28%, var(--surface))', MANY = 'var(--ink-3)'
const ROWS = [
  { a: 168, b: 317, t: 'One model, nine harnesses', s: 'Claude 3.5 Sonnet', c: ONE, dots: [] as number[] },
  { a: 198, b: 314, t: 'One model, one harness, three submissions', s: 'Claude 3.5 Sonnet in epam-ai-run', c: PALE, dots: [198, 277, 314] },
  { a: 352, b: 396, t: 'The whole top thirty', s: 'Many models, many harnesses', c: MANY, dots: [] as number[] },
]
const BAR = 56
export function OneModel() {
  const [box, W] = useWidth(), small = W < 560, RH = small ? 134 : 124, H = ROWS.length * RH + 24, x = d3.scaleLinear([140, 420], [0, W]), base = ROWS.length * RH - 20
  return <Figure title="One model covers three times the range of the top thirty" source={{ label: 'Liu et al. (2026), Section 4 and Table 5', url: 'https://arxiv.org/abs/2609.17394' }}
    caption="The middle row is the most extreme of five resubmitted pairings; the typical one moved by 27 tasks, or 5.4 points. Different teams and dates, so this is not a controlled comparison.">
    <div className="ev" ref={box}><svg width={W} height={H} role="img" aria-label="Claude 3.5 Sonnet over nine harnesses: 168 to 317 tasks, 29.8 points. One harness with it, submitted three times: 198, 277 and 314, 23.2 points. Top thirty submissions: 352 to 396, 8.8 points.">
      {[150, 200, 250, 300, 350, 400].map(v => <text key={v} className="tick" x={x(v)} y={base + 14} textAnchor="middle">{v}</text>)}
      <text className="axis-label" x={W / 2} y={base + 38} textAnchor="middle">Tasks solved, out of 500</text>
      {ROWS.map((r, i) => {
        const top = i * RH + (small ? 44 : 26), mid = top + BAR / 2, right = i === 2, points = `${((r.b - r.a) / 5).toFixed(1)} points`, inside = !(small && right), three = r.dots.length > 0
        const tx = right ? W : small ? 0 : x(r.a), anchor = right ? 'end' : 'start', dotY = three && small ? mid + 13 : mid
        return <g key={r.t}>
          {[150, 200, 250, 300, 350, 400].map(v => <line key={v} className="grid" x1={x(v)} x2={x(v)} y1={top - 4} y2={top + BAR + 4} />)}
          <text className="ev-name" x={tx} y={top - (small ? 27 : 12)} textAnchor={anchor} style={{ fontSize: small ? 14 : 16 }}>{r.t}{!small && <tspan dx={10} className="ev-sub" style={{ fontWeight: 400 }}>{r.s}</tspan>}</text>
          {small && <text className="ev-sub" x={tx} y={top - 10} textAnchor={anchor}>{r.s}</text>}
          <rect x={x(r.a)} width={x(r.b) - x(r.a)} y={top} height={BAR} rx={10} fill={r.c} />
          {r.dots.map(d => <g key={d}><circle cx={x(d)} cy={dotY} r={small ? 7 : 11} fill={ONE} stroke="var(--surface)" strokeWidth={2.5} /><text className="ev-sub" x={x(d)} y={top + BAR + 18} textAnchor="middle" style={{ fill: 'var(--ink)', fontWeight: 600 }}>{d}</text></g>)}
          {!three && <><text className="ev-name" x={x(r.a) - 8} y={mid + 5} textAnchor="end" style={{ fontSize: 14 }}>{r.a}</text><text className="ev-name" x={x(r.b) + 8} y={mid + 5} style={{ fontSize: 14 }}>{r.b}</text></>}
          <text x={inside ? (x(r.a) + x(three && !small ? 277 : r.b)) / 2 : x(r.a) - 44} y={three && small ? mid - 7 : mid + (right ? 6 : 9)} textAnchor={inside ? 'middle' : 'end'} style={{ font: `650 ${right ? 17 : small ? 18 : 26}px var(--sans)`, fill: three || !inside ? 'var(--ink)' : 'var(--surface)' }}>{points}</text>
        </g> })}
    </svg></div>
  </Figure>
}
