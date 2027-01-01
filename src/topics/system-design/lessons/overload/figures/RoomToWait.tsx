import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { Figure, Legend, Player, Slider, Toggle } from '@/ui'
import { Sim, type Config } from '../../../shared/queue/engine'
import { QueueScene, SceneKey, speedText, usePlayback } from '../../../shared/queue/views'
import './overload.css'

const ROOMS = [0, 20, 50, 100, 150, 200, 300, 1000, null] as const, TALL = 150
type Room = (typeof ROOMS)[number]
const setup = (rate: number, room: Room, drop: boolean): Config => ({ workers: 10, size: { exp: .05 }, rate, patience: 1, seed: 2, limit: room === null ? undefined : { waiting: room }, maxAge: drop ? .8 : undefined })
const name = (r: Room) => r === null ? 'no limit' : d3.format(',')(r)
/** what the workers finish per second, from second 10 to second 40 */
function outcome(rate: number, room: Room, drop: boolean) {
  const s = new Sim({ ...setup(rate, room, drop), keep: 0 }).runTo(40.01), a = s.samples.find(p => p.t >= 10)!, b = s.samples.at(-1)!, d = b.t - a.t
  return { useful: (b.useful - a.useful) / d, late: (b.late - a.late) / d, refused: (b.refused + b.dropped - a.refused - a.dropped) / d }
}

export function RoomToWait() {
  const [rate, setRate] = useState(400), [room, setRoom] = useState<Room>(null), [drop, setDrop] = useState(false)
  const all = useMemo(() => ROOMS.map(r => outcome(rate, r, drop)), [rate, drop]), at = ROOMS.indexOf(room), now = all[at]
  const play = usePlayback(() => new Sim(setup(rate, room, drop)).runTo(10), [rate, room, drop], { speed: .1 })
  const n = (v: number) => String(Math.round(v))
  return <Figure title="How much room should a line have?" illustrative="Simulated in your browser"
    controls={<><Slider label="Requests arriving a second" value={rate} min={100} max={600} step={20} onChange={setRate} />
      <Toggle label="Drop what has waited 0.8 s" checked={drop} onChange={setDrop} /><Player playing={play.playing} onPlaying={play.setPlaying} onReset={play.reset} /></>}
    caption="Choose a column. At 200 places most answers come too late, and from 300 on all of them do, though the workers are as busy as before. Then drop old requests: now the long lines give useful answers too.">
    <div ref={play.ref}>
      <div className="ov-rooms" role="group" aria-label="Places in the line">
        {ROOMS.map((r, i) => <button type="button" key={name(r)} aria-pressed={r === room} onClick={() => setRoom(r)} aria-label={`${name(r)} places: ${n(all[i].useful)} useful answers a second, ${n(all[i].late)} too late`}>
          <span className="v">{n(all[i].useful)}</span>
          <span className="col" style={{ height: TALL }}><i className="late" style={{ height: all[i].late / 220 * TALL }} /><i className="useful" style={{ height: all[i].useful / 220 * TALL }} /></span>
          <span className="k">{name(r)}</span></button>)}
      </div>
      <div className="ov-axis">Places in the line. The number on top is useful answers per second.</div>
      <Legend items={[{ label: 'answered in time', color: 'var(--s1)' }, { label: 'answered after the caller left', color: 'var(--ov-spent)' }]} />
      <div className="ov-scene">
        <p className="ov-say">With {room === null ? <b>no limit</b> : <><b>{name(room)}</b> places</>}: <b>{n(now.useful)}</b> a second answered in time, <b>{n(now.late)}</b> too late, <b>{n(now.refused)}</b> {drop ? 'refused or dropped' : 'refused'}.</p>
        <QueueScene sim={play.sim} play={play} height={225} workersShare={.32} dot={10} queueLabel="requests waiting" workersLabel="10 workers" />
        <SceneKey items={[{ label: 'caller is waiting' }, { label: 'caller has left', shape: 'faded' }, { label: 'refused or dropped', color: 'var(--bad)' }]} />
        <p className="qs-speed" style={{ margin: 0 }}>{play.sim.t.toFixed(1)} seconds after the requests began. {speedText(.1)}.</p>
      </div>
    </div>
  </Figure>
}
