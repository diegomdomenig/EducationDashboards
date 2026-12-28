import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { Figure, Slider, Toggle, useWidth } from '@/ui'
import './eval.css'

const BROKEN = .16
const MODELS = [{ id: 'A', a: .6, seen: 0 }, { id: 'B', a: .52, seen: .25 }, { id: 'C', a: .56, seen: .1 }, { id: 'D', a: .5, seen: .05 }, { id: 'E', a: .54, seen: 0 }]
const TONE: Record<string, string> = { A: 'var(--s1)', B: 'var(--s2)' }
/** Push labels apart until neighbours are at least `gap` px from each other. */
function spread(ys: number[], gap: number) {
  const o = d3.range(ys.length).sort((i, j) => ys[i] - ys[j]), out = [...ys]
  for (let k = 0; k < 60; k++) for (let i = 1; i < o.length; i++) { const d = gap - (out[o[i]] - out[o[i - 1]]); if (d > 0) { out[o[i]] += d / 2; out[o[i - 1]] -= d / 2 } }
  return out
}
export function SameBoard() {
  const [broken, setBroken] = useState(true), [leak, setLeak] = useState(true), [dSeen, setD] = useState(5), [box, W] = useWidth()
  const small = W < 620, H = small ? 430 : 500, L = small ? 46 : 78, R = small ? 134 : 206, top = 66, x = (i: number) => L + (W - L - R) * i / 2, y = d3.scaleLinear([40.5, 66], [H - 14, top + 12])
  const rows = useMemo(() => MODELS.map(m => {
    const c = leak ? (m.id === 'D' ? dSeen / 100 : m.seen) : 0, f = broken ? BROKEN : 0
    const tests = (1 - f) * m.a, mem = (1 - f) * (c + (1 - c) * m.a) + f * c
    return { ...m, at: [m.a, tests, mem].map(v => 100 * v) }
  }), [broken, leak, dSeen])
  const rank = [...rows].sort((p, q) => q.at[2] - p.at[2]).map(r => r.id), ly = spread(rows.map(r => y(r.at[0])), 23), ry = spread(rows.map(r => y(r.at[2])), 23)
  const tone = (id: string) => TONE[id] ?? (id === 'D' && rank[0] === 'D' ? 'var(--ink)' : 'color-mix(in oklab, var(--ink-3) 55%, var(--surface))')
  const path = (v: number[]) => { let p = `M${x(0)},${y(v[0])}`; for (let i = 1; i < 3; i++) { const k = (x(i) - x(i - 1)) * .5; p += `C${x(i - 1) + k},${y(v[i - 1])} ${x(i) - k},${y(v[i])} ${x(i)},${y(v[i])}` } return p }
  const heads: [string[], boolean][] = [[small ? ['Tests', 'break'] : ['16% of the tests', 'demand unstated details'], broken], [small ? ['Answers', 'leak'] : ['Some answers', 'have been seen'], leak]]
  const gap = rows[1].at[2] - rows[0].at[2], ya = ry[0], yb = ry[1], bx = x(2) + (small ? 72 : 98), by = Math.max(top + 24, (ya + yb) / 2)
  const order = ['A', 'C', 'E', 'B', 'D'].sort((p, q) => Number(p in TONE || p === rank[0]) - Number(q in TONE || q === rank[0]))
  return <Figure title={rank[0] === 'A' ? 'The best programmer is A, and the board agrees' : `The best programmer is A, and the board says ${rank[0]}`} illustrative="Invented models, exact arithmetic"
    caption="Turn the broken tests off and on while the leak stays on, and watch B’s lead. Then find how many fixes D, the weakest programmer, must have seen to come first."
    controls={<><Toggle label="Broken tests" checked={broken} onChange={setBroken} /><Toggle label="Leaked answers" checked={leak} onChange={setLeak} />
      <Slider label="Fixes that D has seen" value={dSeen} onChange={v => { setD(v); setLeak(true) }} min={0} max={30} format={v => `${v}%`} /></>}>
    <div className="ev" ref={box}><svg width={W} height={H} role="img" aria-label={`True ability: A 60, C 56, E 54, B 52, D 50. Public score: ${rank.map(id => `${id} ${rows.find(r => r.id === id)!.at[2].toFixed(1)}`).join(', ')}`}>
      {heads.map(([t, on], i) => <g key={i}><rect x={x(i) + 3} y={top - 6} width={x(i + 1) - x(i) - 6} height={H - top + 6} rx={12} fill={on ? 'var(--sunken)' : 'none'} stroke={on ? 'none' : 'var(--line)'} strokeDasharray="4 5" />
        {t.map((s, k) => <text key={k} className="ev-sub" x={(x(i) + x(i + 1)) / 2} y={top - 36 + 17 * k} textAnchor="middle" style={{ fill: on ? 'var(--ink)' : 'var(--ink-3)', fontWeight: on ? 600 : 400, fontSize: small ? 12.5 : 14 }}>{s}</text>)}</g>)}
      <text className="ev-sub" x={0} y={top - 36}>True</text><text className="ev-sub" x={0} y={top - 19}>ability</text>
      <text className="ev-sub" x={x(2) + 14} y={top - 36}>Public</text><text className="ev-sub" x={x(2) + 14} y={top - 19}>score</text>
      {order.map(id => { const r = rows.find(r => r.id === id)!, hero = id in TONE || (id === 'D' && rank[0] === 'D')
        return <g key={id}><path className="ev-flow" d={path(r.at)} fill="none" stroke="var(--surface)" strokeWidth={hero ? 18 : 11} /><path className="ev-flow" d={path(r.at)} fill="none" stroke={tone(id)} strokeWidth={hero ? 13 : 7} strokeLinecap="round" /></g> })}
      {rows.map((r, i) => <g key={r.id}>
        <text className="ev-name" x={x(0) - 14} y={ly[i] + 5} textAnchor="end">{r.id}<tspan dx={small ? 4 : 9} style={{ fontWeight: 400, fill: 'var(--ink-2)', fontSize: 14 }}>{r.at[0].toFixed(0)}</tspan></text>
        <g className="ev-move" style={{ transform: `translateY(${ry[i] + 5}px)` }}><text className="ev-name" x={x(2) + 14}>{r.id}<tspan dx={small ? 4 : 9} style={{ fontWeight: 400, fill: 'var(--ink-2)', fontSize: 14 }}>{r.at[2].toFixed(1)}</tspan></text></g></g>)}
      <g className="ev-move" style={{ transform: `translateY(${by}px)` }}><text className="ev-sub" x={bx + (small ? 10 : 14)} y={-16} style={{ fontSize: small ? 12.5 : 14 }}>{gap > 0 ? 'B' : 'A'} leads{small ? '' : ' by'}</text><text className="ev-huge" x={bx + (small ? 10 : 14)} y={small ? 14 : 20} style={{ fontSize: small ? 24 : 34 }}>{Math.abs(gap).toFixed(1)}</text></g>
      <path className="ev-flow" d={`M${bx - 6},${ya}L${bx},${ya}L${bx},${yb}L${bx - 6},${yb}`} fill="none" stroke="var(--ink)" strokeWidth={2} strokeLinejoin="round" />
    </svg></div>
  </Figure>
}
