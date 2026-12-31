import { useMemo, useState } from 'react'
import { Figure, Slider, useWidth } from '@/ui'
import './request-path.css'

/** Median round trips from Azure's London region, ms. The value for London is London to Cardiff, standing in for "nearby". */
const PLACES = { London: 7, Frankfurt: 17, Virginia: 78, Sydney: 261 }
type Place = keyof typeof PLACES | 'split'
const LOOKUP = 20, WORK = 50, CALL = 2, NEAR = .5
type Leg = { from: 0 | 1 | 2; to: 0 | 1 | 2; at: number; end: number; kind: 'user' | 'db' | 'work'; name: string }

/** Every leg of one page load in order. A leg that stays in one place is work. */
export function legs(place: Place, calls: number) {
  const user = place === 'split' ? PLACES.London : PLACES[place], db = place === 'split' ? PLACES.Virginia : NEAR, out: Leg[] = []
  let t = 0
  const add = (from: Leg['from'], to: Leg['to'], ms: number, kind: Leg['kind'], name: string) => { out.push({ from, to, at: t, end: t += ms, kind, name }) }
  add(0, 0, LOOKUP, 'work', 'name lookup')
  for (const name of ['connection', 'encryption']) { add(0, 1, user / 2, 'user', name); add(1, 0, user / 2, 'user', name) }
  add(0, 1, user / 2, 'user', 'request')
  for (let i = 0; i < calls; i++) { add(1, 1, WORK / (calls + 1), 'work', 'server'); add(1, 2, db / 2, 'db', 'call'); add(2, 2, CALL, 'work', 'database'); add(2, 1, db / 2, 'db', 'call') }
  add(1, 1, WORK / (calls + 1), 'work', 'server'); add(1, 0, user / 2, 'user', 'reply')
  return { legs: out, total: t, user: 3 * user, db: calls * db, work: LOOKUP + WORK + calls * CALL, userTrip: user, dbTrip: db }
}
const TONE = { user: 'var(--s3)', db: 'var(--s5)', work: 'var(--ink-3)' }, ms = (v: number) => `${v < 10 && v % 1 ? v.toFixed(1) : Math.round(v).toLocaleString('en-US')} ms`
const ROWS: { id: Place; label: string }[] = [...Object.keys(PLACES).map(k => ({ id: k as Place, label: `Both in ${k}` })), { id: 'split', label: 'Server London, database Virginia' }]
const LONGEST = legs('split', 20).total
// The gap between two places grows with the distance between them. The drawing keeps the height of the farthest pair.
const gap = (trip: number) => 32 + 5 * Math.sqrt(trip), TALL = gap(PLACES.Sydney) + gap(NEAR)

export function PageTime() {
  const [place, setPlace] = useState<Place>('Virginia'), [calls, setCalls] = useState(1), [ref, w] = useWidth(800)
  const r = useMemo(() => legs(place, calls), [place, calls]), all = useMemo(() => ROWS.map(p => ({ ...p, ...legs(p.id, calls) })), [calls]), split = place === 'split', narrow = w < 560
  const max = r.total <= 400 ? 400 : r.total <= 1000 ? 1000 : 1800, step = max === 400 ? (narrow ? 200 : 100) : max === 1000 ? (narrow ? 500 : 250) : narrow ? 900 : 300
  const L = narrow ? 78 : 120, R = 16, x = (t: number) => L + (w - L - R) * t / max
  const y2 = 14 + TALL, y1 = y2 - gap(r.dbTrip), y0 = y1 - gap(r.userTrip), y = [y0, y1, y2], foot = y2 + 32, H = foot + 24
  const where = [['Buyer', 'London'], ['Server', split ? 'London' : place], ['Database', split ? 'Virginia' : place]]
  // Many short calls would run together into a block of travel. They are drawn as a stretch of work with hairlines instead.
  const px = (t: number) => x(t) - x(0), dense = calls > 3 && px(r.dbTrip) < 4, first = r.legs.find(g => g.kind === 'db')!.at, last = r.legs.findLast(g => g.kind === 'db')!.end
  const every = Math.ceil(3 * calls / px(last - first)), inside = last - first - r.db, note = `${calls} calls: ${ms(r.db)} of travel, ${ms(inside)} of work`, mid = Math.min(x((first + last) / 2), w - R - 125)
  return <Figure title="Where one page load spends its time" illustrative="Computed from measured trips and assumed work"
    caption="Suppose Balcony moved. With one database call, compare the places. Then set 20 calls and compare both machines in Virginia with only the database there. London uses the trip from London to Cardiff, as a stand-in for a nearby buyer."
    source={{ label: 'Microsoft, Azure round-trip medians, 30 days to 30 July 2026', url: 'https://learn.microsoft.com/en-us/azure/networking/azure-network-latency' }}
    controls={<Slider label="Database calls, one after another" value={calls} onChange={setCalls} min={1} max={20} />}>
    <div className="rp-places" role="group" aria-label="Where the machines are"><h5>Where the server and the database are <span>(select one)</span></h5>{all.map(p => <button type="button" key={p.id} aria-pressed={p.id === place} aria-label={`${p.label}: ${ms(p.total)}`} onClick={() => setPlace(p.id)}>
      <span>{p.label}</span><span className="rp-track">{([p.user, p.db, p.work]).map((v, i) => <i key={i} style={{ width: `${100 * v / LONGEST}%`, background: [TONE.user, TONE.db, TONE.work][i] }} />)}<em>{ms(p.total)}</em></span></button>)}</div>
    <div className="rp-sum"><h5>{ROWS.find(p => p.id === place)!.label}, step by step</h5><ul>
      <li style={{ ['--c' as string]: TONE.user }}><span>travel to and from the buyer</span><em>3 × {ms(r.userTrip)} = {ms(r.user)}</em></li>
      <li style={{ ['--c' as string]: TONE.db }}><span>travel to and from the database</span><em>{calls} × {ms(r.dbTrip)} = {ms(r.db)}</em></li>
      <li style={{ ['--c' as string]: TONE.work }}><span>name lookup and work</span><em>{ms(r.work)}</em></li></ul></div>
    <div ref={ref}><svg width={w} height={H} role="img" aria-label={`One page load takes ${ms(r.total)}: ${ms(r.user)} travelling to and from the buyer, ${ms(r.db)} to and from the database, ${ms(r.work)} of lookup and work.`} className="rp-time">
      {Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step).map(t => <g key={t}><line x1={x(t)} x2={x(t)} y1={y0} y2={foot + 4} stroke="var(--line)" /><text x={x(t)} y={foot + 19} textAnchor={t === 0 ? 'start' : t === max ? 'end' : 'middle'} className="tick">{t === 0 ? '0' : `${t.toLocaleString('en-US')} ms`}</text></g>)}
      {y.map((v, i) => <g key={i}><line x1={x(0)} x2={x(max)} y1={v} y2={v} stroke="var(--neutral)" strokeWidth={9} strokeLinecap="round" opacity={.5} />
        <text x={0} y={v} className="place b">{where[i][0]}</text><text x={0} y={v + 16} className="place">{where[i][1]}</text></g>)}
      {dense && <><rect x={x(first)} y={y1} width={x(last) - x(first)} height={y2 - y1} fill="color-mix(in oklab, var(--ink-3) 45%, var(--surface))" />
        <text x={mid} y={y2 + 21} textAnchor="middle" className="over">{note}</text></>}
      {r.legs.map((g, i) => {
        if (dense && g.at >= first - .001 && g.end <= last + .001) { const k = r.legs.slice(0, i).filter(h => h.kind === 'db').length; return g.kind === 'db' && g.from === 1 && (k / 2) % every === 0 && <line key={i} x1={x(g.at)} x2={x(g.at)} y1={y1} y2={y2} stroke={TONE.db} strokeWidth={1} /> }
        return <line key={i} x1={x(g.at)} x2={x(g.end)} y1={y[g.from]} y2={y[g.to]} stroke={TONE[g.kind]} strokeWidth={g.kind === 'work' ? 5 : 2.4} strokeLinecap={g.kind === 'work' ? 'butt' : 'round'} />
      })}
    </svg></div>
  </Figure>
}
