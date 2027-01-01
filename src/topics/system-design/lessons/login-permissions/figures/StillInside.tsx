import { useState } from 'react'
import { Figure, Segmented, Slider } from '@/ui'
import './permissions.css'

const LIVES = [1, 5, 15, 30, 60, 240, 480, 1440], DAY = 86400, STAFF = 2000
const long = (s: number) => s < 60 ? `${s} seconds` : s === 60 ? '1 minute' : s < 3600 ? `${s / 60} minutes` : s === 3600 ? '1 hour' : `${s / 3600} hours`
const at = (s: number) => 100 * Math.log(s) / Math.log(DAY)
const TICKS: [number, string][] = [[1, '1 s'], [60, '1 min'], [900, '15 min'], [3600, '1 h'], [DAY, '24 h']]
type Row = { name: string; secs: number; text?: string; note?: string }

export function StillInside() {
  const [k, setK] = useState(2), [what, setWhat] = useState<'removed' | 'stolen'>('removed')
  const life = LIVES[k] * 60, stolen = what === 'stolen', rate = STAFF / life, next = { secs: 0, text: 'until his next request' }, open = { secs: Infinity, text: 'until the session ends' }
  const groups: { title: string; rows: Row[] }[] = [
    { title: 'The token says what Dev may do', rows: [
      { name: 'Token for 24 hours', secs: DAY },
      { name: `Token for ${long(life)}, renewed with a check`, secs: life, note: stolen ? 'if the thief cannot renew it' : 'each renewal asks whether he is still welcome' },
      { name: 'The same, with a list of refused tokens', secs: stolen ? life : Math.min(5, life), note: stolen ? 'nobody knows that it belongs on the list' : 'the list reaches every server within 5 seconds' },
    ] },
    { title: 'Each request looks up what Dev may do', rows: [
      { name: 'Token for 24 hours that says only who he is', ...(stolen ? { secs: DAY } : next) },
      { name: 'Session, looked up every time', ...(stolen ? open : next) },
      { name: 'Session, remembered by each server for a minute', ...(stolen ? open : { secs: 60 }) },
    ] },
  ]
  return <Figure title="How long the old access survives" illustrative="Computed; counts and times are illustrative"
    caption="Move the slider, then switch to the stolen token: the lookup that ended Dev’s access at once no longer helps."
    controls={<><Segmented label="At 18:00" options={[{ value: 'removed', label: 'Dev is removed' }, { value: 'stolen', label: 'His token is stolen, unnoticed' }]} value={what} onChange={setWhat} /><Slider label="Life of the renewed token" value={k} min={0} max={LIVES.length - 1} onChange={setK} format={i => long(LIVES[i] * 60)} /></>}>
    <div className="ls">
      <p className="ls-scale">Time until access ends. Each mark is many times longer than the last.</p>
      <div className="ls-axis" aria-hidden>{TICKS.map(([t, l]) => <span key={t} style={{ left: `${at(t)}%` }}>{l}</span>)}</div>
      {groups.map(g => <section key={g.title}><h5>{g.title}</h5>{g.rows.map(r => <div className="ls-row" key={r.name}>
        <div className="ls-head"><span>{r.name}</span><b>{r.text ?? `up to ${long(r.secs)}`}</b></div>{r.note && <small>{r.note}</small>}
        <div className="ls-track">{TICKS.map(([t]) => <u key={t} style={{ left: `${at(t)}%` }} />)}<i className={r.secs === 0 ? 'now' : r.secs === Infinity ? 'open' : ''} style={{ width: `${r.secs === 0 ? 0 : r.secs === Infinity ? 100 : at(r.secs)}%` }} /></div>
      </div>)}</section>)}
      <p className="ls-rate">If {STAFF.toLocaleString('en')} staff work at once, renewing costs <b>{rate >= 10 ? Math.round(rate) : rate >= 1 ? rate.toFixed(1) : rate.toFixed(2)} requests a second</b>.</p>
    </div>
  </Figure>
}
