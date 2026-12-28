import { useMemo, useRef, useState } from 'react'
import { Figure, Player, rng, Toggle, useFrameLoop, useWidth } from '@/ui'
import { softmax } from './explanations'
import { dot, P0, R, RANKED, tone } from './shared'
import './policy.css'

const RUNS = 30, UPDATES = 200, STEP = .1
type Step = { pi: number[]; avg: number; fav: number }
const favourite = (pi: number[]) => pi.indexOf(Math.max(...pi))
/** REINFORCE on eight logits, one sample per update. steps[t] holds the policy after t updates and the sample that led to it. */
function run(seed: number, add: number, useBase: boolean): Step[] {
  const draw = rng(seed), steps: Step[] = [{ pi: P0, avg: dot(P0, R), fav: favourite(P0) }]
  let z = P0.map(Math.log), pi = P0, b: number | null = null
  for (let t = 0; t < UPDATES; t++) {
    let u = draw(), y = 0; while (y < 7 && (u -= pi[y]) > 0) y++
    const reward = R[y] + add; b ??= reward
    const base = useBase ? b : 0, old = pi
    z = z.map((v, k) => v + STEP * (reward - base) * (+(k === y) - old[k])); pi = softmax(z); b = .9 * b + .1 * reward
    steps.push({ pi, avg: dot(pi, R), fav: favourite(pi) })
  }
  return steps
}
/** Each run gets its own lane among the runs that end on the same answer, so the thickness of a cable is a number of runs. */
function simulate(useBase: boolean, plus: boolean) {
  const runs = Array.from({ length: RUNS }, (_, s) => run(s * 7919 + 1, plus ? 100 : 0, useBase)), ends = runs.map(s => s[UPDATES].fav)
  return runs.map((steps, i) => ({ steps, lane: ends.slice(0, i).filter(e => e === ends[i]).length - (ends.filter(e => e === ends[i]).length - 1) / 2 }))
}
/** Lanes separate gradually after the start. */
const ease = (s: number) => s >= 1 ? 1 : s * s * (3 - 2 * s)
const LANE = 1.8, TOP = 74, EDGE = 132, PER_ROW = 15

/** One condition. Time runs away from the shared start: rightward for dir 1, leftward for dir -1. */
function Half({ sims, t, w, h, dir, title, titleX }: { sims: ReturnType<typeof simulate>; t: number; w: number; h: number; dir: 1 | -1; title: string; titleX: number }) {
  const x = (u: number) => dir * w * u / UPDATES, y = (v: number) => h * (9.5 - v) / 8, anchor = dir > 0 ? 'start' : 'end'
  return <>
    <text className="pg-cond" x={titleX} y={-50} textAnchor={titleX > 0 ? 'end' : 'start'}>{title}</text>
    {RANKED.map(e => <line key={e.id} className="grid" x1={0} x2={x(UPDATES)} y1={y(e.rating)} y2={y(e.rating)} />)}
    {sims.map(({ steps, lane }, i) => <path key={i} fill="none" stroke={tone(RANKED[steps[t].fav].id)} strokeWidth={1.7} strokeLinejoin="round" opacity={.85}
      d={steps.slice(0, t + 1).map((p, k) => `${k ? 'L' : 'M'}${x(k).toFixed(1)},${(y(p.avg) + lane * LANE * ease(k / 70)).toFixed(1)}`).join('')} />)}
    {[0, 100, 200].map(u => <text key={u} className="tick" x={x(u)} y={h + 20} textAnchor="middle">{u}</text>)}
    <text className="tick" x={x(UPDATES / 2)} y={h + 42} textAnchor="middle">Updates</text>
    {RANKED.map((e, k) => { const n = sims.filter(s => s.steps[t].fav === k).length
      return <g key={e.id} transform={`translate(${dir * (w + 12)},${y(e.rating)})`}>
        <text className={n ? 'mark-label' : 'tick'} y={n ? -1 : 4} textAnchor={anchor}>{e.name}{n > 0 && ` ${n}`}</text>
        {Array.from({ length: n }, (_, i) => <circle key={i} cx={dir * (3 + (i % PER_ROW) * 8)} cy={9 + Math.floor(i / PER_ROW) * 8} r={3} fill={tone(e.id)} />)}</g> })}
  </>
}
const Ratings = ({ h, x }: { h: number; x: number }) => <>{RANKED.map(e => <text key={e.id} className="tick" x={x} y={h * (9.5 - e.rating) / 8 + 4} textAnchor="middle">{e.rating}</text>)}</>

export function ManyRuns() {
  const [t, setT] = useState(UPDATES), [playing, setPlaying] = useState(false), [plus, setPlus] = useState(true), [box, W] = useWidth()
  const raw = useMemo(() => simulate(false, plus), [plus]), base = useMemo(() => simulate(true, plus), [plus])
  const clock = useRef(0)
  const ref = useFrameLoop(dt => { clock.current += dt * 28; const n = Math.floor(clock.current); if (n) { clock.current -= n; setT(Math.min(UPDATES, t + n)); if (t + n >= UPDATES) setPlaying(false) } }, playing)
  const wide = W >= 620, GAP = 22, h = wide ? 420 : 344, w = wide ? W / 2 - GAP - EDGE : W - EDGE - 30, start = h * (9.5 - dot(P0, R)) / 8, full = TOP + h + 50
  const told = (s: typeof raw) => RANKED.map((e, k) => [e.name, s.filter(r => r.steps[t].fav === k).length] as const).filter(([, n]) => n).map(([a, n]) => `${a} ${n}`).join(', ')
  const Start = ({ x }: { x: number }) => <circle cx={x} cy={start} r={6} fill="var(--ink)" stroke="var(--surface)" strokeWidth={2} />
  return <Figure title="Sixty training runs leave the same start" illustrative="Simulated in your browser"
    caption="Press play. With the raw rating as the weight, each run locks onto whatever it drew first. With a baseline, all thirty climb. Then remove the 100: the raw runs recover but stay more scattered, and the baseline runs do not change at all."
    controls={<>
      <Player playing={playing} onPlaying={p => { if (p && t >= UPDATES) setT(0); setPlaying(p) }} onReset={() => { setPlaying(false); setT(0) }} />
      <Toggle label="Add 100 to every rating" checked={plus} onChange={setPlus} />
      <span className="pg-count">{t} of {UPDATES} updates</span></>}>
    <div ref={ref}><div ref={box}>
      <svg className="pg-fan" width={W} height={wide ? full : 2 * full + 12} role="img" aria-label={`Average rating of thirty runs per condition after ${t} updates. Runs favouring each answer. Weight is the rating: ${told(raw)}. Weight is the rating minus a baseline: ${told(base)}.`}>
        {wide ? <g transform={`translate(${W / 2},${TOP})`}>
          <text className="tick" y={-20} textAnchor="middle">Average rating</text>
          {[-1, 1].map(d => <text key={d} className="tick" x={d * (w + GAP + 12)} y={-20} textAnchor={d > 0 ? 'start' : 'end'}>Runs favouring</text>)}
          <g transform={`translate(${-GAP},0)`}><Half sims={raw} dir={-1} titleX={-w - EDGE} title="Weight is the rating" {...{ t, w, h }} /></g>
          <g transform={`translate(${GAP},0)`}><Half sims={base} dir={1} titleX={w + EDGE} title="Weight is the rating minus a baseline" {...{ t, w, h }} /></g>
          <Ratings h={h} x={0} /><line x1={-GAP} x2={GAP} y1={start} y2={start} stroke="var(--ink)" strokeWidth={2} /><Start x={0} />
        </g> : [raw, base].map((sims, i) => <g key={i} transform={`translate(22,${TOP + i * (full + 12)})`}>
          <text className="tick" x={-22} y={-20}>Average rating</text><text className="tick" x={w + 12} y={-20}>Runs favouring</text>
          <Half dir={1} titleX={-22} title={i ? 'Weight is the rating minus a baseline' : 'Weight is the rating'} {...{ sims, t, w, h }} /><Ratings h={h} x={-16} /><Start x={0} />
        </g>)}
      </svg>
    </div></div>
  </Figure>
}
