import { useState } from 'react'
import { Figure, Slider, useWidth } from '@/ui'
import './indexes.css'

const TRIP = .5, MAX = 26, GUTTER = 72, VENUES = [7, 12, 3, 12, 18, 5, 7, 1, 14, 9], ms = (v: number) => `${v.toFixed(1)} ms`

/** Messages between the program and the database, along a time axis. */
function Trips({ n, w, color, label }: { n: number; w: number; color: string; label: string }) {
  const narrow = w < 560, L = narrow ? 0 : GUTTER, x = (t: number) => L + t / MAX * (w - L), top = narrow ? 20 : 9, low = top + 54, end = x(n * TRIP)
  return <svg width={w} height={narrow ? 94 : 72} role="img" aria-label={label}>
    <text x={0} y={narrow ? top - 7 : top + 5} className="ix-sub">program</text><text x={0} y={narrow ? low + 16 : low + 5} className="ix-sub">database</text>
    <line x1={L} x2={w} y1={top} y2={top} stroke="var(--line-2)" /><line x1={L} x2={w} y1={low} y2={low} stroke="var(--line-2)" />
    <rect x={L} y={top} width={end - L} height={low - top} fill={color} opacity={.1} />
    <path d={`M${L} ${top}` + Array.from({ length: n }, (_, i) => `L${x((i + .5) * TRIP)} ${low}L${x((i + 1) * TRIP)} ${top}`).join('')} fill="none" stroke={color} strokeWidth={narrow ? 1.4 : 2} strokeLinejoin="round" />
  </svg>
}

export function EveryLineFast() {
  const [n, setN] = useState(50), [ref, w] = useWidth(790), wait = (n + 1) * TRIP
  const line = (sql: string, key: string | number) => <li key={key}><code>{sql}</code><span>0.5 ms</span></li>
  return <Figure title="Every query is fast, and the page is slow" illustrative="Computed; invented log"
    controls={<Slider label="Events on the page" value={n} min={3} max={50} onChange={setN} />}
    caption="Set the page to three events, as in a test: nothing looks wrong. Then go back to fifty. Every line still says 0.5 ms. There are more of them, each sent after the last answer came back.">
    <ul className="ix-log" aria-label="Query log">
      {line(`select * from events order by starts_at limit ${n}`, 'list')}
      {VENUES.slice(0, 3).map((v, i) => line(`select name from venues where id = ${v}`, i))}
      <li className="more">{n > 3 ? `and ${n - 3} more like the last three` : 'and that is all'}</li>
    </ul>
    <div ref={ref} className="ix-trips">
      <p><b>One query per event</b><span>{n + 1} round trips</span><strong>{ms(wait)}</strong></p>
      <Trips n={n + 1} w={w} color="var(--s2)" label={`${n + 1} round trips one after another, ${ms(wait)}`} />
      <p><b>One query with a join</b><span>1 round trip</span><strong>{ms(TRIP)}</strong></p>
      <Trips n={1} w={w} color="var(--s1)" label="One round trip, 0.5 ms" />
      <div className="ix-axis" style={{ marginLeft: w < 560 ? 0 : GUTTER }}><span>0 ms</span><span>{MAX} ms</span></div>
    </div>
  </Figure>
}
