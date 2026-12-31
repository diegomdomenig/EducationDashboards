import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { Figure, Toggle } from '@/ui'
import './data-models.css'

/** The rows and rules are real enough to evaluate: each attempt is tested against the rules that stand in its way. */
type Attempt = { into: 'orders' | 'tickets' | 'event_seats'; text: string; buyer?: string | null; event?: number; seat?: string; price?: number; bad?: string }
const WRITERS: { who: string; rows: Attempt[] }[] = [
  { who: 'Website', rows: [{ into: 'orders', text: 'Order with no buyer', buyer: null, bad: 'nobody to send it to' }, { into: 'tickets', text: 'Ticket for 14F, £60', event: 812, seat: '14F', price: 60 }] },
  { who: 'Import script', rows: [{ into: 'event_seats', text: 'Seat 14G at −£60', event: 812, seat: '14G', price: -60, bad: 'a negative price' }, { into: 'event_seats', text: 'Seat 14C, entered again', event: 812, seat: '14C', price: 60, bad: 'two rows for one seat' }] },
  { who: 'Support engineer', rows: [{ into: 'tickets', text: 'Ticket for event 821', event: 821, seat: '14H', price: 60, bad: 'there is no event 821' }, { into: 'tickets', text: 'Second ticket for 14C', event: 812, seat: '14C', price: 60, bad: 'two valid tickets, one seat' }] },
]
const EVENTS = [811, 812, 813], SEATS = ['14C', '14D', '14E', '14F']
const website = (a: Attempt) => a.buyer === null || (a.price ?? 0) < 0
function constraint(a: Attempt) {
  if (a.buyer === null) return 'the not-null constraint'
  if ((a.price ?? 0) < 0) return 'the check on prices'
  if (a.event && !EVENTS.includes(a.event)) return 'the foreign key'
  if (a.into === 'event_seats' && SEATS.includes(a.seat!)) return 'the primary key'
}

export function BadRows() {
  const [web, setWeb] = useState(true), [db, setDb] = useState(false)
  const run = WRITERS.map((w, i) => ({ ...w, rows: w.rows.map(a => { const c = db ? constraint(a) : undefined, stop = web && i === 0 && website(a) ? 1 : c ? 2 : 0; return { ...a, stop, why: stop === 1 ? 'refused by the website' : stop ? `refused by ${c}` : a.bad ? `got in: ${a.bad}` : 'got in, as it should' } }) }))
  const landed = run.flatMap(w => w.rows).filter(r => !r.stop), wrong = landed.filter(r => r.bad).length
  return <Figure title="Six rows on their way into the tables" illustrative="Computed; the rows are invented"
    caption="Turn on the database constraints, then turn off the website’s checks. Notice which rows each of them can stop, and the one that still gets in."
    controls={<><Toggle label="Website checks" checked={web} onChange={setWeb} /><Toggle label="Database constraints" checked={db} onChange={setDb} /></>}>
    <div className="br">
      <ul className="br-key"><li><span className="br-tok ok"><Check size={13} strokeWidth={2.6} /></span>a correct row, let in</li><li><span className="br-tok stop"><X size={13} strokeWidth={2.6} /></span>a wrong row, refused</li><li><span className="br-tok bad"><X size={13} strokeWidth={2.6} /></span>a wrong row, let in</li></ul>
      <div className="br-head"><span /><div><i style={{ left: '30%' }}>Website checks</i><i style={{ left: '62%' }}>Constraints</i><i style={{ left: '88%' }}>Tables</i></div></div>
      {run.map((w, i) => <section key={w.who}><h5>{w.who}</h5>
        {w.rows.map(r => <div key={r.text} className="br-lane"><div className="br-text"><b>{r.text}</b><span className={!r.stop && r.bad ? 'bad' : ''}>{r.why}</span></div>
          <div className="br-track"><i className="br-in" />{i === 0 && <i className={`br-gate one ${web ? 'on' : ''}`} />}<i className={`br-gate two ${db ? 'on' : ''}`} />
            <i className="br-path" style={{ width: r.stop === 1 ? '27%' : r.stop === 2 ? '59%' : '88%' }} />
            <span className={`br-tok ${r.stop ? '' : r.bad ? 'bad' : 'ok'} ${r.stop ? 'stop' : ''}`} style={{ left: r.stop === 1 ? '26%' : r.stop === 2 ? '58%' : '88%' }}>{r.bad ? <X size={15} strokeWidth={2.6} /> : <Check size={15} strokeWidth={2.6} />}</span></div></div>)}</section>)}
      <p className="br-end" aria-live="polite"><b>{landed.length} rows got in.</b> <b className={wrong ? 'bad' : ''}>{wrong} of them {wrong === 1 ? 'is' : 'are'} wrong.</b></p>
    </div>
  </Figure>
}
