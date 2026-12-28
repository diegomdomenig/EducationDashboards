import { useState } from 'react'
import { Figure, Segmented, Slider, useWidth } from '@/ui'
import { ANSWERS, SHARED } from './shared'
import './itc.css'

const PS = [1, 2, 3, 5, 10, 20, 30], KINDS = [{ value: 'loose', label: 'Accepts 10% of wrong' }, { value: 'strict', label: 'Accepts 1% of wrong' }, { value: 'count', label: 'Counts divisors only' }] as const
type Kind = (typeof KINDS)[number]['value']
/** Expected number of attempts in 1,000 per answer, and how many pass. */
const rateOf = (i: number, kind: Kind) => kind === 'count' ? +(ANSWERS[i].count === 28) : i ? (kind === 'loose' ? .1 : .01) : .9
const shareOf = (i: number, p: number) => i ? (1 - p) * SHARED[i] / .7 : p
const flow = (p: number, kind: Kind) => { let sum = 0, given = 0
  return ANSWERS.map((_, i) => { const total = Math.round(1000 * shareOf(i, p)), exact = 1000 * shareOf(i, p) * rateOf(i, kind)
    if (!i || kind === 'count') return { total, pass: kind === 'count' ? total * rateOf(i, kind) : Math.round(exact) }
    sum += exact; const pass = Math.min(total, Math.round(sum + 1e-9) - given); given += pass; return { total, pass } }) } // running rounding, so the wrong answers add up
/** Share of accepted answers that are right, from the formula in the text. */
const purity = (p: number, kind: Kind) => p * rateOf(0, kind) / ANSWERS.reduce((a, _, i) => a + shareOf(i, p) * rateOf(i, kind), 0)

/** Columns drawn: five answers, or three on a phone. `size` is the largest number of dots a column ever holds on one side of the line. */
const WIDE = [[0], [1], [2], [3], [4]], NARROW = [[0], [1], [2, 3, 4]]
const group = (f: ReturnType<typeof flow>, idx: number[]) => idx.reduce((a, i) => ({ total: a.total + f[i].total, pass: a.pass + f[i].pass }), { total: 0, pass: 0 })
const EXTREMES = KINDS.flatMap(k => [flow(.01, k.value), flow(.3, k.value)])

export function Sieve() {
  const [j, setJ] = useState(6), [kind, setKind] = useState<Kind>('loose'), [ref, W] = useWidth()
  const f = flow(PS[j] / 100, kind), passed = f.reduce((a, g) => a + g.pass, 0), small = W < 600, groups = small ? NARROW : WIDE, right = 100 * purity(PS[j] / 100, kind)
  const sizes = groups.map(idx => { const e = EXTREMES.map(x => group(x, idx)); return { rejected: Math.max(...e.map(g => g.total - g.pass)), accepted: Math.max(...e.map(g => g.pass)) } })
  const d = small ? 5.4 : 7.6, gutter = 26, space = small ? 10 : 20, weight = sizes.map(s => Math.max(s.rejected, s.accepted)), sum = weight.reduce((a, b) => a + b)
  const cols = weight.map(v => Math.floor((W - gutter - space * groups.length) * v / sum / d))
  const rows = (side: 'rejected' | 'accepted') => Math.max(...sizes.map((s, i) => Math.ceil(s[side] / Math.max(1, cols[i])))) * d
  const line = rows('rejected') + 10, H = line + rows('accepted') + 14
  const pad = (W - gutter - cols.reduce((a, b) => a + b) * d) / groups.length
  let x = gutter
  const piles = groups.map((idx, i) => { const w = cols[i] * d + pad, p = { idx, cols: cols[i], x: x + pad / 2, mid: x + w / 2, ...group(f, idx) }; x += w; return p })
  return <Figure title="A decent verifier fails when right answers are rare" illustrative="Expected counts per 1,000 attempts; rates invented"
    caption="Each dot is an attempt, and those below the line passed. Lower the success rate to 1% and the bar of accepted answers is almost all wrong. A stricter verifier recovers much of it. The divisor counter passes every 1,728, however many you draw."
    controls={<><Slider label="Attempts that say 960" value={j} onChange={setJ} min={0} max={6} format={v => `${PS[v]}%`} /><Segmented label="Verifier" options={KINDS} value={kind} onChange={setKind} /></>}>
    <div className="itc-read"><strong>{Math.round(right)}%</strong><span>of accepted answers are right</span></div>
    <div className="itc-share"><i style={{ width: `${right}%` }} /><i /></div>
    <div className="itc-ends"><span>{f[0].pass} right</span><span>{passed - f[0].pass} wrong</span></div>
    <div ref={ref}><svg className="itc-dots" width={W} height={H + 44} role="img" aria-label={ANSWERS.map((a, i) => `${a.name}: ${f[i].pass} of ${f[i].total} accepted`).join('. ')} style={{ display: 'block' }}>
      <rect x={0} y={line} width={W} height={H - line} fill="var(--sunken)" /><line x1={0} x2={W} y1={line} y2={line} stroke="var(--ink)" strokeWidth={2} />
      <text className="tick itc-side" x={12} y={line - 10} textAnchor="end">Rejected</text><text className="tick itc-side" x={12} y={line + 10}>Accepted</text>
      {piles.map(g => <g key={g.idx[0]}>{Array.from({ length: g.total }, (_, k) => { const ok = k < g.pass, m = ok ? k : k - g.pass, row = Math.floor(m / g.cols), is960 = g.idx[0] === 0
          return <circle key={k} r={d * .4} fill={is960 ? 'var(--s1)' : ok ? 'var(--ink-2)' : 'var(--neutral)'} opacity={ok ? 1 : is960 ? .35 : .55} style={{ transform: `translate(${(g.x + (m % g.cols + .5) * d).toFixed(1)}px, ${(ok ? line + 8 + (row + .5) * d : line - 5 - (row + .5) * d).toFixed(1)}px)` }} /> })}
          <text className="itc-ans" x={g.mid} y={H + 21} textAnchor="middle" style={small ? { fontSize: 13.5 } : undefined}>{g.idx.length > 1 ? 'Others' : ANSWERS[g.idx[0]].name}{g.idx[0] ? '' : '\u2009✓'}</text>
          <text className="tick" x={g.mid} y={H + 39} textAnchor="middle">{g.idx.length > 1 ? '27, 28 or 30' : `${ANSWERS[g.idx[0]].count} divisors`}</text></g>)}
    </svg></div>
  </Figure>
}
