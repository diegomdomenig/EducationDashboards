import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { Figure, rng, Segmented, useWidth } from '@/ui'
import { density, expectedMax } from './model'
import './over.css'

const fmt = (v: number) => Math.abs(v).toFixed(2)
const NS = [1, 4, 16, 64, 256], BATCHES = 70, Y: [number, number] = [-3.2, 5.6]
/** Every batch keeps drawing as n grows, so a winner is replaced only by a higher score. */
const batches = () => { const r = rng(11); return Array.from({ length: BATCHES }, () => { let best = [-99, 0], out: number[][] = []; for (let i = 1; i <= 256; i++) { const q = r.normal(), s = q + r.normal(); if (s > best[0]) best = [s, q]; if (NS.includes(i)) out.push(best) } return out }) }

export function WinnersFall() {
  const [k, setK] = useState(2), data = useMemo(batches, []), m = useMemo(() => NS.map(expectedMax), []), [box, W] = useWidth()
  const small = W < 560, H = small ? 380 : 440, pad = small ? 56 : 190, y = d3.scaleLinear(Y, [H - 14, 44]), x0 = pad, x1 = W - (small ? 92 : pad), bell = small ? 90 : 300
  const S = m[k] * Math.SQRT2, T = m[k] / Math.SQRT2, ys = d3.range(Y[0], Y[1], .1)
  const hill = (x: number, dir: number, sd: number) => d3.area<number>().y(v => y(v)).x0(x).x1(v => x + dir * bell * density(v, sd))(ys)!
  const curve = (a: number, b: number) => { const c = (x1 - x0) * .42; return `M${x0},${y(a)}C${x0 + c},${y(a)} ${x1 - c},${y(b)} ${x1},${y(b)}` }
  return <Figure title="Winners fall back when you look at what they are worth" illustrative="Simulated in your browser"
    caption="Each line is one batch: its winner’s score on the left, that answer’s true quality on the right. Raise *n*. The score climbs, and error always makes up half of it. Grey shapes show all answers, winners or not."
    controls={<Segmented label="Answers per batch, n" value={k} onChange={setK} options={NS.map((n, value) => ({ value, label: String(n) }))} />}>
    <div ref={box}><svg width={W} height={H} style={{ display: 'block', overflow: 'visible' }} role="img" aria-label={`Best of ${NS[k]}: average score ${S.toFixed(1)}, average true quality ${T.toFixed(1)}`}>
      <defs><linearGradient id="ov-fall" gradientUnits="userSpaceOnUse" x1={x0} x2={x1} y1={0} y2={0}><stop offset="0" stopColor="var(--s7)" /><stop offset="1" stopColor="var(--s1)" /></linearGradient></defs>
      <path d={hill(x0, -1, Math.SQRT2)} fill="var(--line)" /><path d={hill(x1, 1, 1)} fill="var(--line)" />
      <line x1={x0} x2={x1} y1={y(0)} y2={y(0)} stroke="var(--line-2)" />
      {data.map((b, i) => <path key={i} className="ov-smooth" d={curve(b[k][0], b[k][1])} fill="none" stroke="url(#ov-fall)" strokeWidth={1.4} opacity={.34} />)}
      <path className="ov-smooth" d={curve(S, T)} fill="none" stroke="var(--surface)" strokeWidth={11} /><path className="ov-smooth" d={curve(S, T - .0001)} fill="none" stroke="url(#ov-fall)" strokeWidth={6} />
      {k > 0 && <><rect x={x1 - 5} width={10} y={y(T)} height={y(0) - y(T)} rx={3} fill="var(--s1)" stroke="var(--surface)" strokeWidth={1.5} /><rect x={x1 - 5} width={10} y={y(S)} height={y(T) - y(S)} rx={3} fill="var(--s7)" stroke="var(--surface)" strokeWidth={1.5} />
        <text className="ov-big" x={x1 + 16} y={(y(S) + y(T)) / 2 + 5} style={small ? undefined : { fontSize: 20 }}>Error {fmt(S - T)}</text></>}
      <circle cx={x0} cy={y(S)} r={7} fill="var(--s7)" stroke="var(--surface)" strokeWidth={2} /><circle cx={x1} cy={y(T)} r={7} fill="var(--s1)" stroke="var(--surface)" strokeWidth={2} />
      <text className="ov-big" x={x0} y={16} textAnchor={small ? 'start' : 'middle'} dx={small ? -pad : 0}>Winner’s score</text><text className="ov-big" x={x1} y={16} textAnchor={small ? 'end' : 'middle'} dx={small ? pad : 0}>Its true quality</text>
      <text className="ov-huge" x={x0 - 14} y={y(S) + 10} textAnchor="end" style={small ? { fontSize: 22 } : undefined}>{fmt(S)}</text><text className={small ? 'ov-big' : 'ov-huge'} x={x1 + 16} y={k ? (y(T) + y(0)) / 2 + (small ? 5 : 10) : y(0) + (small ? 5 : 10)}>{small ? `True ${fmt(T)}` : fmt(T)}</text>
      {small ? ['average', 'answer'].map((t, i) => <text key={t} className="tick" x={0} y={y(0) + 31 + i * 14}>{t}</text>) : <text className="tick" x={0} y={y(0) + 4}>0, average answer</text>}
    </svg></div>
  </Figure>
}
