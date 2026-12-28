import * as d3 from 'd3'
import { DataTable, Figure, Legend, useWidth } from '@/ui'
import { BENCH, signed, SOURCE } from './model'
import './dpo.css'

export function TenBenchmarks() {
  const [box, W] = useWidth(), small = W < 600
  const L = small ? 4 : 204, row = small ? 56 : 46, top = 30, H = top + BENCH.length * row + 8, x = d3.scaleLinear([small ? -16.4 : -13.8, small ? 10.6 : 9.4], [L, W - 8])
  return <Figure title="Imitation lost ground everywhere. Pairs gained most on maths and code." source={SOURCE}
    caption="Change in score, in points, from the same starting model. The bottom row is the clearest cost: DPO lost 4.5 points on following exact instructions. The small dips on MMLU and BBH may be noise.">
    <Legend items={[{ label: 'More fine-tuning on the good answers', color: 'var(--ink-3)' }, { label: 'DPO on the pairs', color: 'var(--s1)' }]} />
    <div ref={box}><svg width={W} height={H} role="img" aria-label="Change in ten benchmark scores under each treatment" style={{ display: 'block' }}>
      {[-10, -5, 5].map(v => <g key={v}>{!small && <line x1={x(v)} x2={x(v)} y1={top - 6} y2={H} stroke="var(--line)" />}<text className="tick" x={x(v)} y={14} textAnchor="middle">{signed(v, 0)}</text></g>)}
      {!small && <line x1={x(0)} x2={x(0)} y1={top - 6} y2={H} stroke="var(--ink-2)" strokeWidth={1.5} />}<text className="mark-label" x={x(0)} y={14} textAnchor="middle">Start</text>
      {BENCH.map((b, i) => { const y = top + i * row + (small ? 38 : row / 2), s = b.sft - b.start, d = b.dpo - b.start
        return <g key={b.name}>
          {small && <line x1={x(0)} x2={x(0)} y1={y - 12} y2={y + 14} stroke="var(--ink-2)" strokeWidth={1.5} />}
          {small ? <text x={4} y={y - 19} className="dp-name">{b.name}<tspan className="dp-what" dx={8}>{b.what}</tspan></text>
            : <><text x={L - 18} y={y - 3} textAnchor="end" className="dp-name">{b.name}</text><text x={L - 18} y={y + 14} textAnchor="end" className="dp-what">{b.what}</text></>}
          <line x1={x(0)} x2={x(s)} y1={y - 5} y2={y - 5} stroke="var(--ink-3)" strokeWidth={7} /><line x1={x(0)} x2={x(d)} y1={y + 5} y2={y + 5} stroke="var(--s1)" strokeWidth={7} />
          <circle cx={x(s)} cy={y - 5} r={6.5} fill="var(--ink-3)" stroke="var(--surface)" strokeWidth={1.5} /><circle cx={x(d)} cy={y + 5} r={6.5} fill="var(--s1)" stroke="var(--surface)" strokeWidth={1.5} />
          <text className="dp-val" x={x(Math.min(s, d)) - 12} y={y} textAnchor="end">{signed(s)}</text><text className="dp-val" x={x(Math.max(d, 0)) + 12} y={y + 9}>{signed(d)}</text>
        </g> })}
    </svg></div>
    <DataTable head={['Benchmark', 'Start', 'Fine-tuned on good answers', 'DPO on pairs']} rows={[...BENCH.map(b => [b.name, b.start.toFixed(1), b.sft.toFixed(1), b.dpo.toFixed(1)]), ['Average', '70.3', '64.5', '72.9']]} />
  </Figure>
}
