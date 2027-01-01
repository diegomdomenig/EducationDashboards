import { useRef, useState } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { Button, Figure, prefersReducedMotion, useFrameLoop } from '@/ui'
import './choosing-database.css'

/** 10 TB at 1 GB/s. The clock runs through the copy in seven seconds. */
const GB = 10_000, MINUTES = GB / 60, RUN = 7
type Act = 'add' | 'writer' | 'storage'
const clock = (m: number) => m < 60 ? `${Math.round(m)} min` : `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')} min`

type M = { name: string; role: string; state?: 'new' | 'dead' | 'lead' }
function Machine({ x, y, m }: { x: number; y: number; m: M }) {
  return <g className={`ar-m ${m.state ?? ''}`} transform={`translate(${x} ${y})`}><rect width="92" height="58" rx="9" />{m.state === 'dead' && <path d="M8 8l76 42M84 8L8 50" />}<text x="46" y="25" textAnchor="middle" className="n">{m.name}</text><text x="46" y="44" textAnchor="middle">{m.role}</text></g>
}
/** A store of the whole data: a drum with a level. */
function Drum({ x, y, w = 92, h = 92, fill = 1, dead, away, label }: { x: number; y: number; w?: number; h?: number; fill?: number; dead?: boolean; away?: boolean; label?: string }) {
  const e = 11, H = h - 2 * e, t = y + e + H * (1 - fill), body = (top: number) => `M${x} ${top}V${y + h - e}a${w / 2} ${e} 0 0 0 ${w} 0V${top}`
  return <g className={`ar-d ${dead ? 'dead' : away ? 'away' : ''}`}><path className="shell" d={`${body(y + e)}a${w / 2} ${e} 0 0 0 ${-w} 0`} />{fill > 0 && <><path className="data" d={`${body(t)}a${w / 2} ${e} 0 0 1 ${-w} 0`} /><ellipse className="top" cx={x + w / 2} cy={t} rx={w / 2} ry={e} /></>}
    <ellipse className="rim" cx={x + w / 2} cy={y + e} rx={w / 2} ry={e} />{dead && <path className="x" d={`M${x + w / 2 - 14} ${y + h / 2 - 8}l28 28m0 -28l-28 28`} />}{label && <text x={x + w / 2} y={y + h / 2 + 10} textAnchor="middle">{label}</text>}</g>
}

export function AddAReader() {
  const [act, setAct] = useState<Act>('add'), [m, setM] = useState(MINUTES * .4), [run, setRun] = useState(false), pos = useRef(MINUTES * .4)
  const loop = useFrameLoop<HTMLDivElement>(dt => { pos.current = Math.min(MINUTES, pos.current + dt * MINUTES / RUN); setM(pos.current); if (pos.current >= MINUTES) setRun(false) }, run)
  const pick = (a: Act) => { setAct(a); setRun(false) }
  const go = () => { if (run) return setRun(false); if (m >= MINUTES) pos.current = 0; if (prefersReducedMotion()) { pos.current = MINUTES; return setM(MINUTES) } setRun(true) }
  const add = act === 'add', lost = act === 'writer', store = act === 'storage', done = m >= MINUTES, got = m / MINUTES
  const fell = lost || store, copies = done ? '2 full copies' : '1 full copy'
  const left: M[] = [{ name: 'N1', role: fell ? 'down' : 'leader', state: fell ? 'dead' : 'lead' }, { name: 'N2', role: fell ? 'leads now' : 'follower', state: fell ? 'lead' : undefined }, { name: 'New', role: done ? 'answers' : 'copying', state: 'new' }]
  const right: M[] = [{ name: 'M1', role: store ? 'stopped' : lost ? 'down' : 'writer', state: store || lost ? 'dead' : 'lead' }, { name: 'M2', role: store ? 'stopped' : lost ? 'writes now' : 'reader', state: store ? 'dead' : lost ? 'lead' : undefined }, { name: 'New', role: store ? 'stopped' : 'answers', state: store ? 'dead' : 'new' }]
  const L = add ? { b: `${done ? 10 : (got * GB / 1000).toFixed(1)} of 10 TB`, t: done ? 'copied. The new follower can answer.' : 'copied before the new follower can answer' } : { b: copies, t: `${done ? 'are' : 'is'} ${lost ? 'in reach. N2 leads. Replacing the copy on N1 means copying 10 TB.' : 'left. Only the machine that owned the failed disks has stopped.'}` }
  const R = add ? { b: '0 of 10 TB', t: 'copied. The new reader connects to what is there.' } : lost ? { b: '3 zones', t: 'still hold the data. M2 becomes the writer and nothing is copied.' } : { b: 'Nothing left', t: 'to read or write. Every machine depended on this layer.' }
  const X = [14, 134, 254], LX = (i: number) => X[i] + 46
  return <Figure title="Two ways to add a database machine" illustrative="Illustrative: 10 TB copied at 1 GB/s"
    controls={<><div className="seg-wrap"><span className="seg-label">What happens</span><div className="seg" role="group" aria-label="What happens">{([['add', 'Add a reader'], ['writer', 'Lose the writer'], ['storage', 'Lose the storage']] as [Act, string][]).map(([v, l]) => <button key={v} type="button" aria-pressed={act === v} onClick={() => pick(v)}>{l}</button>)}</div></div>
      {add && <Button onClick={go}>{run ? <Pause size={15} /> : done ? <RotateCcw size={15} /> : <Play size={15} />}{run ? 'Pause' : done ? 'Copy again' : 'Carry on'}</Button>}{add && <span className="ar-clock">{clock(m)} since it was added</span>}</>}
    caption="Let the copy finish. Then lose the writer, and then the storage: on the left the leader’s own disks, on the right the whole shared layer, which is a much rarer event.">
    <div className="ar" ref={loop}>
      <section><h5>Every machine owns its data</h5>
        <svg viewBox="0 0 360 236" role="img" aria-label="Database machines, each above its own disks">
          {left.map((k, i) => <g key={k.name}><path className={`wire ${i === 0 && fell ? 'off' : ''}`} d={`M${LX(i)} 72V122`} /><Machine x={X[i]} y={12} m={k} /><Drum x={X[i]} y={122} h={100} fill={i === 2 ? got : 1} dead={i === 0 && store} away={i === 0 && lost} label={i === 2 && !done || i === 0 && store ? undefined : i === 0 && lost ? 'out of reach' : '10 TB'} /></g>)}
          {!done && <path className="flow" d={`M${X[1] + 94} 176H${X[2] - 5}`} />}{!done && <path className="tip" d={`M${X[2] - 3} 176l-9 -5.5v11z`} />}
        </svg><p className="ar-r"><b>{L.b}</b>{L.t}</p></section>
      <section><h5>All machines share one storage layer</h5>
        <svg viewBox="0 0 360 236" role="img" aria-label="Database machines above one shared storage layer with copies in three zones">
          {right.map((k, i) => <g key={k.name}><path className={`wire ${k.state === 'dead' ? 'off' : ''} ${k.state === 'new' ? 'new' : ''}`} d={`M${LX(i)} 72V112`} /><Machine x={X[i]} y={12} m={k} /></g>)}
          <rect className={`ar-layer ${store ? 'dead' : ''}`} x="3" y="112" width="354" height="121" rx="12" />
          {[0, 1, 2].map(i => <g key={i}><Drum x={X[i] + 6} y={122} w={80} h={80} dead={store} /><text x={LX(i)} y="222" textAnchor="middle" className="z">zone {i + 1}</text></g>)}
        </svg><p className="ar-r"><b>{R.b}</b>{R.t}</p></section>
    </div>
  </Figure>
}
