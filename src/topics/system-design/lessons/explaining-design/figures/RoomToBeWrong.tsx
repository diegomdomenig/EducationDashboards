import { useState } from 'react'
import * as d3 from 'd3'
import { Figure, Slider, useWidth } from '@/ui'
import { CORES, crowdCores, door, doorCores, LEADER_ROWS, orderRows, PAY, USUAL, USUAL_ROWS } from './sale'
import './explaining.css'

const n = (v: number) => d3.format(',')(v >= 1000 ? Math.round(v / 10) * 10 : Math.round(v))
/** `known` is the ordinary load and stays fixed; only `guess` is multiplied or divided. `most` is the highest value that is possible at all. */
const ROWS = [
  { id: 'crowd', name: 'Everybody let in at once', says: 'Far too much for the servers', unit: 'cores', known: USUAL, guess: crowdCores, limit: CORES, most: Infinity, more: `with the ${USUAL} already busy` },
  { id: 'door', name: `${door} people a second let in`, says: 'The servers can carry it', unit: 'cores', known: USUAL, guess: doorCores, limit: CORES, most: Infinity, more: `with the ${USUAL} already busy` },
  { id: 'rows', name: 'Rows written for orders', says: 'One machine is enough', unit: 'a second', known: USUAL_ROWS, guess: orderRows, limit: LEADER_ROWS, most: Infinity, more: `with the usual ${USUAL_ROWS}` },
  { id: 'pay', name: 'People who want to pay', says: 'The checkout is exactly full', unit: 'a second', known: 0, guess: PAY, limit: PAY, most: door, more: `at most ${door}, if everybody buys` },
]
const COUNT = ['None', 'One', 'Two', 'Three', 'All']

export function RoomToBeWrong() {
  const [f, setF] = useState(2), [ref, w] = useWidth(860), W = Math.max(w, 280), small = W < 620, left = small ? 6 : 246, x = d3.scaleLog([.005, 20], [left, W - 10]), top = 34, h = small ? 142 : 108, bottom = top + h * ROWS.length, height = bottom + 30
  const rows = ROWS.map(r => { const at = (k: number) => Math.min(r.most, r.known + r.guess * k), lo = at(1 / f), hi = at(f); return { ...r, lo, hi, mid: at(1), open: f > 1 && lo < r.limit && hi > r.limit } }), hold = rows.filter(r => !r.open).length
  return <Figure title="How wrong each guess may be before the conclusion changes" illustrative="Computed from illustrative guesses"
    controls={<Slider label="Every guess may be wrong by a factor of" value={f} min={1} max={6} step={.1} onChange={setF} format={v => v.toFixed(1)} />}
    source={{ label: 'limit for rows, the lowest result in ClickHouse’s test of hosted PostgreSQL (4 rows per transaction)', url: 'https://clickhouse.com/blog/postgresbench' }}
    caption="Each bar is the range an estimate may cover. Widen it until a bar touches the line: the checkout does so at once, the door at 3.2, the crowd at 5.2. The ordinary load and the limits are taken as known.">
    <p className="ed-count" aria-live="polite"><b>{COUNT[hold]} of the four</b> conclusions {hold === 1 ? 'holds' : 'hold'}{f > 1 ? ` if every guess may be wrong by a factor of ${f.toFixed(1)}.` : ' if every guess is exactly right.'}</p>
    <div ref={ref}><svg width={W} height={height} role="img" aria-label={`Four estimates as a share of their limit, each uncertain by a factor of ${f.toFixed(1)}`} className="ed-room">
      {!small && <rect x={x(1)} y={top - 8} width={W - 10 - x(1)} height={bottom - top + 8} className="over" />}
      <text x={x(1) - 8} y={18} textAnchor="end">fits</text><text x={x(1) + 8} y={18}>too much</text>
      {[.01, .1, 10].map(v => <text key={v} x={x(v)} y={height - 10} textAnchor="middle" className="tick">{v < .1 ? small ? '1%' : '1% of the limit' : v < 1 ? '10%' : small ? '10×' : '10 times'}</text>)}
      {rows.map((r, i) => { const y = top + i * h, by = y + (small ? 110 : 50), a = x(r.lo / r.limit), b = Math.max(x(r.hi / r.limit), a + 2), nameY = small ? y + 16 : y + 22, y1 = small ? by - 18 : y - 4, y2 = small ? by + 18 : y + h - 4
        const range = f === 1 ? n(r.mid) : `${n(r.lo)} to ${n(r.hi)}`
        return <g key={r.id} className="row" data-open={r.open}>
          {small && <rect x={x(1)} y={y1} width={W - 10 - x(1)} height={y2 - y1} className="over" />}
          {[.01, .1, 10].map(v => <line key={v} x1={x(v)} x2={x(v)} y1={y1} y2={y2} className="grid" />)}
          {i > 0 && <line x1={0} x2={W} y1={y - 4} y2={y - 4} className="sep" />}
          <text x={0} y={nameY} className="name">{r.name}</text>
          <text x={0} y={nameY + 20} className="says">{r.open ? 'Could go either way' : r.says}</text>
          <text x={0} y={nameY + 41} className="val">{range} {r.unit}, limit {n(r.limit)}</text>
          <text x={0} y={nameY + 59}>{r.more}</text>
          {f > 1 && <rect x={a} y={by - 10} width={b - a} height={20} rx={4} className="reach" />}
          <line x1={x(1)} x2={x(1)} y1={small ? y1 : y - 8} y2={small ? y2 : i < 3 ? y + h - 8 : y + h} className="limit" />
          <circle cx={x(r.mid / r.limit)} cy={by} r={7} className="mid" />
        </g> })}
      <text x={x(1)} y={height - 10} textAnchor="middle" className="tick lim">the limit</text>
    </svg></div>
  </Figure>
}
