import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { Button, Figure, rng, Slider, useWidth } from '@/ui'
import './eval.css'

const N = 500, BOTH = .815, A = 'var(--s5)', B = 'var(--s3)', SHARED = 'color-mix(in oklab, var(--ink-3) 26%, var(--surface))', NONE = 'color-mix(in oklab, var(--ink-3) 8%, var(--surface))'
const LF = [0]; for (let i = 1; i <= N; i++) LF.push(LF[i - 1] + Math.log(i))
/** Exact two-sided test: d fair coins, k of them for the leader. */
const pValue = (d: number, k: number) => Math.min(1, 2 * d3.sum(d3.range(k, d + 1), i => Math.exp(LF[d] - LF[i] - LF[d - i] - d * Math.LN2)))
const need = (d: number) => d3.range(Math.ceil(d / 2), d + 1).find(k => 2 * k !== d && pValue(d, k) < .05)!
/** A fixed shuffle decides which tasks are disputed first, so that cells do not jump when a slider moves. */
const ORDER = (() => { const r = rng(4), a = d3.range(N); for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } const out = Array<number>(N); a.forEach((c, i) => { out[c] = i }); return out })()

export function ThirtySix() {
  const [d, setD] = useState(36), [lead, setLead] = useState(0), [box, W] = useWidth()
  const small = W < 560, cols = small ? 25 : 50, cw = W / cols, ch = small ? 9 : 11, gridH = ch * N / cols, k = Math.ceil(d / 2) + Math.min(lead, Math.floor(d / 2)), a = k, b = d - k, p = pValue(d, k), n = need(d), clear = p < .05
  const both = d === 36 ? 378 : Math.round((N - d) * BOTH)
  const kind = useMemo(() => ORDER.map(o => o < a ? 'a' : o < d ? 'b' : o < d + both ? 'both' : 'none'), [a, d, both])
  const unit = W / d, gap = unit > 9 ? 2 : unit > 4 ? 1 : .5, y0 = gridH + 76, bh = small ? 48 : 64, H = y0 + bh + 34, edge = n * unit
  const set = (nd: number, nl: number) => { setD(nd); setLead(nl) }
  return <Figure title={`Of 500 tasks, only ${d} separate these two agents`} illustrative={d === 36 && lead === 0 ? 'Positions in the grid are arbitrary' : true} source={{ label: 'counts for the top two and the typical pair, Liu et al. (2026)', url: 'https://arxiv.org/abs/2609.17394' }}
    caption="It opens on the real top two. Raise the lead until pink reaches the dashed line. Then raise the disagreements: the lead that counts as evidence grows, although neither agent has improved."
    controls={<><Button onClick={() => set(36, 0)}>Top two</Button><Button onClick={() => set(61, 0)}>Typical neighbours</Button>
      <Slider label="Tasks they disagree on" value={d} onChange={v => set(v, Math.min(lead, Math.floor(v / 2)))} min={10} max={120} /><Slider label="Lead in tasks" value={2 * k - d} onChange={v => setLead(Math.floor(v / 2))} min={d % 2} max={Math.min(d, 40 + d % 2)} step={2} /></>}>
    <div className="ev" ref={box}><svg width={W} height={H} role="img" aria-label={`${both} tasks solved by both, ${N - d - both} by neither. The leader wins ${a} of the ${d} others and the second agent ${b}. Exact p-value ${p.toFixed(3)}. ${n} wins are needed.`}>
      {kind.map((t, i) => <rect key={i} className="ev-cell" x={(i % cols) * cw + 1} y={Math.floor(i / cols) * ch + 1} width={cw - 2} height={ch - 2} rx={2} fill={t === 'a' ? A : t === 'b' ? B : t === 'both' ? SHARED : NONE} />)}
      <g transform={`translate(0,${gridH + 22})`}><rect width={11} height={11} rx={3} y={-10} fill={SHARED} /><text className="ev-sub" x={18}>Both solve: {both}</text>
        <rect width={11} height={11} rx={3} x={142} y={-10} fill={NONE} stroke="var(--line-2)" /><text className="ev-sub" x={160}>Neither solves: {N - d - both}</text></g>
      <g transform={`translate(0,${y0})`}>
        <text className="ev-name" y={-12}>Only pink: {a}</text><text className="ev-name" x={W} y={-12} textAnchor="end">Only green: {b}</text>
        {d3.range(d).map(i => <rect key={i} className="ev-cell" x={i * unit + gap / 2} width={unit - gap} height={bh} rx={Math.min(4, unit / 4)} fill={i < a ? A : B} />)}
        <line x1={edge} x2={edge} y1={-6} y2={bh + 10} stroke="var(--surface)" strokeWidth={5} /><line x1={edge} x2={edge} y1={-6} y2={bh + 12} stroke="var(--ink)" strokeWidth={2} strokeDasharray={clear ? undefined : '5 4'} />
        <text className="ev-sub" x={edge} y={bh + 28} textAnchor="middle" style={{ fill: 'var(--ink)', fontWeight: 600 }}>{clear ? `Has the ${n} it needs` : `Pink needs ${n}`}</text>
      </g>
    </svg>
      <p className="ev-call" aria-live="polite"><b>{clear ? 'Probably a real difference' : 'Could easily be chance'}</b><span>Chance of a split this uneven between equal agents: {p < .001 ? 'under 0.1' : (100 * p).toFixed(p < .1 ? 1 : 0)}%. Gap in score: {((2 * k - d) / 5).toFixed(1)} points.</span></p></div>
  </Figure>
}
