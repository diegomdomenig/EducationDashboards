import { useState } from 'react'
import { motion, MotionConfig } from 'motion/react'
import { Check } from 'lucide-react'
import { Figure } from '@/ui'
import { Drawing, type Mark, type View } from './drawings'
import './explaining.css'

const VIEWS: { name: string; view: View }[] = [{ name: 'Who and with whom', view: 'people' }, { name: 'Programs and stores', view: 'programs' }, { name: 'One purchase in time', view: 'time' }]
type Answer = { mark: Mark; text: string }
const ASK: { q: string; a: (Answer | null)[]; none?: string }[] = [
  { q: 'Which outside companies can stop all sales?', a: [{ mark: { hit: ['provider', 'a3', 'cdn', 'a4'], on: ['balcony'] }, text: 'Two. Every payment goes through the payment provider, and every buyer comes in through the waiting page on the CDN.' }, { mark: { hit: ['provider', 'a-pay', 'a-take', 'wait', 'a-wait', 'a-door'], on: ['people', 'servers', 'workers'] }, text: 'The payment provider and the CDN, though here they are two boxes among many.' }, null] },
  { q: 'Where are orders kept?', a: [null, { mark: { hit: ['orders'], on: ['a-orders', 'servers', 'a-jobs', 'workers'] }, text: 'In one database, together with seats and holds.' }, null] },
  { q: 'Do sales stop if the seat-map records are lost?', a: [null, { mark: { hit: ['activity', 'a-activity'], on: ['people'] }, text: 'No. No arrow leads from them to a purchase.' }, null] },
  { q: 'What happens if the provider answers too late?', a: [null, null, { mark: { hit: ['l'], on: ['end', 'b'] }, text: 'The seat is not sold to Ana, and the reservation of her £60 is cancelled.' }] },
  { q: 'How much load is there?', a: [null, null, null], none: 'No drawing says. It takes a number: 100 people a second, 250 row writes a second.' },
  { q: 'How old may the seat map be?', a: [null, null, null], none: 'No drawing says. It takes a sentence: a few seconds, because the hold checks again.' },
]

export function ThreeDrawings() {
  const [v, setV] = useState(1), [q, setQ] = useState(3), view = VIEWS[v], ask = ASK[q], got = ask.a[v], elsewhere = ask.a.findIndex(Boolean)
  return <MotionConfig reducedMotion="user"><Figure title="Three drawings of one system, six questions" illustrative="Illustrative design"
    caption="Choose any cell. A question with a tick lights up its answer in that drawing. The last two rows have none, so their answers belong in the text.">
    <div className="td-view"><motion.div key={v} initial={{ opacity: 0, scale: [.9, .9, 1.06][v] }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: .35 }}><Drawing view={view.view} mark={got?.mark ?? {}} /></motion.div></div>
    <p className="td-say" aria-live="polite"><b>{ask.q}</b> {got ? got.text : ask.none ?? `This drawing does not show it. “${VIEWS[elsewhere].name}” does.`}</p>
    <div className="td-grid"><div className="head" />{VIEWS.map((w, i) => <button type="button" className="head" key={w.name} aria-pressed={v === i} onClick={() => setV(i)}>{w.name}</button>)}
      {ASK.map((r, j) => [<button type="button" className="q" key={r.q} aria-pressed={q === j} onClick={() => { setQ(j); const k = r.a.findIndex(Boolean); if (k >= 0 && !r.a[v]) setV(k) }}>{r.q}</button>,
        ...VIEWS.map((w, i) => <button type="button" className="cell" key={r.q + i} data-yes={!!r.a[i]} data-col={v === i} aria-pressed={v === i && q === j} aria-label={`${w.name}: ${r.q} ${r.a[i] ? 'Answered' : 'Not answered'}`} onClick={() => { setV(i); setQ(j) }}>{r.a[i] ? <Check size={18} strokeWidth={2.6} /> : <i />}</button>)])}</div>
  </Figure></MotionConfig>
}
