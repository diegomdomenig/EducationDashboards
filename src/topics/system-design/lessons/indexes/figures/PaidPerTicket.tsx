import { useState } from 'react'
import { Check, Plus } from 'lucide-react'
import { Figure } from '@/ui'
import { levels, PAGE, RANDOM, STREAM, tablePages } from './model'
import './indexes.css'

const TICKETS = 730_000, SCAN = tablePages(TICKETS), DEEP = levels(TICKETS).length, n0 = (n: number) => n.toLocaleString('en-GB')
/** rows: how many matching tickets; apart: how many table pages they lie on. */
const ASKED = [
  { id: 'order', q: 'The tickets of one order', rows: 2, apart: 1 },
  { id: 'event', q: 'All tickets for one show', rows: 146, apart: 146 },
  { id: 'refund', q: 'Tickets refunded this week', rows: 280, apart: 280 },
] as const
const INDEXES = [
  { id: 'id', name: 'id', fixed: true, helps: 'primary key, always there' }, { id: 'order', name: 'order_id' }, { id: 'event', name: 'event_id, seat' },
  { id: 'refund', name: 'refunded_at' }, { id: 'price', name: 'price_paid' },
] as const
/** A page with its lines; the new entry is the coloured one, in a different place on each. */
const Sheet = ({ at }: { at: number }) => <svg viewBox="0 0 64 60" aria-hidden>{Array.from({ length: 7 }, (_, i) => <rect key={i} x={7} y={7 + i * 7} width={i === at ? 50 : [44, 38, 47, 41, 45, 36, 42][i]} height={i === at ? 5 : 3} rx={1.5} className={i === at ? 'new' : ''} />)}</svg>

export function PaidPerTicket() {
  const [on, setOn] = useState<Record<string, boolean>>({ id: true, order: true }), writes = 1 + INDEXES.filter(i => on[i.id]).length
  return <Figure title="What each index costs and what it saves" illustrative="Computed; invented tickets"
    caption="Press a page to add or remove an index. Turn on all of them, then look for the one that shortens no bar. Splitting a full page is left out of the count.">
    <div className="ix-writes">
      <p className="ix-big" aria-live="polite"><b>{writes}</b> pages changed by each new ticket</p>
      <div className="ix-sheets">
        <div className="ix-sheet table"><Sheet at={6} /><b>tickets</b><span>the table itself</span></div>
        {INDEXES.map((x, i) => 'fixed' in x ? <div className="ix-sheet on" key={x.id}><Sheet at={6} /><b>{x.name}</b><span>{x.helps}</span></div>
          : <button type="button" key={x.id} className={`ix-sheet ${on[x.id] ? 'on' : ''}`} aria-pressed={!!on[x.id]} onClick={() => setOn({ ...on, [x.id]: !on[x.id] })}><Sheet at={on[x.id] ? [0, 5, 2, 6, 3][i] : -1} /><i className="badge">{on[x.id] ? <Check size={14} strokeWidth={3} /> : <Plus size={14} strokeWidth={3} />}</i><b>{x.name}</b><span>{on[x.id] ? 'Remove' : 'Add index'}</span></button>)}
      </div>
    </div>
    <div className="ix-asked"><p>Pages read to answer</p>
      {ASKED.map(a => { const has = on[a.id], pages = has ? DEEP + a.apart : SCAN, ms = (has ? pages * RANDOM : SCAN * PAGE / STREAM) * 1e3
        return <div key={a.id}><span>{a.q}</span><div className="bar"><i className={has ? 'fast' : ''} style={{ width: `max(4px, ${pages / SCAN * 100}%)` }} /></div><b>{n0(pages)}<small>{ms < 1 ? ms.toFixed(2) : ms.toFixed(ms < 10 ? 1 : 0)} ms</small><em>{has ? `uses ${INDEXES.find(x => x.id === a.id)!.name}` : 'full scan'}</em></b></div> })}
    </div>
  </Figure>
}
