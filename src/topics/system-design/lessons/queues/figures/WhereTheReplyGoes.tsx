import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { GripVertical } from 'lucide-react'
import { Figure, Segmented } from '@/ui'
import './queues.css'

const STEPS = [{ name: 'Save the order', ms: 20 }, { name: 'Charge the card', ms: 100 }, { name: 'Make ticket file', ms: 500 }, { name: 'Send the email', ms: 300 }, { name: 'Update search', ms: 80 }]
const EMAIL = 3, SLOW = 20000
/** what the page may say with this many steps finished, and why */
const PAGE = [
  { say: 'We have received your click.', why: 'Nothing is saved yet. If the server stops now, there is no purchase.', tone: 'bad' },
  { say: 'We have your seat and are confirming your payment.', why: 'True once the order is saved. The buyer still has to come back for the outcome.', tone: '' },
  { say: 'You have paid for seat 20A. Your ticket will follow by email.', why: 'Seat and payment are certain. The rest is a promise.', tone: 'good' },
  { say: 'You have paid for seat 20A. Download your ticket here.', why: 'Half a second more, for a file few buyers need this minute.', tone: '' },
  { say: 'You have paid for seat 20A. We have emailed your ticket.', why: 'The buyer has waited for the email company.', tone: '' },
  { say: 'You have paid for seat 20A. We have emailed your ticket.', why: 'The page says the same as one step earlier. Search was not the buyer’s concern.', tone: '' },
]
const time = (ms: number) => ms >= 1000 ? `${ms % 1000 ? (ms / 1000).toFixed(1) : ms / 1000} s` : `${ms} ms`

export function WhereTheReplyGoes() {
  const [k, setK] = useState(5), [slow, setSlow] = useState(true), chart = useRef<HTMLDivElement>(null), [drag, setDrag] = useState(false)
  const ms = STEPS.map((s, i) => slow && i === EMAIL ? SLOW : s.ms), wait = ms.slice(0, k).reduce((a, b) => a + b, 0), over = wait > 5000
  // Drawn length of each step in percent. A slow email is drawn cut: the other four share 38% on a common scale, on which it would be about 1,100%.
  const drawn = STEPS.map((s, i) => !slow ? s.ms / 10.5 : i === EMAIL ? 57 : s.ms / 700 * 38), at = drawn.reduce<number[]>((a, d) => [...a, a[a.length - 1] + d], [0])
  const put = (n: number) => setK(Math.max(0, Math.min(5, n)))
  const move = (e: PointerEvent) => { if (!drag) return; const r = chart.current!.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 100; put(at.reduce((b, v, i) => Math.abs(v - x) < Math.abs(at[b] - x) ? i : b, 0)) }
  const key = (e: KeyboardEvent) => { const d = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : 0; if (d) { e.preventDefault(); put(k + d) } }
  return <Figure title="Choose when the page replies, and see what it may say" illustrative="Illustrative durations"
    controls={<Segmented label="Email company tonight" options={[{ value: 1, label: 'takes 20 s' }, { value: 0, label: 'normal, 300 ms' }]} value={slow ? 1 : 0} onChange={v => setSlow(!!v)} />}
    caption="Drag the reply line, or focus it and use the arrow keys. Find the earliest reply that tells the buyer what he is waiting to hear. Then change how the email company behaves.">
    <div className="qj-page" aria-live="polite">
      <div className="qj-wait"><b className={over ? 'bad' : ''}>{time(wait)}</b><span>until the page replies</span></div>
      <div className={`qj-say ${PAGE[k].tone}`}><i aria-hidden />{PAGE.map((p, i) => <div key={i} className={i === k ? '' : 'off'}><p>{p.say}</p><span>{p.why}</span></div>)}</div>
    </div>
    <div className="qj-steps">
      <div className="names">{STEPS.map((s, i) => <div key={s.name} className={i < k ? '' : 'later'}><b>{s.name}</b><span>{time(ms[i])}{i >= k && <em>, later</em>}</span></div>)}</div>
      <div className={`chart ${drag ? 'drag' : ''}`} ref={chart}>
        <div className="before" style={{ width: `${at[k]}%` }} />
        {STEPS.map((s, i) => <div className="lane" key={s.name}><i className={`${i < k ? 'in' : 'out'} ${slow && i === EMAIL ? 'slow' : ''}`} style={{ left: `${at[i]}%`, width: `max(3px, calc(${drawn[i]}% - 2px))` }}>{slow && i === EMAIL && <><b aria-hidden>20 s</b><u aria-hidden /></>}</i></div>)}
        <button type="button" role="slider" className="qj-reply" style={{ left: `${at[k]}%` }} data-end={k > 3 || undefined} aria-label="The page replies after" aria-valuemin={0} aria-valuemax={5} aria-valuenow={k} aria-valuetext={k ? STEPS[k - 1].name : 'nothing'}
          onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); setDrag(true) }} onPointerMove={move} onPointerUp={() => setDrag(false)} onPointerCancel={() => setDrag(false)} onKeyDown={key}><span><GripVertical size={14} aria-hidden />reply</span></button>
      </div>
    </div>
    <ul className="qj-key"><li><i className="in" />the buyer waits for it</li><li><i className="out" />done after the reply</li>{slow && <li><i className="cut" />bar shortened to fit</li>}</ul>
  </Figure>
}
