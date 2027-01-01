import { useMemo, useState } from 'react'
import { Figure, Plot, Segmented, Slider } from '@/ui'
import { quantile, run, timeOf, type Config } from '../../../shared/queue/engine'
import './verifying.css'

const FROM = 15, TO = 35, END = 90, EVERY = 10, FALL = 50
const RUNS = { wait: { name: '12 users who wait', short: 'waiting users', color: 'var(--s3)', load: { users: 12 } }, fixed: { name: '240 a second, whatever happens', short: 'fixed rate', color: 'var(--s7)', load: { rate: 240 } } } as const
type Id = keyof typeof RUNS
const time = (s: number) => s >= .9995 ? `${s.toFixed(1)} s` : `${Math.round(s * 1000)} ms`

function test(load: Partial<Config>, slow: number) {
  const sim = run({ workers: 16, size: { exp: .05 }, speed: [[0, 1], [FROM, 1 / slow], [TO, 1]], keep: Infinity, every: .25, seed: 1, ...load }, END)
  // Requests still under way at the end have waited at least this long.
  const jobs = [...sim.finished.map(j => ({ at: j.arrive, took: timeOf(j) })), ...sim.queue().map(j => ({ at: j.arrive, took: END - j.arrive }))], took = jobs.map(j => j.took), sent = Array.from({ length: END }, () => 0)
  for (const j of jobs) sent[Math.min(END - 1, Math.floor(j.at))]++
  return { dots: jobs.filter((_, i) => i % EVERY === 0), sent, n: jobs.length, median: quantile(took, .5), p99: quantile(took, .99), over: took.filter(t => t > 1).length / took.length, line: Math.max(...sim.samples.map(s => s.waiting)), falling: Math.max(0, ...jobs.filter(j => j.at >= FALL && j.at < FALL + 3).map(j => j.took)) }
}

/** Names a curve where it is drawn. */
const Name = ({ id, x, y }: { id: Id; x: number; y: number }) => <g><circle cx={x + 4} cy={y - 4.5} r={4.5} fill={RUNS[id].color} /><text x={x + 13} y={y} className="vl-name">{RUNS[id].short}</text></g>

export function TwoLoadTests() {
  const [slow, setSlow] = useState(4), [show, setShow] = useState<Id | 'both'>('both')
  const r = useMemo(() => ({ wait: test(RUNS.wait.load, slow), fixed: test(RUNS.fixed.load, slow) }), [slow])
  const ids = (['fixed', 'wait'] as Id[]).filter(i => show === 'both' || show === i), top = 18
  const band = (x: (v: number) => number, h: number) => <rect x={x(FROM)} width={x(TO) - x(FROM)} height={h} fill="var(--ink-3)" opacity={.13} />
  const rows: [string, (t: ReturnType<typeof test>) => string][] = [['Requests sent', t => t.n.toLocaleString('en-US')], ['Half took less than', t => time(t.median)], ['99% took less than', t => time(t.p99)], ['Took over a second', t => { const p = 100 * t.over; return p > 0 && p < 1 ? 'under 1%' : `${Math.round(p)}%` }], ['Longest queue', t => t.line.toLocaleString('en-US')]]
  return <Figure title="Two load tests of the same server" illustrative="Simulated in your browser"
    caption="In the lower chart, look at second 15: the waiting users send less from the moment the trouble starts. Then change how slow the server becomes. The upper hill grows, and the waiting test hardly notices."
    controls={<><Segmented label="Show" value={show} onChange={setShow} options={[{ value: 'both', label: 'Both tests' }, { value: 'wait', label: 'Waiting' }, { value: 'fixed', label: 'Fixed rate' }]} /><Slider label="For 20 seconds, requests take" value={slow} min={1} max={6} format={v => v === 1 ? 'no longer' : `${v} times as long`} onChange={setSlow} /></>}>
    <div className="vl">
      <Plot label="Time each request took, by the second in which it was sent" x={[0, END]} y={[0, top]} yLabel="Seconds to the reply (one dot per ten requests)" yTicks={[0, 5, 10, 15]} xTicks={[0, 15, 35, 60, 90]} height={330} margin={{ left: 42 }}>
        {({ x, y, h }) => <>{band(x, h)}<text className="tick" x={x(FROM) + 5} y={14}>{slow > 1 ? 'server slow' : ''}</text>
          {ids.map(id => <path key={id} d={r[id].dots.map(d => `M${x(d.at).toFixed(1)} ${y(d.took).toFixed(1)}h0`).join('')} stroke={RUNS[id].color} strokeWidth={3.6} strokeLinecap="round" opacity={.75} fill="none" />)}
          {ids.map(id => <Name key={id} id={id} x={x(id === 'fixed' ? FALL + 3 : 23)} y={id === 'fixed' ? y(Math.max(2.8, r.fixed.falling)) - 4 : y(1.7)} />)}</>}
      </Plot>
      <Plot label="Requests sent in each second" x={[0, END]} y={[0, 320]} yLabel="Requests sent each second" yTicks={[0, 120, 240]} xTicks={[0, 15, 35, 60, 90]} xLabel="Seconds since the test began" height={190} margin={{ left: 42 }}>
        {({ x, y, h }) => <>{band(x, h)}{ids.map(id => <path key={id} d={r[id].sent.map((n, i) => `${i ? 'L' : 'M'}${x(i + .5).toFixed(1)} ${y(n).toFixed(1)}`).join('')} stroke={RUNS[id].color} strokeWidth={2.2} strokeLinejoin="round" fill="none" />)}
          {ids.map(id => <Name key={id} id={id} x={x(id === 'fixed' ? 2 : TO + 3)} y={y(id === 'fixed' ? 298 : 110)} />)}</>}
      </Plot>
      <table className="vl-table"><thead><tr><th /><th><i style={{ background: RUNS.wait.color }} />{RUNS.wait.name}</th><th><i style={{ background: RUNS.fixed.color }} />{RUNS.fixed.name}</th></tr></thead>
        <tbody>{rows.map(([label, f]) => <tr key={label}><th>{label}</th><td>{f(r.wait)}</td><td>{f(r.fixed)}</td></tr>)}</tbody></table>
    </div>
  </Figure>
}
