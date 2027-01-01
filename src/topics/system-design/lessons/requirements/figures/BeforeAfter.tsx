import { useState } from 'react'
import { Figure } from '@/ui'
import './requirements.css'

type Word = 'site' | 'fast' | 'reliable'
const WORDS: Record<Word, string> = { site: 'ticketing site for local venues', fast: 'fast', reliable: 'reliable' }
const PAGE: { head: string; lines: { text: string; from?: Word[] }[] }[] = [
  { head: 'It does', lines: [{ text: 'Sell numbered seats, paid by card, for 20 venues.', from: ['site'] }, { text: 'Let organizers refund a ticket. The seat goes back on sale.' }] },
  { head: 'Never false', lines: [{ text: 'At any moment, each seat at each event has at most one valid ticket.' }] },
  { head: 'How well', lines: [
    { text: 'A buyer who asks for a free seat, and can pay, gets it in at least 99.9% of attempts, and within 5 seconds in 99% of them.', from: ['fast', 'reliable'] },
    { text: '99% of event pages are complete within 1 second, in the buyer’s browser.', from: ['fast'] },
    { text: '99.9% of requests succeed, counted over 30 days and from outside the server.', from: ['reliable'] }] },
  { head: 'Old or lost', lines: [{ text: 'A confirmed order survives a crash. If the database’s machine is destroyed, at most the last hour of orders may be missing.', from: ['reliable'] }, { text: 'The seat map may be a minute old. View counts may be lost.' }] },
  { head: 'Limits', lines: [{ text: 'Two engineers, no night shift, a small monthly budget.' }, { text: 'Every advertised price includes the booking fee.' }, { text: 'A trailer plays only when pressed, and is at most 10 MB.' }] },
  { head: 'Not building', lines: [{ text: 'Resale between buyers.' }, { text: 'Access for other companies’ programs.' }, { text: 'Speed during a huge on-sale. Pages may be slow and buyers turned away. Even then, no seat is sold twice.' }] },
  { head: 'Assuming', lines: [{ text: '50,000 visits a day, a peak of five times the average, 2% of visits buy. One visitor in eight plays the trailer.' }, { text: 'At most 300 people arrive in any one minute. More than 50 requests a second means an assumption has failed.' }] },
]
const ALL = PAGE.flatMap(p => p.lines), UNASKED = ALL.filter(l => !l.from).length

export function BeforeAfter() {
  const [pick, setPick] = useState<Word | 'unasked' | null>('unasked')
  const word = (w: Word) => <button type="button" aria-pressed={pick === w} onClick={() => setPick(pick === w ? null : w)}>{WORDS[w]}</button>
  return <Figure title="Two sentences become half a page" illustrative
    caption="Select a word in the request to see the lines that replaced it. “Reliable” turns into three different promises. Select the count to return to the lines that the request never asked about.">
    <p className="rq-request rq-pickable">“Build us a {word('site')}. It should be {word('fast')} and {word('reliable')}.”</p>
    <p className="rq-tally"><button type="button" aria-pressed={pick === 'unasked'} onClick={() => setPick(pick === 'unasked' ? null : 'unasked')}>{UNASKED} of {ALL.length} lines</button> answer something nobody had asked</p>
    <div className="rq-doc" data-picking={pick ?? undefined}>{PAGE.map(p => <section key={p.head}><h5>{p.head}</h5><ul>{p.lines.map(l => <li key={l.text} className={l.from ? 'asked' : 'unasked'} data-lit={(pick === 'unasked' ? !l.from : pick && l.from?.includes(pick)) || undefined}><i aria-hidden />{l.text}{!l.from && <span className="rq-sr"> (nobody had asked)</span>}</li>)}</ul></section>)}</div>
    <p className="rq-key"><span className="asked"><i />replaces a word of the request</span><span className="unasked"><i />nobody had asked</span></p>
  </Figure>
}
