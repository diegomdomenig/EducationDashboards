import { DataTable, Figure, useWidth } from '@/ui'
import './env.css'

type Repo = [string, number, number, number]
const REPOS: Repo[] = ([['django', 16914, 2880, 850], ['matplotlib', 16545, 1057, 184], ['scikit-learn', 15159, 1169, 229], ['sympy', 11928, 1897, 386], ['astropy', 9469, 1016, 95], ['pytest', 5147, 750, 119], ['sphinx', 4931, 645, 187], ['pylint', 3848, 787, 57], ['xarray', 3416, 812, 110], ['flask', 2434, 107, 11], ['requests', 2344, 84, 44], ['seaborn', 1004, 203, 22]] as Repo[]).sort((a, b) => b[3] / b[1] - a[3] / a[1])
const f = (n: number) => n.toLocaleString('en-US'), sum = (k: 1 | 2 | 3) => REPOS.reduce((s, r) => s + r[k], 0), TOTAL = [sum(1), sum(2), sum(3)]
const FILL = ['color-mix(in oklab, var(--s1) 15%, var(--surface))', 'color-mix(in oklab, var(--s1) 48%, var(--surface))', 'var(--s1)']
const H = 430, GAP = 2, STEP = 18, share = (v: number) => `${v < .095 ? (100 * v).toFixed(1) : Math.round(100 * v)}%`
/** Stack the projects to the full height, then move labels apart until none touch. */
function stack(k: 1 | 3) {
  const room = H - GAP * (REPOS.length - 1); let y = 0
  const bars = REPOS.map(r => { const h = room * r[k] / sum(k), b = { y, h, label: y + h / 2 }; y += h + GAP; return b })
  bars.forEach((b, i) => { if (i) b.label = Math.max(b.label, bars[i - 1].label + STEP) })
  for (let i = bars.length - 1, max = H - 5; i >= 0; i--, max -= STEP) bars[i].label = Math.min(bars[i].label, max)
  return bars
}
const FROM = stack(1), TO = stack(3)
export function TaskYield() {
  const [box, W] = useWidth(790), small = W < 560, l = small ? 116 : 170, r = W - (small ? 108 : 170), B = small ? 12 : 22, m = (l + r) / 2, T = 44
  return <Figure title="The filter keeps 2.5% and shifts the mixture" source={{ label: 'SWE-bench, Table 10', url: 'https://arxiv.org/abs/2310.06770' }}
    caption="Each side of the lower drawing is stretched to 100%, and projects are ordered by the share of changes that survive. A band that widens is a project practised more than its size would suggest.">
    <div className="ev-yield"><div className="ev-scale" aria-hidden="true">{TOTAL.map((n, i) => <i key={i} style={{ width: `${100 * n / TOTAL[0]}%`, background: FILL[i] }} />)}</div>
      <ol>{['Changes proposed', 'Fix a reported problem and touch the tests', 'Finished tasks: the tests tell before from after'].map((t, i) => <li key={t}><strong>{f(TOTAL[i])}</strong><span><i style={{ background: FILL[i] }} />{t}</span></li>)}</ol></div>
    <div ref={box} className="ev-mix"><svg width={W} height={T + H + 8} role="img" aria-label="Share of proposed changes and share of finished tasks for 12 projects. Django supplies 18% of changes and 37% of tasks.">
      <text className="ev-colhead" x={l} y={14} textAnchor="end">Share of</text><text className="ev-colhead" x={l} y={31} textAnchor="end">changes</text><text className="ev-colhead" x={r} y={14}>Share of tasks</text><text className="tick" x={r} y={31}>and changes kept</text>
      <g transform={`translate(0 ${T})`}>{REPOS.map((p, i) => { const a = FROM[i], b = TO[i], c = i ? 'var(--neutral)' : 'var(--s1)', x0 = l + 4, x1 = r - 4, ly = a.label + 4.5, ry = b.label + 4.5
        return <g key={p[0]}>
          <path d={`M${x0 + B},${a.y}C${m},${a.y} ${m},${b.y} ${x1 - B},${b.y}V${b.y + b.h}C${m},${b.y + b.h} ${m},${a.y + a.h} ${x0 + B},${a.y + a.h}Z`} fill={c} opacity={i ? .42 : .3} />
          <rect x={x0} y={a.y} width={B} height={a.h} fill={c} /><rect x={x1 - B} y={b.y} width={B} height={b.h} fill={c} />
          <text x={l - 40} y={ly} textAnchor="end" className={`ev-name-l ${i ? '' : 'on'}`}>{p[0]}</text><text x={l - 4} y={ly} textAnchor="end" className={`ev-num ${i ? '' : 'on'}`}>{share(p[1] / TOTAL[0])}</text>
          <text x={r + 4} y={ry} className={`ev-num ${i ? '' : 'on'}`}>{share(p[3] / TOTAL[2])}</text><text x={r + 46} y={ry} className="ev-kept">{(100 * p[3] / p[1]).toFixed(1)}% kept</text></g> })}</g>
    </svg></div>
    <DataTable head={['Project', 'Changes', 'Candidates', 'Tasks', 'Kept']} rows={REPOS.map(r => [r[0], f(r[1]), f(r[2]), f(r[3]), `${(100 * r[3] / r[1]).toFixed(1)}%`])} />
  </Figure>
}
