import * as d3 from 'd3'
import { Figure, Plot, Stepper } from '@/ui'
import { OLMO_SPIKE } from './records'
import './training.css'

type U = typeof OLMO_SPIKE[number]
const A = 47174, B = 47200, P = OLMO_SPIKE.filter(p => p[0] >= A && p[0] <= B), n = (v: number) => v.toLocaleString('en-US'), ratio = (p: U) => p[2] / p[4], TOP = 2.35
/** `key` is the update whose norm and limit are read out; `on` is the range highlighted. */
const STEPS = [
  { title: 'An ordinary stretch', on: [47174, 47181], key: 47178, text: 'The loss wobbles around 1.9 and the gradient norm stays near 0.04, less than half of the skipping limit.' },
  { title: 'The warning', on: [47182, 47184], key: 47182, text: 'After update 47,181 the norm is four times its usual size, on batch after batch. The loss still looks normal. Three updates are skipped, so the weights stand still.' },
  { title: 'One gets through', on: [47185, 47185], key: 47185, text: 'The three odd norms have raised the limit, and this update falls below it. It is applied. On the following batch the loss is 2.13.' },
  { title: 'Frozen in a bad place', on: [47186, 47189], key: 47186, text: 'The norm is now about fifty times its usual size and four more updates are skipped. Each batch is new, but the weights are the same, and so is the loss.' },
  { title: 'Released', on: [47190, 47191], key: 47190, text: 'The limit has climbed past the norm, so an update is allowed, clipped to 1.0. The next loss is 1.95.' },
]
const X: [number, number] = [A - .7, B + .7]

export function FrozenSpike() {
  return <Figure title="Twenty-seven updates around a spike" source={{ label: 'Olmo 3 32B public training log, Allen Institute for AI', url: 'https://wandb.ai/ai2-llm/Olmo-3-1125-32B' }}
    caption="Each circle is one update. Step through and compare the loss inside each grey band, where the weights did not change. The limit is recomputed from the logged norms and agrees with every skip shown.">
    <Stepper steps={STEPS}>{i => {
      const { on: [a, b], key } = STEPS[i], p0 = P.find(p => p[0] === key)!, hot = (p: U) => p[0] >= a && p[0] <= b, past = P.filter(p => p[0] <= b)
      const bands = (x: (v: number) => number, h: number) => [[47182, 47185], [47186, 47190]].filter(([f]) => f <= b).map(([f, t]) => { const to = Math.min(t, b); return <rect key={f} x={x(f - .42)} width={x(to + .42) - x(f - .42)} height={h} rx={6} fill="var(--neutral)" opacity={.42} /> })
      const mark = (p: U, cx: number, cy: number, w: number) => p[0] > b ? <circle key={p[0]} cx={cx} cy={cy} r={2.5} fill="var(--line-2)" />
        : <circle key={p[0]} cx={cx} cy={cy} r={hot(p) ? (w < 480 ? 5.5 : 7) : (w < 480 ? 3.5 : 4.5)} fill={p[3] ? 'var(--surface)' : 'var(--s1)'} stroke={p[3] ? 'var(--s1)' : 'var(--surface)'} strokeWidth={p[3] ? 2.5 : 1.5} />
      const line = (x: (v: number) => number, y: (v: number) => number, f: (p: U) => number) => <path d={d3.line<U>(p => x(p[0]), p => y(f(p)))(past)!} fill="none" stroke="var(--s1)" strokeWidth={2} opacity={.45} />
      return <>
        <div className="tr-read"><div>Update<b>{n(key)}</b></div><div>Gradient norm<b>{p0[2].toFixed(p0[2] < 1 ? 3 : 2)}</b></div><div>Skipping limit<b>{p0[4].toFixed(p0[4] < 1 ? 3 : 2)}</b></div><div>Outcome<b>{p0[3] ? 'Skipped' : 'Applied'}</b></div></div>
        <ul className="legend"><li><svg className="tr-key" viewBox="0 0 12 12"><circle cx={6} cy={6} r={5} fill="var(--s1)" /></svg>Update applied</li><li><svg className="tr-key" viewBox="0 0 12 12"><circle cx={6} cy={6} r={4.6} fill="var(--surface)" stroke="var(--s1)" strokeWidth={2.4} /></svg>Update skipped</li></ul>
        <Plot label="Training loss for updates 47,174 to 47,200, jumping from 1.9 to 2.14 for five updates" x={X} y={[1.8, 2.2]} xTicks={[]} yTicks={[1.8, 2, 2.2]} yLabel="Loss" height={205} margin={{ bottom: 10 }}>
          {({ x, y, h, w }) => <>{bands(x, h)}{line(x, y, p => p[1])}{P.map(p => mark(p, x(p[0]), y(p[1]), w))}{i >= 3 && (w > 480 ? ['Same weights, five batches'] : ['Same weights,', 'five batches']).map((s, k) => <text key={s} className="mark-label" x={x(47191)} y={y(2.14) + 4 + 17 * k}>{s}</text>)}</>}
        </Plot>
        <Plot label="Gradient norm divided by the skipping limit. Updates above 1 are skipped" x={X} y={[0, TOP]} yTicks={[0, .5, 1, 1.5, 2]} yFormat={v => `${v}×`} xTicks={[47175, 47185, 47195]} xFormat={n} yLabel="Gradient norm ÷ skipping limit" xLabel="Update" height={285}>
          {({ x, y, h, w }) => <>{bands(x, h)}<line x2={w} y1={y(1)} y2={y(1)} stroke="var(--ink)" strokeWidth={2.5} />
            <text className="mark-label" x={w - 4} y={y(1) - 10} textAnchor="end">{w < 480 ? 'Skipped' : 'Above 1: skipped'}</text><text className="mark-label" x={w - 4} y={y(1) + 20} textAnchor="end">{w < 480 ? 'Applied' : 'Below 1: applied'}</text>
            {line(x, v => y(Math.min(TOP - .25, v)), ratio)}
            {P.map(p => mark(p, x(p[0]), y(Math.min(TOP - .25, ratio(p))), w))}
            {past.filter(p => ratio(p) > TOP).map(p => <text key={p[0]} className="mark-label" x={x(p[0])} y={y(TOP) + 12} textAnchor="middle">↑ {ratio(p).toFixed(1)}×</text>)}</>}
        </Plot></> }}</Stepper>
  </Figure>
}
