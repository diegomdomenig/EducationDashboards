import { useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Button, Figure, useWidth } from '@/ui'
import { one, run, spreadOf, waitOf, type Config, type Job } from '../../../shared/queue/engine'
import './queueing.css'

const S = .05, RATE = 14, ROWS: { name: string; note: string; config: Partial<Config>; time: number }[] = [
  { name: 'Even', note: 'one every 71 ms, 50 ms each', config: { spacing: 'even', size: S }, time: S },
  { name: 'Random arrivals', note: '50 ms each', config: { size: S }, time: one(RATE, S, spreadOf(S)) },
  { name: 'Random arrivals, uneven requests', note: '50 ms on average', config: { size: { exp: S } }, time: one(RATE, S, spreadOf({ exp: S })) },
  { name: 'The same, in groups of five', note: 'five arrive at once', config: { size: { exp: S }, group: 5 }, time: one(RATE, S, spreadOf({ exp: S }), 5) },
]
const TALL = [20, 40, 54, 84], BLOCK = 17

/** Gives each waiting request the lowest free lane, so that the lines pile up as the queue does. */
function lanes(jobs: Job[]) {
  const free: number[] = []
  return jobs.map(j => { if (waitOf(j) < .0005) return 0; let k = free.findIndex(t => t <= j.arrive); if (k < 0) k = free.length; free[k] = j.start; return k })
}
function Strip({ jobs, span, tall, label, on, setOn }: { jobs: Job[]; span: number; tall: number; label: string; on: number | null; setOn: (i: number | null) => void }) {
  const [box, W] = useWidth(), x = (t: number) => t / span * W, lane = useMemo(() => lanes(jobs), [jobs]), pitch = Math.min(6, (tall - 14) / Math.max(1, ...lane)), H = tall + BLOCK
  /** over the worker: the request being worked on; above it: the nearest waiting line */
  const find = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), t = (e.clientX - r.left) / W * span, py = e.clientY - r.top
    let best = -1, near = 14
    jobs.forEach((j, i) => { const work = py >= tall, a = work ? j.start : j.arrive, b = work ? j.end : j.start, dx = Math.max(0, a - t, t - b) / span * W, d = dx + (work ? 0 : Math.abs(py - (tall - 6 - lane[i] * pitch))); if (d < near) { near = d; best = i } })
    setOn(best < 0 ? null : best)
  }
  return <div ref={box} className="strip" onPointerLeave={() => setOn(null)}>
    <svg width={W} height={H} role="img" aria-label={label} onPointerMove={find} onPointerDown={find}>
      <clipPath id={`qg-${tall}`}><rect y={-6} width={W} height={H + 8} /></clipPath>
      <g clipPath={`url(#qg-${tall})`}>
        <rect y={tall} width={W} height={BLOCK} rx={3} fill="var(--sunken)" />
        {jobs.map((j, i) => { const y = tall - 6 - lane[i] * pitch, dim = on !== null && on !== i
          return <g key={j.id} className="job" opacity={dim ? .3 : j.arrive < 0 ? .4 : 1}>
            <rect x={x(j.start)} y={tall} width={Math.max(1, x(j.end) - x(j.start) - 1)} height={BLOCK} rx={2.5} fill={on === i ? 'var(--ink-2)' : 'var(--qg-work)'} />
            {waitOf(j) > .0005 && <line x1={x(j.arrive)} x2={x(j.start)} y1={y} y2={y} stroke="var(--s1)" strokeWidth={Math.min(2, pitch * .6)} />}
            <circle cx={x(j.arrive)} cy={y} r={Math.min(3, Math.max(2, pitch * .55))} fill="var(--s1)" />
          </g> })}
      </g>
    </svg>
  </div>
}

export function FourPatterns() {
  const [seed, setSeed] = useState(2401), [at, setAt] = useState<[row: number, job: number] | null>(null), [box, W] = useWidth(), span = W < 520 ? 1.5 : 3
  const jobs = useMemo(() => ROWS.map(r => run({ workers: 1, rate: RATE, start: r.config.spacing ? -.5 : -6, seed, keep: Infinity, ...r.config }, 12).finished.filter(j => j.end > 0 && j.arrive < span)), [seed, span])
  const hot = at && jobs[at[0]][at[1]], ms = (s: number) => `${Math.round(s * 1000)} ms`
  return <Figure title="Four kinds of traffic, each filling 70% of one worker’s time" illustrative="Simulated in your browser"
    controls={<><Button onClick={() => { setAt(null); setSeed(s => s + 1) }}><RefreshCw size={15} />New random draw</Button><div className="qg-key"><span><i className="work" />worker busy</span><span><i className="wait" />arrival, then waiting</span></div></>}
    caption="Look for blue lines close to empty stretches in the same strip. Draw again a few times: the waits move, and they never go away. The averages on the right are calculated for the long run.">
    <div className="qg-strips" ref={box}>
      <span className="head" aria-live="polite">{hot ? <b>This request waited {ms(waitOf(hot))}, then took {ms(hot.end - hot.start)}</b> : `${span === 3 ? 'Three seconds' : 'One and a half seconds'} of one worker. Point at a request to read it.`}</span><span className="head r">average time per request</span>
      {ROWS.map((r, i) => [<p className="name" key={`n${i}`}><b>{r.name}</b>{r.note}</p>, <Strip key={`s${i}`} jobs={jobs[i]} span={span} tall={TALL[i]} on={at?.[0] === i ? at[1] : null} setOn={j => setAt(j === null ? null : [i, j])} label={`${r.name}: ${jobs[i].filter(j => waitOf(j) > .0005).length} of ${jobs[i].length} requests wait`} />, <div className="ms qg-ms" key={`m${i}`}>{Math.round(r.time * 1000)}<small>ms</small></div>])}
    </div>
  </Figure>
}
