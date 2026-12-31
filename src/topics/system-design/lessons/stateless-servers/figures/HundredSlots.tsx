import { useMemo, useState } from 'react'
import { Figure, rng, Slider, Toggle } from '@/ui'
import './servers.css'

const SLOTS = 100, BUSY = Math.round(1150 * .01), SHARED = 25
type Pin = 'busy' | 'idle' | 'refused' | 'empty'
/** Which open connections carry a request now: the requests are dealt to `groups` in turn, each to a random free place among that group's `size`. */
function draw(groups: number, size: number, limit = Infinity) {
  const r = rng(7), busy = new Set<number>(), room = Array.from({ length: groups }, (_, g) => Array.from({ length: size }, (_, i) => g * size + i).filter(i => i < limit))
  const left = room.filter(g => g.length)
  for (let k = 0; k < BUSY; k++) { const g = left[k % left.length]; if (g.length) busy.add(g.splice(Math.floor(r() * g.length), 1)[0]) }
  return busy
}

export function HundredSlots() {
  const [servers, setServers] = useState(6), [each, setEach] = useState(20), [pool, setPool] = useState(false)
  const want = servers * each, open = pool ? SHARED : Math.min(SLOTS, want), refused = pool ? 0 : Math.max(0, want - SLOTS)
  const up = useMemo(() => draw(servers, each, pool ? Infinity : SLOTS), [servers, each, pool]), down = useMemo(() => pool ? draw(1, SHARED) : up, [pool, up])
  const pins: Pin[] = Array.from({ length: want }, (_, i) => up.has(i) ? 'busy' : !pool && i >= SLOTS ? 'refused' : 'idle')
  const slots: Pin[] = Array.from({ length: SLOTS }, (_, i) => i >= open ? 'empty' : down.has(i) ? 'busy' : 'idle')
  return <Figure title="Connections run out while most of them do nothing" illustrative="Computed; 10 ms per request is assumed"
    caption="Add servers, or change how many connections each keeps. The number in use stays at 12, because the visitors have not changed. Then switch on the shared pool."
    controls={<><Slider label="Servers" value={servers} min={4} max={12} onChange={setServers} /><Slider label="Connections kept by each" value={each} min={10} max={50} step={5} onChange={setEach} /><Toggle label="Shared pool in front" checked={pool} onChange={setPool} /></>}>
    <div className="hs">
      <div className="hs-end" aria-live="polite"><div><b>{BUSY}</b><span>in use</span></div><div><b>{open}</b><span>open at the database</span></div><div className={refused ? 'bad' : ''}><b>{refused}</b><span>refused</span></div></div>
      <ul className="hs-servers">{Array.from({ length: servers }, (_, s) => <li key={s}><b>Server {s + 1}</b><div>{pins.slice(s * each, (s + 1) * each).map((p, i) => <i key={i} className={p} />)}</div></li>)}</ul>
      <div className={`hs-pool ${pool ? 'on' : ''}`}>{pool ? <span>Shared pool: {want} connections come in, {SHARED} go on to the database</span> : <span>each connection goes straight to the database</span>}</div>
      <div className="hs-db"><b>The database’s 100 connections{!pool && <span className="hs-num">, numbered by the server that opened them</span>}</b><div>{slots.map((p, i) => <i key={i} className={p}>{!pool && i < open && Math.floor(i / each) + 1}</i>)}</div>
        <p className={refused ? 'bad' : ''}>{refused ? <><b>{refused} more are refused</b><span>{Array.from({ length: Math.min(20, refused) }, (_, i) => <i key={i} className="refused" />)}</span>{refused > 20 && `and ${refused - 20} others`}</> : 'No connection is refused.'}</p></div>
      <ul className="hs-key">{([['busy', 'in use'], ['idle', 'open, doing nothing'], ['refused', 'refused'], ['empty', 'free']] as const).map(([p, t]) => <li key={p}><i className={p} />{t}</li>)}</ul>
    </div>
  </Figure>
}
