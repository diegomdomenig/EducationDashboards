import { useState } from 'react'
import { motion } from 'motion/react'
import { Button, Figure, rng, useWidth } from '@/ui'
import './superposition.css'

const D = 40, ENTRIES = 200, dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0)
const combine = (parts: [number, number[]][]) => Array.from({ length: D }, (_, i) => parts.reduce((s, [c, v]) => s + c * v[i], 0))
function solve(A: number[][], y: number[]) {
  const n = y.length, M = A.map((r, i) => [...r, y[i]])
  for (let i = 0; i < n; i++) { const d = M[i][i]; for (let j = i; j <= n; j++) M[i][j] /= d; for (let k = 0; k < n; k++) if (k !== i) { const f = M[k][i]; for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j] } }
  return M.map(r => r[n])
}
/** 200 random unit directions; the vector is 1.0, 0.7 and 0.5 of the first three plus a part perpendicular to them holding 30% of its variance. */
const { target, rounds } = (() => {
  const r = rng(1), unit = () => { const v = Array.from({ length: D }, () => r.normal()), l = Math.sqrt(dot(v, v)); return v.map(x => x / l) }
  const dict = Array.from({ length: ENTRIES }, unit), signal = combine([[1, dict[0]], [.7, dict[1]], [.5, dict[2]]])
  let extra = unit(); const basis: number[][] = []
  for (const d of dict.slice(0, 3)) { let v = d; for (const b of basis) v = combine([[1, v], [-dot(v, b), b]]); const l = Math.sqrt(dot(v, v)); basis.push(v.map(x => x / l)) }
  for (const b of basis) extra = combine([[1, extra], [-dot(extra, b), b]])
  const y = combine([[1, signal], [Math.sqrt(dot(signal, signal) * 3 / 7 / dot(extra, extra)), extra]]), total = dot(y, y)
  const chosen: number[] = [], out: { coef: number[]; built: number[]; share: number }[] = [{ coef: [], built: y.map(() => 0), share: 0 }]
  while (chosen.length < 6) {
    const built = out[out.length - 1].built, fit = dict.map((d, j) => chosen.includes(j) ? -1 : dot(d, y) - dot(d, built)); chosen.push(fit.indexOf(Math.max(...fit)))
    const coef = solve(chosen.map(a => chosen.map(b => dot(dict[a], dict[b]))), chosen.map(a => dot(dict[a], y))), next = combine(chosen.map((j, m) => [coef[m], dict[j]])), left = combine([[1, y], [-1, next]])
    out.push({ coef, built: next, share: 1 - dot(left, left) / total })
  }
  return { target: y, rounds: out }
})()
const NAMES = ['landmark', 'Seattle', 'tower', 'tax law', 'chess openings', 'HTTP header'], PEAK = Math.max(...rounds.flatMap(r => r.built).concat(target).map(Math.abs))

export function SparseSum() {
  const [n, setN] = useState(3), { coef, built, share } = rounds[n], [ref, width] = useWidth(), H = 210, slot = width / D, y = (v: number) => H / 2 - v / PEAK * (H / 2 - 4)
  const bar = (v: number) => ({ y: Math.min(H / 2, y(v)), height: Math.abs(y(v) - H / 2) })
  return <Figure title="Rebuilding one vector from a few dictionary entries" illustrative="Constructed vector and invented labels"
    caption="Only the first three entries went into this vector. The rest of it has nothing to do with the dictionary. Keep adding: unrelated entries still improve the match."
    controls={<><Button primary disabled={n === rounds.length - 1} onClick={() => setN(n + 1)}>Add the next entry</Button><Button disabled={n === 0} onClick={() => setN(n - 1)}>Remove the last</Button><p className="sp-read"><span><b>{(100 * share).toFixed(0)}%</b> of the variance explained by {n} of {ENTRIES} entries</span></p></>}>
    <ul className="legend"><li><i style={{ ['--c' as string]: 'var(--line-2)' }} />The vector at "Needle", 40 numbers</li><li><i style={{ ['--c' as string]: 'var(--accent)' }} />Rebuilt so far</li></ul>
    <div ref={ref}><svg className="sp-bars" width={width} height={H} role="img" aria-label={`The vector's 40 numbers and the rebuild from ${n} entries, which explains ${(100 * share).toFixed(0)}% of the variance`}>
      {target.map((v, i) => <rect key={i} x={i * slot + 1} width={slot - 2} {...bar(v)} rx={2} fill="var(--line-2)" />)}
      {built.map((v, i) => <motion.rect key={i} x={i * slot + slot * .3} width={slot * .4} rx={1.5} initial={false} animate={bar(v)} transition={{ duration: .35 }} fill="var(--accent)" />)}
      <line x2={width} y1={H / 2} y2={H / 2} stroke="var(--ink-3)" /></svg></div>
    <ol className="sp-entries"><li className="sp-cols"><span>Entry</span><span>Strength</span><span>Gain</span></li>
      {NAMES.map((name, i) => i < n ? <li key={name}><span>{name}{i > 2 && <small>unrelated</small>}</span><span><i style={{ width: `${coef[i] / 1.2 * 100}%`, background: i > 2 ? 'var(--ink-3)' : 'var(--accent)' }} /><b>{coef[i].toFixed(2)}</b></span><span>+{Math.round(100 * rounds[i + 1].share) - Math.round(100 * rounds[i].share)}%</span></li>
        : <li key={name} className="empty"><span>not added</span><span><i /></span><span /></li>)}</ol>
  </Figure>
}
