import { useState } from 'react'
import { Figure, Slider, useWidth } from '@/ui'
import { PEOPLE, passValue, tokens, worth } from './shared'
import './dm.css'

const SUPPLY = .12 // trillions of unique maths tokens, invented
const CAP = 7, TOP = 42
/** The other domains share what maths leaves, in fixed invented ratios. */
const REST = [
  { name: 'English web', base: .68, tint: 58 }, { name: 'Code', base: .17, tint: 44 },
  { name: 'Other languages', base: .08, tint: 32 }, { name: 'Books and papers', base: .07, tint: 22 },
]
const fill = (k: number) => `color-mix(in oklab, ${PEOPLE} ${Math.round(6 + 94 * passValue(k))}%, var(--surface))`

export function Tanks() {
  const [m, setM] = useState(.2), [B, setB] = useState(15), [box, W] = useWidth()
  const read = m * B, passes = read / SUPPLY, eff = SUPPLY * worth(passes), n = Math.ceil(passes - 1e-9)
  const wide = W > 560, H = wide ? 370 : 324, left = 40, top = 46, bottom = 28, h = H - top - bottom, y = (p: number) => top + h * (1 - p / TOP)
  const gap = wide ? 76 : 40, colW = (W - left - gap) / 2, x2 = left + colW + gap, w = worth(passes)
  const shares = [{ name: 'Maths', share: m, color: PEOPLE }, ...REST.map(d => ({ name: d.name, share: d.base * (1 - m), color: `color-mix(in oklab, var(--ink-2) ${d.tint}%, var(--surface))` }))]
  return <Figure title="A small domain fills its share by repeating itself" illustrative="Invented supplies, published decay"
    caption="Raise the maths share. Its unique text is small, so each extra point is about one more pass, and each pass fades: it is worth less than the one below. Compare how the two columns grow between 6% and 20%."
    controls={<>
      <Slider label="Maths share of the mixture" value={m} onChange={setM} min={0} max={.25} step={.01} format={v => `${(100 * v).toFixed(0)}%`} />
      <Slider label="Training budget" value={B} onChange={setB} min={2} max={20} step={1} format={v => `${v}T tokens`} />
    </>}>
    <div ref={box}><svg width={W} height={H} style={{ display: 'block' }} role="img" aria-label={`Maths is ${Math.round(100 * m)}% of ${B} trillion tokens: ${passes.toFixed(1)} passes over ${tokens(SUPPLY)} unique tokens, worth ${w.toFixed(1)} passes of fresh text.`}>
      {[0, 10, 20, 30, 40].map(p => <g key={p}><line className="grid" x1={left} x2={W} y1={y(p)} y2={y(p)} /><text className="tick" x={left - 8} y={y(p) + 4} textAnchor="end">{p}</text></g>)}
      <text className="axis-label" x={0} y={14}>Passes over the {SUPPLY}T unique maths tokens</text>
      {passes > 0 && <path d={`M${left + colW},${y(passes)}L${x2},${y(w)}L${x2},${y(0)}L${left + colW},${y(0)}Z`} fill="var(--sunken)" />}
      {Array.from({ length: n }, (_, k) => { const hi = Math.min(passes, k + 1); return <rect key={k} x={left} y={y(hi) + (y(k) - y(hi) > 2 ? 1 : 0)} width={colW} height={Math.max(.5, y(k) - y(hi) - 1)} fill={fill(k + 1)} /> })}
      <rect x={x2} y={y(w)} width={colW} height={y(0) - y(w)} fill={fill(1)} />
      <line x1={left} x2={W} y1={y(0)} y2={y(0)} className="axis" />
      <line x1={left - 6} x2={left + colW + 6} y1={y(CAP)} y2={y(CAP)} stroke="var(--ink)" strokeWidth={2} />
      <text className="mark-label" x={left + colW} y={y(passes) - 9} textAnchor="end">{passes < 1 ? `${Math.round(100 * passes)}% read once` : `${passes.toFixed(1)} passes`}</text>
      <text className="mark-label" x={W} y={y(w) - 9} textAnchor="end">{wide ? `worth ${w.toFixed(1)} passes of fresh text` : `= ${w.toFixed(1)} fresh`}</text>
      <text className="tick" x={left} y={H - 8}>{wide ? `Tokens read: ${tokens(read)}` : `Read: ${tokens(read)}`}</text>
      <text className="tick" x={x2} y={H - 8}>{wide ? `What they count for: ${tokens(eff)} of fresh text` : `Counts as: ${tokens(eff)}`}</text>
    </svg></div>
    <div className="dm-tank-key"><span><i style={{ background: fill(1) }} />First pass</span><span><i style={{ background: fill(10) }} />Tenth</span><span><i style={{ background: fill(30) }} />Thirtieth</span><span><b className="dm-cap" />Seven passes, Olmo 3's upper limit</span></div>
    <div className="dm-share"><h5>The whole mixture</h5>
      <div className="dm-share-bar">{shares.map(s => <i key={s.name} style={{ width: `${100 * s.share}%`, background: s.color }} />)}</div>
      <ul>{shares.map(s => <li key={s.name}><i style={{ background: s.color }} />{s.name} <b>{Math.round(100 * s.share)}%</b></li>)}</ul>
    </div>
  </Figure>
}
