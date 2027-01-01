import { useState } from 'react'
import { Figure, Segmented, Toggle } from '@/ui'
import './timeouts.css'

type Id = 'orders' | 'text' | 'search' | 'reviews'
const DEPS: { id: Id; name: string; part: string; limit: number; rule: string; kind: string }[] = [
  { id: 'orders', name: 'Orders database', part: 'Seats and prices', limit: 1000, kind: 'No substitute', rule: 'Say that they cannot be shown now. Never guess.' },
  { id: 'text', name: 'Description store', part: 'Description', limit: 200, kind: 'Older copy', rule: 'Show the last stored text, with its age.' },
  { id: 'search', name: 'Search index', part: 'Popular near you', limit: 100, kind: 'Leave out', rule: 'Send the page without the row.' },
  { id: 'reviews', name: 'Review company', part: 'Reviews of the hall', limit: 100, kind: 'Leave out', rule: 'Send the page without them.' },
]
const SOLD = new Set([3, 4, 9, 12, 13, 14, 20, 27, 28, 31, 32, 33, 34]), NORMAL = 100, SLOW = 10

export function MissingParts() {
  const [slow, setSlow] = useState<Record<Id, boolean>>({ orders: false, text: false, search: true, reviews: true }), [mode, setMode] = useState<'wait' | 'rules'>('rules')
  const any = DEPS.filter(d => slow[d.id]), blank = mode === 'wait' && any.length > 0, off = (id: Id) => mode === 'rules' && slow[id]
  const ms = any.length ? mode === 'wait' ? SLOW * 1000 : Math.max(...any.map(d => d.limit)) : NORMAL
  return <Figure title="Friday at Varley Hall, with some parts missing" illustrative
    controls={<Segmented label="When a part is slow, the page" value={mode} onChange={setMode} options={[{ value: 'rules', label: 'follows the rule for that part' }, { value: 'wait', label: 'waits for everything' }]} />}
    caption="Make each source slow in turn and see what the visitor loses. Only one of the four stops the sale. Then let the page wait for everything.">
    <div className="mp">
      <div className="mp-quick"><span>Slow tonight</span>{DEPS.map(d => <Toggle key={d.id} label={d.name} checked={slow[d.id]} onChange={v => setSlow({ ...slow, [d.id]: v })} />)}</div>
      <div className="mp-page" aria-live="polite">
        <div className="mp-chrome"><span>balcony / events / 812</span><b className={blank ? 'bad' : ''}>{blank ? 'nothing shown for' : 'ready after'} {ms >= 1000 ? `${ms / 1000} s` : `${ms} ms`}</b></div>
        {blank ? <div className="mp-blank"><i /><span>Loading</span><em>Ben looks at this for ten seconds, because {any.length === 1 ? `the ${any[0].name.toLowerCase()} is slow` : `${any.length} of the 4 sources are slow`}.</em></div> : <div className="mp-body">
          <div className="mp-head"><h5>Friday at Varley Hall</h5><p>Leeds, doors 19:00</p></div>
          <div className="mp-text"><p>Four bands and one long evening. The bar opens with the doors. Seats are numbered.</p>{off('text') && <span className="mp-flag">Text from 2 hours ago</span>}</div>
          {off('orders') ? <div className="mp-seats none"><b>Seats and prices cannot be shown right now.</b><span>Tickets that you already hold are safe. Please try again in a minute.</span></div>
            : <div className="mp-seats"><div className="grid" aria-label="Seat map">{Array.from({ length: 40 }, (_, i) => <i key={i} className={SOLD.has(i) ? 'sold' : ''} />)}</div><div className="buy"><b>£60</b><span>per ticket</span><em>Choose seats</em></div></div>}
          {off('search') ? <div className="mp-gap">“Popular near you” left out</div> : <div className="mp-row"><h6>Popular near you</h6><div>{['Brass night', 'Late comedy', 'Choir of 80'].map((t, i) => <span key={t}><i style={{ opacity: .3 + .2 * i }} />{t}</span>)}</div></div>}
          {off('reviews') ? <div className="mp-gap">Reviews left out</div> : <div className="mp-row"><h6>Reviews of the hall</h6><p>“You can hear every word, even from the last row.”</p></div>}
        </div>}
      </div>
      <ul className="mp-deps">{DEPS.map(d => <li key={d.id} className={slow[d.id] ? 'on' : ''}>
        <div className="top"><div><b>{d.name}</b><span>{d.part}</span></div><Toggle label="slow" checked={slow[d.id]} onChange={v => setSlow({ ...slow, [d.id]: v })} /></div>
        {mode === 'rules' ? <p><strong className={d.id === 'orders' ? 'bad' : ''}>{d.kind}</strong> after {d.limit < 1000 ? `${d.limit} ms` : '1 s'}. {d.rule}</p> : <p>No limit and no rule.</p>}
      </li>)}</ul>
    </div>
  </Figure>
}
