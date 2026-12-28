import { Figure, Legend, useWidth } from '@/ui'
import './dist.css'

// Qwen3 technical report, Table 21
const rows: [string, number, number, number][] = [['MATH-500', 92.4, 94.8, 97], ['AIME 2024', 55, 67.6, 74.4], ['AIME 2025', 42.8, 55.5, 65.5], ['GPQA-Diamond', 55.6, 61.3, 63.3], ['LiveCodeBench', 42, 52.9, 60.3]]
const RL = 'var(--s7)', OPD = 'var(--s3)'
const Tiles = ({ n, cols, color }: { n: number; cols: number; color: string }) => <div className="di-tiles" style={{ gridTemplateColumns: `repeat(${cols}, max-content)`, ['--c' as string]: color }}>{Array.from({ length: n }, (_, i) => <i key={i} />)}</div>

export function TenthOfTheCost() {
  const [ref, W] = useWidth(), small = W < 560, left = small ? 0 : 128, rowH = small ? 58 : 46, H = rows.length * rowH + 34, x = (v: number) => left + 14 + (v - 40) / 60 * (W - left - 44)
  const yOf = (i: number) => i * rowH + (small ? 38 : 24)
  return <Figure title="Higher scores for a tenth of the compute, once a teacher exists" source={{ label: 'Qwen3 Technical Report, Table 21', url: 'https://arxiv.org/abs/2505.09388' }}
    caption="Qwen3-8B, two continuations from one checkpoint. Compare the areas below. The dashed box is the cost that the paper leaves out.">
    <Legend items={[{ label: 'Start: trained on teacher text', color: 'var(--ink-3)' }, { label: 'After reinforcement learning', color: RL }, { label: 'After on-policy distillation', color: OPD }]} />
    <div ref={ref}><svg width={W} height={H} role="img" aria-label="Scores on five benchmarks before and after each method" style={{ display: 'block', overflow: 'visible' }}>
      {[40, 60, 80, 100].map(v => <g key={v}><line className="grid" x1={x(v)} x2={x(v)} y1={0} y2={H - 24} /><text className="tick" x={x(v)} y={H - 6} textAnchor="middle">{v}{v === 100 ? '%' : ''}</text></g>)}
      {rows.map(([name, s, r, d], i) => <g key={name}>
        <text className="mark-label" x={small ? 0 : left - 6} y={small ? yOf(i) - 17 : yOf(i) + 5} textAnchor={small ? 'start' : 'end'}>{name}</text>
        <line x1={x(s)} x2={x(d)} y1={yOf(i)} y2={yOf(i)} stroke={OPD} strokeWidth={6} opacity={.35} />
        <circle cx={x(s)} cy={yOf(i)} r={5.5} fill="var(--ink-3)" /><circle cx={x(r)} cy={yOf(i)} r={7} fill={RL} stroke="var(--surface)" strokeWidth={2} /><circle cx={x(d)} cy={yOf(i)} r={8.5} fill={OPD} stroke="var(--surface)" strokeWidth={2} />
        <text className="mark-label" x={x(d) + 14} y={yOf(i) + 5}>{d.toFixed(1)}</text>
        <text className="mark-label" x={x(r)} y={yOf(i) + (small ? 22 : -12)} textAnchor="middle" style={{ fill: 'var(--ink-2)', fontWeight: 500 }}>{r.toFixed(1)}</text>
      </g>)}
    </svg></div>
    <div className="di-cost">
      <p className="all">Compute used. One square is 200 GPU-hours.</p>
      <div><p><b>17,920</b> GPU-hours, reinforcement learning</p><Tiles n={90} cols={small ? 18 : 23} color={RL} /></div>
      <div><p><b>1,800</b> GPU-hours, distillation</p><div style={{ display: 'flex', gap: 18, alignItems: 'flex-start' }}><Tiles n={9} cols={3} color={OPD} /><div className="di-ghost" style={{ flex: 1 }}>+ making the teacher: not reported</div></div></div>
    </div>
  </Figure>
}
