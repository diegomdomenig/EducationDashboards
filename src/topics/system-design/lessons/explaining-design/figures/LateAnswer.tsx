import { useState } from 'react'
import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import { Figure, Segmented, Toggle } from '@/ui'
import { claim } from './document'
import './explaining.css'

type Owner = 'ana' | 'free' | 'ben'
type Step = { at: string; what: string; more: string; seat: Owner; label?: string; rule: string; key?: boolean }
const WELL: Step[] = [
  { at: '0:00', what: 'Ana picks seat 14C', more: 'The hold is hers.', seat: 'ana', label: 'held', rule: 'hold' },
  { at: '2:10', what: 'She presses “Pay”', more: 'The request to reserve £60 goes out with its key.', seat: 'ana', rule: 'key' },
  { at: '2:11', what: 'The provider answers: reserved', more: 'The hold is still hers, so the seat is marked sold and her ticket is created.', seat: 'ana', label: 'sold', rule: 'late', key: true },
  { at: '2:12', what: 'The £60 is taken', more: 'The email follows a moment later.', seat: 'ana', rule: 'steps' },
]
const LATE: Step[] = [
  { at: '0:00', what: 'Ana picks seat 14C', more: 'The hold is hers.', seat: 'ana', label: 'held', rule: 'hold' },
  { at: '9:50', what: 'She presses “Pay”', more: 'Her hold now ends at 12:00. The provider is silent. The page says “we are confirming your payment”, and Balcony keeps asking.', seat: 'ana', rule: 'key' },
  { at: '12:00', what: 'The hold ends', more: 'The seat goes back on sale.', seat: 'free', label: 'free', rule: 'hold' },
  { at: '12:05', what: 'Ben takes 14C', more: 'It is free, so the hold is his.', seat: 'ben', label: 'held', rule: 'hold' },
  { at: '12:40', what: 'The provider answers: £60 reserved for Ana', more: 'The hold is no longer hers.', seat: 'ben', rule: 'late', key: true },
]
const WAYS = [
  { does: 'Take the £60 and make a ticket', then: 'Ben only holds 14C, so the database accepts Ana’s ticket. If Ben then pays, his £60 has no ticket.' },
  { does: 'Treat the purchase as over, ignore the answer', then: 'Nobody cancels the reservation. Ana’s £60 stays reserved for days, and she has no ticket.' },
]

export function LateAnswer() {
  const [run, setRun] = useState<'late' | 'well'>('late'), [cut, setCut] = useState(false), steps = run === 'late' ? LATE : WELL, late = run === 'late'
  return <MotionConfig reducedMotion="user"><Figure title="Which sentence decides what happens to Ana?" illustrative="Illustrative purchase"
    caption="Left, what happens, in minutes since the hold began. Right, the line of the document that settles it. Remove the deciding sentence and read what a programmer or an agent might do instead. Then switch to the purchase that goes well, with the sentence still missing."
    controls={<><Segmented label="The purchase" value={run} onChange={setRun} options={[{ value: 'well', label: 'Goes well' }, { value: 'late', label: 'The answer comes late' }]} /><Toggle label="Remove the deciding sentence" checked={cut} onChange={setCut} /></>}>
    <div className="la"><div className="la-head"><span>Seat 14C</span><span>What happens</span><span>What the document says</span></div>
      <ol>{steps.map((s, i) => { const c = claim(s.rule), again = i > 0 && steps[i - 1].rule === s.rule, blank = cut && !!s.key
        return <li key={run + i} data-key={!!s.key} data-blank={blank}>
          <time>{s.at}</time>
          <div className="seat" data-who={s.seat} data-first={!i || steps[i - 1].seat !== s.seat} data-last={i === steps.length - 1}>{s.label && <span>{s.label}</span>}</div>
          <div className="what"><b>{s.what}</b><p>{s.more}</p></div>
          <div className="rule" data-again={again}><AnimatePresence mode="wait" initial={false}>{blank
            ? <motion.p key="no" className="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>Nothing. Whoever writes the code decides.</motion.p>
            : <motion.p key="yes" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>{again ? 'The same line.' : c.text}</motion.p>}</AnimatePresence></div>
        </li> })}</ol>
      <div className="la-seats"><span><i data-who="ana" />Ana’s</span>{late && <span><i data-who="ben" />Ben’s</span>}</div>
      <div className="la-end" aria-live="polite">{cut && late ? WAYS.map((w, i) => <div key={i} data-bad="true"><span>{i ? 'Or this' : 'Perhaps this'}</span><b>{w.does}</b><p>{w.then} <strong>P2 is broken.</strong></p></div>)
        : late ? <><div><span>Ana</span><b>No seat, nothing paid</b><p>The reservation is cancelled, and the page tells her so. Her bank may take days to show it.</p></div><div><span>Ben</span><b>Has the hold on 14C</b><p>His own purchase goes on as usual.</p></div></>
          : <><div><span>Ana</span><b>Has her ticket, paid £60</b><p>The hold was still hers when the answer came.</p></div>{cut ? <div><span>The gap</span><b>Nobody notices it</b><p>Selling the seat is the obvious thing to do here, and it happens to be right.</p></div> : <div><span>The document</span><b>Has a line for every step</b><p>The third one asks whether the hold is still hers.</p></div>}</>}</div>
    </div>
  </Figure></MotionConfig>
}
