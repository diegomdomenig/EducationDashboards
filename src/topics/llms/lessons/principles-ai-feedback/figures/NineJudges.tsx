import { useState } from 'react'
import { Figure, Slider, rng, useWidth } from '@/ui'
import { gain } from './model'
import './pf.css'

const J = 9, A = 16
const noise = rng(5), SHARED = Array.from({ length: A }, () => noise.normal()), OWN = Array.from({ length: J }, () => Array.from({ length: A }, () => noise.normal()))

export function NineJudges() {
  const [pct, setPct] = useState(80), [ref, W] = useWidth(), rho = pct / 100
  const small = W < 480, L = small ? 0 : 78, cell = (W - L) / A, row = Math.min(cell, 34), top = small ? 24 : 0, avgY = top + J * row + (small ? 52 : 34) + row / 2
  const err = OWN.map(r => r.map((e, j) => Math.sqrt(rho) * SHARED[j] + Math.sqrt(1 - rho) * e)), avg = SHARED.map((_, j) => err.reduce((s, r) => s + r[j], 0) / J)
  const rad = (e: number) => Math.min(row * .54, row * .37 * Math.sqrt(Math.abs(e)))
  const Dot = ({ e, cx, cy }: { e: number; cx: number; cy: number }) => e > 0 ? <circle cx={cx} cy={cy} r={rad(e)} fill="var(--s7)" /> : <circle cx={cx} cy={cy} r={Math.max(.5, rad(e) - 1)} fill="var(--surface)" stroke="var(--ink-3)" strokeWidth={2} />
  return <Figure title="Averaging removes the errors judges do not share" illustrative="Simulated in your browser"
    controls={<Slider label="Share of the error common to all judges" value={pct} onChange={setPct} min={0} max={100} step={5} format={v => `${v}%`} />}
    caption="Nine judges score the same 16 answers. Filled circles are answers scored too high, open ones too low, and area is the size of the error. Move the slider to 0% and watch the bottom row.">
    <div className="pf-nine"><div ref={ref}><svg width={W} height={avgY + row / 2 + 6} role="img" aria-label={`Errors of nine judges on 16 answers when ${pct}% of the error is shared. Their average has error variance ${(rho + (1 - rho) / J).toFixed(2)}, against 1 for a single judge.`}>
      {small && <text className="axis-label" x={0} y={12}>Nine judges, one per row</text>}
      {err.map((r, i) => <g key={i}>{!small && <text className="tick" x={L - 16} y={top + (i + .5) * row + 4} textAnchor="end">Judge {i + 1}</text>}{r.map((e, j) => <Dot key={j} e={e} cx={L + (j + .5) * cell} cy={top + (i + .5) * row} />)}</g>)}
      <rect x={L} y={avgY - row / 2 - 8} width={W - L} height={row + 16} rx={10} fill="var(--sunken)" /><text className="mark-label" x={small ? 0 : L - 16} y={small ? avgY - row / 2 - 17 : avgY + 5} textAnchor={small ? 'start' : 'end'}>Average</text>
      {avg.map((e, j) => <Dot key={j} e={e} cx={L + (j + .5) * cell} cy={avgY} />)}
    </svg></div>
      <div className="pf-gain"><h5>Expected real gain from picking the best of 16, in standard deviations of quality</h5><p><b>{gain(1, rho).toFixed(2)}</b>one judge</p><p><b>{gain(J, rho).toFixed(2)}</b>nine judges</p><p><b>{gain(1e9, rho).toFixed(2)}</b>unlimited judges</p></div>
    </div>
  </Figure>
}
