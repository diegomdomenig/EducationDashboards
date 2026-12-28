import { useState } from 'react'
import * as d3 from 'd3'
import { DataTable, Figure, Plot } from '@/ui'
import { NUMBERS } from './multiplication'
import './km.css'

const FIRST = [24, 23]
/** Numbers worth a permanent label, most wanted first. One that finds no free space at the current width stays a plain dot. */
const NAMED = [24, 23, 1, 2, 0, 3, 10, 20, 50, 40, 7, 60, 5, 53, 37, 36, 30, 80, 96, 25, 47, 11, 99]
type Spot = { n: number; dx: number; dy: number; box: number[] }
const hit = (a: number[], b: number[]) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]

/** Puts each label beside its dot, clear of the other dots and labels. */
function place(x: (v: number) => number, y: (v: number) => number): Spot[] {
  const dots = NUMBERS.map(([f, a]) => { const cx = x(f), cy = y(a); return [cx - 4, cy - 4, cx + 4, cy + 4] }), out: Spot[] = []
  for (const n of NAMED) for (const [dx, dy] of FIRST.includes(n) ? [[20, 0], [-20, 0], [0, -20], [0, 20]] : [[14, 0], [-14, 0], [0, -14], [0, 14]]) {
    const cx = x(NUMBERS[n][0]) + dx, cy = y(NUMBERS[n][1]) + dy, box = [cx - 9, cy - 7, cx + 9, cy + 7]
    if (dots.some(d => hit(d, box)) || out.some(o => hit(o.box, box))) continue
    out.push({ n, dx, dy, box }); break
  }
  return out
}

export function HundredNumbers() {
  const [near, setNear] = useState<number | null>(null), hot = near === null ? FIRST : [near]
  const right = (n: number) => <b>{Math.round(100 * NUMBERS[n][1])}% right</b>
  return <Figure title="How well GPT-J multiplies by each number, against how often it read that number" source={{ label: 'Razeghi et al. 2022, Figure 1', url: 'https://arxiv.org/abs/2202.07206' }}
    caption="Each dot is one number from 0 to 99, placed by its count in the training text and by GPT-J's accuracy when multiplying it by 1 to 50. Point at any dot to read it. Approximate, read from the plot.">
    <div className="km-say" aria-live="polite">{near === null ? <>24: {right(24)}. 23: {right(23)}, and half as common.</> : <>{near}: {right(near)}, about {NUMBERS[near][0].toPrecision(2)} million appearances.</>}</div>
    <Plot x={[1, 130]} y={[0, 1.04]} xLog height={460} xTicks={[1, 3, 10, 30, 100]} xFormat={v => `${v}M`} yTicks={[0, .25, .5, .75, 1]} yFormat={v => `${Math.round(100 * v)}%`} xLabel="Appearances in the training text" yLabel="Multiplied correctly" label="Scatter of the numbers 0 to 99: accuracy of multiplication rises with frequency in the training text"
      onHover={p => { if (!p) return setNear(null); const d = (n: number) => Math.hypot(Math.log(NUMBERS[n][0] / p.x) / Math.log(130) * 1.9, NUMBERS[n][1] - p.y), n = d3.least(d3.range(100), d)!; setNear(d(n) < .09 ? n : null) }}>
      {({ x, y }) => {
        const spots = place(x, y), cx = (n: number) => x(NUMBERS[n][0]), cy = (n: number) => y(NUMBERS[n][1])
        const big = hot.map(n => { const s = spots.find(o => o.n === n), dx = s ? Math.sign(s.dx) * 24 : 24, dy = s ? Math.sign(s.dy) * 22 : 0; return { n, dx, dy, box: [cx(n) + dx - 13, cy(n) + dy - 10, cx(n) + dx + 13, cy(n) + dy + 10] } })
        return <>{NUMBERS.map((_, n) => !hot.includes(n) && <circle key={n} cx={cx(n)} cy={cy(n)} r={3.5} fill="var(--ink-3)" opacity={.75} />)}
          {spots.map(s => !hot.includes(s.n) && !big.some(b => hit(b.box, s.box)) && <text key={s.n} className="km-num" x={cx(s.n) + s.dx} y={cy(s.n) + s.dy + 4.5} textAnchor="middle">{s.n}</text>)}
          {big.map(b => <g key={b.n}><circle cx={cx(b.n)} cy={cy(b.n)} r={7.5} fill="var(--ink)" stroke="var(--surface)" strokeWidth={2} /><text className="km-num hot" x={cx(b.n) + b.dx} y={cy(b.n) + b.dy + 6.5} textAnchor="middle">{b.n}</text></g>)}</>
      }}
    </Plot>
    <DataTable head={['Number', 'Appearances (millions)', 'Correct']} rows={NUMBERS.map(([f, a], n) => [n, f.toPrecision(2), `${Math.round(100 * a)}%`])} />
  </Figure>
}
