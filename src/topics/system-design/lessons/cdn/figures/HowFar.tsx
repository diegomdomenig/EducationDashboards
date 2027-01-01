import { useState } from 'react'
import { motion } from 'motion/react'
import { Figure, prefersReducedMotion, Segmented, useWidth } from '@/ui'
import './cdn.css'

/** Great-circle km to London, compass bearing from London, and the nearest of the three edges with its distance. */
const CITIES = [
  { id: 'Leeds', km: 272, bearing: 339 },
  { id: 'New York', km: 5585, bearing: 288, near: ['New York', 0] },
  { id: 'Mumbai', km: 7192, bearing: 90, near: ['Mumbai', 0] },
  { id: 'Johannesburg', km: 9070, bearing: 154, near: ['Mumbai', 6983] },
  { id: 'São Paulo', km: 9497, bearing: 221, near: ['New York', 7686] },
  { id: 'Tokyo', km: 9559, bearing: 31, near: ['Mumbai', 6723] },
  { id: 'Sydney', km: 16994, bearing: 60, near: ['Sydney', 0] },
] as { id: string; km: number; bearing: number; near?: [string, number] }[]
type City = (typeof CITIES)[number]
type Edges = 'none' | 'three' | 'all'
type Ask = 'poster' | 'tickets'
const SAME_CITY = 10, WORK = 50, trip = (km: number) => km / 100

/** Minimum wait of a new visitor, in ms: two setup trips, the request's own way, work in London. */
function wait(c: City, edges: Edges, ask: Ask) {
  const london = trip(c.km), work = ask === 'tickets' ? WORK : 0
  const edge = edges === 'none' ? null : edges === 'all' ? { at: c.id, ms: SAME_CITY } : c.near ? { at: c.near[0], ms: c.near[1] ? trip(c.near[1]) : SAME_CITY } : null
  if (!edge || edge.ms >= london) return { setup: 2 * london, request: london, work, total: 3 * london + work, via: null }
  // an answer that may not be stored still has to come from London, starting at the edge's own city
  const request = edge.ms + (ask === 'tickets' ? trip(CITIES.find(k => k.id === edge.at)!.km) : 0)
  return { setup: 2 * edge.ms, request, work, total: 2 * edge.ms + request + work, via: edge.at }
}

/** Where the texts of a city stand: beside its place without edges, and beside its place now. */
const SIDE: Record<string, { name: Spot; small?: Spot; now: Spot }> = {
  'Leeds': { name: ['middle', -14, 0], now: ['middle', 0, 0] },
  'New York': { name: ['end', -13, -3], small: ['middle', -10, -34], now: ['middle', 0, -13] },
  'Mumbai': { name: ['start', 13, -3], now: ['middle', 0, 22] },
  'Johannesburg': { name: ['middle', 0, 24], now: ['end', -12, 5] },
  'São Paulo': { name: ['end', -13, -3], small: ['middle', 0, 21], now: ['start', 11, 9] },
  'Tokyo': { name: ['start', 13, -3], now: ['start', 12, 5] },
  'Sydney': { name: ['start', 13, -3], small: ['middle', -4, -30], now: ['start', 10, 17] },
}
type Spot = ['start' | 'middle' | 'end', number, number]
const FAR = CITIES.filter(c => c.id !== 'Leeds').sort((a, b) => a.bearing - b.bearing)

export function HowFar() {
  const [box, W] = useWidth(), [edges, setEdges] = useState<Edges>('none'), [ask, setAsk] = useState<Ask>('poster'), [id, setId] = useState('Sydney')
  const small = W < 560, k = Math.max(.05, small ? (W - 84) / 705 : Math.min(.86, (W - 190) / 705)), cx = small ? 220 * k + 44 : 220 * k + 104 + (W - 190 - 705 * k) / 2, cy = 292 * k + (small ? 44 : 34), H = cy + 305 * k + (small ? 48 : 52)
  const at = (bearing: number, ms: number) => { const a = bearing * Math.PI / 180; return [cx + Math.sin(a) * ms * k, cy - Math.cos(a) * ms * k] as const }
  const move = { duration: prefersReducedMotion() ? 0 : .8, ease: [.3, 0, .15, 1] as const }
  const me = CITIES.find(c => c.id === id)!, now = wait(me, edges, ask), mean = CITIES.reduce((s, c) => s + wait(c, edges, ask).total, 0) / CITIES.length, ms = (v: number) => Math.round(v)
  const seg = (b: number, r0: number, r1: number, cls: string, w: number) => { const [x1, y1] = at(b, r0), [x2, y2] = at(b, r1); return <motion.line className={cls} strokeWidth={w} initial={false} animate={{ x1, y1, x2, y2 }} transition={move} /> }
  const outline = (e: Edges) => `M${FAR.map(c => at(c.bearing, wait(c, e, ask).total).map(v => v.toFixed(1)).join(' ')).join('L')}Z`
  const near = FAR.filter(c => wait(c, edges, ask).total <= 60), hasEdge = (c: City) => edges === 'all' || (edges === 'three' && c.near?.[1] === 0)
  return <Figure title="How far each city is from its answer, in time"
    illustrative="Calculated minimum times"
    controls={<><Segmented label="Edge locations" value={edges} onChange={setEdges} options={[{ value: 'none', label: 'None' }, { value: 'three', label: 'Three cities' }, { value: 'all', label: 'Every city' }]} />
      <Segmented label="What is requested" value={ask} onChange={setAsk} options={[{ value: 'poster', label: 'Stored poster' }, { value: 'tickets', label: '“Your tickets”, never stored' }]} /></>}
    caption="Put an edge in every city, then ask for “Your tickets”, which no edge may store. The cities move only part of the way back. With three edges, look at Johannesburg. Select a city for its numbers.">
    <div ref={box} className="hf">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Seven cities around London, each at its true compass direction. Distance from London is waiting time.">
        <defs><clipPath id="hf-clip"><rect width={W} height={H} rx="10" /></clipPath></defs>
        <g clipPath="url(#hf-clip)"><rect width={W} height={H} className="hf-far" />{[500, 400, 300, 200, 100].map(r => <circle key={r} cx={cx} cy={cy} r={r * k} className="hf-ring" />)}</g>
        {edges !== 'none' && <path d={outline('none')} className="hf-before" />}
        <motion.path className="hf-area" initial={false} animate={{ d: outline(edges) }} transition={move} />
        {[100, 200, 300, 400, 500].filter(r => !small || r % 200 === 100).map(r => { const [x, y] = at(small ? 127 : 119, r); return <text key={r} x={x} y={y + 4} textAnchor="middle" className="hf-ringname">{r}{r === 500 ? ' ms' : ''}</text> })}
        {CITIES.map(c => {
          const far = wait(c, 'none', ask).total, w = wait(c, edges, ask), on = c.id === id, [fx, fy] = at(c.bearing, far), [x, y] = at(c.bearing, w.total), T = small ? 6 : 9, bunch = near.includes(c)
          const gap = Math.abs(far - w.total) * k, together = gap < (small ? 14 : 40), spot = SIDE[c.id], [side, dx, dy] = (small && spot.small) || spot.name, [lx, ly] = at(c.bearing, together ? Math.max(far, w.total) : far), [nside, ndx, ndy] = spot.now
          const tx = lx + dx, ty = c.id === 'Leeds' ? cy - (small ? 38 : 50) - (ask === 'tickets' ? 26 * k : 0) : ly + dy, loud = !small || on
          return <g key={c.id} role="button" tabIndex={0} aria-pressed={on} aria-label={`${c.id}: ${ms(w.total)} ms`} className={`hf-city ${on ? 'on' : ''}`} onClick={() => setId(c.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setId(c.id) } }}>
            <line x1={cx} y1={cy} x2={fx} y2={fy} className="hf-hit" />{gap > 1 && <line x1={x} y1={y} x2={fx} y2={fy} className="hf-was" />}
            {on ? <>{seg(c.bearing, 0, w.setup, 'hf-setup', T)}{seg(c.bearing, w.setup, w.setup + w.request, 'hf-request', T)}{seg(c.bearing, w.setup + w.request, w.total, 'hf-work', T)}</> : seg(c.bearing, 0, w.total, 'hf-now', 1.4)}
            {hasEdge(c) && c.id !== 'Leeds' ? <rect x={fx - 6} y={fy - 6} width={12} height={12} rx={2} className="hf-edge" /> : gap > 1 && <circle cx={fx} cy={fy} r={4.5} className="hf-ghost" />}
            <motion.circle className="hf-dot" initial={false} animate={{ cx: x, cy: y, r: bunch ? (on ? 5 : 3.5) : on ? 7.5 : 5 }} transition={move} />
            <text x={tx} y={ty} textAnchor={side} className="hf-name">{c.id}
              {together ? <tspan x={tx} dy={15} className="hf-ms">{ms(w.total)} ms{loud && Math.abs(far - w.total) > 5 && <tspan className="hf-old">, was {ms(far)}</tspan>}</tspan> : loud && <tspan x={tx} dy={15} className="hf-old">was {ms(far)} ms</tspan>}</text>
            {!together && loud && !bunch && <text x={x + ndx} y={y + ndy} textAnchor={nside} className="hf-ms">{ms(w.total)} ms{on && !small && w.via && w.via !== c.id ? `, via ${w.via}` : ''}</text>}
          </g>
        })}
        <circle cx={cx} cy={cy} r={near.length ? 3 : small ? 4 : 5} className="hf-london" />
        <text x={cx - (near.length ? (small ? 24 : 40) : 13)} y={cy + 9} textAnchor="end" className="hf-center">London</text>
        {near.length > 0 && (!small || edges === 'all') && <text x={cx - 9} y={cy + (small ? 74 : 86)} textAnchor="middle" className="hf-ms">{near.length} cities: 30 ms</text>}
      </svg>
      <div className="hf-legend"><span>Distance from London is waiting time.</span><span><i className="now" />waiting time now</span>{edges !== 'none' && <><span><i className="old" />without edges</span><span><i className="edge" />has an edge{edges === 'three' ? ': New York, Mumbai, Sydney' : ''}</span></>}</div>
      <div className="hf-read" aria-live="polite">
        <div className="hf-big"><b>{ms(now.total)}<small>ms</small></b><span>{id}, {now.via === null ? 'directly to London' : now.via === id ? 'through an edge in the same city' : `through the edge in ${now.via}`}</span></div>
        <dl><div><dt><i className="hf-k1" />Setup, two round trips</dt><dd>{ms(now.setup)} ms</dd></div><div><dt><i className="hf-k2" />The request’s own trip</dt><dd>{ms(now.total) - ms(now.setup) - now.work} ms</dd></div><div><dt><i className="hf-k3" />Work in London</dt><dd>{now.work} ms</dd></div></dl>
        <div className="hf-mean"><b>{ms(mean)} ms</b><span>average of the seven cities</span></div>
      </div>
      <p className="cdn-note">The least possible times: light in fibre along the shortest path, a new secure connection in two trips (TCP and TLS 1.3), and 10 ms assumed to an edge in the same city. Waiting for the database is left out.</p>
    </div>
  </Figure>
}
