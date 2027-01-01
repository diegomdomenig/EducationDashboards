import { useState, type ReactNode } from 'react'
import { Figure, Segmented } from '@/ui'
import './api.css'

const CALLS = ['create a hold', 'create an order', 'create a payment', 'create the tickets']
type Left = { text: string; note: string; tone: '' | 'good' | 'bad' | 'warn' }
const KINDS = ['Seats 14C, 14D', 'Order', 'Money', 'Tickets']
/** What exists ten minutes after the hotel's program stopped, when any hold has run out. */
function left(stop: number): Left[] {
  const done = stop === 4, paid = stop >= 3
  return [
    done ? { text: 'sold', note: 'to the guest', tone: 'good' } : { text: 'on sale again', note: 'the hold ran out', tone: paid ? 'bad' : '' },
    done ? { text: 'complete', note: 'paid, with tickets', tone: 'good' } : stop === 1 ? { text: 'none', note: 'never created', tone: '' } : paid ? { text: 'paid', note: 'but not fulfilled', tone: 'bad' } : { text: 'unpaid', note: 'nobody removes it', tone: 'warn' },
    paid ? { text: '£120', note: 'taken from the guest', tone: done ? 'good' : 'bad' } : { text: '£0', note: 'nothing taken', tone: '' },
    done ? { text: '2 tickets', note: 'sent to the guest', tone: 'good' } : { text: 'none', note: paid ? 'nobody is making them' : 'none owed', tone: paid ? 'bad' : '' },
  ]
}
const WHOLE: Left[] = [{ text: 'sold', note: 'to the guest', tone: 'good' }, { text: 'complete', note: 'paid, with tickets', tone: 'good' }, { text: '£120', note: 'taken from the guest', tone: 'good' }, { text: '2 tickets', note: 'sent to the guest', tone: 'good' }]

/** Calls and what they left behind share one grid, so each outcome stays with its call: below it, or beside it on a phone. */
function Track({ stop, items, children }: { stop: number; items: Left[]; children: ReactNode }) {
  return <div className="af-track" style={{ ['--cut' as string]: stop }}>
    <i className="af-run" /><i className="af-cut"><span>stops{stop === 4 && <em>, all done</em>}</span></i>
    {children}
    <p className="af-later">Ten minutes later</p>
    {items.map((l, i) => <div key={i} className={`af-left ${l.tone}`} style={{ ['--i' as string]: i + 1 }}><span>{KINDS[i]}</span><b>{l.text}</b><span>{l.note}</span></div>)}
  </div>
}

export function FourCallsOrOne() {
  const [stop, setStop] = useState(3)
  return <Figure title="The hotel’s program stops in the middle of a sale" illustrative="Illustrative"
    controls={<Segmented label="The program stops after step" value={stop} onChange={setStop} options={[1, 2, 3, 4].map(n => ({ value: n, label: String(n) }))} />}
    caption="Move the stop. With four calls, whatever the program had not yet asked for never happens. With one, Balcony carries on alone. If the card were declined, Balcony would undo the sale and leave nothing behind.">
    <div className="af" aria-live="polite">
      <section>
        <h5>Four calls, one for each table</h5>
        <Track stop={stop} items={left(stop)}>{CALLS.map((c, i) => <div key={c} className={`af-call ${i < stop ? 'sent' : 'never'}`} style={{ ['--i' as string]: i + 1 }}><b>{i + 1}</b>{c}</div>)}</Track>
      </section>
      <section className="whole">
        <h5>One call that states the task</h5>
        <Track stop={stop} items={WHOLE}>
          <div className="af-call sent" style={{ ['--i' as string]: 1 }}><b>1</b>sell these two seats to this guest</div>
          <div className="af-own">Balcony holds, charges and issues by itself</div>
        </Track>
        <p className="af-after">{stop < 4 ? 'When the program is running again, it repeats the call. The call carries an idempotency key, so Balcony recognizes it and returns the result without selling twice.' : 'The program receives the result as the answer to its call.'}</p>
      </section>
      <ul className="af-key"><li><i className="r" />the hotel’s program is running</li><li><i className="p" />its calls</li><li><i className="b" />work that Balcony does alone</li></ul>
    </div>
  </Figure>
}
