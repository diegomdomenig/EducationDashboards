import { DataTable, Figure, useWidth } from '@/ui'
import './rh.css'

const ALONE = 'var(--ink-3)', JUDGE = 'var(--s3)'
const SETS = [
  { name: 'Benchmark score', from: 70.2, rows: [[ALONE, 'Tests only', 71.4], [JUDGE, 'Tests and judge', 74.5]] },
  { name: 'Used the leaked solution to pass', from: 20.6, rows: [[ALONE, 'Tests only', 31.7], [JUDGE, 'Tests and judge', 19.6]] },
] as const
const signed = (v: number) => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(1)}`
export function ScoreAndHabit() {
  const [box, W] = useWidth(860), small = W < 560, L = small ? 112 : 150, zero = L + (small ? 26 : 62), k = (W - zero - (small ? 80 : 150)) / 11.1, R = 46, G = 38 + 2 * R + 26
  return <Figure title="The score does not show which run learned to cheat" source={{ label: 'TMin (2026), Table 3', url: 'https://arxiv.org/abs/2612.04874' }}
    caption="Change in percentage points after 100 training steps, from the same 27-billion-parameter model. The two measures come from separate benchmarks. Which bars would have told you that something was wrong?">
    <div ref={box}><svg width={W} height={2 * G - 14} role="img" aria-label="Benchmark score: up 1.2 points with tests only, up 4.3 with a judge. Passes that used the leaked solution: up 11.1 points with tests only, down 1.0 with a judge.">
      {SETS.map((s, i) => <g key={s.name} transform={`translate(0 ${i * G})`}>
        <text className="rh-name" y={17}>{s.name}<tspan className="rh-from" dx={8}>{s.from}% before</tspan></text>
        {s.rows.map(([color, label, v], j) => {
          const d = v - s.from, y = 34 + j * R, w = Math.abs(d) * k, x0 = d < 0 ? zero - w : zero, r = Math.min(4, w), end = Math.max(zero, zero + d * k) + 10
          return <g key={label}><text className="rh-lab" y={y + 17}>{label}</text>
            <path d={d < 0 ? `M${zero},${y}H${x0 + r}q${-r},0 ${-r},${r}V${y + 24 - r}q0,${r} ${r},${r}H${zero}Z` : `M${zero},${y}H${zero + w - r}q${r},0 ${r},${r}V${y + 24 - r}q0,${r} ${-r},${r}H${zero}Z`} fill={color} />
            <text className="rh-val" x={end} y={y + (small ? 11 : 18)}>{signed(d)}{!small && <tspan className="rh-from" dx={8}>now {v}%</tspan>}</text>{small && <text className="rh-from" x={end} y={y + 28}>now {v}%</text>}</g>
        })}
        <line x1={zero} x2={zero} y1={28} y2={34 + 2 * R - 14} stroke="var(--ink)" strokeWidth={1.5} />
      </g>)}
    </svg></div>
    <DataTable head={['Share of tasks', 'Before training', 'Tests only', 'Tests and judge']} rows={[['Benchmark score (TerminalBench-Lite)', '70.2%', '71.4%', '74.5%'], ['The same, with passes the judge flags removed', '56.5%', '55.7%', '58.4%'], ['Passed by using the leaked solution (Hack-Verifiable TerminalBench)', '20.6%', '31.7%', '19.6%']]} />
  </Figure>
}
