import { useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import { Figure, Player, Plot, rng, Segmented, Slider, useFrameLoop, useWidth } from '@/ui'
import './training.css'

/** Noisy descent on ½(y² + 0.006 x²). x runs along the valley, y across it. */
const T = 1000, H = [1, .006], X0 = [2, 20], RUNS = 200, WARM = 20
type Rate = (t: number) => number
const hold = (start: number, peak: number): Rate => t => peak * Math.min(1, (t + 1) / WARM) * (t < start * T ? 1 : Math.max(0, 1 - (t - start * T) / (T * (1 - start))))
const cosine = (peak: number): Rate => t => peak * Math.min(1, (t + 1) / WARM) * (.5 + .5 * Math.cos(Math.PI * t / T))
/** Expected loss after each step, exact: the mean and the variance of each coordinate follow simple recursions. */
function expected(rate: Rate, noise: number) {
  const m = [...X0], v = [0, 0], out: number[] = []
  for (let t = 0; t <= T; t++) { out.push(H.reduce((a, h, i) => a + .5 * h * (m[i] ** 2 + v[i]), 0)); const e = rate(t); for (const i of [0, 1]) { m[i] *= 1 - e * H[i]; v[i] = v[i] * (1 - e * H[i]) ** 2 + e * e * noise } }
  return out
}
/** Peak rate with the lowest final loss, by direct search. */
const best = (f: (peak: number) => Rate, noise: number) => d3.least(d3.range(.1, 1.8, .02), p => expected(f(p), noise)[T])!
function cloud(rate: Rate, noise: number) {
  const r = rng(11), p = new Float32Array((T + 1) * RUNS * 2), sd = Math.sqrt(noise)
  for (let n = 0; n < RUNS; n++) { let y = X0[0], x = X0[1]; for (let t = 0; t <= T; t++) { p[2 * (t * RUNS + n)] = x; p[2 * (t * RUNS + n) + 1] = y; const e = rate(t); y -= e * (y + sd * r.normal()); x -= e * (H[1] * x + sd * r.normal()) } }
  return p
}
const LEVELS = [3, 2, 1.2, .6, .25, .06], TOP = 1.2

export function HoldThenDecay() {
  const [start, setStart] = useState(.8), [batch, setBatch] = useState(1), [peaks, setPeaks] = useState<'same' | 'best'>('same'), [t, setT] = useState(790), [playing, setPlaying] = useState(false), [box, W] = useWidth()
  const tuned = peaks === 'best', pHold = useMemo(() => tuned ? best(p => hold(start, p), 1 / batch) : .4, [tuned, start, batch]), pCos = useMemo(() => tuned ? best(cosine, 1 / batch) : .4, [tuned, batch])
  const rate = useMemo(() => hold(start, pHold), [start, pHold]), cosRate = useMemo(() => cosine(pCos), [pCos]), loss = useMemo(() => expected(rate, 1 / batch), [rate, batch]), cos = useMemo(() => expected(cosRate, 1 / batch), [cosRate, batch]), pts = useMemo(() => cloud(rate, 1 / batch), [rate, batch])
  const ref = useFrameLoop(dt => setT(o => { const n = Math.min(T, o + dt * 170); if (n >= T) setPlaying(false); return n }), playing)
  const k = Math.floor(t), VH = W < 560 ? 180 : 215, sx = d3.scaleLinear([24, -20], [0, W]), sy = d3.scaleLinear([-2.7, 2.7], [VH, 0]), rx = Math.abs(sx(1) - sx(0)), ry = Math.abs(sy(1) - sy(0))
  const steps = useMemo(() => d3.range(0, T + 1, 4), [])
  const curve = (ys: number[], x: d3.ScaleContinuousNumeric<number, number>, y: d3.ScaleContinuousNumeric<number, number>, to = T) => d3.line<number>(i => x(i), i => y(ys[i]))([...steps.filter(i => i < to), to].filter(i => ys[i] <= TOP)) ?? ''
  const small = W < 560, m = { left: 52, right: small ? 88 : 150 }, topRate = 1.15 * Math.max(pHold, pCos), above = loss[k] > TOP
  return <Figure title="Progress hides under jitter until the rate falls" illustrative="Simulated in your browser"
    caption="Press play. When the decline begins, the cloud settles and the loss drops. Then compare peak rates: sharing one favours the plateau, and with the best peak for each schedule the gap closes or reverses."
    controls={<><Player playing={playing} onPlaying={p => { if (p && t >= T) setT(0); setPlaying(p) }} onReset={() => { setPlaying(false); setT(0) }} /><Slider label="Decline starts" min={0} max={.98} step={.02} value={start} onChange={setStart} format={v => `${Math.round(100 * v)}%`} /><Segmented label="Batch size" value={batch} onChange={setBatch} options={[{ value: 1, label: '1×' }, { value: 4, label: '4×' }]} /><Segmented label="Peak learning rate" value={peaks} onChange={setPeaks} options={[{ value: 'same', label: 'Same for both' }, { value: 'best', label: 'Best for each' }]} /></>}>
    <div ref={ref}><div ref={box}>
      <svg className="tr-valley" height={VH} width={W} role="img" aria-label={`Two hundred runs in a valley after ${k} of ${T} steps`}>
        <rect width={W} height={VH} fill="color-mix(in oklab, var(--neutral) 85%, var(--surface))" />
        {LEVELS.map((l, i) => <ellipse key={l} cx={sx(0)} cy={sy(0)} rx={rx * Math.sqrt(2 * l / H[1])} ry={ry * Math.sqrt(2 * l)} fill={`color-mix(in oklab, var(--neutral) ${70 - 13 * i}%, var(--surface))`} />)}
        {Array.from({ length: RUNS }, (_, n) => { const i = 2 * (k * RUNS + n); return <circle key={n} cx={sx(pts[i])} cy={sy(pts[i + 1])} r={3.4} fill="var(--s1)" fillOpacity={.72} /> })}
        <path d={`M${sx(0) - 9},${sy(0)}h18M${sx(0)},${sy(0) - 9}v18`} stroke="var(--ink)" strokeWidth={2.5} />
        <text className="mark-label" x={14} y={VH - 14}>200 runs, step {k}</text><text className="mark-label" x={sx(0) + 14} y={sy(0) - 14}>Goal</text>
      </svg></div>
      <div className="tr-gap" />
      <Plot label={`Average loss. Final value ${loss[T].toFixed(3)}, cosine ${cos[T].toFixed(3)}`} x={[0, T]} y={[0, TOP]} xTicks={[]} yTicks={[0, .4, .8, 1.2]} yLabel="Average loss above the minimum" height={195} margin={{ ...m, bottom: 8 }} clip={false}>
        {({ x, y, h, w }) => { const lower = loss[T] <= cos[T], mid = (y(loss[T]) + y(cos[T])) / 2, gap = Math.max(18, Math.abs(y(loss[T]) - y(cos[T]))) / 2, at = (low: boolean) => Math.min(h - 2, mid + gap + 4) - (low ? 0 : 2 * gap)
          return <><path d={curve(cos, x, y)} fill="none" stroke="var(--ink-3)" strokeWidth={2} strokeDasharray="6 5" /><path d={curve(loss, x, y)} fill="none" stroke="var(--s1)" strokeWidth={2} opacity={.35} /><path d={curve(loss, x, y, k)} fill="none" stroke="var(--s1)" strokeWidth={3} />
          <line x1={x(start * T)} x2={x(start * T)} y2={h + 8} stroke="var(--line-2)" strokeDasharray="4 4" />
          {above ? <text className="mark-label" x={x(k) + 2} y={-3}>↑ {loss[k].toFixed(1)}</text> : <circle cx={x(k)} cy={y(loss[k])} r={6} fill="var(--s1)" stroke="var(--surface)" strokeWidth={2} />}
          <text className="mark-label" x={w + 10} y={at(lower)}>{small ? 'Hold' : 'Hold, then decline'} {loss[T].toFixed(2)}</text><text className="tick" x={w + 10} y={at(!lower)}>Cosine {cos[T].toFixed(2)}</text></> }}
      </Plot>
      <Plot label={`Learning rate under both schedules. Peaks ${pHold.toFixed(2)} and ${pCos.toFixed(2)}`} x={[0, T]} y={[0, topRate]} yTicks={[]} xLabel="Steps" xTicks={5} height={104} margin={{ ...m, top: 6 }}>
        {({ x, y, h, w }) => <><path d={d3.area<number>(i => x(i), h, i => y(rate(i)))(steps)!} fill="var(--s2)" opacity={.22} /><path d={d3.line<number>(i => x(i), i => y(rate(i)))(steps)!} fill="none" stroke="var(--s1)" strokeWidth={2} /><path d={d3.line<number>(i => x(i), i => y(cosRate(i)))(steps)!} fill="none" stroke="var(--ink-3)" strokeWidth={2} strokeDasharray="6 5" /><line x1={x(k)} x2={x(k)} y2={h} stroke="var(--ink-2)" />
          <text className="mark-label" x={w + 10} y={12}>Learning rate</text><text className="tick" x={w + 10} y={29}>{small ? `${pHold.toFixed(2)}, ${pCos.toFixed(2)}` : `peaks ${pHold.toFixed(2)}, ${pCos.toFixed(2)}`}</text></>}
      </Plot></div>
  </Figure>
}
