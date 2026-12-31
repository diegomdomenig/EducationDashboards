import { useMemo, useState } from 'react'
import { Figure, useWidth } from '@/ui'
import { Lanes, latest, PlayBar, stateAt, usePlay } from '../../../shared/lanes'
import { purchase, type Fault } from './scene'
import { Screen } from './Screen'
import './request-path.css'

const FAULTS: { id: Fault; label: string }[] = [
  { id: 'none', label: 'Nothing' }, { id: 'lookup', label: 'Name lookup' }, { id: 'connection', label: 'Connection' }, { id: 'request', label: 'Request' },
  { id: 'write', label: 'Server to database' }, { id: 'saved', label: 'Database to server' }, { id: 'crash', label: 'Server crashes after the save' }, { id: 'reply', label: 'Reply' },
]
const VERDICT = { waiting: 'No answer yet', confirmed: 'They agree', failed: 'She cannot tell', unreachable: 'It was never sent' }

export function OnePurchase() {
  const [ref, width] = useWidth(800), short = width < 560
  const [fault, setFault] = useState<Fault>('none'), s = useMemo(() => purchase(fault, short), [fault, short]), play = usePlay(s.run)
  const pick = (f: Fault) => { const next = f === fault ? 'none' : f; setFault(next); if (next === 'none') play.end(); else play.playFrom(purchase(next, short).from) }
  const kind = latest(s.screens, play.now)?.kind ?? 'waiting', sold = stateAt(s.run, 'db', play.now).length > 1
  return <Figure title="One purchase, and what each side knows about seat 14C" illustrative="Illustrative; only the order counts"
    caption="Break the path at one place, with the buttons or by selecting a message. Compare losing the request with losing the reply: the buyer sees the same words, but the seat is free in one case and sold in the other."
    controls={<div className="rp-faults"><span className="seg-label">Break the path at</span><div role="group" aria-label="Break the path at">{FAULTS.map(f => <button type="button" key={f.id} aria-pressed={f.id === fault} onClick={() => pick(f.id)}>{f.label}</button>)}</div></div>}>
    <div ref={ref} className="rp-one">
      <div className="rp-lanes" style={{ ['--room' as string]: short ? '232px' : '370px' }}><Lanes run={s.run} play={play} selected={fault} onSelect={p => pick(p.id as Fault)} /></div>
      <PlayBar play={play} idle="Ana has pressed “Buy”. Nothing has been sent yet." />
      <div className="rp-pair">
        <div><h5>What Ana sees</h5><Screen kind={kind} /></div>
        <p className="rp-verdict">{VERDICT[kind]}</p>
        <div className="rp-truth"><h5>What is true</h5><b className={sold ? 'sold' : ''}><small>14C</small>{sold ? 'sold' : 'free'}</b></div>
      </div>
    </div>
  </Figure>
}
