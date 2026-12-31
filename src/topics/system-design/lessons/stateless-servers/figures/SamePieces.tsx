import { useState } from 'react'
import { Figure, Segmented, useWidth } from '@/ui'
import './servers.css'

const TOTAL = 96, NEED = 57.5, CHOSEN = 6, CUTS = [1, 2, 3, 6, 12]

export function SamePieces() {
  const [stopped, setStopped] = useState(1), [ref, W] = useWidth()
  const small = W < 640, L = small ? 0 : 140, R = small ? 0 : 168, w = W - L - R, x = (c: number) => L + c / TOTAL * w, bar = 34, gap = small ? 40 : 22, top = small ? 64 : 34, H = top + CUTS.length * (bar + gap)
  const rows = CUTS.map(n => { const size = TOTAL / n, up = Math.max(0, n - stopped), left = up * size; return { n, size, up, left, ok: left >= NEED, text: left === 0 ? 'nothing left' : left < NEED ? `${left} cores: too few` : `${left} cores, ${Math.round(NEED / left * 100)}% busy` } })
  return <Figure title="The same 96 cores, cut into fewer or more servers" illustrative="Calculated for Balcony’s peak"
    caption="Stop none, one or two servers and see which rows still reach the line. All five cost the same number of cores. They differ in how much one absence takes away."
    controls={<Segmented label="Servers stopped at peak" value={stopped} onChange={setStopped} options={[0, 1, 2].map(v => ({ value: v, label: ['None', 'One', 'Two'][v] }))} />}>
    <div ref={ref}><svg width={W} height={H} style={{ display: 'block', overflow: 'visible' }} role="img" aria-label={rows.map(r => `${r.n} servers of ${r.size}: ${r.text}`).join('. ')}>
      {rows.map((r, k) => { const y = top + k * (bar + gap), label = `${r.n} × ${r.size}`
        return <g key={r.n} className={`sp ${r.ok ? 'ok' : 'few'}`}>
          <text className="sp-name" x={small ? 0 : L - 16} y={small ? y - 9 : y + bar / 2 + (r.n === CHOSEN ? -2 : 5)} textAnchor={small ? 'start' : 'end'}>{label}{r.n === CHOSEN && <tspan className="sp-tag" x={small ? undefined : L - 16} dx={small ? 9 : 0} dy={small ? 0 : 17}>Balcony’s choice</tspan>}</text>
          {Array.from({ length: r.n }, (_, s) => { const on = s < r.up, x0 = x(s * r.size) + 1.5, x1 = x((s + 1) * r.size) - 1.5, c = w / TOTAL
            return <g key={s} className={on ? 'on' : 'off'}><rect x={x0} y={y} width={x1 - x0} height={bar} rx={5} />{on && Array.from({ length: r.size - 1 }, (_, q) => <line key={q} x1={x(s * r.size) + (q + 1) * c} x2={x(s * r.size) + (q + 1) * c} y1={y + 5} y2={y + bar - 5} />)}</g> })}
          {small && <line className="sp-need" x1={x(NEED)} x2={x(NEED)} y1={y - 4} y2={y + bar + 4} />}
          <text className={`sp-left ${r.ok ? '' : 'bad'}`} x={W} y={small ? y - 9 : y + bar / 2 + 5} textAnchor="end">{r.text}</text></g> })}
      <text className="sp-tag" x={small ? 0 : L - 16} y={small ? 34 : 14} textAnchor={small ? 'start' : 'end'}>servers × cores each</text>
      <line className="sp-need" x1={x(NEED)} x2={x(NEED)} y1={small ? 20 : 24} y2={small ? 36 : H - gap + 8} />
      <text className="mark-label" x={x(NEED)} y={14} textAnchor="middle">the peak needs 57.5</text>
    </svg></div>
  </Figure>
}
