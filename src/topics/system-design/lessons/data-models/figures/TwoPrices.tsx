import { useState } from 'react'
import { Figure, Legend, Segmented, Slider, useWidth } from '@/ui'
import './data-models.css'

const BUY = 5, REFUND = 9, FIRST = 1, LAST = 13, x = (d: number) => `${100 * (d - FIRST) / (LAST - FIRST)}%`, w = (a: number, b: number) => `${100 * (b - a) / (LAST - FIRST)}%`

export function TwoPrices() {
  const [ref, W] = useWidth(), [keep, setKeep] = useState<'ref' | 'keep'>('ref'), [rise, setRise] = useState(8)
  /** The price rises in the morning; Ana buys, and later returns her ticket, at midday. */
  const price = (d: number) => d >= rise ? 65 : 60, paid = price(BUY), ticket = keep === 'keep' ? paid : price(REFUND), gap = paid - ticket
  /** The label sits in the widest stretch of its bar that no event line crosses, and is left to the legend when none is wide enough. */
  const bar = (a: number, b: number, p: number) => { if (b <= a) return null
    const cuts = [a, ...[BUY + .5, REFUND + .5].filter(c => c > a && c < b), b], [l, r] = cuts.slice(1).map((c, i) => [cuts[i], c]).reduce((m, s) => s[1] - s[0] > m[1] - m[0] ? s : m)
    return <span className={`tp-bar p${p}`} style={{ left: x(a), width: w(a, b) }}>{(r - l) * W / (LAST - FIRST) >= 42 && <b style={{ left: `${100 * ((l + r) / 2 - a) / (b - a)}%` }}>£{p}</b>}</span> }
  const from = BUY + .5, end = REFUND + .5, turn = Math.min(end, Math.max(from, rise))
  return <Figure title="What does Ana’s ticket say she paid?" illustrative
    caption="Move the price rise to before the sale, between sale and refund, and after the refund. Then let the ticket keep its own price. Notice when the refund stops matching the payment."
    controls={<><Segmented label="Ana’s ticket" value={keep} onChange={setKeep} options={[{ value: 'ref', label: 'Refers to the seat’s price' }, { value: 'keep', label: 'Keeps the price paid' }]} /><Slider label="Price rises on the morning of" value={rise} onChange={setRise} min={2} max={12} format={d => `${d} June`} /></>}>
    <div className="tp">
      <Legend items={[{ label: '£60, before the rise', color: 'var(--s2)' }, { label: '£65, after it', color: 'var(--s1)' }]} />
      <div className="tp-line" ref={ref}>
        {([[BUY, 'Ana buys'], [REFUND, 'Ana returns it']] as const).map(([d, t]) => <i key={d} className="tp-when" style={{ left: x(d + .5) }}><b>{t}</b></i>)}
        <p>Price of 14C now</p>
        <div className="tp-track">{bar(FIRST, rise, 60)}{bar(rise, LAST, 65)}</div>
        <p>On Ana’s ticket</p>
        <div className="tp-track">{keep === 'keep' || turn === end || turn === from ? bar(from, end, keep === 'keep' ? paid : price(BUY)) : <>{bar(from, turn, 60)}{bar(turn, end, 65)}</>}</div>
        <div className="tp-days">{Array.from({ length: 12 }, (_, i) => <span key={i} style={{ left: x(i + 1.5) }}>{i + 1}</span>)}</div><p className="tp-month">June</p>
      </div>
      <dl aria-live="polite"><div><dt>Ana paid</dt><dd>£{paid}</dd></div><div><dt>Receipt opened on 9 June</dt><dd>£{ticket}</dd></div><div><dt>Refund</dt><dd>£{ticket}</dd></div>
        <div className={gap ? 'bad' : 'good'}><dt>Balcony is left with</dt><dd>{gap ? `−£${-gap}` : '£0'}</dd></div></dl>
    </div>
  </Figure>
}
