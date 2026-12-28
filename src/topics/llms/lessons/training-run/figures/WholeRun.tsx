import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { compact, DataTable, Figure, Plot, Segmented, Slider } from '@/ui'
import { OLMO_LAUNCHES, OLMO_RUN } from './records'
import './training.css'

const BATCH = 8_388_608, LAST = 678_973, END = LAST * BATCH, EARLY = 20_000
/** Schedule from the report: 2,000 updates of warmup to 6e-4, then a cosine over 5.93T tokens towards 6e-5. It agrees with the logged rate to 0.1%. */
const rate = (u: number) => u < 2000 ? 6e-4 * u / 2000 : 6e-5 + 2.7e-4 * (1 + Math.cos(Math.PI * (u - 2000) * BATCH / (5.93e12 - 2000 * BATCH)))
const M = { left: 52, right: 18 }
/** Stretches of equal length, in tokens. The slope is the fall in mean loss between the 0.4T-token bins at each end. */
const near = (t: number) => d3.mean(OLMO_RUN.filter(d => Math.abs(d[0] * BATCH - t) <= .2e12), d => d[1])!
const SLOPES = [[1e12, 2.6e12], [3.5e12, 5.1e12]].map(([a, b]) => ({ a, b, from: near(a), to: near(b), per: (near(a) - near(b)) / (b - a) * 1e12 }))

export function WholeRun() {
  const [axis, setAxis] = useState<'lin' | 'log'>('lin'), [i, setI] = useState(() => d3.bisector((d: number[]) => d[0]).left(OLMO_RUN, EARLY))
  const log = axis === 'log', x: [number, number] = [log ? BATCH : 0, END], [u, loss] = OLMO_RUN[i]
  const pick = (p: { x: number } | null) => { if (p) setI(d3.bisector((d: number[]) => d[0]).center(OLMO_RUN, p.x / BATCH)) }
  const rates = useMemo(() => d3.range(0, 401).map(k => log ? LAST ** (k / 400) : Math.max(1, k / 400 * LAST)), [log])
  const starts = OLMO_LAUNCHES.filter(l => l[0] <= u).length, exp = Math.floor(Math.log10(rate(u)))
  return <Figure title="The whole of one training run" source={{ label: 'Olmo 3 32B public training log, Allen Institute for AI', url: 'https://wandb.ai/ai2-llm/Olmo-3-1125-32B' }}
    caption="Compare the two marked slopes. The loss falls faster in the second half, while the learning rate comes down. Then switch to the logarithmic axis to see the early fall. The pale band is the spread between single updates."
    controls={<><Slider label="Position in the run" min={0} max={OLMO_RUN.length - 1} value={i} onChange={setI} format={k => `update ${OLMO_RUN[k][0].toLocaleString('en-US')}`} /><Segmented label="Token axis" value={axis} onChange={setAxis} options={[{ value: 'lin', label: 'Linear' }, { value: 'log', label: 'Logarithmic' }]} /></>}>
    <div className="tr-read"><div>Text read<b>{compact(u * BATCH)} tokens</b></div><div>Loss (nats per token)<b>{loss.toFixed(2)}</b></div><div>Learning rate<b>{(rate(u) / 10 ** exp).toFixed(1)} × 10{String(exp).replace(/./g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c] ?? '⁻')}</b></div><div>Start number<b>{starts} of {OLMO_LAUNCHES.length}</b></div></div>
    <Plot label="Training loss of Olmo 3 32B over 5.7 trillion tokens, falling from 12.5 to about 1.6" x={x} xLog={log} y={log ? [1, 13] : [1.5, 2.25]} yTicks={log ? [2, 4, 6, 8, 10, 12] : [1.6, 1.8, 2, 2.2]} yLabel="Training loss" height={370} margin={{ ...M, bottom: 14 }} xTicks={[]} onHover={pick} clip>
      {({ x, y, h, w }) => { const pts = OLMO_RUN, small = w < 480, early = log ? ['First 3% of the run:', '96% of the fall'] : ['Starts at 12.5. First 3% of', 'the run: 96% of the fall']
        return <><rect width={x(EARLY * BATCH)} height={h} fill="var(--s1)" opacity={.09} />
          <path d={d3.area<typeof pts[0]>(d => x(d[0] * BATCH), d => y(d[2]), d => y(d[3]))(pts)!} fill="var(--s1)" opacity={.28} />
          <path d={d3.line<typeof pts[0]>(d => x(d[0] * BATCH), d => y(d[1]))(pts)!} fill="none" stroke="var(--s1)" strokeWidth={2.5} strokeLinejoin="round" />
          {log && !small ? <text className="mark-label" x={12} y={h - 14}>{early.join(' ')}</text> : <text className="mark-label" y={16}>{(small || log ? early : [early.join(' ')]).map((s, k) => <tspan key={s} x={log ? x(EARLY * BATCH) - 10 : x(EARLY * BATCH) + 10} dy={k ? 17 : 0} textAnchor={log ? 'end' : 'start'}>{s}</tspan>)}</text>}
          {!log && <text className="mark-label" x={x(396e9) + 10} y={y(2.1)}>Spikes that passed</text>}
          {!log && SLOPES.map(s => <g key={s.a}><line x1={x(s.a)} y1={y(s.from) - 26} x2={x(s.b)} y2={y(s.to) - 26} stroke="var(--ink)" strokeWidth={2} />
            <text className="mark-label" x={x(s.a)} y={y(s.from) - (small ? 51 : 35)}><tspan x={x(s.a)}>−{s.per.toFixed(3)}</tspan>{small ? <tspan x={x(s.a)} dy={16}>per trillion</tspan> : ' per trillion tokens'}</text></g>)}
          {OLMO_LAUNCHES.map((l, k) => <line key={k} x1={x(l[0] * BATCH)} x2={x(l[0] * BATCH)} y1={h - 9} y2={h} stroke="var(--ink)" strokeWidth={1.5} />)}
          {!log && <text className="tick" x={x(1.7e12)} y={h - 16}>Each tick: a restart</text>}
          <line x1={x(u * BATCH)} x2={x(u * BATCH)} y2={h} stroke="var(--ink-2)" /><circle cx={x(u * BATCH)} cy={y(loss)} r={6} fill="var(--s1)" stroke="var(--surface)" strokeWidth={2} /></> }}
    </Plot>
    <Plot label="Learning rate: a short warmup, then a cosine decline" x={x} xLog={log} y={[0, 6.6e-4]} yTicks={[0, 6e-4]} yFormat={v => v ? '6×10⁻⁴' : '0'} xTicks={log ? 6 : 5} xLabel="Training tokens" yLabel="Learning rate" height={158} margin={M} onHover={pick}>
      {({ x, y, h }) => <><path d={d3.area<number>(d => x(d * BATCH), h, d => y(rate(d)))(rates)!} fill="var(--s2)" opacity={.18} /><path d={d3.line<number>(d => x(d * BATCH), d => y(rate(d)))(rates)!} fill="none" stroke="var(--s2)" strokeWidth={2} />
        <line x1={x(u * BATCH)} x2={x(u * BATCH)} y2={h} stroke="var(--ink-2)" /><circle cx={x(u * BATCH)} cy={y(rate(u))} r={5} fill="var(--s2)" stroke="var(--surface)" strokeWidth={2} /></>}
    </Plot>
    <DataTable head={['Update', 'Tokens', 'Mean loss', 'Learning rate']} rows={OLMO_RUN.filter((_, k) => k % 12 === 0).map(d => [d[0].toLocaleString('en-US'), compact(d[0] * BATCH), d[1].toFixed(2), rate(d[0]).toExponential(1)])} />
  </Figure>
}
