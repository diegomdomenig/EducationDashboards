import { useState } from 'react'
import { Figure, Legend, Slider, useWidth } from '@/ui'
import { duration, SERVERS } from './release'
import './releases.css'

const LEAK = 6, SPAN = 15, STAGES = [1, 8, 28, 84], WAITS = [1 / 6, .5, 1, 1.5, 2.5, 4, 8, 12]
const wait = (h: number) => h < 1 ? `${Math.round(h * 60)} minutes` : `${h} hour${h === 1 ? '' : 's'}`

export function SixHoursBehind() {
  const [k, setK] = useState(0), [box, W] = useWidth(), small = W < 560, every = WAITS[k]
  const M = { l: 42, r: 12, t: 66, b: 50 }, H = small ? 360 : 402, w = W - M.l - M.r, h = H - M.t - M.b
  const x = (t: number) => w * Math.min(t, SPAN) / SPAN, y = (n: number) => h * (1 - n / SERVERS)
  const starts = STAGES.map((_, i) => i * every), got = STAGES.filter((_, i) => starts[i] < LEAK), carry = got[got.length - 1]
  /** a staircase from `from`, closed down to the axis at `to` */
  const stairs = (list: number[], shift: number, to: number) => { let d = `M${x(starts[0] + shift)} ${h}`; list.forEach((n, i) => { d += `V${y(n)}H${x(i + 1 < list.length ? starts[i + 1] + shift : to)}` }); return `${d}V${h}Z` }
  const last = starts[got.length - 1], cuts = [LEAK, ...starts.slice(got.length)]
  /** the middle of the bracket, or the nearest place where its label stays clear of the vertical lines */
  const free = (t: number) => Math.min(1.5, ...cuts.map(c => Math.abs(t - c))), spot = Array.from({ length: 45 }, (_, i) => last + .8 + i * .1).reduce((a, b) => free(b) - free(a) > .001 || (Math.abs(free(b) - free(a)) <= .001 && Math.abs(b - last - 3) < Math.abs(a - last - 3)) ? b : a)
  const plan = STAGES.slice(got.length), next = got.length > 1 ? every : null
  return <Figure title="The failures follow the release, six hours behind" illustrative
    controls={<div className="sr-wide"><Slider label="Watching time at each stage" value={k} min={0} max={WAITS.length - 1} onChange={setK} format={i => wait(WAITS[i])} /></div>}
    caption="The stages are 1, 8, 28 and 84 servers. Red repeats the blue staircase six hours later. Lengthen the watching time and see how many servers have the fault when the first one stops.">
    <div className="sr-count" aria-live="polite"><div><b className={carry > 28 ? 'bad' : ''}>{carry} of {SERVERS}</b><span>{carry === 1 ? 'server has' : 'servers have'} the fault when the first one stops</span></div><div><b>{next === null ? 'none' : duration(next * 60)}</b><span>{next === null ? 'left to stop later' : 'until the next group stops'}</span></div></div>
    <div className={plan.length ? '' : 'sr-noplan'}><Legend items={[{ label: 'have the new version', color: 'var(--s1)' }, { label: 'have stopped, if nobody acts', color: 'var(--bad)' }, { label: 'the plan, now cancelled', color: 'var(--ink-3)', shape: 'dash' }]} /></div>
    <div ref={box}><svg className="sr-svg" width={W} height={H} role="img" aria-label={`With ${wait(every)} at each stage, ${carry} of ${SERVERS} servers have the new version after six hours, when the first one stops.`}><g transform={`translate(${M.l},${M.t})`}>
      {[0, 28, 56, 84].map(n => <g key={n}><line x2={w} y1={y(n)} y2={y(n)} className="sr-grid" /><text className="tick" x={-10} y={y(n) + 4} textAnchor="end">{n}</text></g>)}
      <text className="axis-label" x={-M.l + 2} y={-46}>Servers</text>
      <path d={stairs(got, 0, LEAK)} className="sr-new" />
      <path d={`M${x(LEAK)} ${h}V${y(carry)}H${w}V${h}Z`} className="sr-still" /><path d={`M${x(LEAK)} ${y(carry)}H${w}`} className="sr-level" />
      <path d={stairs(got, LEAK, SPAN)} className="sr-dead" />
      {plan.length > 0 && (() => { let d = `M${x(LEAK)} ${y(carry)}`; plan.forEach((n, i) => { const s = starts[got.length + i]; if (s < SPAN) d += `H${x(s)}V${y(n)}` }); return <path d={`${d}H${w}`} className="sr-plan" /> })()}
      <line x1={x(LEAK)} x2={x(LEAK)} y1={-38} y2={h} className="sr-first" />
      <path d={`M${x(last)} ${y(carry) - 5}v-10H${x(last + LEAK)}v10`} className="sr-bracket" /><text className="mark-label sr-halo" x={x(spot)} y={y(carry) - 21} textAnchor="middle">6 hours</text>
      <text className="mark-label" x={x(LEAK) - 9} y={-46} textAnchor="middle">the first server stops</text>
      {[0, 3, 6, 9, 12, 15].map(t => <text key={t} className="tick" x={x(t)} y={h + 20} textAnchor={t === 15 ? 'end' : 'middle'}>{t}</text>)}
      <text className="axis-label" x={w / 2} y={h + 43} textAnchor="middle">Hours since the release began</text>
    </g></svg></div>
  </Figure>
}
