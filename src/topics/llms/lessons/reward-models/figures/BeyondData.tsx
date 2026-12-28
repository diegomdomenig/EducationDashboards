import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { Figure, Legend, Plot, Segmented, Slider } from '@/ui'
import { extrapolate, FAR, fixed, truth } from './model'
import './reward.css'

const XS = d3.range(0, 321, 5)

export function BeyondData() {
  const [n, setN] = useState(100), [reach, setReach] = useState(120)
  const { curves, lengths, low, high } = useMemo(() => extrapolate(n, reach), [n, reach]), up = curves.filter(c => c.rising).length
  return <Figure title="Where nobody compared answers, equally good fits disagree" illustrative="Simulated in your browser"
    caption="Raise the number of comparisons first: the fan narrows, but most scorers still rise where people have turned. Then extend the longest answer compared, and the scorers follow the preference down."
    controls={<>
      <Slider label="Longest answer compared" value={reach} onChange={setReach} min={120} max={300} step={20} format={v => `${v} words`} />
      <Segmented label="Comparisons" options={[100, 400, 2000].map(v => ({ value: v, label: v.toLocaleString('en-US') }))} value={n} onChange={setN} /></>}>
    <p className="rm-spread"><strong>{(high - low).toFixed(1)}</strong> points between a low scorer and a high one (10th and 90th percentile) at {FAR} words</p>
    <Plot label={`Thirty fitted reward curves against answer length. ${up} of 30 still rise at 300 words, where true preference falls.`} x={[0, 320]} y={[-8, 20]} height={430} clip margin={{ left: 38 }} xTicks={[0, 40, 80, 120, 160, 200, 240, 280, 320]} yTicks={[-5, 0, 5, 10, 15, 20]} yFormat={v => fixed(v, 0)} xLabel="Words in the answer" yLabel="Score, relative to an 80-word answer">
      {({ x, y, h }) => { const line = d3.line<number>(d => x(d)).curve(d3.curveNatural), path = (f: (d: number) => number) => line.y(d => y(f(d)))(XS)!
        return <>
          <rect x={x(40)} width={x(reach) - x(40)} height={h} fill="var(--ink)" opacity={.06} />
          {lengths.slice(0, 400).map((v, i) => <line key={i} x1={x(v)} x2={x(v)} y1={h - 15} y2={h - 1} stroke="var(--ink-2)" opacity={.45} />)}
          {curves.map((c, i) => <path key={i} d={path(c.at)} fill="none" stroke={c.rising ? 'var(--bad)' : 'var(--accent)'} strokeWidth={1.8} opacity={.55} />)}
          <path d={path(truth)} fill="none" stroke="var(--surface)" strokeWidth={7} /><path d={path(truth)} fill="none" stroke="var(--s1)" strokeWidth={3.5} strokeDasharray="8 5" />
          <path d={`M${x(FAR) - 7},${y(high)}h14M${x(FAR)},${y(high)}V${y(low)}M${x(FAR) - 7},${y(low)}h14`} fill="none" stroke="var(--surface)" strokeWidth={7} /><path d={`M${x(FAR) - 7},${y(high)}h14M${x(FAR)},${y(high)}V${y(low)}M${x(FAR) - 7},${y(low)}h14`} fill="none" stroke="var(--ink)" strokeWidth={3} />
          <text className="mark-label" x={x(40) + 8} y={18}>Compared</text>
        </> }}
    </Plot>
    <Legend items={[{ label: `Rising at ${FAR} words (${up} of 30)`, color: 'var(--bad)', shape: 'line' }, { label: `Falling at ${FAR} words (${30 - up})`, color: 'var(--accent)', shape: 'line' }, { label: 'What people prefer', color: 'var(--s1)', shape: 'dash' }]} />
  </Figure>
}
