import { useState } from 'react'
import { Figure, Slider } from '@/ui'
import './idempotency.css'

const WEEK = 168, DAYS = ['Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri']
const KEEPS = [
  { who: 'Stripe, version 1', what: 'cards, 24 hours', h: 24, url: 'https://docs.stripe.com/error-low-level' },
  { who: 'Leach’s advice', what: '72 hours', h: 72, url: 'https://brandur.org/idempotency-keys' },
  { who: 'Adyen', what: '7 to 14 days', h: 168, url: 'https://docs.adyen.com/development-resources/api-idempotency' },
  { who: 'Stripe, version 2', what: 'other uses, 30 days', h: 720, url: 'https://docs.stripe.com/api-v2-overview.md' },
]
const pc = (h: number) => `${100 * h / WEEK}%`, day = (h: number) => DAYS[Math.floor((h + 21) / 24)]
const clock = (h: number) => `${day(h)} ${String((h + 21) % 24).padStart(2, '0')}:00`
const midnights = Array.from({ length: 7 }, (_, i) => 3 + 24 * i)

export function KeyMemory() {
  const [h, setH] = useState(60)
  return <Figure title="Is the key still known when the job is restarted?" illustrative="Real memory lengths; the job is invented"
    caption="Each bar is how long one receiver keeps a key. Move the restart. The retries that programs make by themselves are safe everywhere. The one that a person makes after a weekend is not."
    controls={<Slider label="Restarted by a person after" value={h} onChange={setH} min={2} max={WEEK - 2} step={1} format={v => `${v} hours`} />}>
    <div className="km">
      <div className="km-days" aria-hidden>{midnights.map((t, i) => <span key={t} style={{ left: pc(t) }}>{DAYS[i + 1]}</span>)}</div>
      {KEEPS.map(k => <div className="km-row" key={k.who}>
        <div className="km-name"><a href={k.url} target="_blank" rel="noreferrer">{k.who}</a><span>{k.what}</span></div>
        <div className="km-strip" aria-hidden>
          {midnights.map(t => <s key={t} style={{ left: pc(t) }} />)}
          <i data-more={k.h >= WEEK || undefined} data-known={h < k.h} style={{ width: pc(Math.min(k.h, WEEK)) }} />
          <em style={{ width: pc(1) }} /><b style={{ left: pc(h) }} />
        </div>
        <div className="km-end" data-bad={h >= k.h} aria-live="polite">{h < k.h ? <><b>Known</b><span>stored answer</span></> : <><b>May be forgotten</b><span>perhaps £60 again</span></>}</div>
      </div>)}
      <div className="km-foot"><em style={{ width: pc(1) }} aria-hidden /><b style={{ left: `clamp(44px, ${pc(h)}, calc(100% - 34px))` }}>{clock(h)}<small>restarted</small></b><span>Fri 21:00, first attempt and automatic retries</span></div>
    </div>
  </Figure>
}
