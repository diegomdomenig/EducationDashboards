import { useState, type CSSProperties } from 'react'
import { Figure, Slider } from '@/ui'
import './replication.css'

const MAX = 10
export function RoomForReads() {
  const [f, setF] = useState(4), [w, setW] = useState(30), n = f + 1, reads = n * (100 - w) / 100
  return <Figure title="Every new follower brings the same writes with it" illustrative="Computed; replaying is assumed to cost as much as writing"
    caption="Add followers and watch the two totals. Then raise the writes: each point is taken from every machine at once. At 100% no number of followers leaves room for a single read."
    controls={<><Slider label="Followers" value={f} onChange={setF} min={0} max={MAX} /><Slider label="Writes, as a share of one machine" value={w} onChange={setW} min={0} max={100} step={5} format={v => `${v}%`} /></>}>
    <div className="rr" style={{ '--w': `${w}%` } as CSSProperties} role="img" aria-label={`${n} machines, each spending ${w}% on writes`}>
      {Array.from({ length: n }, (_, i) => <div key={i} className="rr-m"><div className="tank"><i className="r">{w < 88 && <em>{100 - w}%</em>}</i><i className="w">{w >= 12 && <em>{w}%</em>}</i></div><span>N{i + 1}</span>{i === 0 && <span className="role">leader</span>}</div>)}
      {f < MAX && <div className="rr-free" style={{ gridColumn: `${n + 1} / -1` }}>{MAX - f > 2 && `room for ${MAX - f} more followers`}</div>}
    </div>
    <ul className="ww-key"><li><i className="sq w" /><b>{w}%</b>{f ? 'the same writes, repeated on every machine' : 'writes'}</li><li><i className="sq r" /><b>{100 - w}%</b>room for reads</li></ul>
    <div className="rr-tot">
      <div><span>Room for reads, all machines together</span><b>{reads.toFixed(1)} machines</b><div className="bar"><i className="r" style={{ width: `${reads / (MAX + 1) * 100}%` }} /></div></div>
      <div><span>Writes, in total</span><b><small>{(w / 100).toFixed(w % 10 ? 2 : 1)} in use, at most</small> 1.0 machine</b><div className="bar"><i className="cap" style={{ width: `${100 / (MAX + 1)}%` }}><i className="w" style={{ width: `${w}%` }} /></i></div></div>
    </div>
  </Figure>
}
