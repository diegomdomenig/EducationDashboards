import { useState } from 'react'
import { Figure, Slider, useWidth } from '@/ui'
import './cot.css'

const L = 6, READ = 4
/** One column of layers per pass, with the token it produces on top. Tinted cells do work that reaches the answer. */
function Columns({ dots, n }: { dots?: boolean; n: number }) {
  const [ref, W] = useWidth(340), cols = n + 1, small = W < 350, cell = small ? 20 : 27, p = Math.min(52, W / cols), c = Math.min(cell - 5, p - 12), chip = Math.min(p - 10, 26), last = cols - 1
  const top = 40, bottom = top + L * cell, H = bottom + 14, x = (i: number) => i * p + p / 2, y = (l: number) => bottom - (l + .5) * cell, bus = bottom - READ * cell
  return <div ref={ref}><svg width={W} height={H} aria-hidden>
    {Array.from({ length: cols }, (_, i) => <g key={i}>
      {Array.from({ length: L }, (_, l) => <rect key={l} x={x(i) - c / 2} y={y(l) - (cell - 5) / 2} width={c} height={cell - 5} rx={4} fill={!dots || (i === last ? l >= READ : l < READ) ? 'color-mix(in oklab, var(--s1) 26%, var(--surface))' : 'var(--sunken)'} />)}
      <rect x={x(i) - chip / 2} y={2} width={chip} height={25} rx={6} fill={i === last ? 'var(--ink)' : dots ? 'var(--sunken)' : 'color-mix(in oklab, var(--s2) 25%, var(--surface))'} />
      <text className="cot-chip" x={x(i)} y={19} textAnchor="middle" style={i === last ? { fill: 'var(--surface)' } : undefined}>{i === last ? 'A' : dots ? '.' : i + 1}</text>
    </g>)}
    <g className="cot-path">
      {dots ? <>{Array.from({ length: n }, (_, i) => <path key={i} d={`M${x(i)},${bottom}V${bus + 5}q0,-5 5,-5H${x(last) - 5}`} />)}<path d={`M${x(last) - 5},${bus}q5,0 5,-5V28`} /></>
        : Array.from({ length: cols }, (_, i) => { const g = x(i) + p / 2, r = 4
          return <g key={i}><path d={`M${x(i)},${bottom}V28`} />{i < last && <path d={`M${x(i) + chip / 2},14H${g - r}q${r},0 ${r},${r}V${bottom + 8 - r}q0,${r} ${r},${r}H${x(i + 1) - r}q${r},0 ${r},${-r}V${bottom}`} />}</g> })}
    </g>
  </svg></div>
}
export function DotsAndSteps() {
  const [n, setN] = useState(6), row = [{ name: 'Written results, then the answer', chain: L * (n + 1), width: 1 }, { name: 'Dots, then the answer', chain: L, width: n }]
  return <Figure title="Written results make one long path, dots make many short ones" illustrative="Schematic, six layers"
    caption="Each column is one pass, with the token it produces on top (A is the answer). Answering at once would give one path of 6 steps. Add tokens: written results lengthen the path, dots add more paths."
    controls={<Slider label="Tokens before the answer" value={n} onChange={setN} min={1} max={9} />}>
    <div className="cot-pair">{row.map((r, i) => <div key={r.name}><h5>{r.name}</h5><p><b>{r.chain}</b>steps in sequence <b>{r.width}</b>{r.width > 1 ? 'paths' : 'path'}</p><Columns dots={i === 1} n={n} /></div>)}</div>
  </Figure>
}
