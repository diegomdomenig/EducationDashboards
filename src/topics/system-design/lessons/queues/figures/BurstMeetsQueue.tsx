import { useMemo, useState } from 'react'
import { compact, Figure, Player, Segmented, Slider } from '@/ui'
import { levels, run, waitingByAge, waitOf } from '../../../shared/queue/engine'
import { AgeKey, Mountain, Readouts, TimeStrip, useReplay } from '../../../shared/queue/views'
import './queues.css'

const HOUR = 3600, FROM = 300, TO = 700, USUAL = 12, JOB = .5, PER = 100, AGES = [120, 300, 600]
const hour = (workers: number, burst: number) => run({ workers, rate: [[0, USUAL], [FROM, USUAL + burst / (TO - FROM)], [TO, USUAL]], size: JOB, every: 10, keep: Infinity, seed: 2 }, HOUR)
const mins = (s: number) => s < 30 ? '0' : (s / 60).toFixed(1), minute = (s: number) => String(Math.round(s / 60)), ticks = [0, 600, 1200, 1800, 2400, 3000, 3600]

export function BurstMeetsQueue() {
  const [workers, setWorkers] = useState(10), [burst, setBurst] = useState(20000), [promise, setPromise] = useState(5), [seen, setSeen] = useState(false), replay = useReplay({ from: TO, until: HOUR, speed: 90 })
  const sim = useMemo(() => hour(workers, burst), [workers, burst]), other = useMemo(() => hour(20, burst), [burst]), usual = useMemo(() => hour(10, burst), [burst])
  const { times, counts } = useMemo(() => { const times = sim.samples.map(s => s.t); return { times, counts: waitingByAge(sim, times, AGES) } }, [sim])
  const most = (s: typeof sim) => Math.max(...s.samples.map(x => x.waiting)), top = Math.max(1000, most(sim), most(usual), most(other)) * 1.06
  const now = sim.samples[Math.min(sim.samples.length - 1, Math.round(replay.t / 10))], age = levels(sim.samples, s => s.oldest / 60), highest = Math.max(...age.map(a => a[1])), yTop = Math.max(6, highest * 1.12, promise * 1.5)
  const empty = burst ? sim.samples.find(s => s.t > TO && s.waiting < 10) : undefined, spare = workers / JOB > USUAL
  const late = useMemo(() => sim.finished.filter(j => waitOf(j) > promise * 60).length + sim.servers[0].slots.filter(j => j && j.start - j.arrive > promise * 60).length + sim.queue(0, Infinity).filter(j => HOUR - j.arrive > promise * 60).length, [sim, promise])
  const preset = workers === 5 && !burst ? 'grown' : workers === 10 && burst === 20000 ? 'sale' : ''
  const choose = (p: string) => { const g = p === 'grown'; replay.setPlaying(false); setSeen(g); setWorkers(g ? 5 : 10); setBurst(g ? 0 : 20000); replay.setT(g ? HOUR : TO) }
  const cursor = (t: number) => { setSeen(true); replay.setPlaying(false); replay.setT(t) }
  // The outline is the run to compare with: twice the workers at first, and the run being left once the slider moves.
  const against = !burst ? undefined : workers === 10 ? { sim: other, label: '20 workers' } : { sim: usual, label: '10 workers' }
  return <Figure title="A burst meets a queue" illustrative="Simulated in your browser"
    controls={<><Segmented label="Start from" options={[{ value: 'sale', label: 'On-sale' }, { value: 'grown', label: 'Average above capacity' }]} value={preset} onChange={choose} />
      <Slider label="Workers" value={workers} min={4} max={40} format={v => `${v}, finish ${v / JOB}/s`} onChange={v => { setSeen(true); setWorkers(v) }} /><Player playing={replay.playing} onPlaying={p => { setSeen(true); replay.setPlaying(p) }} onReset={() => { replay.reset(); choose('sale') }} /></>}
    caption="Drag the handle past the end of the burst and watch the age. Then add workers and compare the slope on the right. 12 ordinary jobs a second arrive throughout. All jobs are equally long and no worker fails.">
    <div ref={replay.ref}>
      <div className="qj-read"><Readouts items={[{ label: 'age of the oldest waiting job', value: mins(now.oldest), unit: 'min', big: true }, { label: 'jobs waiting', value: now.waiting.toLocaleString('en-US') }, { label: 'wait for a job that joins now', value: mins(now.waiting / workers * JOB), unit: 'min' }, { label: 'from the burst’s end to an empty queue', value: !burst ? 'no burst' : empty ? ((empty.t - TO) / 60).toFixed(0) : spare ? 'over 48' : 'never', unit: burst && (empty || spare) ? 'min' : undefined }]} /></div>
      <AgeKey labels={['under 2 min', '2 to 5', '5 to 10', 'over 10']} per={PER} outline={against && `backlog with ${against.label}`} />
      <Mountain x={[0, HOUR]} y={[0, top]} times={times} counts={counts} per={PER} outline={against && { data: levels(against.sim.samples, s => s.waiting), label: against.label }} cursor={replay.t} onCursor={cursor} label="Jobs waiting over one hour" xFormat={minute} xTicks={ticks} height={350} />
      <TimeStrip x={[0, HOUR]} y={[0, yTop]} height={190} label="Age of the oldest waiting job over the hour" yLabel="Age of the oldest waiting job (minutes)" xLabel="Minutes" xFormat={minute} yFormat={v => String(+v.toFixed(1))} xTicks={ticks} yTicks={4}
        bands={burst ? [{ from: FROM, to: TO }] : []} lines={[{ y: promise, label: 'promised' }]} tracks={[...seen ? [{ name: 'later', data: age, color: 'var(--line-2)', width: 2 }] : [], { name: 'age', data: age.filter(a => a[0] <= replay.t + 5), color: 'var(--seq-hi)', width: 2.5 }]} cursor={replay.t}>{a => burst ? <text className="tick" x={a.x(TO) + 7} y={12}>burst ends</text> : null}</TimeStrip>
      <div className="qj-promise"><Slider label="Jobs in the burst" value={burst} min={0} max={40000} step={1000} format={compact} onChange={v => { setSeen(true); setBurst(v) }} /><Slider label="Greatest age we promise" value={promise} min={1} max={15} format={v => `${v} min`} onChange={setPromise} /><p><b>{late.toLocaleString('en-US')}</b> of the hour’s {sim.totals.asked.toLocaleString('en-US')} jobs wait longer than that.</p></div>
    </div>
  </Figure>
}
