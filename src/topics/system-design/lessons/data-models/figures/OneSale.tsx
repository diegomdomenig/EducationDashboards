import { Fragment, useLayoutEffect, useState } from 'react'
import { Figure, useWidth } from '@/ui'
import './data-models.css'

type Cell = string
type Table = { name: string; note?: string; cols: string[]; rows: Cell[][]; dim?: number[]; keys: string[] }
const T: Record<string, Table> = {
  buyers: { name: 'buyers', cols: ['id', 'email'], rows: [['3302', 'ana@example.com']], keys: ['id'] },
  orders: { name: 'orders', note: '1 new row', cols: ['id', 'buyer_id', 'created_at'], rows: [['9041', '3302', '5 June']], keys: ['id', 'buyer_id'] },
  tickets: { name: 'tickets', note: '2 new rows', cols: ['id', 'order_id', 'price_paid', 'refunded_at', 'event_id', 'seat'], rows: [['17749', '9040', '£25', '–', '815', '3F'], ['17750', '9041', '£60', '–', '812', '14C'], ['17751', '9041', '£60', '–', '812', '14D']], dim: [0], keys: ['id', 'order_id', 'event_id', 'seat'] },
  venues: { name: 'venues', cols: ['id', 'name', 'city', 'entrance'], rows: [['7', 'Varley Hall', 'Leeds', 'Mill Lane']], keys: ['id'] },
  events: { name: 'events', cols: ['id', 'venue_id', 'title', 'starts_at'], rows: [['812', '7', 'Friday at Varley Hall', '12 June']], keys: ['id', 'venue_id'] },
  event_seats: { name: 'event_seats', note: '2 rows changed', cols: ['event_id', 'seat', 'price_now', 'status'], rows: [['812', '14B', '£60', 'free'], ['812', '14C', '£60', 'sold'], ['812', '14D', '£60', 'sold']], dim: [0], keys: ['event_id', 'seat'] },
}
type Box = { x: number; y: number; width: number; height: number }
type Link = { from: [string, string]; to: [string, string] }
const LINKS: Link[] = [{ from: ['orders', 'buyer_id'], to: ['buyers', 'id'] }, { from: ['tickets', 'order_id'], to: ['orders', 'id'] }, { from: ['events', 'venue_id'], to: ['venues', 'id'] }, { from: ['event_seats', 'event_id'], to: ['events', 'id'] }]
const broken = (s: string) => s.split('_').map((p, i) => <Fragment key={i}>{i > 0 && <wbr />}{i > 0 && '_'}{p}</Fragment>)

export function OneSale() {
  const [ref, W] = useWidth(), wide = W >= 640, [el, setEl] = useState<HTMLDivElement | null>(null), [paths, setPaths] = useState<{ d: string; tip: string; dot?: [number, number]; boxes?: Box[]; hot?: boolean }[]>([])
  useLayoutEffect(() => {
    if (!el) return
    const draw = () => {
      const o = el.getBoundingClientRect(), box = (q: string) => { const r = el.querySelector(q)!.getBoundingClientRect(); return { l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, b: r.bottom - o.top, x: (r.left + r.right) / 2 - o.left, y: (r.top + r.bottom) / 2 - o.top } }
      const out: typeof paths = []
      const chip = (t: string, col: string, row: number) => box(`[data-row="${t}.${row}"] [data-cell="${col}"] span`), last = (t: string) => T[t].rows.length - 1
      /** From the lowest reference, out under its table, to the top of the key it equals. */
      LINKS.forEach(({ from: [ft, fc], to: [tt, tc] }) => {
        const a = chip(ft, fc, last(ft)), b = chip(tt, tc, 0), x1 = a.r - 8, x2 = b.r - 8, my = box(`[data-table="${ft}"]`).b + 10
        out.push({ d: `M${x1} ${a.b}V${my}H${x2}V${b.t - 6}`, tip: `M${x2 - 4.5} ${b.t - 7}L${x2} ${b.t}L${x2 + 4.5} ${b.t - 7}Z`, dot: [x1, a.b] })
      })
      /** Event and seat together name one row of event_seats, so the pair is boxed on both sides. */
      for (const row of [2, 1]) {
        const pair = (t: string) => { const p = chip(t, 'event_id', row), q = chip(t, 'seat', row); return { x: p.l - 2.5, y: p.t - 1.5, width: q.r - p.l + 5, height: p.b - p.t + 3 } }
        const a = pair('tickets'), b = pair('event_seats'), x1 = a.x + a.width, y1 = a.y + a.height / 2, y2 = b.y + b.height / 2, hot = row === 1
        if (wide) out.push({ d: `M${x1} ${y1}H${b.x - 24}V${y2}H${b.x - 6}`, tip: `M${b.x - 7} ${y2 - 4.5}L${b.x} ${y2}L${b.x - 7} ${y2 + 4.5}Z`, boxes: [a, b], hot })
        else { const x2 = chip('event_seats', 'seat', row).l - 14, right = o.width - 3, my = box('[data-table="buyers"]').b + 10
          out.push(hot ? { d: `M${x1} ${y1}H${right}V${my}H${x2}V${b.y - 6}`, tip: `M${x2 - 4.5} ${b.y - 7}L${x2} ${b.y}L${x2 + 4.5} ${b.y - 7}Z`, boxes: [a, b], hot } : { d: '', tip: '', boxes: [a, b] }) }
      }
      setPaths(out)
    }
    draw(); document.fonts.ready.then(draw); const ro = new ResizeObserver(draw); ro.observe(el); return () => ro.disconnect()
  }, [el, wide])
  const table = (id: string) => { const t = T[id]
    return <div key={id} className="ds-t"><p><b>{t.name}</b>{t.note && <span>{t.note}</span>}</p>
      <table data-table={id}><thead><tr>{t.cols.map(c => <th key={c} scope="col" data-col={`${id}.${c}`}>{broken(c)}</th>)}</tr></thead>
        <tbody>{t.rows.map((r, i) => !wide && id === 'event_seats' && i === 0 ? null : <tr key={i} data-row={`${id}.${i}`} className={t.dim?.includes(i) ? 'dim' : t.note ? 'new' : ''}>{r.map((v, k) => <td key={k} data-cell={t.cols[k]} className={v === '14C' ? 'hot' : t.keys.includes(t.cols[k]) ? 'key' : ''}><span>{v}</span></td>)}</tr>)}</tbody></table></div> }
  return <Figure title="One purchase, written as rows in six tables" illustrative
    caption="Follow a line from its dot, on a reference, to the key that it equals. A seat for sale is named by two values together, so the pair is boxed. The purchase wrote five rows. Grey rows have nothing to do with it.">
    <p className="ds-say">Ana buys <b>14C</b> and 14D for Friday at Varley Hall.</p>
    <div ref={ref}><div ref={setEl} className={`ds ${wide ? 'wide' : 'slim'}`}>
      <svg aria-hidden>{paths.map((p, i) => <g key={i} className={p.hot ? 'hot' : ''}>{p.boxes?.map((b, k) => <rect key={k} {...b} rx={7} />)}<path d={p.d} /><path className="tip" d={p.tip} />{p.dot && <circle cx={p.dot[0]} cy={p.dot[1]} r={3.5} />}</g>)}</svg>
      {wide ? <><div>{['tickets', 'orders', 'buyers'].map(table)}</div><div>{['event_seats', 'events', 'venues'].map(table)}</div></> : <div>{['tickets', 'orders', 'buyers', 'event_seats', 'events', 'venues'].map(table)}</div>}
    </div></div>
  </Figure>
}
