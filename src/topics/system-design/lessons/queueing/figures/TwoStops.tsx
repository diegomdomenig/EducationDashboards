import { useState } from 'react'
import { Figure, Segmented, Slider, useWidth } from '@/ui'
import { many } from '../../../shared/queue/engine'
import './queueing.css'

const CORE = .05, DB = .02, MAX = 800, SCALE = 300, ms = (s: number) => `${s > 0 && s < .0005 ? 'under 1' : Math.round(s * 1000)} ms`

export function TwoStops() {
  const [cores, setCores] = useState(16), [db, setDb] = useState(8), [traffic, setTraffic] = useState(300), [box, W] = useWidth()
  const capA = cores / CORE, capB = db / DB, cap = Math.min(capA, capB), over = traffic >= cap, reachB = Math.min(traffic, capA), a = many(cores, traffic, CORE), b = many(db, reachB, DB)
  const small = W < 560, x = (v: number) => v / MAX * W, first = capA <= capB ? 'server cores' : 'database'
  const stops = [{ name: 'Server cores', where: 'at the cores', n: cores, more: cores < 32, cap: capA, in: traffic, wait: a.wait, work: CORE }, { name: 'Database workers', where: 'at the database', n: db, more: db < 16, cap: capB, in: reachB, wait: b.wait, work: DB }]
  const grow = stops.map(s => Math.max(0, s.in - s.cap)), total = a.wait + CORE + b.wait + DB
  const words = grow[0] && grow[1] ? `The line for the cores grows by ${grow[0]} a second and the line for the database by ${grow[1]}.` : grow[0] || grow[1] ? `The line for the ${grow[0] ? 'cores' : 'database'} grows by ${grow[0] || grow[1]} requests every second.` : `Arrivals equal what the ${first} can finish, so nothing is left to clear a line.`
  return <Figure title="The shorter bar sets the limit" illustrative
    controls={<><div className="qg-wide"><Slider label="Requests arriving per second" value={traffic} min={100} max={700} step={5} onChange={setTraffic} /></div>
      <Segmented label="Server cores" options={[16, 32].map(value => ({ value, label: String(value) }))} value={cores} onChange={setCores} />
      <Segmented label="Database workers" options={[8, 16].map(value => ({ value, label: String(value) }))} value={db} onChange={setDb} /></>}
    caption="Each block is one worker, as wide as the requests it can finish in a second. A core is free while its request is at the database. Double the cores, then raise traffic to 380: the wait moves from the upper row to the lower.">
    <div className="qg-stops" ref={box}><svg width={W} height={208} role="img" aria-label={`${stops.map(s => `${s.name}: ${s.n}, at most ${s.cap} per second`).join('. ')}. Traffic ${traffic} per second. The limit is ${cap}, set by the ${first}.`}>
      {stops.map((s, i) => { const y = 30 + i * 112, one = s.cap / s.n, busy = Math.min(s.in, s.cap)
        return <g key={s.name}><text className="qg-big" x={0} y={y - 11}>{s.name}<tspan className="tick" dx={12} style={{ letterSpacing: 0 }}>{small ? `${s.cap} a second` : `can finish ${s.cap} a second`}, {s.in >= s.cap ? 'full' : `${Math.round(100 * s.in / s.cap)}% busy`}</tspan></text>
          {s.more && <><rect x={x(s.cap) + .5} y={y + .5} width={x(s.cap) - 2} height={39} rx={3} fill="none" stroke="var(--line-2)" strokeDasharray="3 4" /><text className="tick" x={x(2 * s.cap) - 10} y={y + 25} textAnchor="end">{small ? `with ${2 * s.n}` : `with ${2 * s.n}: ${2 * s.cap} a second`}</text></>}
          {Array.from({ length: s.n }, (_, k) => { const from = k * one, x0 = x(from), wid = x(from + one) - x0 - 2, part = Math.max(0, Math.min(1, (busy - from) / one)); return <g key={k}><rect x={x0} y={y} width={wid} height={40} rx={3} fill="var(--sunken)" stroke="var(--line-2)" strokeWidth={.75} />{part > 0 && <rect x={x0} y={y} width={wid * part} height={40} rx={3} fill="var(--qg-work)" />}</g> })}
          <line x1={x(s.in)} x2={x(s.in)} y1={y - 5} y2={y + 45} stroke="var(--surface)" strokeWidth={7} /><line x1={x(s.in)} x2={x(s.in)} y1={y - 5} y2={y + 45} stroke="var(--s1)" strokeWidth={3.5} strokeLinecap="round" />
          <text className="mark-label" x={Math.max(48, Math.min(W - 48, x(s.in)))} y={y + 62} textAnchor="middle">{s.in} arrive</text></g> })}
    </svg></div>
    <div className="qg-timebar">
      <div className="line"><span className="qg-ms">{over ? 'Never settles' : <>{Math.round(total * 1000)}<small>ms per request on average</small></>}</span><span>{over ? words : `This system can take ${cap} a second. The ${first} ${first === 'database' ? 'sets' : 'set'} that limit.`}</span></div>
      <div className="qg-rows">{stops.map(s => <div key={s.name}><span>{s.where}</span>
        <div className={`qg-bar ${over ? 'none' : ''}`} aria-hidden>{!over && <><i style={{ width: `${s.wait * 1e5 / SCALE}%`, background: 'var(--s1)' }} /><i style={{ width: `${s.work * 1e5 / SCALE}%`, background: 'var(--qg-work)' }} /></>}</div>
        <span>{over ? 'no average exists' : <><b>{ms(s.wait)}</b> waiting, <b>{ms(s.work)}</b> work</>}</span></div>)}</div>
      <div className="qg-parts"><span><i style={{ background: 'var(--s1)' }} />waiting</span><span><i style={{ background: 'var(--qg-work)' }} />work</span><span>The full width of a row is 300 ms.</span></div>
    </div>
  </Figure>
}
