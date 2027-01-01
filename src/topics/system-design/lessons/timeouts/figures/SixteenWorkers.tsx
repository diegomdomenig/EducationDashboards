import { useEffect, useMemo, useRef, useState } from 'react'
import { FastForward } from 'lucide-react'
import { Button, Figure, Player, prefersReducedMotion, Segmented, useWidth } from '@/ui'
import { mean, quantile, run, Sim, timeOf, type Config } from '../../../shared/queue/engine'
import { QueueScene, Readouts, SceneKey, speedText, TimeStrip, usePlayback, type ClassColors } from '../../../shared/queue/views'
import './timeouts.css'

const PROVIDER = { normal: [.1, false], one: [1, false], slow: [10, false], refuses: [.005, true], never: [Infinity, false] } as const
type How = keyof typeof PROVIDER
type Setup = { how: How; limit: 'none' | 'one'; pool: 'shared' | 'own' }
const END = 60, SPEED = 2, SWEEP = 15, COLORS: ClassColors = { ordinary: 's1', purchase: 's2' }
const SHARED = '16 workers for everything', OWN = ['14 for all other pages', '2 for purchases']
/** One of the 56 servers. The provider changes at time 0. */
const config = ({ how, limit, pool }: Setup): Config => ({
  start: -5, seed: 22, every: .25, keep: Infinity,
  ...pool === 'own' ? { pools: [{ workers: 14, for: ['ordinary'] }, { workers: 2, for: ['purchase'] }] } : { workers: 16 },
  classes: { ordinary: { rate: 205, size: { exp: .05 } }, purchase: { rate: .89, wait: [[-5, .1], [0, PROVIDER[how][0]]], waitFails: [[-5, false], [0, PROVIDER[how][1]]], ...limit === 'one' && { waitLimit: 1 }, ...pool === 'own' && { limit: { waiting: 0 } } } },
})
/** Average time of the ordinary pages answered in each second. */
const byAnswer = (sim: Sim) => {
  const sums = new Map<number, [number, number]>()
  for (const j of sim.finished) if (j.cls === 'ordinary') { const k = Math.floor(j.end) + 1, v = sums.get(k) ?? [0, 0]; v[0] += timeOf(j); v[1]++; sums.set(k, v) }
  return [...sums].filter(([t]) => t <= sim.t + 1e-6).sort((a, b) => a[0] - b[0]).map(([t, [sum, n]]) => [t, sum / n] as [number, number])
}
const time = (s: number) => Number.isNaN(s) ? '–' : s < .995 ? `${Math.round(s * 1000)} ms` : `${s.toFixed(1)} s`

export function SixteenWorkers() {
  const [setup, setSetup] = useState<Setup>({ how: 'slow', limit: 'none', pool: 'shared' }), [sweep, setSweep] = useState(false), [box, W] = useWidth(), first = useRef(true), wanted = useRef(false)
  const key = `${setup.how} ${setup.limit} ${setup.pool}`
  // The figure opens on the finished minute. Every later run starts at the moment of the change.
  const play = usePlayback(() => new Sim(config(setup)).runTo(first.current ? END : 0), [key], { speed: sweep ? SWEEP : SPEED, until: END }), { sim } = play
  useEffect(() => { if (wanted.current) play.setPlaying(true) }, [sim])
  useEffect(() => { if (!play.playing && sim.t >= END) { setSweep(false); wanted.current = false } }, [play.playing])
  const change = (patch: Partial<Setup>) => { first.current = false; setSweep(false); wanted.current = true; setSetup({ ...setup, ...patch }) }
  const start = (p: boolean) => { first.current = false; setSweep(false); wanted.current = p; play.setPlaying(p) }
  const skip = () => { first.current = false; if (prefersReducedMotion()) { sim.runTo(END); play.setPlaying(false); play.touch() } else { setSweep(true); wanted.current = true; play.setPlaying(true) } }
  const plain = useMemo(() => byAnswer(run(config({ how: 'slow', limit: 'none', pool: 'shared' }), END)), [])
  const now = byAnswer(sim), same = key === 'slow none shared', held = sim.running - sim.computing
  const last = sim.samples.slice(-9), cpu = mean(last.map(s => s.computing)) / 16, slowest = quantile(sim.recent(2, 'ordinary').map(timeOf), .99)
  const at0 = sim.samples.find(s => s.t >= 0), buy = sim.of('purchase'), done = buy.done - (at0?.classes.purchase.done ?? 0), failed = buy.failed, refused = buy.refused - (at0?.classes.purchase.refused ?? 0)
  const lost = setup.how === 'refuses' ? { label: 'purchases refused by the provider', value: failed } : { label: 'cut off, shown “confirming”', value: failed }
  const gone = sim.fullSince !== null && sim.t - sim.fullSince > 2 && setup.pool === 'shared' ? sim.fullSince : null
  // With a provider that never answers, the site stops for good once all 16 workers are held.
  const lastPage = sim.finished.reduce((t, j) => j.cls === 'ordinary' ? Math.max(t, j.end) : t, -5), stopped = setup.how === 'never' && setup.limit === 'none' && held === 16 && sim.t - lastPage > 1 ? lastPage : null
  const top = setup.how === 'never' && setup.limit === 'none' && setup.pool === 'shared' ? 24 : 12
  // One tile size for both layouts, so that 14 + 2 workers look like the same 16.
  const tile = W < 520 ? Math.min(38, W / 9) : Math.min(56, (W * .56 - 22) / 7.84)
  return <Figure title="One slow provider and sixteen shared workers" illustrative="Simulated in your browser"
    controls={<><Segmented label="From second 0, the payment provider" value={setup.how} onChange={how => change({ how })} options={[{ value: 'normal', label: 'takes 100 ms' }, { value: 'one', label: '1 s' }, { value: 'slow', label: '10 s' }, { value: 'refuses', label: 'refuses in 5 ms' }, { value: 'never', label: 'never answers' }]} />
      <Segmented label="Limit on the wait" value={setup.limit} onChange={limit => change({ limit })} options={[{ value: 'none', label: 'None' }, { value: 'one', label: '1 second' }]} />
      <Segmented label="Workers for purchases" value={setup.pool} onChange={pool => change({ pool })} options={[{ value: 'shared', label: 'Shared' }, { value: 'own', label: '2 of 16' }]} />
      <Player playing={play.playing && !sweep} onPlaying={start} onReset={() => { first.current = false; wanted.current = false; setSweep(false); play.reset() }} /><Button onClick={skip} disabled={sim.t >= END || sweep}><FastForward size={15} />To the end</Button></>}
    caption="Press play to watch the minute from the start: purchases take workers one by one, and the line forms when none is free. Then compare “refuses in 5 ms”, the 1-second limit and the reserved workers.">
    <div ref={box}><div ref={play.ref}>
      <div className="to-top"><SceneKey items={[{ label: 'ordinary page' }, { label: 'purchase', color: 'var(--s2)' }, { label: 'worker held by the provider', color: 'var(--s2)', shape: 'wait' }, { label: 'free worker', shape: 'idle' }]} />
        <div className="to-clock"><b>{Math.max(0, Math.floor(sim.t + 1e-6))}</b> s after the change</div></div>
      <QueueScene sim={sim} play={play} height={340} tile={tile} workersShare={.56} colors={COLORS} workersLabel={setup.pool === 'own' ? OWN : SHARED} />
      <div className="to-read"><Readouts items={[{ label: 'workers held by the provider', value: held, unit: 'of 16', color: 'var(--s2)' }, { label: 'processor use', value: `${Math.round(cpu * 100)}%` }, { label: 'slowest 1% of ordinary pages', value: stopped === null ? time(slowest) : 'none answered' }, { label: 'purchases completed', value: done }, setup.pool === 'own' ? { label: 'told “payments are delayed”', value: refused } : lost, ...setup.pool === 'own' && (failed || setup.limit === 'one' || setup.how === 'refuses') ? [lost] : []]} /></div>
      <TimeStrip x={[-5, END]} y={[0, top]} height={250} label={`Average time of an ordinary page. Now ${time(now.at(-1)?.[1] ?? NaN)}.`} yLabel="Ordinary page, average time to answer (s)" xLabel="Seconds since the provider changed" xTicks={[0, 10, 20, 30, 40, 50, 60]} yTicks={[0, 1, 2, 3, 4].map(k => k * top / 4)}
        tracks={[...same ? [] : [{ name: 'plain', data: plain, color: 'var(--ink-3)', width: 1.5, dash: true }], { name: 'now', data: now, area: true, color: 'var(--s1)', width: 2.5 }]} bands={stopped === null ? [] : [{ from: stopped, to: END }]} marks={[...gone === null ? [] : [{ x: gone, label: 'last free worker gone' }]]}>
        {a => <>{stopped !== null && <g><line x1={a.x(stopped)} x2={a.x(stopped)} y2={a.h} stroke="var(--ink-2)" strokeWidth={1.5} />{(a.w < 500 ? ['no page', 'answered'] : ['no page answered from here']).map((l, i) => <text key={l} className="mark-label" x={a.x(stopped) + 9} y={30 + 17 * i}>{l}</text>)}</g>}{!same && <text className="mark-label" x={a.w} y={a.y(4.4)} textAnchor="end" style={{ fill: 'var(--ink-2)' }}>{a.w < 500 ? 'before' : 'before: 10 s, no limit, shared'}</text>}</>}
      </TimeStrip>
      <div className="to-note">{sweep ? 'Fast forward' : speedText(SPEED)}. One server stands for all 56. A purchase’s own processor work and a page’s usual short waits are left out.</div>
    </div></div>
  </Figure>
}
