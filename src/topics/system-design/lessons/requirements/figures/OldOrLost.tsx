import { useState } from 'react'
import { Figure } from '@/ui'
import './requirements.css'

const STEPS = ['nobody notices', 'annoyance', 'money or trust lost', 'a promise broken']
const ITEMS: { id: string; name: string; full: string; old: number; lost: number; why: string }[] = [
  { id: 'status', name: 'Seat at purchase', full: 'Seat status at purchase', old: 3, lost: 1, why: 'A minute-old “free” can sell the seat twice. If the mark is lost, it can be worked out again from the tickets, as long as those survive.' },
  { id: 'map', name: 'Seat map', full: 'Seat map on a page', old: 1, lost: 0, why: 'An old map costs a wasted click, because the purchase checks again. If it is lost, it is drawn again from the seats.' },
  { id: 'order', name: 'Orders', full: 'Orders, with tickets and payments', old: 2, lost: 3, why: 'An order that shows up late makes the buyer doubt the site, and perhaps pay again. A lost one leaves a paying customer outside the door.' },
  { id: 'price', name: 'Price at checkout', full: 'Price at checkout', old: 2, lost: 1, why: 'An old price charges the wrong amount. A lost one stops sales until the organizer enters it again.' },
  { id: 'login', name: 'Logins', full: 'Who is logged in', old: 2, lost: 1, why: 'If this is old, someone whose access was just removed still gets in. If it is lost, everybody has to log in again.' },
  { id: 'text', name: 'Event text', full: 'Event text', old: 0, lost: 2, why: 'Nobody minds yesterday’s wording for a minute. Losing it throws away the organizer’s work.' },
  { id: 'poster', name: 'Poster', full: 'Poster', old: 0, lost: 1, why: 'An old poster harms nobody. A lost one has to be uploaded again.' },
  { id: 'views', name: 'View count', full: 'View count', old: 0, lost: 0, why: 'Nobody notices if it is behind, or if it starts again from zero.' },
]
const mid = (k: number) => `${12.5 + 25 * k}%`

export function OldOrLost() {
  const [id, setId] = useState('status'), item = ITEMS.find(i => i.id === id)!, pair = id === 'status' || id === 'map'
  return <Figure title="Strict in one direction, relaxed in the other" illustrative="Balcony’s judgements, open to argument"
    caption="Select an item to see the reason for its place. The seat map and the seat status describe the same seat, and are far apart because they are used for different things.">
    <div className="rq-cq"><div className="rq-plane">
      <p className="rq-ytitle">Cost if it is <b>gone</b></p>
      <div className="rq-ys">{[...STEPS].reverse().map(s => <span key={s}>{s}</span>)}</div>
      <div className="rq-grid">
        {[3, 2, 1, 0].flatMap(l => [<span className="rq-yl" key={l}>{STEPS[l]}</span>, ...[0, 1, 2, 3].map(o => <div key={`${o}${l}`} style={{ ['--v' as string]: `${[2, 5, 9, 14, 20, 28, 44][o + l]}%` }}>
          {ITEMS.filter(i => i.old === o && i.lost === l).map(i => <button type="button" key={i.id} aria-pressed={i.id === id} data-pair={pair && (i.id === 'status' || i.id === 'map') || undefined} onClick={() => setId(i.id)}>{i.name}</button>)}{o + l === 6 && <em>strict both ways:<br />nothing here</em>}</div>)])}
        <i className="rq-same" data-on={pair} style={{ left: mid(1), right: mid(0), bottom: mid(0), height: '25%' }} /><span className="rq-same-t" data-on={pair} style={{ left: mid(2), bottom: mid(0) }}>the same seat</span>
      </div>
      <div className="rq-xs">{STEPS.map(s => <span key={s}>{s}</span>)}</div>
      <p className="rq-xtitle">Cost if it is <b>a minute old</b></p>
    </div></div>
    <p className="rq-reason" aria-live="polite"><b>{item.full}.</b> {item.why}</p>
  </Figure>
}
