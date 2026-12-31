import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { Button, Figure, Segmented, prefersReducedMotion, rng, useColors, useFrameLoop, useWidth } from '@/ui'
import './data-models.css'

type Act = 'move' | 'load' | 'map' | 'sell'
const EVENTS = 250, ORDERS = 365_000 / 20, SEATS = 500, N = 1 + EVENTS + ORDERS, FRIDAY = 120, ANA = 1 + EVENTS + 12_980, HALF = Math.floor(N / 2)
const C14 = 223, n = (x: number) => x.toLocaleString('en-GB'), OLD = 'Mill Lane', NEW = 'Station Road'
const SOLD = (() => { const r = rng(12); return Array.from({ length: SEATS }, (_, i) => r() < .4 || i === C14) })()
/** What each action costs in each shape. Records are counted; a document is read and rewritten whole. */
type Side = { n: string; what: string; note: string }
const COST: Record<Exclude<Act, 'move'>, { t: Side; d: Side }> = {
  load: { t: { n: '5 rows', what: 'read', note: 'Order, two tickets, event and venue, joined by their keys.' }, d: { n: '1 document', what: 'read', note: 'Everything the page shows is inside it.' } },
  map: { t: { n: '500 rows', what: 'read, with 500 seats', note: 'One row for each seat at this show.' }, d: { n: '1 document', what: 'read, with 500 seats', note: 'All the seats arrive with the event.' } },
  sell: { t: { n: '1 row', what: 'changed, with 1 seat', note: 'The other 499 seats are left alone.' }, d: { n: '1 document', what: 'rewritten, with 500 seats', note: 'Every other sale for this show has to change this same record.' } },
}

function Seats({ act, whole }: { act: Act; whole?: boolean }) {
  return <svg className={`tw-seats ${whole ? 'whole' : ''}`} viewBox="0 -17 350 87" role="img" aria-label="The 500 seats of Friday’s show, with 14C marked">
    {SOLD.map((s, i) => { const x = i % 50 * 7, y = Math.floor(i / 50) * 7, me = i === C14, lit = act === 'map' || (act === 'sell' && (me || whole)), soft = whole && act === 'sell' && !me
      return <rect key={i} x={x + .5} y={y + .5} width={6} height={6} rx={1.4} className={`${s && !(me && act === 'sell') ? 'sold' : ''} ${lit ? 'lit' : ''} ${soft ? 'soft' : ''}`} style={{ transitionDelay: lit && act === 'map' ? `${i * 1.2}ms` : '0ms' }} /> })}
    <rect className={`me ${act === 'sell' ? 'on' : ''}`} x={C14 % 50 * 7 - 1.5} y={Math.floor(C14 / 50) * 7 - 1.5} width={10} height={10} rx={2.5} />
    <path className="lead" d={`M${C14 % 50 * 7 + 3.5} -3V${Math.floor(C14 / 50) * 7 - 2}`} /><text x={C14 % 50 * 7 + 3.5} y={-6} textAnchor="middle">14C</text>
  </svg>
}
const Door = ({ act, moved }: { act: Act; moved: boolean }) => <span className={`tw-door ${act !== 'move' ? '' : moved ? 'new' : 'old'}`}>{act === 'move' && moved ? NEW : OLD}</span>
const Row = ({ t, on, children }: { t: string; on?: string | false; children: ReactNode }) => <div className={`tw-row ${on || ''}`}><small>{t}</small><div>{children}</div></div>

function Field({ done }: { done: number }) {
  const [box, measured] = useWidth(), W = Math.max(200, measured), cv = useRef<HTMLCanvasElement>(null), c = useColors(), small = W < 500
  const g = useMemo(() => { const p = small ? 2 : 3, m = small ? 1.5 : 2, q = small ? 5 : 6, ec = Math.floor(W / q), top = Math.ceil((1 + EVENTS) / ec) * q + 28, oc = Math.floor(W / p)
    return { p, m, q, ec, top, oc, H: top + Math.ceil(ORDERS / oc) * p + 2 } }, [W, small])
  const at = (i: number) => i <= EVENTS ? { x: i % g.ec * g.q, y: Math.floor(i / g.ec) * g.q, s: g.q - 1 } : { x: (i - 1 - EVENTS) % g.oc * g.p, y: g.top + Math.floor((i - 1 - EVENTS) / g.oc) * g.p, s: g.m }
  useEffect(() => {
    const el = cv.current!, x = el.getContext('2d')!, r = devicePixelRatio || 1; el.width = W * r; el.height = g.H * r; x.scale(r, r)
    for (let i = 0; i < N; i++) { const a = at(i); x.fillStyle = i < done ? c.s1 : c.s2; x.fillRect(a.x, a.y, a.s, a.s) }
  }, [done, g, W, c])
  const pin = (i: number, text: string) => { const a = at(i), left = a.x > W * .6
    return <span className={`tw-pin ${left ? 'left' : ''}`} style={{ left: a.x + a.s / 2, top: a.y + a.s / 2 }}><i /><b>{text}</b></span> }
  return <div ref={box} className="tw-field" style={{ height: g.H }}>
    <canvas ref={cv} style={{ width: W, height: g.H }} role="img" aria-label={`${n(N)} marks, one for each document that holds the address of the entrance`} />
    <p style={{ top: g.top - 23 }}>{n(ORDERS)} orders</p>
    {pin(FRIDAY, 'Friday’s show')}{pin(ANA, 'Ana’s order')}
  </div>
}

export function TwoShapes() {
  const [act, setAct] = useState<Act>('move'), [done, setDone] = useState(HALF), [run, setRun] = useState(false), pos = useRef(HALF)
  const loop = useFrameLoop<HTMLDivElement>(dt => { pos.current = Math.min(N, pos.current + dt * N / 7); setDone(Math.floor(pos.current)); if (pos.current >= N) setRun(false) }, run)
  const pick = (a: Act) => { setAct(a); setRun(false) }
  const go = () => { if (run) return setRun(false); if (done >= N) pos.current = 0; if (prefersReducedMotion()) { pos.current = done >= N ? HALF : N; return setDone(pos.current) } setRun(true) }
  const move = act === 'move', all = done >= N, cost: { t: Side; d: Side } = move ? { t: { n: '1 row', what: 'changed', note: 'Every page looks the address up here.' }, d: { n: `${n(done)} of ${n(N)}`, what: 'documents changed', note: all ? 'Every copy agrees again.' : 'Two addresses are stored, and nothing says which is right.' } } : COST[act]
  const read = act === 'load' ? 'read' : '', sell = act === 'sell', bought = sell ? 'ghost' : read, buyer = sell ? 'New order' : 'Ana, 5 June', seats = sell ? ['14C, £60'] : ['14C, £60', '14D, £60']
  const head = (k: 't' | 'd') => <header className={`h${k}`}><h5>{k === 't' ? 'Tables' : 'Documents'}</h5><b>{cost[k].n}</b><em>{cost[k].what}</em><p>{cost[k].note}</p></header>
  return <Figure title="The same facts as tables and as documents" illustrative="Computed from invented volumes"
    caption="Let the move carry on, or stop it anywhere. Then compare the other actions. Records are counted, not time, and a document is read and rewritten whole. Selling also adds an order (dashed, not counted)."
    controls={<><Segmented label="Action" value={act} onChange={pick} options={[{ value: 'move', label: 'Move the entrance' }, { value: 'load', label: 'Load Ana’s order' }, { value: 'map', label: 'Open the seat map' }, { value: 'sell', label: 'Sell 14C' }]} />
      {move && <Button onClick={go}>{run ? <Pause size={15} /> : all ? <RotateCcw size={15} /> : <Play size={15} />}{run ? 'Stop here' : all ? 'Move it again' : 'Carry on'}</Button>}</>}>
    <div className="tw" ref={loop}>
      {head('t')}{head('d')}
      <section className="rt"><h5>In tables</h5>
        <Row t="venues" on={move ? 'chg' : read}><span>Varley Hall</span><Door act={act} moved /></Row>
        <Row t="events" on={read}><span>Friday at Varley Hall</span></Row>
        <Row t="orders" on={bought}><span>{buyer}</span></Row>
        {seats.map(s => <Row key={s} t="tickets" on={bought}><span>{s}</span></Row>)}
        <div className="tw-row bare"><small>event_seats</small><Seats act={act} /></div>
      </section>
      <section className="rd"><h5>In documents</h5>
        <div className={`tw-doc ${act === 'map' ? 'read' : sell || (move && done > FRIDAY) ? 'chg' : ''}`}><small>event</small><div><b>Friday at Varley Hall</b><Door act={act} moved={done > FRIDAY} /></div><Seats act={act} whole /></div>
        <div className={`tw-doc ${move && done > ANA ? 'chg' : bought}`}><small>order</small><div><b>{buyer}</b><Door act={act} moved={done > ANA} /></div><p>Friday at Varley Hall</p><ul>{seats.map(s => <li key={s}>{s}</li>)}</ul></div>
      </section>
      {move && <div className="tw-all"><div className="tw-all-head"><b>All {n(N)} documents that hold this address</b>
        <ul className="legend"><li><i className="dot" style={{ ['--c' as string]: 'var(--s1)' }} />{NEW}: {n(done)}</li><li><i className="dot" style={{ ['--c' as string]: 'var(--s2)' }} />{OLD}: {n(N - done)}</li></ul></div>
        <p className="tw-lab">1 venue and {EVENTS} events</p><Field done={done} /></div>}
    </div>
  </Figure>
}
