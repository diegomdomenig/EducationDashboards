import { Figure, Player } from '@/ui'
import { Bar, RequestChip, Shelf, Timeline, useClock } from './parts'
import { face, ONE_WAY, PASSED_BACK, replay, REQUESTS, RETURN, type Id, type Plan } from './replay'
import './migration.css'

const FROM = 65, TO = 130, IDS: readonly Id[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], SOLD = REQUESTS.filter(r => r.at > ONE_WAY.cutover)

export function WayBack() {
  const c = useClock(FROM, TO, 125), t = c.t, moved = t >= ONE_WAY.cutover && t < RETURN
  const old = (p: Plan, title: string) => { const s = replay(p, t); return <Shelf db="old" title={title} decides={!moved} ids={IDS} store={s.old} faceOf={i => face(p, t, 'old', i, s)} /> }
  return <Figure title="Going back at 16:00, with and without changes passed back" illustrative="Illustrative, replayed in your browser"
    controls={<Player playing={c.playing} onPlaying={c.play} onReset={c.reset} />}
    caption="Play, or drag through time. The new database takes over at 15:15, and at 16:00 the program returns to the old one. Compare what it finds there in the two lower rows.">
    <div ref={c.ref} className="lm">
      <Timeline from={FROM} to={TO} t={t} head={40} lanes={['Requests', 'Who decides']} ticks={[75, 90, 105, 120]} name="From 15:05 to 16:10" onSeek={c.seek}>{g => <>
        {[[ONE_WAY.cutover, 'switch'], [RETURN, 'back to the old database']].map(([m, l], i) => <g key={l}><line x1={g.x(+m)} x2={g.x(+m)} y1={18} y2={g.bottom} className="event" /><text x={g.x(+m)} y={12} textAnchor={i ? 'end' : 'start'} className="ev">{l}</text></g>)}
        {SOLD.map(r => <g key={r.at}><text x={g.x(r.at)} y={g.small ? g.y(0) - 15 : 34} textAnchor={g.small ? 'start' : 'middle'} dx={g.small ? -9 : 0} className={`rl ${r.at <= t ? 'past' : ''}`}>{r.label}</text><RequestChip r={r} t={t} g={g} /></g>)}
        <Bar g={g} a={FROM} b={ONE_WAY.cutover} lane={1} db="old" text="old database" /><Bar g={g} a={ONE_WAY.cutover} b={RETURN} lane={1} db="new" text="new database" /><Bar g={g} a={RETURN} b={TO} lane={1} db="old" text="old database" /></>}</Timeline>
      <Shelf db="new" title="New database" decides={moved} ids={IDS} store={replay(ONE_WAY, t).new} faceOf={i => face(ONE_WAY, t, 'new', i)} />
      {old(ONE_WAY, 'Old database, nothing passed back')}{old(PASSED_BACK, 'Old database, changes passed back')}
    </div>
  </Figure>
}
