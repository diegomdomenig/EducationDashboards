import { useState, type PointerEvent } from 'react'
import { Figure } from '@/ui'
import './transactions.css'

/** Positions on a schematic scale of 0 to 100. The transaction ends with its commit; the call starts when the request is sent and ends with the answer. */
const PLANS = [
  { name: 'Charge inside', tx: [4, 84], call: [18, 62] },
  { name: 'Charge first', tx: [52, 84], call: [4, 46] },
  { name: 'Charge last', tx: [4, 36], call: [44, 84] },
]
/** Once the request is out, the provider may carry it out or refuse the card, whether or not Balcony is still running to hear which. */
function outcome(p: typeof PLANS[number], t: number) {
  const sent = t >= p.call[0], heard = t >= p.call[1], sold = t >= p.tx[1]
  return sold && heard ? { v: 'good', a: 'Whole', b: 'Ana has paid and has her seats.' }
    : sold && sent ? { v: 'bad', a: 'Sold, payment unknown', b: 'The card may be charged or refused, and nobody hears which.' }
    : sold ? { v: 'bad', a: 'Sold, not paid', b: 'Nobody is left to charge the card.' }
    : heard ? { v: 'bad', a: 'Paid, no order', b: 'Balcony has nothing to match the money.' }
    : sent ? { v: 'bad', a: 'Perhaps paid, no order', b: 'The charge may still go through, and nobody hears the answer.' }
    : { v: '', a: 'Nothing happened', b: 'Ana can try again.' }
}

export function WhereTheCharge() {
  const [t, setT] = useState(50)
  const seek = (e: PointerEvent<HTMLDivElement>) => { if (e.type === 'pointermove' && !e.buttons) return; const r = e.currentTarget.getBoundingClientRect(); setT(Math.max(0, Math.min(100, Math.round((e.clientX - r.left) / r.width * 100)))) }
  return <Figure title="The gap moves, and never closes" illustrative="Order of events only, not to scale"
    caption="Drag the line to the moment at which the server stops. In the red stretch of each row, a stop can leave the database and the payment provider with records that disagree. Every row has one.">
    <div className="tg">
      <label className="tg-row tg-head"><b>Server stops at</b><span className="slider"><input type="range" min={0} max={100} value={t} aria-valuetext={PLANS.map(p => `${p.name}: ${outcome(p, t).a}`).join('. ')} onChange={e => setT(+e.target.value)} style={{ ['--p' as string]: '0%' }} /></span></label>
      {PLANS.map(p => { const o = outcome(p, t), g0 = Math.min(p.call[0], p.tx[1]), g1 = Math.max(p.tx[1], p.call[0] > p.tx[1] ? p.call[1] : 0), pc = (v: number) => `${v}%`
        return <div className="tg-row" key={p.name}><h5>{p.name}</h5>
          <div className="tg-time" onPointerDown={seek} onPointerMove={seek}>
            <div className="tg-gap" style={{ left: pc(g0), width: pc(g1 - g0) }} />
            <div className="tg-bars" style={{ ['--t' as string]: pc(t) }}>
            <div className="tg-tx" style={{ left: pc(p.tx[0]), width: pc(p.tx[1] - p.tx[0]) }}><span>transaction</span></div>
            <div className="tg-call" style={{ left: pc(p.call[0]), width: pc(p.call[1] - p.call[0]) }}><span>card charge</span></div>
            <i className="tg-mark commit" style={{ left: pc(p.tx[1]) }} /><i className="tg-mark paid" style={{ left: pc(p.call[0]) }} />
            </div>
            <div className="tg-stop" style={{ left: pc(t) }} />
          </div>
          <div className={`tg-end ${o.v}`} aria-live="polite"><b>{o.a}</b><span>{o.b}</span></div>
        </div> })}
      <ul className="tg-key"><li><i className="tg-mark commit" />commit record written</li><li><i className="tg-mark paid" />request to charge sent</li><li><i className="tg-swatch" />the two records may disagree</li></ul>
    </div>
  </Figure>
}
