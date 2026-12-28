import { useState } from 'react'
import { Figure, Slider, useWidth } from '@/ui'
import { TRAFFIC } from './model'
import './dt.css'

const COLS = 24, KEPT = 8, SUM = 1.40625
/** Round to `bits` significant binary digits, ties to even. */
const round = (v: number, bits: number) => { const q = 2 ** (Math.floor(Math.log2(v)) - bits + 1), r = v / q, n = Math.floor(r); return (r - n > .5 || (r - n === .5 && n % 2) ? n + 1 : n) * q }
const digit = (v: number, col: number) => Math.floor(v * 2 ** col) % 2
const repeat = (add: number, bits: number, n: number) => { let s = SUM; for (let i = 0; i < n; i++) s = round(s + add, bits); return s }

export function LostBits() {
  const [n, setN] = useState(30), [ref, W] = useWidth(), wide = W >= 640
  const add = round(SUM * .05 / n, KEPT), lead = -Math.floor(Math.log2(add)), low = round(SUM + add, KEPT), high = round(SUM + add, 24)
  const left = wide ? 176 : 0, pitch = (W - left) / COLS, cell = pitch - (wide ? 3 : 2), rowH = wide ? 58 : 62, y0 = wide ? 30 : 44, h = Math.min(cell * 1.25, 34), edge = left + KEPT * pitch - (pitch - cell) / 2
  const rows = [
    { name: 'Running sum', from: 0, len: KEPT, v: SUM }, { name: 'Contribution', from: lead, len: KEPT, v: add, orange: true },
    { name: 'New sum in BF16', from: 0, len: KEPT, v: low }, { name: 'New sum in FP32', from: 0, len: COLS, v: high },
  ]
  return <Figure title="A small contribution slides off the end of the sum" illustrative
    caption="Each cell is a binary digit, and columns to the right are worth less. Find the ratio at which the BF16 sum stops noticing the contribution. At a ratio of 1 the contribution still registers, though rounding already costs some of the total after 100 additions."
    controls={<Slider label="Sum ÷ auxiliary gradient" value={n} onChange={setN} min={1} max={100} format={String} />}>
    <div className="dt-bits" ref={ref}>
      {!wide && <p className="dt-binary"><i className="one" />1<i />0<i className="gone" />lost in BF16</p>}
      <svg width={W} height={y0 + rowH * 4 + (wide ? 4 : 0)} role="img" aria-label={`Contribution ${add.toPrecision(3)} added to ${SUM}. BF16 gives ${low}, FP32 gives ${high.toFixed(5)}.`}>
        <rect x={edge} y={y0 - 12} width={W - edge} height={rowH * 3 - (wide ? 6 : 2)} fill="var(--sunken)" />
        {rows.map((r, i) => { const y = y0 + i * rowH + (i > 1 ? 8 : 0)
          return <g key={r.name}><text className="dt-n" x={0} y={wide ? y + h / 2 + (r.orange ? -3 : 5) : y - 7}>{wide ? r.name : r.orange ? 'Contribution' : r.name.replace(/New sum in (.*)/, '$1 sum')}</text>{r.orange && <text className="dt-s" x={wide ? 0 : edge + 9} y={wide ? y + h / 2 + 16 : y - 7}>auxiliary × 0.05</text>}
            {Array.from({ length: r.len }, (_, j) => { const c = r.from + j; if (c >= COLS) return null
              const on = digit(r.v, c), lost = r.orange && c >= KEPT, tone = r.orange ? TRAFFIC : 'var(--ink)', x = left + c * pitch
              return <g key={j}><rect x={lost ? x + .75 : x} y={lost ? y + .75 : y} width={lost ? cell - 1.5 : cell} height={lost ? h - 1.5 : h} rx={Math.min(5, cell / 4)} fill={lost && (wide || !on) ? 'var(--surface)' : on ? tone : `color-mix(in oklab, ${tone} 14%, var(--surface))`} stroke={lost ? tone : undefined} strokeWidth={lost ? 1.5 : undefined} />
                {wide && <text x={x + cell / 2} y={y + h / 2 + 5} textAnchor="middle" className="dt-s" style={{ fill: on && !lost ? 'var(--surface)' : 'var(--ink-2)', fontWeight: 600 }}>{on}</text>}</g> })}
          </g> })}
        <line x1={edge} x2={edge} y1={y0 - 24} y2={y0 + rowH * 3 - 14} stroke="var(--ink)" strokeWidth={2} />
        <text className="dt-s" x={edge + 9} y={y0 - 17}>{wide ? 'A BF16 number that starts in the first column ends here' : 'BF16 ends here'}</text>
      </svg>
      <dl className="dt-after">
        <div><dt>One addition changes the BF16 sum by</dt><dd>{low === SUM ? 'nothing' : (low - SUM).toFixed(4)}<small>{low === SUM ? 'instead of' : 'for a contribution of'} {add.toFixed(4)}</small></dd></div>
        <div><dt>Sum after 100 additions, BF16</dt><dd>{repeat(add, KEPT, 100).toFixed(2)}</dd></div>
        <div><dt>The same in FP32</dt><dd>{repeat(add, 24, 100).toFixed(2)}</dd></div>
      </dl>
    </div>
  </Figure>
}
