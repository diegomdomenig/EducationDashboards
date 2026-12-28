import { Figure, Plot } from '@/ui'
import './teach.css'

/** Cheng et al., Table 2, Pass@1024 before and after Math RL: every benchmark, both models. dx, dy and side place the label. */
type Row = { qwen: boolean; from: number; to: number; label?: string; dx?: number; dy: number; side?: 'start' | 'middle' | 'end' }
const ROWS: Row[] = [
  { qwen: false, from: 16, to: 30, label: 'BoxNet', dy: -14 },
  { qwen: true, from: 34, to: 51, label: 'BoxNet', dy: -14 },
  { qwen: false, from: 55.7, to: 54.91, label: 'CodeContests', dx: 10, dy: 24, side: 'end' },
  { qwen: true, from: 63.13, to: 63.66, dy: 0 },
  { qwen: false, from: 66.67, to: 60, label: 'AIME 2025', dx: -6, dy: 24 },
  { qwen: true, from: 76.67, to: 83.33, label: 'AIME 2025', dy: -14 },
  { qwen: false, from: 80, to: 76.67, dy: 0 },
  { qwen: true, from: 90, to: 83.33, dy: 0 },
  { qwen: false, from: 94.8, to: 94.4, dy: 0 }, { qwen: false, from: 96.97, to: 97.47, dy: 0 },
  { qwen: true, from: 97.8, to: 96.6, dy: 0 }, { qwen: true, from: 100, to: 97.47, dy: 0 },
]
const signed = (v: number) => v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '0'

export function WeakRises() {
  return <Figure title="What the same maths RL did to coverage, on six benchmarks and two models"
    caption="Each stem starts from where the model began and shows the points it gained or lost. The large gains are at the weak end. Compare the two AIME 2025 stems, which point in opposite directions. One AIME problem is worth 3.3 points."
    source={{ label: 'Cheng et al. 2026, Table 2 (1,024 attempts per problem)', url: 'https://arxiv.org/abs/2610.04158' }}>
    <p className="te-hollow"><i className="full" />Qwen3-14B<i />Gemma-3-12B-IT</p>
    <Plot label={`Change in coverage against starting coverage. ${ROWS.map(r => `${r.qwen ? 'Qwen' : 'Gemma'} ${r.from} to ${r.to}`).join('; ')}`}
      x={[8, 102]} y={[-12, 21]} xTicks={[25, 50, 75, 100]} yTicks={[-10, 0, 10, 20]} xFormat={v => `${v}%`} yFormat={signed} height={390} margin={{ right: 26 }} xLabel="Coverage before RL" yLabel="Change after RL, in points">
      {({ x, y, w }) => <>
        <line x2={w} y1={y(0)} y2={y(0)} stroke="var(--ink-3)" strokeWidth={1.5} />
        {ROWS.map((r, i) => { const X = x(r.from), Y = y(r.to - r.from)
          return <g key={i}><line x1={X} x2={X} y1={y(0)} y2={Y} stroke="var(--s3)" strokeWidth={4} strokeLinecap="round" />
            <circle cx={X} cy={Y} r={7.5} fill={r.qwen ? 'var(--s3)' : 'var(--surface)'} stroke={r.qwen ? 'var(--surface)' : 'var(--s3)'} strokeWidth={r.qwen ? 1.5 : 3} />
            {r.label && <text className="mark-label" x={X + (r.dx ?? 0)} y={Y + r.dy} textAnchor={r.side ?? 'middle'}>{r.label}</text>}</g> })}
        {w > 480 ? <>{[[80, -3.33], [90, -6.67]].map(([a, b]) => <text key={a} className="mark-label" x={x(a)} y={y(b) + 24} textAnchor="middle">AIME 2024</text>)}<text className="mark-label" x={w + 20} y={y(.5) - 14} textAnchor="end">MATH-500, GPQA</text></>
          : <><text className="mark-label" x={x(85)} y={y(-6.67) + 42} textAnchor="middle">AIME 2024, both</text><text className="mark-label" x={w + 22} y={y(.5) - 30} textAnchor="end">MATH-500</text><text className="mark-label" x={w + 22} y={y(.5) - 14} textAnchor="end">and GPQA</text></>}
      </>}
    </Plot>
  </Figure>
}
