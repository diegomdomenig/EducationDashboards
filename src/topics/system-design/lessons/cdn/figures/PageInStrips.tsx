import { useState, type ReactNode } from 'react'
import { Button, Figure, Segmented } from '@/ui'
import './cdn.css'

const VIEWS = 40, YEAR = 31536000
type Age = 0 | 2 | 60 | 300 | 31536000
const AGES: { value: Age; label: string }[] = [{ value: 0, label: 'Not stored' }, { value: 2, label: '2 s' }, { value: 60, label: '1 min' }, { value: 300, label: '5 min' }, { value: YEAR, label: '1 year' }]
const span: Record<Age, string> = { 0: '', 2: '2 seconds', 60: 'a minute', 300: '5 minutes', 31536000: 'a year' }
const SOLD = [4, 13, 22, 5, 14, 23, 0, 1, 9, 20]
/** How many of the sold seats still look free in the oldest copy that may be used (illustrative). */
const missed: Record<Age, number> = { 0: 0, 2: 1, 60: 3, 300: 6, 31536000: 10 }
const Old = ({ was, now }: { was: string; now: string }) => <><mark>{was}</mark><span>now {now}</span></>
type Part = { id: string; name: string; draw: (a: Age) => ReactNode; worst: (a: Age) => string; bad?: (a: Age) => boolean }
const PARTS: Part[] = [
  { id: 'poster', name: 'Poster', draw: () => <svg viewBox="0 0 220 130" preserveAspectRatio="xMidYMid slice" className="ps-poster" aria-hidden><rect width="220" height="130" className="a" /><circle cx="152" cy="62" r="25" className="b" /><path d="M0 130V92l34-20 30 15 40-29 36 27 32-13 48 24v34z" className="c" /><text x="16" y="56">Friday</text></svg>, worst: a => a ? 'Nothing wrong. A new poster has a new name, so an old copy is never asked for.' : 'Every visitor gets the current one.' },
  { id: 'text', name: 'Description', draw: a => <div className="ps-text"><b>Varley Hall, Leeds</b><p>{a === YEAR ? <Old was="Starts 20:30" now="20:00" /> : 'Starts 20:00'}</p><i /><i style={{ width: '62%' }} /></div>, worst: a => a === YEAR ? 'Last year’s text. The corrected starting time is missing.' : a ? `A correction appears up to ${span[a]} late.` : 'Every visitor gets the current one.', bad: a => a === YEAR },
  { id: 'price', name: 'Displayed price', draw: a => <div className="ps-price">{a === YEAR ? <Old was="£32" now="£38" /> : <><b>£38</b><span>per ticket</span></>}</div>, worst: a => a === YEAR ? 'Last year’s price, and a surprise at the purchase.' : a ? `A price up to ${span[a]} old. The purchase reads the price again.` : 'Every visitor gets the current one.', bad: a => a === YEAR },
  { id: 'seats', name: 'Seat map', draw: a => <div className="ps-seats">{Array.from({ length: 27 }, (_, i) => { const k = SOLD.indexOf(i); return <i key={i} className={k < 0 ? '' : k < missed[a] ? 'wrong' : 'sold'} /> })}</div>, worst: a => a === YEAR ? 'The red seats look free but were sold, some of them months ago.' : a >= 60 ? `The red seats look free but were sold up to ${span[a]} ago. Buyers who pick them are turned away.` : a ? 'The red seat looks free but was sold a few seconds ago. The purchase says that it is taken.' : 'Every visitor gets the current one.', bad: a => a >= 60 },
  { id: 'mine', name: '“Your tickets”', draw: a => <div className={`ps-mine ${a ? 'wrong' : ''}`}><b>{a ? 'Ana’s tickets' : 'Your tickets'}</b><span>{a ? 'Row 14, seat C' : 'None yet'}</span></div>, worst: a => a ? 'Ben is shown Ana’s tickets. The section on cache keys, further down, shows how.' : 'Current, and only for this visitor, Ben.', bad: a => a > 0 },
]
const TABLE: Record<string, Age> = { poster: YEAR, text: 300, price: 60, seats: 2, mine: 0 }, NONE: Record<string, Age> = { poster: 0, text: 0, price: 0, seats: 0, mine: 0 }
const rate = (a: Age) => a ? 1 / a : VIEWS, says = (a: Age) => a === 0 ? '40 a second' : a === 2 ? '1 in 2 seconds' : a === YEAR ? '1 a year' : a === 60 ? '1 a minute' : '1 in 5 minutes'

export function PageInStrips() {
  const [ages, setAges] = useState(NONE), total = PARTS.reduce((s, p) => s + rate(ages[p.id]), 0)
  return <Figure title="One page, five answers to “how old may it be?”" illustrative
    controls={<><Button onClick={() => setAges(TABLE)} aria-pressed={PARTS.every(p => ages[p.id] === TABLE[p.id])}>Use the ages from the table</Button><Button onClick={() => setAges(NONE)}>Store nothing</Button></>}
    caption="Set an age for each part. The page on the left shows the worst that a visitor can then see, with errors in red. Try to get rid of the last 40 requests.">
    <div className="ps-total" aria-live="polite"><b>{total >= 100 ? Math.round(total) : total < .01 ? 'almost 0' : total < 1 ? total.toFixed(2) : total.toFixed(1).replace('.0', '')}</b><span>requests a second reach London, of 200 that visitors send</span></div>
    <div className="ps"><div className="ps-head"><span>A copy may be used for</span><span className="ps-key"><em><i className="on" />request to London</em><em><i />answered by the edge</em></span></div>{PARTS.map(p => { const a = ages[p.id], on = Math.min(VIEWS, rate(a)), bad = p.bad?.(a)
      return <div key={p.id} className="ps-row"><div className="ps-strip">{p.draw(a)}</div>
        <div className="ps-set"><h5>{p.name}</h5><Segmented label={`Age allowed for ${p.name}`} value={a} onChange={v => setAges({ ...ages, [p.id]: v })} options={AGES} /><p className={bad ? 'bad' : ''}>{a > 0 && <span>Worst case: </span>}{p.worst(a)}</p></div>
        <div className="ps-load"><div className="ps-dots" aria-hidden>{Array.from({ length: VIEWS }, (_, i) => <i key={i} className={i < Math.floor(on) ? 'on' : i === 0 && on === .5 ? 'half' : ''} />)}</div><span>{says(a)}</span></div>
      </div> })}</div>
  </Figure>
}
