import { useEffect, useState } from 'react'
import { ChevronRight, Pause, Play, RotateCcw, Skull, UserPlus } from 'lucide-react'
import { Button, Figure, Toggle } from '@/ui'
import './workflows.css'

/** local: in Balcony’s own database, so the step and its record are one transaction. */
const STEPS = [
  { code: 'hold seat 14C', local: true, done: 'held for P-7731', repeat: 'already held for P-7731, so nothing changes' },
  { code: 'reserve £60', local: false, done: '£60 reserved', repeat: '' },
  { code: 'mark 14C sold, create ticket', local: true, done: 'sold, ticket created', repeat: 'already sold to P-7731, so nothing changes' },
  { code: 'take £60', local: false, done: '£60 taken', repeat: 'same key, so the provider returns its old answer' },
  { code: 'order the file and the email', local: true, done: 'jobs saved', repeat: 'jobs already saved, so nothing changes' },
]
/** `at`: step being worked on. `did`: carried out, result not yet recorded. */
type S = { worker: number; alive: boolean; at: number; did: boolean; record: number; real: number; skipped: number[]; reserved: number; taken: boolean; say: string; ever: number }
const NAME = (n: number) => `Worker ${'ABCDEFGH'[n % 8]}`
const START: S = { worker: 0, alive: false, at: 1, did: true, record: 1, real: 2, skipped: [], reserved: 1, taken: false, ever: 2, say: 'Worker A reserved £60 and stopped before it could record the answer. The record ends at step 1.' }
const FRESH: S = { worker: 0, alive: true, at: 0, did: false, record: 0, real: 0, skipped: [], reserved: 0, taken: false, ever: 0, say: 'Worker A is ready to begin.' }

function step(s: S, recording: boolean, key: boolean): S {
  if (!s.alive || s.at >= STEPS.length) return s
  const st = STEPS[s.at], n = `Step ${s.at + 1}`
  if (!s.did && s.at < s.record) return { ...s, skipped: [...s.skipped, s.at], at: s.at + 1, say: `${n} has a recorded result, so it is not carried out again.` }
  const last = s.at === STEPS.length - 1
  if (!s.did && st.local) {
    const again = s.at < s.ever
    return { ...s, real: s.real + 1, ever: Math.max(s.ever, s.at + 1), record: recording ? s.at + 1 : s.record, at: s.at + 1,
      say: last ? 'The purchase is complete.' : again ? `${n} is carried out again: ${st.repeat}.` : recording ? `${n} is carried out and recorded in one transaction.` : `${n} is carried out. Only ${NAME(s.worker)} knows how far the purchase has come.` }
  }
  if (!s.did) {
    const again = s.at < s.ever, double = s.at === 1 && again && !key
    return { ...s, did: true, real: s.real + 1, ever: Math.max(s.ever, s.at + 1), reserved: s.at === 1 && (!again || double) ? s.reserved + 1 : s.reserved, taken: s.taken || s.at === 3,
      say: !again ? `${n} is carried out. Its result is not recorded yet.` : s.at === 1 ? (key ? `${n} is carried out again with the same key. The provider answers that £60 is already reserved.` : `${n} is carried out again without a key. The provider reserves another £60.`) : `${n} is carried out again: ${st.repeat}.` }
  }
  return { ...s, did: false, record: recording ? Math.max(s.record, s.at + 1) : s.record, at: s.at + 1, say: recording ? `The result of step ${s.at + 1} is recorded.` : `Only ${NAME(s.worker)} knows that step ${s.at + 1} is done.` }
}

export function CarryOn() {
  const [recording, setRecording] = useState(true), [key, setKey] = useState(true), [s, setS] = useState(START), [on, setOn] = useState(false)
  const over = s.at >= STEPS.length, replay = s.alive && !s.did && s.at < s.record
  useEffect(() => {
    if (!on) return
    if (!s.alive || over) { setOn(false); return }
    const id = setTimeout(() => setS(x => step(x, recording, key)), replay ? 260 : 900)
    return () => clearTimeout(id)
  }, [on, s, over, replay, recording, key])
  const setup = (rec: boolean, k: boolean) => { setRecording(rec); setKey(k); setOn(false); setS({ ...START, record: rec ? 1 : 0, say: rec ? START.say : 'Worker A held the seat, reserved £60 and stopped. Nothing was recorded.' }) }
  const next = () => setS({ ...s, worker: s.worker + 1, alive: true, at: 0, did: false, skipped: [], say: `${NAME(s.worker + 1)} starts at the top of the program.` })
  return <Figure title="A second worker continues where the first one stopped" illustrative="Illustrative program"
    caption="Start another worker and let it run. Then take the key away and repeat: the record alone does not prevent a second reservation. Kill a worker elsewhere too: only the two steps at the provider leave a gap."
    controls={<><Toggle label="Record each result" checked={recording} onChange={v => setup(v, key)} /><Toggle label="Reserve with a key" checked={key} onChange={v => setup(recording, v)} /></>}>
    <div className="co">
      <section className="co-code"><h5>The program<span data-alive={s.alive}>{over ? `${NAME(s.worker)} has finished` : s.alive ? `${NAME(s.worker)} is running it` : `${NAME(s.worker)} is dead`}</span></h5>
        <ol>{STEPS.map((x, i) => { const here = i === s.at && !over, state = s.skipped.includes(i) ? 'skipped' : i < s.at || here && s.did ? 'did' : 'todo'
          return <li key={i} data-state={state} data-here={here} data-dead={here && !s.alive}><i>{i + 1}</i><code>{x.code}</code><em>{state === 'skipped' ? 'from the record' : state === 'did' ? 'done' : x.local ? '' : 'at the provider'}</em></li> })}</ol></section>
      <section className="co-record"><h5>The record<span>in the database</span></h5>
        <ol>{STEPS.map((x, i) => { const gap = i >= s.record && (i < s.at || i === s.at && s.did)
          return <li key={i} data-full={i < s.record} data-gap={gap}>{i < s.record ? x.done : gap ? 'done, not recorded' : ''}</li> })}</ol></section>
      <section className="co-out" data-bad={s.reserved > 1}><h5>Ana’s card<span>at the provider</span></h5><b>£{60 * s.reserved}</b><p>{s.reserved > 1 ? `${s.reserved} reservations for one seat` : s.reserved ? s.taken ? 'reserved once, and taken' : 'one reservation' : 'nothing reserved yet'}</p>
        <div className="co-notes">{Array.from({ length: s.reserved }, (_, i) => <i key={i} data-extra={i > 0}>£60</i>)}</div><p className="co-real"><strong>{s.real}</strong> steps carried out for a purchase of 5</p></section>
    </div>
    <div className="co-buttons">
      {!s.alive ? <Button primary onClick={() => { next(); setOn(true) }}><UserPlus size={15} />Start {NAME(s.worker + 1).toLowerCase().replace(/.$/, c => c.toUpperCase())}</Button>
        : over ? <Button primary onClick={() => setup(recording, key)}><RotateCcw size={15} />Back to the crash</Button>
        : <><Button onClick={() => { setOn(false); setS(step(s, recording, key)) }}>Step<ChevronRight size={16} /></Button><Button onClick={() => setOn(!on)}>{on ? <Pause size={15} /> : <Play size={15} />}{on ? 'Pause' : 'Run'}</Button>
          <Button onClick={() => { setOn(false); setS({ ...s, alive: false, say: s.did ? `${NAME(s.worker)} stopped after carrying out step ${s.at + 1} and before recording it.` : `${NAME(s.worker)} stopped before step ${s.at + 1}.` }) }}><Skull size={15} />Kill the worker</Button></>}
      <Button onClick={() => { setOn(false); setS(FRESH) }}><RotateCcw size={15} />From the beginning</Button>
    </div>
    <p className="co-say" aria-live="polite">{s.say}</p>
  </Figure>
}
