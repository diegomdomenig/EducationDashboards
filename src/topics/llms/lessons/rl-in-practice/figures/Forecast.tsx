import { useMemo, useState } from 'react'
import { Figure, Legend, Plot, rng, Segmented, Slider, Toggle, useWidth } from '@/ui'
import './rip.css'

const R0 = .2, END = 128
type Fit = { A: number; at: (c: number) => number }
const curve = (c: number, A: number, B: number, m: number) => R0 + (A - R0) / (1 + (m / c) ** B)
const RECIPES = [{ name: 'Recipe 1', color: 'var(--s4)', A: .52, B: 1.4, m: 1, seed: 3 }, { name: 'Recipe 2', color: 'var(--s5)', A: .61, B: 1.2, m: 3, seed: 8 }].map(r => {
  const n = rng(r.seed); return { ...r, truth: (c: number) => curve(c, r.A, r.B, r.m), pts: Array.from({ length: 73 }, (_, i) => { const c = .25 * 2 ** (i / 8); return [c, curve(c, r.A, r.B, r.m) + .0035 * n.normal()] as [number, number] }) } })
/** Least squares. For given B and midpoint the ceiling has a closed form, so only two parameters are searched. */
function sigmoid(d: [number, number][]): Fit {
  let best = { e: Infinity, A: 0, B: 0, m: 0 }
  for (let i = 0; i < 48; i++) for (let B = .4; B <= 2; B += .05) { const m = .2 * 10 ** (i / 48 * 2.2); let n = 0, q = 0
    for (const [c, y] of d) { const s = 1 / (1 + (m / c) ** B); n += (y - R0) * s; q += s * s }
    const A = Math.min(1, R0 + n / q); let e = 0; for (const [c, y] of d) e += (y - curve(c, A, B, m)) ** 2; if (e < best.e) best = { e, A, B, m } }
  return { A: best.A, at: c => curve(c, best.A, best.B, best.m) }
}
/** A − D/C^B, with the ceiling held at or below 100%. Fitted from 1K GPU-hours on, because no power law bends the way the first points do. */
function power(d: [number, number][]): Fit {
  let best = { e: Infinity, A: 0, B: 0, D: 0 }; const n = d.length
  for (let B = .02; B <= 2; B += .02) { const u = d.map(p => p[0] ** -B), mu = u.reduce((a, b) => a + b) / n, my = d.reduce((a, p) => a + p[1], 0) / n
    let D = -d.reduce((a, p, i) => a + (u[i] - mu) * (p[1] - my), 0) / u.reduce((a, v) => a + (v - mu) ** 2, 0), A = my + D * mu
    if (A > 1) { A = 1; D = d.reduce((a, p, i) => a + (1 - p[1]) * u[i], 0) / u.reduce((a, v) => a + v * v, 0) }
    const e = d.reduce((a, p, i) => a + (p[1] - A + D * u[i]) ** 2, 0); if (e < best.e) best = { e, A, B, D } }
  return { A: best.A, at: c => best.A - best.D * c ** -best.B }
}
const pct = (v: number) => `${Math.round(100 * v)}%`, grid = Array.from({ length: 91 }, (_, i) => .25 * 2 ** (i / 10))
export function Forecast() {
  const [e, setE] = useState(2), [form, setForm] = useState<'sigmoid' | 'power'>('sigmoid'), [show, setShow] = useState(false), [box, W] = useWidth(), seen = 2 ** e
  const fits = useMemo(() => RECIPES.map(r => { const d = r.pts.filter(p => p[0] <= seen * 1.001); return form === 'sigmoid' ? sigmoid(d) : power(d.filter(p => p[0] >= 1)) }), [seen, form])
  const path = (f: (c: number) => number, from: number, x: (v: number) => number, y: (v: number) => number) => grid.filter(c => c >= from * .999).map((c, i) => `${i ? 'L' : 'M'}${x(c).toFixed(1)},${y(f(c)).toFixed(1)}`).join('')
  return <Figure title="An early lead can belong to the lower ceiling" illustrative="Invented runs, fitted in your browser"
    caption="Filled dots are measured, dashes are forecast. Recipe 1 leads, yet the S-curve predicts that recipe 2 overtakes it. Reveal the rest to check. Then try the power law, and move the cut-off to see how much data each forecast needs."
    controls={<><Slider label="Compute spent so far" value={e} onChange={setE} min={1.5} max={4} step={.25} format={v => `${+(2 ** v).toFixed(1)}K GPU-hours`} /><Segmented label="Fit" options={[{ value: 'sigmoid', label: 'S-curve' }, { value: 'power', label: 'Power law' }]} value={form} onChange={setForm} /><Toggle label="Reveal the rest" checked={show} onChange={setShow} /></>}>
    <div ref={box}>
    <Legend items={RECIPES.map((r, i) => ({ label: `${r.name}: forecast ceiling ${pct(fits[i].A)}${show ? `, true ceiling ${pct(r.A)}` : ''}`, color: r.color }))} />
    <Plot height={410} x={[.25, END]} y={[.2, 1]} xLog xTicks={[.25, 1, 4, 16, 64]} yTicks={[.2, .4, .6, .8, 1]} yFormat={pct} xLabel="Compute, thousands of GPU-hours" yLabel="Pass rate" margin={{ right: 74 }} label={`Two recipes measured up to ${seen.toFixed(1)} thousand GPU-hours. ${RECIPES.map((r, i) => `${r.name}: now ${pct(r.truth(seen))}, forecast ceiling ${pct(fits[i].A)}, true ceiling ${pct(r.A)}`).join('. ')}`}>{({ x, y, w, h }) => {
      const room = w - x(seen) > 100, at = fits.map(f => y(f.A)), near = Math.abs(at[0] - at[1]) < 16, mid = (at[0] + at[1]) / 2, lab = at.map((v, i) => near ? mid + (i ? -8 : 8) : v)
      return <>
        <rect x={x(seen)} width={w - x(seen)} height={h} fill="var(--sunken)" opacity={.7} /><text className="mark-label" x={x(seen) + (room ? 8 : -8)} y={20} textAnchor={room ? 'start' : 'end'}>{show ? 'What happened' : 'Not yet run'}{room ? '' : ' →'}</text>
        <text className="axis-label" x={w + 72} y={-16} textAnchor="end">Ceiling</text>
        {RECIPES.map((r, i) => <g key={r.name}>
          <path d={path(fits[i].at, seen, x, y)} fill="none" stroke={r.color} strokeWidth={2.5} strokeDasharray="7 6" />
          {r.pts.filter(p => p[0] <= seen * 1.001).map(p => <circle key={p[0]} cx={x(p[0])} cy={y(p[1])} r={W > 500 ? 4 : 3} fill={r.color} />)}
          {show && r.pts.filter(p => p[0] > seen * 1.001).map(p => <circle key={p[0]} cx={x(p[0])} cy={y(p[1])} r={W > 500 ? 3.5 : 2.5} fill="var(--surface)" stroke={r.color} strokeWidth={1.8} />)}
          <line x1={w + 4} x2={w + 28} y1={at[i]} y2={at[i]} stroke={r.color} strokeWidth={2.5} strokeDasharray="7 3" />
          {show && <line x1={w + 4} x2={w + 28} y1={y(r.A)} y2={y(r.A)} stroke={r.color} strokeWidth={4} />}
          <text className="tick" x={w + 72} y={lab[i]} dy=".35em" textAnchor="end">{pct(fits[i].A)}</text></g>)}
      </> }}</Plot>
    </div>
  </Figure>
}
