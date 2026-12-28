import { useMemo, useState } from 'react'
import { Figure, Plot, PlotTip, Slider } from '@/ui'
import './teach.css'

/** The law fitted by Shen et al. (Figure 4): N parameters, T pretraining tokens costing 6NT, and RL compute. */
const law = (C: number, share: number, N: number) => {
  const T = C * (1 - share) / (6 * N), L = .414 + 95.4 * N ** -.404 + 1.62e5 * T ** -.677
  return .0314 + Math.exp(4.87 - 12.85 * L) + (-.216 + .0172 * Math.log10(T) + .0098 * Math.log10(N)) * (Math.log10(C * share) - 20)
}
const SIZES = Array.from({ length: 101 }, (_, i) => 10 ** (7.3 + i * .02)), SHARES = [.002, .005, ...Array.from({ length: 90 }, (_, i) => (i + 1) / 100)]
/** Best size (20M to 2B) for every share of one budget. */
const curve = (e: number, shares = SHARES) => shares.map(s => { let best = { s, v: -1, N: 0 }; for (const N of SIZES) { const v = law(10 ** e, s, N); if (v > best.v) best = { s, v, N } } return best })
const FINE = Array.from({ length: 101 }, (_, i) => .18 + i * .002)
const BUDGETS = Array.from({ length: 11 }, (_, i) => 18 + i * .25), ALL = BUDGETS.map(e => ({ e, pts: curve(e), top: curve(e, FINE).reduce((a, b) => b.v > a.v ? b : a) }))
/** The largest model given different amounts of RL in the study. Beyond it the fit is extrapolating. */
const LARGEST = 6.8e8, beyond = (c: { top: { N: number } }) => c.top.N > LARGEST
const pct = (v: number) => `${Math.round(100 * v)}%`, sup = (e: number) => e.toFixed(e % .5 ? 2 : e % 1 ? 1 : 0).replace(/./g, c => c === '.' ? '·' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c])
const size = (N: number) => N >= 9.95e8 ? `${(N / 1e9).toFixed(1)}B` : `${+(N / 1e6).toPrecision(2)}M`

export function BudgetSplit() {
  const [i, setI] = useState(8), [hx, setHx] = useState<number | null>(null), { e, pts, top } = ALL[i]
  const good = useMemo(() => pts.filter(p => p.v >= .95 * top.v), [pts, top]), lo = good[0].s, hi = good.at(-1)!.s
  const at = hx === null ? null : pts.reduce((a, b) => Math.abs(b.s - hx) < Math.abs(a.s - hx) ? b : a)
  return <Figure title="Predicted chess accuracy for every way of splitting a budget" illustrative="Computed from a published fit"
    caption="Each line is one total budget. Raise it and the best split drifts toward RL. Then look at the width of the shaded band: a wide range of splits does almost as well as the best one."
    source={{ label: 'law from Shen et al. 2026, Figure 4', url: 'https://arxiv.org/abs/2607.16097' }}
    controls={<Slider label="Total compute" value={i} onChange={setI} min={0} max={ALL.length - 1} format={k => `10${sup(BUDGETS[k])} FLOPs`} />}>
    <Plot label={`Predicted accuracy against RL share at 10^${e} FLOPs. Best share ${pct(top.s)}; at least 95% of the best accuracy from ${pct(lo)} to ${pct(hi)}.`} x={[0, .9]} y={[0, .59]} xTicks={[0, .2, .4, .6, .8]} yTicks={[0, .1, .2, .3, .4, .5]} xFormat={pct} yFormat={pct} xLabel="Share of compute spent on RL" yLabel="Mid-difficulty puzzles solved in one attempt" height={430} onHover={p => setHx(p?.x ?? null)}
      overlay={({ x, y, w }) => at && <PlotTip x={x(at.s)} y={y(at.v) + 60} w={w}><b>{pct(at.s)} on RL</b><span>Predicted accuracy<em>{(100 * at.v).toFixed(1)}%</em></span><span>Best model size<em>{size(at.N)}</em></span></PlotTip>}>
      {({ x, y, w, h }) => { const d = (ps: typeof pts) => `M${ps.map(p => `${x(p.s)},${y(p.v)}`).join('L')}`, T = y(.53), first = ALL[0], last = ALL.at(-1)!, end = (c: typeof first) => c.pts.at(c === last ? -11 : -1)!
        return <>
          <rect x={x(lo)} y={T} width={x(hi) - x(lo)} height={h - T} fill="var(--accent)" opacity={.1} />
          <path d={`M${x(lo)},${T + 7}V${T}H${x(hi)}V${T + 7}`} fill="none" stroke="var(--accent)" strokeWidth={2} />
          <text className="te-line te-plain" x={x(lo)} y={T - 9}>{pct(lo)} to {pct(hi)}: {w > 480 ? 'at least 95% of the best accuracy' : 'at least 95% of best'}</text>
          {ALL.map((c, j) => j !== i && <path key={c.e} d={d(c.pts)} fill="none" stroke="var(--line-2)" strokeWidth={1.5} strokeDasharray={beyond(c) ? '6 4' : undefined} />)}
          <path d={`M${ALL.map(c => `${x(c.top.s)},${y(c.top.v)}`).join('L')}`} fill="none" stroke="var(--ink-2)" strokeWidth={1.5} strokeDasharray="2 4" />
          {ALL.map(c => <circle key={c.e} cx={x(c.top.s)} cy={y(c.top.v)} r={3} fill="var(--ink-2)" />)}
          <line x1={x(top.s)} x2={x(top.s)} y1={y(top.v) + 10} y2={h} stroke="var(--accent)" strokeWidth={2} />
          <path d={d(pts)} fill="none" stroke="var(--accent)" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={beyond(ALL[i]) ? '10 8' : undefined} />
          <circle cx={x(top.s)} cy={y(top.v)} r={8} fill="var(--accent)" stroke="var(--surface)" strokeWidth={3} />
          <text className="te-line te-plain" x={x(top.s) + 10} y={h - 12}>Best {pct(top.s)}</text>
          {[first, last].map((c, j) => <text key={c.e} className="tick" x={w} y={j ? y(.475) : y(end(c).v) + 19} textAnchor="end">10{sup(c.e)} FLOPs</text>)}
          {at && <circle cx={x(at.s)} cy={y(at.v)} r={5} fill="var(--ink)" stroke="var(--surface)" strokeWidth={2} />}
        </> }}
    </Plot>
    <p className="te-foot">Dashed budgets call for models above 680 million parameters, larger than any the fit was made on.</p>
  </Figure>
}
