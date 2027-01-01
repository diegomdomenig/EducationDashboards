import { useMemo, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Button, Figure, rng, useWidth } from '@/ui'
import './workflows.css'

const MIN = 60, HOUR = 3600, DAY = 86400, LO = Math.log(1), HI = Math.log(7 * DAY)
/** late: healthy, but unusually slow. typical: median age of a healthy purchase in this state. cap: the other healthy ones never get older. */
const STATES = [
  { id: 'held', n: 120, typical: 100, spread: .95, cap: 9 * MIN, late: [], stuck: [26 * MIN, 5 * HOUR], limit: 10 * MIN },
  { id: 'authorizing', n: 26, typical: 2, spread: 1.3, cap: 100, late: [], stuck: [40, 5 * MIN, 3 * HOUR], limit: 12 * MIN },
  { id: 'sold', n: 34, typical: 3, spread: 1.2, cap: 5 * MIN, late: [15 * MIN], stuck: [70, 35 * MIN, 7 * HOUR, 2.4 * DAY], limit: 10 * MIN },
  { id: 'paid', n: 64, typical: 30, spread: 1.5, cap: 40 * MIN, late: [1.6 * HOUR], stuck: [4 * MIN, 2 * HOUR, 15 * HOUR], limit: HOUR },
  { id: 'cancelling', n: 14, typical: 5, spread: 1.4, cap: 6 * MIN, late: [14 * MIN], stuck: [25 * MIN, 1.2 * DAY, 4 * DAY], limit: 10 * MIN },
]
const TICKS = [[1, '1 s'], [10, '10 s'], [MIN, '1 min'], [10 * MIN, '10 min'], [HOUR, '1 h'], [6 * HOUR, '6 h'], [DAY, '1 day'], [7 * DAY, '1 week']] as const
const say = (s: number) => { const [n, u] = s < 90 ? [s, 's'] : s < 90 * MIN ? [s / MIN, 'min'] : s < 36 * HOUR ? [s / HOUR, 'h'] : [s / DAY, 'days']; return `${n < 9.5 && u !== 's' ? +n.toFixed(1) : Math.round(n)} ${u}` }

export function TooOld() {
  const [limits, setLimits] = useState(STATES.map(s => s.limit)), [ref, width] = useWidth(860), small = width < 560
  const data = useMemo(() => { const r = rng(17); return STATES.map(s => [...Array.from({ length: s.n }, () => { let a = 0; do a = s.typical * Math.exp(s.spread * r.normal()); while (a > s.cap || a < 1); return { age: a, stuck: false, y: r() } }), ...s.late.map(age => ({ age, stuck: false, y: .2 + .6 * r() })), ...s.stuck.map(age => ({ age, stuck: true, y: .25 + .5 * r() }))]) }, [])
  const left = small ? 8 : 104, right = small ? 8 : 138, w = width - left - right, x = (a: number) => (Math.log(a) - LO) / (HI - LO) * w, H = 60
  const all = data.flatMap((d, i) => d.map(p => ({ ...p, over: p.age > limits[i] }))), over = all.filter(p => p.over), slow = over.filter(p => !p.stuck).length, hidden = all.filter(p => p.stuck && !p.over).length
  return <Figure title="Every unfinished purchase at one moment, by age" illustrative="Generated data"
    caption="Drag a limit to the left and healthy purchases set it off. Drag it to the right and stuck ones stay hidden. The colour is for you: a real system sees only the age, so watch the oldest in each state."
    controls={<><div className="to-key"><span><i />still moving</span><span><i className="stuck" />stuck for good</span><span><i className="limit" />limit</span></div><Button onClick={() => setLimits(STATES.map(s => s.limit))}><RotateCcw size={15} />Limits from the table</Button></>}>
    <div ref={ref} className="to">
      {!small && <div className="to-head"><span>limit</span><span>oldest</span></div>}
      {STATES.map((s, i) => { const lx = x(limits[i])
        return <div className="to-row" key={s.id} style={{ paddingLeft: left, paddingRight: right }}><b className={small ? 'small' : ''}>{s.id}</b><output className={small ? 'small' : ''}>{small && <i>limit </i>}{say(limits[i])}</output><em className={small ? 'small' : ''}>{small && <i>oldest </i>}{say(Math.max(...data[i].map(p => p.age)))}</em>
          <div className="to-plot" style={{ height: H }}><svg width={w} height={H} aria-hidden>{TICKS.map(([t]) => <line key={t} x1={x(t)} x2={x(t)} y1={0} y2={H} stroke="var(--line)" />)}
            <rect x={lx} width={Math.max(0, w - lx)} y={0} height={H} className="to-past" />
            {data[i].map((p, j) => <circle key={j} cx={x(p.age)} cy={8 + p.y * (H - 28)} r={p.stuck ? 5 : 3} className={p.stuck ? 'stuck' : ''} data-over={p.age > limits[i]} />)}
            <line x1={lx} x2={lx} y1={0} y2={H} className="to-limit" /></svg>
            <input type="range" aria-label={`Limit for ${s.id}`} aria-valuetext={say(limits[i])} min={0} max={1000} value={(Math.log(limits[i]) - LO) / (HI - LO) * 1000} onChange={e => { const v = Math.exp(LO + +e.target.value / 1000 * (HI - LO)); setLimits(limits.map((l, k) => k === i ? v : l)) }} /></div></div> })}
      <div className="to-axis" style={{ marginLeft: left, width: w }}>{TICKS.filter((_, i) => !small || [0, 2, 4, 6].includes(i)).map(([t, l]) => <span key={t} style={{ left: x(t) }} data-first={t === 1} data-last={t === 7 * DAY}>{l}</span>)}</div>
    </div>
    <dl className="to-read"><div><dt>Over their limit</dt><dd>{over.length}</dd></div><div><dt>of these, only slow</dt><dd>{slow}</dd></div><div data-hit={hidden > 0}><dt>Stuck and not noticed</dt><dd>{hidden}</dd></div></dl>
  </Figure>
}
