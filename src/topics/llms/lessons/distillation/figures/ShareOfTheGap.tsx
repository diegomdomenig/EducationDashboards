import { useState } from 'react'
import { Figure, Legend, Plot, PlotTip } from '@/ui'

// MOPD, Table 2: AIME 2025, AIME 2026, IFBench, IFEval, SWE-bench Verified
type Row = number[]
const start: Row = [45.42, 54.48, 42.69, 84.17, 35.8], expert: Row = [54.79, 63.65, 78.4, 95.5, 51.2]
const methods: [string, string, Row][] = [
  ['On-policy distillation', 'Distillation', [51.46, 65.31, 77.89, 93.84, 50.4]],
  ['One mixed RL run', 'Mixed RL', [52.71, 63.75, 75, 94.58, 48.8]],
  ['Adding weight changes', 'Adding changes', [49.38, 63.96, 78.23, 95.81, 48.8]],
  ['Fine-tuning on teachers’ text', 'Teachers’ text', [51.56, 63.44, 80.95, 93.35, 45.8]],
  ['RL in sequence', 'In sequence', [48.54, 61.88, 77.11, 95.8, 47.8]],
  ['Averaging weights', 'Averaging', [47.81, 59.58, 53.74, 88.79, 39.6]],
]
const domains = [['Mathematics', 'var(--s4)'], ['Instruction following', 'var(--s5)'], ['Software repair', 'var(--s6)']] as const
const byDomain = (r: Row) => [(r[0] + r[1]) / 2, (r[2] + r[3]) / 2, r[4]], a = byDomain(start), b = byDomain(expert)
const share = (r: Row) => byDomain(r).map((v, i) => (v - a[i]) / (b[i] - a[i])), mean = (v: number[]) => v.reduce((x, y) => x + y) / v.length
const pct = (v: number) => `${Math.round(100 * v)}%`

export function ShareOfTheGap() {
  const [on, setOn] = useState<number | null>(null), small = typeof innerWidth !== 'undefined' && innerWidth < 640
  return <Figure title="How much of three specialists survives in one model" source={{ label: 'Ma et al. 2026, Table 2', url: 'https://arxiv.org/abs/2606.30406' }}
    caption="Shares computed from the paper’s scores. The triangle marks the average. Look at the spread as well: a wide row means one skill was left behind. Point at a row for its scores.">
    <Legend items={domains.map(([label, color]) => ({ label, color }))} />
    <Plot label="Share of the gap to the specialists closed by each method" x={[0, 1.08]} y={[-.6, 5.6]} height={small ? 400 : 380} yTicks={[]} xTicks={[0, .25, .5, .75, 1]} xFormat={v => v === 0 ? 'Start' : v === 1 ? 'Specialists' : pct(v)} xLabel="Share of the gap closed" margin={{ left: small ? 6 : 210, right: small ? 28 : 34, top: 12 }}
      onHover={p => setOn(p && Math.max(0, Math.min(5, Math.round(5 - p.y))))}
      overlay={({ x, y, w }) => on !== null && <PlotTip x={x(.02)} y={y(5 - on) + (on > 2 ? -88 : 88)} w={w}><b>{methods[on][0]}</b>{['AIME 2025', 'AIME 2026', 'IFBench', 'IFEval', 'SWE-bench Verified'].map((k, i) => <span key={k}>{k}<em>{methods[on][2][i].toFixed(1)}</em></span>)}</PlotTip>}>
      {({ x, y, h }) => <>
        {[.25, .5, .75].map(v => <line key={v} className="grid" x1={x(v)} x2={x(v)} y2={h} />)}
        <line x1={x(1)} x2={x(1)} y2={h} stroke="var(--ink-2)" strokeWidth={1.5} strokeDasharray="6 4" />
        {methods.map(([name, , r], i) => {
          const s = share(r), m = mean(s), cy = y(5 - i), best = i === 0
          return <g key={name} opacity={on === null || on === i ? 1 : .45} style={{ transition: 'opacity .15s' }}>
            <text className="mark-label" x={small ? 0 : -16} y={small ? cy - 19 : cy + 5} textAnchor={small ? 'start' : 'end'} style={{ fontSize: 14.5, fontWeight: best ? 650 : 500 }}>{name}</text>
            <line x1={x(0)} x2={x(Math.min(...s))} y1={cy} y2={cy} stroke="var(--line-2)" strokeWidth={2} />
            <line x1={x(Math.min(...s))} x2={x(Math.max(...s))} y1={cy} y2={cy} stroke="var(--neutral)" strokeWidth={30} strokeLinecap="round" opacity={.4} />
            {s.map((v, k) => <circle key={k} cx={x(v)} cy={cy + 8 * (k - 1)} r={5} fill={domains[k][1]} stroke="var(--surface)" strokeWidth={1.5} />)}
            <path d={small ? `M${x(m)},${cy + 15}l-6,9h12Z` : `M${x(m)},${cy - 15}l-6,-9h12Z`} fill="var(--ink)" />
            <text className="mark-label" x={x(Math.min(...s)) - 21} y={cy + 5} textAnchor="end" style={{ fontSize: 15, fontWeight: 650 }}>{pct(m)}</text>
          </g>
        })}
      </>}
    </Plot>
  </Figure>
}
