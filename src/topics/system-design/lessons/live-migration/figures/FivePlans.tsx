import { useState } from 'react'
import { Figure, Player } from '@/ui'
import { Bar, Chip, RequestChip, Shelf, Timeline, useClock } from './parts'
import { clock, COPIES, face, PLANS, replay, REQUESTS, why, wrongIds, type Id, type Plan } from './replay'
import './migration.css'

const END = 80, IDS: readonly Id[] = ['1', '2', '3', '4', '5', '6', '7', '8', 'G'], ASKED = REQUESTS.filter(r => r.at < END), LEVEL = [16, 31, 46, 46]
const count = (p: Plan) => wrongIds(p, p.cutover, 'new', IDS).length

/** The times at which a tile of the new database first turns red, each with that tile. */
function firstReds(p: Plan) {
  const out: { at: number; id: Id }[] = [], known = new Set<Id>()
  for (let m = 0; m <= p.cutover; m += 5) { const now = wrongIds(p, m, 'new', IDS).filter(i => !known.has(i)); if (now.length) out.push({ at: m, id: now[0] }); now.forEach(i => known.add(i)) }
  return out
}

function Overview({ open, onOpen }: { open: Plan; onOpen: (p: Plan) => void }) {
  return <><div className="lm-five" role="group" aria-label="Choose a plan">{PLANS.map(p => { const s = replay(p, p.cutover), n = count(p)
    return <button type="button" key={p.id} aria-pressed={p === open} aria-label={`Plan ${p.id}, ${p.name}: ${n ? `${n} wrong` : 'nothing wrong'}`} onClick={() => onOpen(p)}>
      <b>{p.id}</b><span className="nm">{p.name}</span>
      <span className="lm-mini" aria-hidden>{IDS.map(i => <i key={i} className={`${face(p, p.cutover, 'new', i, s)} ${i === 'G' ? 'hold' : ''}`} />)}</span>
      <span className={`n ${n ? '' : 'ok'}`}>{n ? `${n} wrong` : 'all right'}</span></button> })}</div>
    <ul className="lm-legend"><li><i className="right" />order</li><li><i className="right hold" />hold on 14C</li><li><i className="missing" />wrong answer</li><li><i className="absent hold" />nothing there, rightly</li></ul></>
}

export function FivePlans() {
  const [plan, setPlan] = useState(PLANS[2]), [pick, setPick] = useState<Id | null>('G'), reds = firstReds(plan)
  const c = useClock(0, END, plan.cutover, reds.map(r => r.at), at => setPick(reds.find(r => r.at === at)!.id)), t = c.t
  const s = replay(plan, t), fo = (w: 'old' | 'new') => (i: Id) => face(plan, t, w, i, s), moved = t >= plan.cutover, wrong = wrongIds(plan, t, 'new', IDS)
  const open = (p: Plan) => { setPlan(p); c.show(p.cutover); setPick(p === PLANS[2] ? 'G' : wrongIds(p, p.cutover, 'new', IDS)[0] ?? null) }
  const reason = pick && wrong.includes(pick) ? why(plan, pick) : null, last = ASKED.filter(r => r.at <= t).at(-1)
  return <Figure title="One afternoon, five plans" illustrative="Illustrative, replayed in your browser"
    caption="The rows show what each plan leaves in the new database at the switch. Choose one and play it, or drag through time. Press a red tile to see what went wrong. For simplicity everything switches at once, without lag.">
    <div ref={c.ref} className="lm">
      <Overview open={plan} onOpen={open} />
      <div className="lm-open"><div className="lm-head"><p><b>Plan {plan.id}</b> {plan.name}</p><Player playing={c.playing} onPlaying={p => { if (p) setPick(null); c.play(p) }} onReset={() => { setPick(null); c.reset() }} /></div>
        <p className="lm-last">{last ? <><b>{clock(last.at)}</b> {last.what}</> : 'No request yet'}</p>
        <div className="lm-t5"><Timeline from={0} to={END} t={t} head={56} lanes={['Requests', 'Copier', 'Following', 'Who decides']} ticks={[0, 15, 30, 45, 60, 75]} name={`Plan ${plan.id} from 14:00 to 15:20`} onSeek={c.seek}>{g => <>
          {ASKED.map((r, i) => <g key={r.at}>{!g.small && <><line x1={g.x(r.at)} x2={g.x(r.at)} y1={LEVEL[i] + 4} y2={g.y(0) - 9} className="lead" /><text x={g.x(r.at) - 8} y={LEVEL[i]} className={`rl ${r.at <= t ? 'past' : ''}`}>{r.label}</text></>}<RequestChip r={r} t={t} g={g} mark={reason?.request === r} /></g>)}
          {COPIES.map(k => <Chip key={k.at} id={k.id} x={g.x(k.at)} y={g.y(1)} cls={`copy ${k.at <= t ? 'past' : ''}`} />)}
          <Bar g={g} a={plan.follow} b={plan.cutover} lane={2} db="new" text="old to new" />
          <Bar g={g} a={0} b={plan.cutover} lane={3} db="old" text="old database" /><Bar g={g} a={plan.cutover} b={END} lane={3} db="new" text="new database" /></>}</Timeline></div>
        <Shelf db="old" title="Old database" decides={!moved} quiet="no longer asked" ids={IDS} store={s.old} faceOf={i => moved ? s.old[i] ? 'right' : 'absent' : fo('old')(i)} />
        <Shelf db="new" title="New database" decides={moved} ids={IDS} store={s.new} faceOf={fo('new')} picked={reason ? pick : null} onPick={setPick} />
        <p className={`lm-why ${reason ? 'bad' : ''}`} aria-live="polite">{reason ? reason.text : wrong.length ? 'Press a red tile to see what went wrong.' : t < 65 && !moved ? 'Nothing is wrong so far. The empty places in the new database are still to be copied.' : 'The new database gives the right answer to every question.'}</p>
      </div>
    </div>
  </Figure>
}
