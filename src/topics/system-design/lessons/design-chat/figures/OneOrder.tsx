import { useState } from 'react'
import { Figure, Segmented, useWidth } from '@/ui'
import './chat.css'

/** `sent` is true time, `store` when the service received it, `other` when the other phone did; seconds after 17:20:00. */
const TALK = [
  { id: 'q', who: 'ana', text: 'Shall we meet at the station?', sent: 0, store: .5, other: 1 },
  { id: 'y', who: 'ben', text: 'Yes', sent: 20, store: 24, other: 25 },
  { id: 'c', who: 'ana', text: 'Or at the café?', sent: 22, store: 22.5, other: 23 },
  { id: 'l', who: 'ben', text: 'Leaving now', sent: 35, store: 35.5, other: 36 },
  { id: 's', who: 'ana', text: 'See you there', sent: 44, store: 44.5, other: 45 },
] as const
const SLOW = 40, FIRST = 36
type By = 'arrival' | 'clock' | 'number'
type M = (typeof TALK)[number]
const clock = (m: M) => m.sent - (m.who === 'ben' ? SLOW : 0), number = (m: M) => FIRST + TALK.filter(o => o.store < m.store).length
const arrived = (m: M, phone: string) => m.who === phone ? m.sent : m.other
const hms = (s: number) => new Date((17 * 3600 + 20 * 60 + s) * 1000).toISOString().slice(11, 19)
const key = { arrival: arrived, clock, number } as Record<By, (m: M, phone: string) => number>
const SAY: Record<By, string> = {
  arrival: 'The phones disagree. Ana reads “Yes” as the café, and Ben meant the station.',
  clock: 'The phones agree, and both show two answers above the question. Ben’s clock is 40 seconds slow.',
  number: 'The phones agree, question first. Ben can see that his “Yes” stands below the café.',
}

export function OneOrder() {
  const [by, setBy] = useState<By>('arrival'), [ref, W] = useWidth(), narrow = W < 560
  const H = narrow ? 82 : 62, gut = narrow ? 42 : Math.min(190, W * .22), col = (W - gut) / 2
  const place = (phone: string) => Object.fromEntries([...TALK].sort((a, b) => key[by](a, phone) - key[by](b, phone)).map((m, i) => [m.id, i])) as Record<string, number>
  const left = place('ana'), right = place('ben')
  const meta = (m: M, phone: string) => by === 'number' ? `${number(m)}` : by === 'clock' ? hms(clock(m)) : hms(arrived(m, phone))
  const side = (phone: 'ana' | 'ben', pos: Record<string, number>, x: number) => TALK.map(m => <div key={m.id} className={`dc-bubble ${m.who} ${left[m.id] !== right[m.id] ? 'off' : ''}`} style={{ left: x, width: col, height: H - 10, transform: `translateY(${pos[m.id] * H}px)` }}>
    <small>{m.who === 'ana' ? 'Ana' : 'Ben'}<em>{meta(m, phone)}</em></small><span>{m.text}</span></div>)
  return <Figure title="Three ways to order the same five messages" illustrative
    controls={<Segmented label="Each phone sorts by" value={by} onChange={setBy} options={[{ value: 'arrival', label: 'Arrival' }, { value: 'clock', label: 'Sender’s clock' }, { value: 'number', label: 'Conversation number' }]} />}
    caption="A line joins the same message on both phones. Where lines cross, the phones show different conversations. The small figure on each message is what it is sorted by.">
    <div className="dc-heads" style={{ gridTemplateColumns: `${col}px ${gut}px ${col}px` }}><h5>On Ana’s phone</h5><span /><h5>On Ben’s phone</h5></div>
    <div ref={ref} className="dc-order" style={{ height: TALK.length * H - 8 }}>
      <svg width={W} height={TALK.length * H} aria-hidden>{TALK.map(m => { const off = left[m.id] !== right[m.id], y = (p: number) => p * H + (H - 10) / 2, a = y(left[m.id]), b = y(right[m.id]), x0 = col + 4, x1 = col + gut - 4, c = gut * .45
        return <path key={m.id} className={off ? 'off' : ''} style={{ d: `path("M${x0} ${a}C${x0 + c} ${a} ${x1 - c} ${b} ${x1} ${b}")` } as React.CSSProperties} d={`M${x0} ${a}C${x0 + c} ${a} ${x1 - c} ${b} ${x1} ${b}`} /> })}</svg>
      <div role="img" aria-label={`Ana’s phone: ${[...TALK].sort((a, b) => left[a.id] - left[b.id]).map(m => m.text).join(' / ')}. Ben’s phone: ${[...TALK].sort((a, b) => right[a.id] - right[b.id]).map(m => m.text).join(' / ')}.`}>{side('ana', left, 0)}{side('ben', right, col + gut)}</div>
    </div>
    <p className="dc-say" aria-live="polite">{SAY[by]}</p>
  </Figure>
}
