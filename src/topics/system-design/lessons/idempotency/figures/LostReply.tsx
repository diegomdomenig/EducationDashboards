import { useEffect, useMemo, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Button, Figure, Toggle } from '@/ui'
import { Lanes, latest, PlayBar, usePlay } from '../../../shared/lanes'
import { scene, type Fault, type Mode } from './provider'
import './idempotency.css'

const MODES: { id: Mode; name: string; short?: string }[] = [{ id: 'none', name: 'No keys' }, { id: 'key', name: 'Key saved first' }, { id: 'charge', name: 'Charge saved first' }, { id: 'both', name: 'Both in one transaction', short: 'Both at once' }]
const FAULTS: { id: Fault; name: string }[] = [{ id: 'reply', name: 'The reply is lost' }, { id: 'request', name: 'The request is lost' }, { id: 'crash', name: 'The provider crashes' }, { id: 'twice', name: 'Two copies at once' }]

export function LostReply() {
  const [mode, setMode] = useState<Mode>('none'), [fault, setFault] = useState<Fault>('reply'), [fresh, setFresh] = useState(false), [retried, setRetried] = useState(false)
  const s = useMemo(() => scene(mode, fault, fresh, retried), [mode, fault, fresh, retried])
  const ends = useMemo(() => MODES.map(m => FAULTS.map(f => scene(m.id, f.id, fresh, true).charges * 60)), [fresh])
  const play = usePlay(s.run), f = latest(s.facts, play.now) ?? s.facts[0], money = f.charges * 60, box = useRef<HTMLDivElement>(null)
  const canRetry = !retried && s.belief !== 'paid'
  const moment = canRetry ? 'Before the retry' : !play.atEnd ? 'So far' : retried ? 'After the retry' : 'In the end'
  const verdict = f.belief === 'waiting' ? 'The worker is waiting for an answer'
    : f.belief === 'unknown' ? (money ? 'Charged, and Balcony does not know' : 'Not charged, and Balcony does not know')
    : money === 0 ? 'Told “already done”, never charged' : money === 60 ? 'Charged once, and Balcony knows' : 'Charged twice, and Balcony sees one'
  const bad = f.belief === 'paid' && money !== 60 || money > 60
  const choose = (m: Mode, x: Fault) => { setMode(m); setFault(x); setRetried(false); play.end() }
  // Where the drawing is wider than the page, start it at a whole message: the retry if there is one, else the first request.
  useEffect(() => {
    let live = true
    document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
      const v = box.current?.querySelector('.ln-scroll'); if (!live || !v) return
      const starts = s.run.items.flatMap(i => i.kind === 'message' ? [i] : []).map((m, k) => ({ m, x: v.querySelectorAll<SVGCircleElement>('circle[r="2.8"]')[k]?.cx.baseVal.value ?? 0 }))
      const asks = starts.filter(a => a.m.from === 'worker' && a.m.state !== 'duplicate')
      v.scrollLeft = asks.length > 1 ? asks.at(-1)!.x - 14 : 0
    })))
    return () => { live = false }
  }, [s])
  return <Figure title="One charge, one accident, one retry" illustrative="Computed; the provider is simplified to one database"
    caption="Choose a cell, then ask again. Only one column reads £60 all the way down. Then let the worker make a new key for each attempt, and look at the first row.">
    <table className="lr-grid"><thead><tr><td /><th colSpan={4} scope="colgroup">What Ana has paid in the end</th></tr>
      <tr><td />{MODES.map(m => <th key={m.id} scope="col" data-on={m.id === mode}>{m.short ? <><span className="wide">{m.name}</span><span className="slim">{m.short}</span></> : m.name}</th>)}</tr></thead>
      <tbody>{FAULTS.map((x, j) => <tr key={x.id}><th scope="row" data-on={x.id === fault}>{x.name}</th>{MODES.map((m, i) => <td key={m.id}><button type="button" className={ends[i][j] === 60 ? 'ok' : 'no'} aria-pressed={m.id === mode && x.id === fault} aria-label={`${m.name}, ${x.name}: £${ends[i][j]}`} onClick={() => choose(m.id, x.id)}>£{ends[i][j]}</button></td>)}</tr>)}</tbody></table>
    <div className="lr-toggle"><Toggle label="The worker makes a new key for each attempt" checked={fresh} onChange={v => { setFresh(v); if (v) choose('both', 'reply'); else choose(mode, fault) }} /></div>
    <div className="lr-strip" data-bad={bad} aria-live="polite">
      <span>{moment}, Ana has paid</span><b>£{money}</b><p>{verdict}</p>
      {canRetry ? null : retried ? <Button onClick={() => { setRetried(false); play.end() }}><RotateCcw size={15} />Undo</Button> : <em>No retry needed</em>}
    </div>
    <div ref={box} className="lr-lanes" data-tall={(mode === 'both' && (fault === 'reply' || fault === 'crash')) || (mode === 'charge' && fault === 'crash') || undefined}><Lanes run={s.run} play={play} /></div>
    <div className="lr-play">{canRetry
      ? <div className="ln-play"><div className="ln-buttons"><Button primary onClick={() => { setRetried(true); play.playFrom(s.retryAt - .01) }}>Ask again</Button></div><p className="ln-say" aria-live="polite">{play.say.join(' ')}</p></div>
      : <PlayBar play={play} idle="The worker has not asked yet." />}</div>
  </Figure>
}
