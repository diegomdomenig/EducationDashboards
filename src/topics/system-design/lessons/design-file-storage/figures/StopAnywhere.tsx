import { useState } from 'react'
import { MoveHorizontal } from 'lucide-react'
import { Figure, useWidth } from '@/ui'
import './files.css'

// 18 MB at 2 MB a second: nine seconds of sending. Recording and notifying take a moment each, drawn wide enough to read.
// One more moment follows the last step, so that the finished state can be seen in both orders.
const MB = [4, 4, 4, 4, 2], EV = 1.1, SEND = 9, END = SEND + 2 * EV, AXIS = END + EV
type Order = 'name' | 'bytes'
const TITLE: Record<Order, string> = { name: 'Name first', bytes: 'Bytes first' }
const sendFrom = (o: Order) => o === 'name' ? 2 * EV : 0
const at = (o: Order, t: number) => {
  const rec = o === 'name' ? EV : SEND + EV, tell = rec + EV, mb = Math.max(0, Math.min(18, (t - sendFrom(o)) * 2))
  let sum = 0; const whole = MB.filter(m => (sum += m) <= mb + 1e-9).length
  return { whole, recorded: t >= rec - 1e-9, told: t >= tell - 1e-9 }
}

export function StopAnywhere() {
  const [t, setT] = useState(6.6), [ref, width] = useWidth(780), pc = (v: number) => `${v / AXIS * 100}%`, slim = width < 540, v = slim ? 'v' : 'version '
  const plot = (o: Order) => {
    const s = at(o, t), rec = o === 'name' ? 0 : SEND
    const states = o === 'name' ? [['old', 0, EV, `${v}7`], ['bad', EV, END, 'version 8, unreadable'], ['new', END, AXIS, `${v}8`]] as const : [['old', 0, SEND + EV, 'version 7'], ['new', SEND + EV, AXIS, 'version 8']] as const
    let x = sendFrom(o)
    return <div className="fs-plot">
      <i className="fs-line" style={{ left: pc(t) }} />
      <div className="fs-track">
        {MB.map((m, i) => { const w = m / 2, a = x; x += w; return <div className="b" key={i} style={{ left: pc(a), width: `calc(${pc(w)} - 3px)` }}><i style={{ width: `${Math.max(0, Math.min(1, (t - a) / w)) * 100}%` }} /><span>{slim ? i + 1 : `${m} MB`}</span></div> })}
        <div className={`ev ${s.recorded ? 'past' : ''}`} style={{ left: pc(rec), width: `calc(${pc(EV)} - 3px)` }}>{slim ? 'rec' : 'record'}</div>
        <div className={`ev ${s.told ? 'past' : ''}`} style={{ left: pc(rec + EV), width: `calc(${pc(EV)} - 3px)` }}>{slim ? 'tell' : 'notify'}</div>
      </div>
      <div className="fs-state">{states.map(([c, a, b, label]) => <i key={c} className={`${c} ${b - a < 3 ? 'short' : ''}`} style={{ left: pc(a), width: `calc(${pc(b - a)} - 2px)` }}><span>{label}</span></i>)}</div>
    </div>
  }
  const found = (o: Order) => {
    const s = at(o, t)
    return <section key={o}><h5>{TITLE[o]}</h5>
      <p><span>Opening the file on the phone</span>{!s.recorded ? <b>Version 7, complete</b> : s.whole === 5 ? <b className="good">Version 8, complete</b> : <b className="bad">An error: {5 - s.whole} of 5 blocks are missing</b>}</p>
      <p><span>Left over in storage</span><b>{!s.recorded && s.whole ? `${s.whole} block${s.whole > 1 ? 's' : ''} that nothing names` : 'Nothing'}</b></p></section>
  }
  return <Figure title="Stop at any moment" illustrative
    caption="Drag the handle. With the name first there is a long stretch in which the service lists a file it cannot deliver. With the bytes first there is none, and the worst that remains is unused blocks.">
    <div className="fs"><p className="fs-key">Upper strip: the steps of the save. Lower strip: what the service lists if the laptop dies at that moment.</p>
      <h5 className="fs-name">{TITLE.name}</h5>
      <div className="fs-stage" ref={ref}>
        <div className="fs-rail"><i style={{ left: pc(t) }}><MoveHorizontal size={15} /></i><span style={t > AXIS * .55 ? { right: `calc(${pc(AXIS - t)} + 20px)` } : { left: `calc(${pc(t)} + 20px)` }}>laptop dies here</span></div>
        {plot('name')}<h5 className="fs-name">{TITLE.bytes}</h5>{plot('bytes')}
        <input type="range" min={0} max={AXIS} step={.05} value={t} onChange={e => setT(+e.target.value)} aria-label="Moment at which the laptop dies" aria-valuetext={`${at('bytes', t).whole} blocks sent with the bytes first, ${at('name', t).whole} with the name first`} />
      </div>
      <div className="fs-found" aria-live="polite">{found('name')}{found('bytes')}</div>
    </div>
  </Figure>
}
