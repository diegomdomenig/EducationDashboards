import { useState } from 'react'
import { Figure, Segmented, Toggle, useWidth } from '@/ui'
import './verifying.css'

const ROWS = [11, 12, 13, 14, 15], LETTERS = [...'ABCDEFGHIJKL']
const SEATS = ROWS.flatMap(r => LETTERS.map(l => `${r}${l}`)), EMPTY = '12H', LIMIT = 15
/** `who` marks the tickets the figure is about. Ages are in minutes. */
type Ticket = { seat: string; purchase: string; age: number; who?: 'Ana' | 'Ben' }
type Payment = { purchase: string; age: number; state: 'taken' | 'refunded' }
type Books = { tickets: Ticket[]; payments: Payment[] }

const EVENTS = {
  swap: { label: '14C sold twice, one seat empty', note: 'Ana and Ben both hold a ticket for 14C. Nobody has one for 12H.' },
  extra: { label: '14C sold twice, hall full', note: 'Every seat is sold, and 14C has been sold to Ana and to Ben.' },
  paid: { label: 'Paid, no ticket', note: 'Ana paid £60 forty minutes ago and never received a ticket.' },
  unpaid: { label: 'Ticket, not paid', note: 'Ana has had a ticket for 14C for forty minutes. No payment for it exists.' },
  fine: { label: 'A normal sale', note: 'Ana bought 14C and paid for it, like the 59 other buyers.' },
} as const
type Event = keyof typeof EVENTS

function books(e: Event): Books {
  const gone = e === 'swap' ? EMPTY : e === 'paid' ? '14C' : ''
  const tickets: Ticket[] = SEATS.filter(s => s !== gone).map((seat, i) => ({ seat, purchase: seat === '14C' ? 'Ana' : `p${i}`, age: 40, who: seat === '14C' ? 'Ana' : undefined }))
  if (e === 'swap' || e === 'extra') tickets.push({ seat: '14C', purchase: 'Ben', age: 40, who: 'Ben' })
  const payments = tickets.filter(t => !(e === 'unpaid' && t.who)).map((t): Payment => ({ purchase: t.purchase, age: 40, state: 'taken' }))
  if (e === 'paid') payments.push({ purchase: 'Ana', age: 40, state: 'taken' })
  return { tickets, payments }
}
/** The four checks, run on the tickets and payments above. */
function checks({ tickets, payments }: Books) {
  const per = new Map<string, number>(); for (const t of tickets) per.set(t.seat, (per.get(t.seat) ?? 0) + 1)
  const twice = [...per].filter(([, n]) => n > 1), has = new Set(tickets.map(t => t.purchase)), paid = new Set(payments.filter(p => p.state === 'taken').map(p => p.purchase))
  const kept = payments.filter(p => p.state === 'taken' && p.age > LIMIT && !has.has(p.purchase)), free = tickets.filter(t => t.age > LIMIT && !paid.has(t.purchase))
  return [
    { tag: 'Count', text: 'Tickets never exceed seats', bad: tickets.length > SEATS.length, says: `${tickets.length} tickets, ${SEATS.length} seats` },
    { tag: 'P1', text: 'No seat has two valid tickets', bad: twice.length > 0, says: twice.length ? `${twice[0][0]} has ${twice[0][1]}` : 'none found' },
    { tag: 'P2', text: `No payment without a ticket after ${LIMIT} minutes`, bad: kept.length > 0, says: kept.length ? `${kept[0].purchase}’s £60, ${kept[0].age} minutes old` : 'none found' },
    { tag: 'P3', text: `No unpaid ticket after ${LIMIT} minutes`, bad: free.length > 0, says: free.length ? `${free[0].seat}, ${free[0].age} minutes old` : 'none found' },
  ]
}
const place = (i: number) => { const r = Math.floor(i / 12), c = i % 12, a = (c - 5.5) * 4.7 * Math.PI / 180, R = 330 + r * 46; return { x: 240 + R * Math.sin(a), y: -268 + R * Math.cos(a), deg: -a * 180 / Math.PI } }

export function WhichCheck() {
  const [event, setEvent] = useState<Event>('swap'), [fourth, setFourth] = useState(false), [ref, width] = useWidth(480)
  const b = books(event), result = checks(b), on = result.filter((_, i) => i < 3 || fourth), missed = event !== 'fine' && on.every(c => !c.bad), f = 13.5 * 480 / Math.min(480, width)
  return <Figure title="Which check notices?" illustrative="Computed from invented sales"
    caption="Compare the first two events: the count notices a double sale only if no other seat is empty. Then choose the unpaid ticket. Nothing reports it until the fourth check is switched on."
    controls={<Segmented label="What happened" options={(Object.keys(EVENTS) as Event[]).map(value => ({ value, label: EVENTS[value].label }))} value={event} onChange={setEvent} />}>
    <div className="vh">
      <div ref={ref} className="vh-hall">
        <svg viewBox="0 -10 480 300" role="img" aria-label={`A hall of 60 seats. ${EVENTS[event].note}`}>
          <path d="M112 22 A 300 300 0 0 0 368 22 L 360 -6 A 282 282 0 0 1 120 -6 Z" className="vh-stage" /><text x={240} y={41} textAnchor="middle" style={{ fontSize: f }} className="vh-soft">stage</text>
          {SEATS.map((s, i) => {
            const { x, y, deg } = place(i), t = b.tickets.filter(k => k.seat === s), star = t.some(k => k.who) || (!t.length), two = t.length > 1
            return <g key={s} transform={`translate(${x} ${y + 12}) rotate(${deg})`}>
              {two ? <><path d="M0 -17 H-15 a5 5 0 0 0 -5 5 V12 a5 5 0 0 0 5 5 H0 Z" fill="var(--s1)" /><path d="M0 -17 H15 a5 5 0 0 1 5 5 V12 a5 5 0 0 1 -5 5 H0 Z" fill="var(--s2)" /><line y1={-17} y2={17} stroke="var(--surface)" strokeWidth={2} /></>
                : <rect x={-12.5} y={-11.5} width={25} height={23} rx={5} className={!t.length ? 'vh-empty' : star ? event === 'unpaid' ? 'vh-free' : 'vh-ana' : 'vh-sold'} />}
            </g>
          })}
        </svg>
        <ul className="vh-key">
          <li><i className="sold" />sold</li>{(event === 'swap' || event === 'paid') && <li><i className="empty" />{event === 'paid' ? '14C, no ticket' : 'empty'}</li>}
          {event !== 'paid' && <li><i className={event === 'unpaid' ? 'free' : 'ana'} />{event === 'unpaid' ? '14C, Ana, not paid' : '14C, Ana'}</li>}
          {(event === 'swap' || event === 'extra') && <li><i className="ben" />14C, Ben</li>}
        </ul>
        <p className="vh-note">{EVENTS[event].note}</p>
      </div>
      <ol className="vh-checks">{result.map((c, i) => { const off = i === 3 && !fourth; return <li key={c.tag} data-bad={c.bad && !off} data-off={off}>
        <b>{c.tag}</b><div><span>{c.text}</span>{off ? <em>not in the document</em> : <em>{c.bad ? 'Reported: ' : 'Quiet: '}{c.says}</em>}{i === 3 && <Toggle label="Run this check" checked={fourth} onChange={setFourth} />}</div></li> })}
        <li className="vh-sum" data-missed={missed}>{event === 'fine' ? 'Nothing is wrong, and nothing is reported.' : missed ? 'Something is wrong, and no check reports it.' : `Reported by ${on.filter(c => c.bad).map(c => c.tag === 'Count' ? 'the count' : c.tag).join(' and ')}.`}</li>
      </ol>
    </div>
  </Figure>
}
