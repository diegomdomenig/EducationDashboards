import { useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import { FastForward } from 'lucide-react'
import { Button, Figure, Legend, Player, prefersReducedMotion, Slider } from '@/ui'
import { many, Sim, type Sample } from '../../../shared/queue/engine'
import { LoadCurve, QueueScene, Readouts, speedText, TimeStrip, usePlayback } from '../../../shared/queue/views'
import './queueing.css'

const S = .05, SLOW = .1, SPAN = 300, SWEEP = SPAN / 3, EVERY = .1, MARCH = 14, JUNE = 19
const ms = (s: number) => s >= .9995 ? `${+s.toPrecision(2)} s` : `${Math.round(s * 1000)} ms`
/** The same random draws at any rate: a higher rate moves the same requests closer together. */
const make = (rate: number) => new Sim({ workers: 1, rate, size: { exp: S }, prefill: 'steady', seed: 1284, start: -SPAN, every: EVERY, keep: 5 }).runTo(0)
const recent = (sim: Sim) => sim.samples.slice(-Math.round(SPAN / EVERY) - 1)
/** the longest line in each half second, on fixed half seconds so that the trace scrolls smoothly */
const trace = (s: Sample[]) => d3.rollups(s, v => d3.max(v, p => p.waiting)!, p => Math.floor(p.t * 2 + 1e-6) / 2)
/** the longest stretch in which somebody was always waiting */
function longest(s: Sample[]) {
  let best = { from: 0, to: 0 }, from = -1
  s.forEach((p, i) => { if (!p.waiting) from = -1; else { if (from < 0) from = i; if (i - from > best.to - best.from) best = { from, to: i } } })
  return { from: s[best.from].t, to: s[best.to].t, open: best.to === s.length - 1 && best.to > best.from }
}

export function LiveQueue() {
  const [rate, setRate] = useState(JUNE), [goal, setGoal] = useState<number | null>(null), wanted = useRef(false)
  const play = usePlayback(() => [make(rate), make(MARCH)], [rate], { speed: goal === null ? SLOW : SWEEP, until: goal ?? Infinity }), [sim] = play.sim
  useEffect(() => { setGoal(null); if (wanted.current) play.setPlaying(true) }, [sim])
  useEffect(() => { if (!play.playing) setGoal(null) }, [play.playing])
  const skip = () => { wanted.current = false; if (prefersReducedMotion()) { play.sim.forEach(s => s.step(SPAN)); play.touch() } else { setGoal(sim.t + SPAN); play.setPlaying(true) } }
  const { now, march, stretch, average } = useMemo(() => {
    const [a, b] = play.sim.map(recent), first = a[0], last = a.at(-1)!
    return { now: trace(a), march: trace(b), stretch: longest(a), average: (last.time - first.time) / (last.done - first.done) }
  }, [play.sim, play.frame, Math.floor(sim.t / EVERY)])
  const T = sim.t, long = many(1, rate, S), top = [60, 120, 240, 480, 960, 1920, 3840].find(v => v > 1.15 * Math.max(d3.max(now, p => p[1])!, d3.max(march, p => p[1])!))!, took = Math.round(stretch.to - stretch.from), other = rate !== MARCH
  return <Figure title="One worker in June, and the same worker in March" illustrative="Simulated in your browser"
    controls={<><Slider label="Requests arriving per second" value={rate} min={2} max={19.8} step={.2} format={v => `${+v.toFixed(1)} of 20`} onChange={setRate} />
      <Player playing={play.playing && goal === null} onPlaying={p => { wanted.current = p; setGoal(null); play.setPlaying(p) }} onReset={() => { wanted.current = false; setGoal(null); setRate(JUNE); play.reset() }} /><Button onClick={skip} disabled={goal !== null}><FastForward size={15} />Next 5 minutes</Button></>}
    caption="Lower the rate from 19 and watch the hills shrink: the same requests, further apart. At 19, step through several five-minute periods. They differ widely, because one bad bunch takes a minute or more to clear.">
    <div ref={play.ref}>
      <QueueScene sim={sim} play={play} height={132} tile={96} dot={14} queueLabel="requests waiting now" workersLabel="the worker" workersShare={.22} />
      <div className="qg-under">{goal === null ? speedText(SLOW) : 'Fast forward'}. The square fills as a request is worked on.</div>
      <div className="qg-history">
        <div><Legend items={[{ label: `${+rate.toFixed(1)} a second`, color: 'var(--s1)', shape: 'line' }, ...other ? [{ label: '14 a second, as in March', color: 'var(--ink-3)', shape: 'line' as const }] : []]} />
          <TimeStrip x={[T - SPAN, T]} y={[0, top]} height={300} yLabel="Requests waiting, last five minutes" xLabel="Minutes ago" label={`Requests waiting over five minutes. At ${rate} a second the longest line is ${d3.max(now, p => p[1])}, at 14 a second ${d3.max(march, p => p[1])}.`}
            xTicks={[5, 4, 3, 2, 1, 0].map(m => T - m * 60)} xFormat={v => { const m = Math.round((T - v) / 60); return m ? String(m) : 'now' }} yTicks={[0, top / 3, top * 2 / 3, top]}
            tracks={[{ name: 'now', data: now, area: true, color: 'var(--s1)' }, ...other ? [{ name: 'march', data: march, area: true, color: 'var(--ink-3)', width: 1.75 }] : []]}>
            {a => { if (took < 4) return null
              const x0 = a.x(stretch.from), x1 = a.x(stretch.to), words = `never empty for ${took} s${stretch.open ? ' so far' : ''}`, mid = Math.max(85, Math.min(a.w - 85, (x0 + x1) / 2))
              return <g><path d={`M${x0} 13 v-7 H${x1} v7`} fill="none" stroke="var(--ink-2)" strokeWidth={1.5} /><text className="mark-label" x={mid} y={24} textAnchor="middle">{words}</text></g> }}
          </TimeStrip></div>
        <LoadCurve size={S} workers={1} load={rate * S} top={1600} height={326} />
      </div>
      <div className="qg-live"><Readouts items={[{ label: 'of the time idle', value: `${Math.round(100 - rate * S * 100)}%` }, { label: 'average time, long run', value: ms(long.time) }, { label: 'average, these five minutes', value: ms(average) }, { label: 'slowest 1% take over', value: ms(long.quantile(.99)) }]} /></div>
    </div>
  </Figure>
}
