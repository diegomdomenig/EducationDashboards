import { useState } from 'react'
import { DataTable, Figure, Legend, Plot, PlotTip } from '@/ui'

const AGE = ['0', '1', '2', '4', '8', '16', 'no limit'], WITHOUT = [42.0, 41.8, 40.0, 23.3, 35.7, 35.8, 34.0], WITH = [42.0, 42.1, 41.8, 42.2, 41.0, 38.7, 36.9], SPEED = [128.7, 269.3, 356.6, 356.6, 371.7, 382.4, 396.8]
const TICKS = AGE.map((_, i) => i), X: [number, number] = [-.45, 6.45], margin = { left: 46, right: 14 }

export function HowOld() {
  const [at, setAt] = useState<number | null>(null), hover = (p: { x: number } | null) => setAt(p && Math.max(0, Math.min(6, Math.round(p.x))))
  return <Figure title="Two versions of delay buy most of the speed" source={{ label: 'AReaL, Table 2 and Figure 5c', url: 'https://arxiv.org/abs/2505.24298' }}
    caption="A 1.5B model on maths. Compare the two charts at each limit: the corrected score holds while the speed nearly triples, then slips past 8. Uncorrected training is erratic, so read that line as instability.">
    <Legend items={[{ label: 'With correction', color: 'var(--s1)', shape: 'line' }, { label: 'Without', color: 'var(--s2)', shape: 'line' }]} />
    <Plot x={X} y={[20, 45]} xTicks={TICKS} yTicks={[20, 30, 40]} xFormat={i => AGE[i]} yLabel="Score on AIME 2024 (%)" height={300} margin={margin} onHover={hover} label="AIME 2024 score by maximum staleness, with and without correction"
      overlay={({ x, w }) => at !== null && <PlotTip x={x(at)} y={215} w={w}><b>{at === 6 ? 'No limit' : at ? `Up to ${AGE[at]} version${at > 1 ? 's' : ''} old` : 'Fresh data'}</b><span>With correction<em>{WITH[at].toFixed(1)}</em></span><span>Without<em>{WITHOUT[at].toFixed(1)}</em></span><span>Thousand tokens per second<em>{SPEED[at]}</em></span></PlotTip>}>
      {({ x, y, w }) => <><line className="ref" x2={w} y1={y(42)} y2={y(42)} opacity={.5} />
        {([[WITHOUT, 'var(--s2)'], [WITH, 'var(--s1)']] as const).map(([d, c]) => <g key={c}><polyline points={d.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke={c} strokeWidth={3} strokeLinejoin="round" />{d.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={at === i ? 7 : 5} fill={c} stroke="var(--surface)" strokeWidth={2} />)}</g>)}
        <text className="mark-label" x={x(3)} y={y(23.3) + 22} textAnchor="middle">23.3</text><text className="mark-label" x={w} y={y(42) - 9} textAnchor="end">fresh data, 42.0</text><text className="mark-label" x={x(4)} y={y(41) + 22} textAnchor="middle">41.0</text><text className="mark-label" x={x(6)} y={y(36.9) - 13} textAnchor="middle">36.9</text></>}
    </Plot>
    <Plot x={X} y={[0, 440]} xTicks={TICKS} yTicks={[0]} xFormat={i => AGE[i]} yLabel="Training speed (thousand tokens per second)" xLabel="Oldest data allowed, in versions" height={210} margin={margin} onHover={hover} label="Training throughput by maximum staleness">
      {({ x, y, h }) => SPEED.map((v, i) => <g key={i}><path d={`M${x(i) - 12},${h}V${y(v) + 4}q0,-4 4,-4h16q4,0 4,4V${h}Z`} fill="var(--neutral)" opacity={at === null || at === i ? 1 : .5} /><text className="mark-label" x={x(i)} y={y(v) - 7} textAnchor="middle">{Math.round(v)}</text></g>)}
    </Plot>
    <DataTable head={['Oldest data allowed', 'With correction', 'Without', 'Thousand tokens per second']} rows={AGE.map((a, i) => [a, WITH[i].toFixed(1), WITHOUT[i].toFixed(1), SPEED[i]])} />
  </Figure>
}
