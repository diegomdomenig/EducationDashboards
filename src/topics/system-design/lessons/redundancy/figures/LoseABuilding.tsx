import { useState } from 'react'
import { Figure, Segmented, Slider } from '@/ui'
import './redundancy.css'

const CORES = 16, PEAK = 575, RATE = 1 / .05
const spread = (n: number) => [0, 1, 2].map(i => Math.floor(n / 3) + (i < n % 3 ? 1 : 0))
type Help = 'yes' | 'no'

export function LoseABuilding() {
  const [n, setN] = useState(56), [help, setHelp] = useState<Help>('no'), [traffic, setTraffic] = useState(100)
  const each = spread(n), left = n - each[0], need = PEAK * traffic / 100, extra = help === 'yes' ? Math.max(0, 56 - left) : 0, add = [0, Math.ceil(extra / 2), Math.floor(extra / 2)]
  const spare = Math.floor((left * CORES - need) / CORES)
  const load = (servers: number) => need / (servers * CORES), over = Math.max(0, need - left * CORES) * RATE, saved = over > 0 && help === 'yes'
  const clear = saved ? over * 600 / ((56 * CORES - need) * RATE) / 60 : 0 // minutes to work off the line
  const moments = [{ t: 'Before', s: n }, { t: 'Just after the loss', s: left }, { t: 'Ten minutes later', s: left + extra }]
  return <Figure title="Building A is lost at the evening peak" illustrative
    controls={<><Segmented label="Servers running beforehand" value={n} onChange={setN} options={[56, 70, 84].map(v => ({ value: v, label: `${v}` }))} /><Segmented label="New servers" value={help} onChange={setHelp} options={[{ value: 'no', label: 'cannot be started' }, { value: 'yes', label: 'arrive after 10 min' }]} /><div className="rd-slider"><Slider label="Traffic, share of the usual peak" value={traffic} onChange={setTraffic} min={80} max={120} step={1} format={v => `${v}%`} /></div></>}
    caption="With 56 servers, raise the traffic by 4%. Then run 84 and try the same. Only one of the two plans depends on whether new servers can be started.">
    <div className="rd-halls">{each.map((c, i) => <div key={i} className={i ? '' : 'lost'}><h5>Building {'ABC'[i]}<span>{i ? add[i] ? `${c} + ${add[i]} new` : `${c} servers` : `${c} lost`}</span></h5>
      <div className="slots">{Array.from({ length: 28 }, (_, k) => <i key={k} className={k < c ? 'on' : k < c + add[i] ? 'new' : ''} />)}</div></div>)}</div>
    <div className="rd-load" aria-live="polite"><div className="scale"><span /><span className="marks"><small style={{ left: `${65 / 1.2}%` }}>65%, planned</small><small style={{ left: `${100 / 1.2}%` }}>all cores busy</small></span></div>
      {moments.map((m, i) => { const late = saved && i === 2, v = late ? 1 : load(m.s), bad = v > 1; return <div className="row" key={m.t}><span><b>{m.t}</b>{m.s} servers, {(m.s * CORES).toLocaleString('en')} cores</span>
        <span className="track"><i className={bad ? 'bad' : v > .9 ? 'near' : ''} style={{ width: `${Math.min(100, v * 100 / 1.2)}%` }} /><u style={{ left: `${65 / 1.2}%` }} /><u className="full" style={{ left: `${100 / 1.2}%` }} /></span><em>{late ? 'all busy, clearing the line' : `${Math.round(v * 100)}% ${bad ? 'needed' : 'busy'}`}</em></div> })}
    </div>
    <p className="rd-verdict">{over > 0 ? <><b className="bad">The site fails.</b> The line grows by {Math.round(over).toLocaleString('en')} requests every second{help === 'yes' ? `, about ${(Math.round(over * 600 / 1000) * 1000).toLocaleString('en')} by the time new servers arrive. They then need about ${Math.max(1, Math.round(clear))} more minute${clear < 1.5 ? '' : 's'} to clear it.` : ', and nothing will shorten it.'}</>
      : load(left) > .9 ? <><b>The site stays up, barely.</b> {spare === 0 ? 'It cannot lose one more server.' : spare === 1 ? 'It can lose one more server. If a second one fails, the line grows.' : `It can lose ${spare} more servers before the line grows.`} Requests that meet a busy server already have to wait.</> : <><b>The site stays up.</b> Nobody has to start anything.</>}</p>
  </Figure>
}
