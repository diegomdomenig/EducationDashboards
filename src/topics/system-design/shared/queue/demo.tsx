// Examples of the shared queue simulator, on the dev server at /src/topics/system-design/shared/queue/demo.html
import { useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/instrument-sans'
import '@fontsource-variable/literata'
import 'katex/dist/katex.min.css'
import '../../../../styles.css'
import '../../../../ui/ui.css'
import { Figure, Legend, Player, Segmented, Slider, compact } from '@/ui'
import { many, mean, quantile, run, Sim, timeOf, waitOf, waitingByAge, type Config } from './engine'
import { AgeKey, LoadCurve, Mountain, queueScale, QueueScene, Readouts, SceneKey, ServerBars, speedText, Split, TimeStrip, usePlayback, useReplay } from './views'

const ms = (s: number) => !isFinite(s) ? 'none yet' : s >= .9995 ? `${s.toPrecision(2)} s` : `${Math.round(s * 1000)} ms`

/* queueing, figure 2 */
const S = .05, SPEED: Record<number, number> = { 1: .1, 4: .05, 16: .02, 96: .006 }
function Live() {
  const [load, setLoad] = useState(70), [workers, setWorkers] = useState(1), [seen, setSeen] = useState<number[]>([]), [points, setPoints] = useState<{ load: number; time: number }[]>([])
  const rate = load / 100 * workers / S, since = useRef({ done: 0, time: 0, t: 0 })
  const play = usePlayback(() => { since.current = { done: 0, time: 0, t: 0 }; return new Sim({ workers, rate, size: { exp: S }, prefill: 'steady', seed: 11 }) }, [workers], {
    speed: SPEED[workers],
    onStep: sim => { const a = since.current, n = sim.totals; if (sim.t - a.t >= 60) { setPoints(p => [...p, { load: load / 100, time: (n.time - a.time) / (n.done - a.done) }]); since.current = { done: n.done, time: n.time, t: sim.t } } },
  })
  const { sim } = play, long = many(workers, rate, S)
  return <Figure title="Fine at 70% busy, slow long before it is full" illustrative="Simulated in your browser"
    controls={<><Slider label="Share of capacity in use" value={load} min={10} max={99} format={v => `${v}%`} onChange={v => { setLoad(v); sim.set({ rate: v / 100 * workers / S }); since.current = { done: sim.totals.done, time: sim.totals.time, t: sim.t }; play.touch() }} />
      <Segmented label="Workers on one queue" options={[1, 4, 16, 96].map(value => ({ value, label: String(value) }))} value={workers} onChange={w => { setSeen(s => [...new Set([...s, workers])]); setWorkers(w) }} />
      <Player playing={play.playing} onPlaying={play.setPlaying} onReset={() => { setSeen([]); setPoints([]); play.reset() }} /></>}
    caption="Raise the load from 70% to 95% and watch both sides. Then switch to 16 workers at the same 95%. Averages are calculated from the standard model: random arrivals, exponential job sizes.">
    <div ref={play.ref}><Split>
      <div><QueueScene sim={sim} play={play} height={330} tile={120} dot={workers === 1 ? 14 : 11} /><span className="qs-speed">{speedText(SPEED[workers])}</span></div>
      <LoadCurve size={S} workers={workers} load={load / 100} others={seen} points={points} mark={75} height={350} />
    </Split>
      <div style={{ marginTop: 18 }}><Readouts items={[{ label: 'arrive each second', value: compact(rate) }, { label: 'can be done each second', value: compact(workers / S) }, { label: 'waiting or in work', value: sim.waiting + sim.running }, { label: 'average, last 60 s simulated', value: ms(mean(sim.recent(60).map(timeOf))) }, { label: 'long-run average', value: ms(long.time) }, { label: 'long-run 99th percentile', value: ms(long.quantile(.99)) }]} /></div></div>
  </Figure>
}

/* load-balancing, figure 2 */
const RULES = [['turns', 'Take turns'], ['fewest', 'Fewest in progress'], ['two', 'Better of two']] as const
function Lanes() {
  const [age, setAge] = useState(0), [speed, setSpeed] = useState(50)
  const play = usePlayback(() => RULES.map(([route]) => run({ workers: 16, rate: 1150, size: { exp: .05 }, route, countAge: age, servers: Array.from({ length: 6 }, (_, i) => i === 2 ? { speed: speed / 100 } : {}), seed: 4, keep: 10 }, 20)), [age, speed], { speed: .5, until: 90 })
  const scale = queueScale(play.sim)
  return <Figure title="One slow server, three ways to share the work" illustrative="Simulated in your browser"
    controls={<><Slider label="Speed of server 3" value={speed} min={20} max={100} step={5} format={v => `${v}%`} onChange={setSpeed} /><Slider label="Age of the counts" value={age} min={0} max={2} step={.25} format={v => v ? `${v} s` : 'fresh'} onChange={setAge} /><Player playing={play.playing} onPlaying={play.setPlaying} onReset={play.reset} /></>}
    caption="With fresh counts only taking turns fails. Make the counts one second old and play: fewest in progress sends everyone to the same server in turn, and better of two suffers far less.">
    <div ref={play.ref} style={{ display: 'grid', gap: 22 }}>
      <Legend items={[{ label: 'busy cores, 16 per server', color: 'var(--s1)' }, { label: 'requests waiting', color: 'var(--s2)' }]} />
      {play.sim.map((sim, i) => { const jobs = sim.recent(10); return <div key={i} style={{ display: 'grid', gap: 8 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 20px', alignItems: 'baseline' }}><b style={{ fontSize: 16, fontWeight: 650, marginRight: 'auto' }}>{RULES[i][1]}</b><span className="qs-speed">99th percentile <b style={{ color: 'var(--ink)' }}>{ms(quantile(jobs.map(timeOf), .99))}</b></span><span className="qs-speed">finished at server 3 <b style={{ color: 'var(--ink)' }}>{Math.round(100 * jobs.filter(j => j.server === 2).length / jobs.length)}%</b></span></div>
        <ServerBars sim={sim} play={play} scale={scale} rowHeight={22} marked={{ server: 2, note: speed < 100 ? `${speed}% speed` : '' }} /></div> })}
      <span className="qs-speed">{speedText(.5)}. {Math.round(play.sim[0].t)} s simulated.</span>
    </div>
  </Figure>
}

/* timeouts, figure 1 */
const PROVIDER = { normal: { wait: .1 }, slow: { wait: 10 }, refuses: { wait: .005, waitFails: true } }
function Provider() {
  const [how, setHow] = useState<keyof typeof PROVIDER>('slow'), seconds = useRef<[number, number][]>([])
  const play = usePlayback(() => { seconds.current = []; const s = new Sim({ workers: 16, start: -5, seed: 9, keep: Infinity, every: .5, classes: { listing: { rate: 205, size: { exp: .05 } }, purchase: { rate: .89, wait: .1 } } }).runTo(0); return s.set({ classes: { purchase: PROVIDER[how] } }) }, [how], { speed: 1, until: 60 })
  const { sim } = play, late = sim.samples.map(s => [s.t, 0] as [number, number]), sums = new Map<number, [number, number]>()
  for (const j of sim.finished) if (j.cls === 'listing') { const k = Math.floor(j.end * 2) / 2 + .5, v = sums.get(k) ?? [0, 0]; v[0] += timeOf(j); v[1]++; sums.set(k, v) }
  const data = late.map(([t]) => [t, sums.get(t) ? sums.get(t)![0] / sums.get(t)![1] : 0] as [number, number]).filter(([t]) => sums.has(t)), held = sim.running - sim.computing
  return <Figure title="Workers that wait are workers lost" illustrative="Simulated in your browser"
    controls={<><Segmented label="Payment provider from second 0" options={[{ value: 'normal', label: '100 ms' }, { value: 'slow', label: '10 s' }, { value: 'refuses', label: 'Refuses in 5 ms' }]} value={how} onChange={setHow} /><Player playing={play.playing} onPlaying={play.setPlaying} onReset={play.reset} /></>}
    caption="Play with a 10-second provider: tiles turn hatched one by one, and the listing page slows although it never calls the provider. Then try a provider that refuses at once.">
    <div ref={play.ref}>
      <SceneKey items={[{ label: 'listing page' }, { label: 'purchase', color: 'var(--s2)' }, { label: 'worker held by the provider', color: 'var(--s2)', shape: 'wait' }, { label: 'free worker', shape: 'idle' }]} />
      <QueueScene sim={sim} play={play} height={320} workersShare={.5} colors={{ listing: 's1', purchase: 's2' }} />
      <div style={{ margin: '16px 0 6px' }}><Readouts items={[{ label: 'workers computing', value: sim.computing, unit: 'of 16' }, { label: 'workers only waiting', value: held, unit: 'of 16' }, { label: 'seconds since the change', value: sim.t.toFixed(0) }]} /></div>
      <TimeStrip x={[-5, 60]} y={[0, 15]} height={210} label="Listing page: time to answer" yLabel="Listing page, average time to answer (s)" xLabel="Seconds since the provider changed" tracks={[{ name: 'listing', data, area: true }]} marks={sim.fullSince !== null && sim.t - sim.fullSince > 2 ? [{ x: sim.fullSince, label: 'no worker free from here' }] : []} />
    </div>
  </Figure>
}

/* queues, figure 3 */
const EDGES = [120, 300, 600], sale = (workers: number, burst: number) => run({ workers, rate: [[0, 12], [300, 12 + burst / 400], [700, 12]], size: .5, every: 10, keep: Infinity }, 3600)
function Burst() {
  const [workers, setWorkers] = useState(10), [burst, setBurst] = useState(20000), replay = useReplay({ from: 700, until: 3600, speed: 90 })
  const other = useMemo(() => sale(20, burst), [burst]), { sim, times, counts } = useMemo(() => { const sim = sale(workers, burst), times = sim.samples.map(s => s.t); return { sim, times, counts: waitingByAge(sim, times, EDGES) } }, [workers, burst])
  const now = sim.samples[Math.round(replay.t / 10)], min = (s: number) => (s / 60).toPrecision(2), top = Math.max(2000, ...sim.samples.map(s => s.waiting), ...other.samples.map(s => s.waiting)) * 1.06
  return <Figure title="The burst ends, and the oldest job keeps getting older" illustrative="Simulated in your browser"
    controls={<><Slider label="Workers" value={workers} min={4} max={40} onChange={setWorkers} /><Slider label="Jobs in the burst" value={burst} min={0} max={40000} step={1000} format={compact} onChange={setBurst} /><Player playing={replay.playing} onPlaying={replay.setPlaying} onReset={replay.reset} /></>}
    caption="Drag the handle past the end of the burst and watch the age. Then double the workers: the backlog halves, and the time to clear it falls almost sevenfold.">
    <div ref={replay.ref}>
      <Readouts items={[{ label: 'age of the oldest waiting job', value: min(now.oldest), unit: 'min', big: true }, { label: 'jobs waiting', value: now.waiting.toLocaleString('en-US'), big: true }, { label: 'wait ahead of a job joining now', value: min(now.waiting / workers / 2), unit: 'min', big: true }]} />
      <div style={{ height: 14 }} />
      <AgeKey labels={['under 2 min', '2 to 5', '5 to 10', 'over 10']} per={100} outline="the same burst with 20 workers" />
      <Mountain x={[0, 3600]} y={[0, top]} times={times} counts={counts} per={100} outline={{ data: other.samples.map(s => [s.t, s.waiting]), label: '20 workers' }} cursor={replay.t} onCursor={t => { replay.setPlaying(false); replay.setT(t) }} label="Backlog over one hour" xLabel="Minutes" xFormat={v => String(Math.round(v / 60))} xTicks={[0, 600, 1200, 1800, 2400, 3000, 3600]} />
    </div>
  </Figure>
}

/* overload figure 1 and design-llm-assistant figure 1 */
const CASES: Record<string, Config> = {
  overload: { workers: 10, size: { exp: .05 }, rate: 400, patience: 1, seed: 2 },
  limited: { workers: 10, size: { exp: .05 }, rate: 400, patience: 1, limit: { waiting: 100 }, seed: 2 },
  tokens: { pools: [{ workers: 3, for: ['short', 'long'] }, { workers: 1, for: ['short'] }], speed: 20000, limit: { jobs: 20 }, seed: 3, classes: { short: { rate: 1.76, size: 10000, priority: 1 }, long: { rate: .44, size: 200000 } } },
}
function Lines() {
  const [which, setWhich] = useState('overload'), llm = which === 'tokens', speed = llm ? 2 : .1
  const play = usePlayback(() => new Sim(CASES[which]).runTo(llm ? 60 : 10), [which], { speed }), { sim } = play, jobs = sim.recent(llm ? 60 : 10)
  return <Figure title={llm ? 'A few long documents fill the places' : 'A line of callers who have already left'} illustrative="Simulated in your browser"
    controls={<><Segmented label="Queue" options={[{ value: 'overload', label: 'No limit' }, { value: 'limited', label: 'Room for 100' }, { value: 'tokens', label: 'Long and short' }]} value={which} onChange={setWhich} /><Player playing={play.playing} onPlaying={play.setPlaying} onReset={play.reset} /></>}
    caption={llm ? 'One request in five is a long document. The place kept for short questions stays open to them while the others are taken.' : 'Pale jobs have no reader any more. Room for 100 keeps the line short enough that every answer still has one.'}>
    <div ref={play.ref}>
      <SceneKey items={llm ? [{ label: 'short question', color: 'var(--s1)' }, { label: 'long document', color: 'var(--s4)' }] : [{ label: 'caller is waiting' }, { label: 'caller has left', shape: 'faded' }, { label: 'refused', color: 'var(--bad)' }]} />
      <QueueScene sim={sim} play={play} height={300} colors={{ short: 's1', long: 's4' }} length={j => j.cls === 'long' ? 5 : 1} workersShare={.34} workersLabel={llm ? ['either kind', 'kept for short'] : undefined} />
      <div style={{ marginTop: 14 }}><Readouts items={[{ label: `answered in time, last ${llm ? 60 : 10} s`, value: jobs.filter(j => j.left === Infinity).length }, { label: 'answered too late', value: jobs.filter(j => j.left < Infinity).length }, { label: '99th percentile wait', value: ms(quantile(jobs.map(waitOf), .99)) }]} /></div>
      <p className="qs-speed" style={{ margin: '12px 0 0' }}>{speedText(speed)}</p>
    </div>
  </Figure>
}

createRoot(document.getElementById('root')!).render(<main style={{ maxWidth: 956, margin: '0 auto', padding: '24px 18px' }}><Live /><Lanes /><Provider /><Burst /><Lines /></main>)
