import { useState } from 'react'
import { DataTable, Figure, Slider, useWidth } from '@/ui'
import { perOrder, STAGES } from './model'
import './comparing.css'

const CARD = 60 * 2.9 + 30
const cents = (v: number) => v < 10 ? v.toFixed(1) : String(Math.round(v))
const PARTS = [['servers', 'servers'], ['data', 'data sent out'], ['people', 'people']] as const

/** one square per cent, `wide` to a row, filled from the bottom (or from the top); each part may end inside a square */
function Cells({ parts, px, gap, wide, down, label }: { parts: { size: number; color: string }[]; px: number; gap: number; wide: number; down: boolean; label: string }) {
  let from = 0; const spans = parts.map(p => { const a = from; from += p.size; return { a, b: from, color: p.color } })
  const n = Math.ceil(from - 1e-9), rows = Math.ceil(n / wide), H = rows * (px + gap) - gap
  return <svg width={wide * (px + gap) - gap} height={H} role="img" aria-label={label}>
    {Array.from({ length: n }, (_, k) => { const x = k % wide * (px + gap), up = Math.floor(k / wide) * (px + gap), y = down ? up : H - px - up
      return <g key={k}><rect x={x} y={y} width={px} height={px} rx={px > 8 ? 2 : 1} fill="var(--sunken)" />{spans.map((s, i) => { const a = Math.max(s.a, k), b = Math.min(s.b, k + 1); return b > a && <rect key={i} x={x + (a - k) * px} y={y} width={Math.max(.5, (b - a) * px - (b < k + 1 - 1e-6 && i < spans.length - 1 ? 1 : 0))} height={px} rx={b - a > .98 ? (px > 8 ? 2 : 1) : 0} fill={s.color} /> })}</g> })}
  </svg>
}
export function OneOrder() {
  const [box, W] = useWidth(), [level, setLevel] = useState(.65), small = W < 620, cols = small ? 1 : 5, wide = small ? 25 : 10, gap = 2, px = small ? Math.min(16, (W + gap) / wide - gap) : Math.min(12, Math.floor((W - 4 * 26) / 5 / wide - gap)), cells = { px, gap, wide, down: small }
  const rows = STAGES.map(s => ({ s, c: perOrder(s, level) })), total = (c: ReturnType<typeof perOrder>) => c.servers + c.data + c.people
  return <Figure title="What one order costs: each square is one cent" illustrative="Loads and teams illustrative, prices real"
    controls={<Slider label="Servers planned to be this busy at peak" min={.4} max={.9} step={.05} value={level} onChange={setLevel} format={v => `${Math.round(v * 100)}%`} />}
    caption="Look for the servers, the pink part of the first square or two. Then move the slider and see how little of each block changes. The database, the cache and offices are not counted.">
    <ul className="co-parts">{PARTS.map(([k, n]) => <li key={k}><i style={{ background: `var(--co-${k === 'people' ? 'staff' : k === 'data' ? 'data-out' : k})` }} />{n}</li>)}<li><i style={{ background: 'var(--co-card)' }} />card fee</li></ul>
    <div className={`co-order ${small ? 'rows' : ''}`} ref={box} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {rows.map(({ s, c }) => <div key={s.id}>
        <Cells {...cells} label={`${s.id}: servers ${cents(c.servers)}, data ${cents(c.data)}, people ${cents(c.people)} cents`} parts={[{ size: c.servers, color: 'var(--co-servers)' }, { size: c.data, color: 'var(--co-data-out)' }, { size: c.people, color: 'var(--co-staff)' }]} />
        <p className="big">{cents(total(c))}<small>¢</small></p><b className="at">{s.id}</b><p><span>{s.orders.toLocaleString('en-US')} orders a day</span><span>{s.team} people, {c.count} {c.count === 1 ? 'server' : 'servers'}</span><span>servers {c.servers.toFixed(2)}¢</span></p>
      </div>)}
      <div><Cells {...cells} label="Card fee: 204 cents" parts={[{ size: CARD, color: 'var(--co-card)' }]} /><p className="big">{CARD}<small>¢</small></p><b className="at">Card fee</b><p><span>on a $60 ticket,</span><span>at any size</span></p></div>
    </div>
    <DataTable head={['Stage', 'Servers, ¢', 'Data sent, ¢', 'People, ¢', 'Total, ¢']} rows={rows.map(({ s, c }) => [s.id, c.servers.toFixed(2), c.data.toFixed(2), c.people.toFixed(1), total(c).toFixed(1)])} />
  </Figure>
}
