import { useState } from 'react'
import * as d3 from 'd3'
import { Figure, Legend, Player, Segmented, Slider, useFrameLoop, useWidth } from '@/ui'
import { ANSWERS, signed, tilt } from './shared'
import './rlhf.css'

const tone = (d: number) => d > 0 ? 'var(--s1)' : 'var(--s8)', KEPT = 'color-mix(in oklab, var(--ink-3) 38%, var(--surface))', SHARE = 'color-mix(in oklab, var(--ink-3) 75%, var(--surface))'
const pct = (p: number) => p < .0005 ? '<0.1%' : p < .00995 ? `${(100 * p).toFixed(1)}%` : `${Math.round(100 * p)}%`
type View = { W: number; net: number[]; avg: number; p: (i: number) => number }

/** Wide: one column per answer, with its share of the policy's answers in a strip below. */
function Columns({ W, net, avg, p }: View) {
  const L = 28, H = 452, y = d3.scaleLinear([0, 16], [286, 12]), x = d3.scaleBand(ANSWERS.map(e => e.id), [L, W]).paddingInner(.24).paddingOuter(.06), bw = x.bandwidth(), q = d3.scaleLinear([0, .8], [420, 354])
  return <svg width={W} height={H} className="rl-block" aria-hidden>
    {[0, 5, 10, 15].map(v => <g key={v}><line className="grid" x1={L} x2={W} y1={y(v)} y2={y(v)} /><text className="tick" x={L - 8} y={y(v) + 4} textAnchor="end">{v}</text></g>)}
    <line x1={L} x2={W} y1={y(avg)} y2={y(avg)} className="ref" />
    {ANSWERS.map((e, i) => { const X = x(e.id)!, n = net[i], d = n - e.score, lo = Math.min(n, e.score), hi = Math.max(n, e.score), gap = y(lo) - y(hi), cut = e.name.lastIndexOf(' '), now = p(i)
      return <g key={e.id}><rect x={X} y={y(lo)} width={bw} height={y(0) - y(lo)} fill={KEPT} />
        {gap > .5 && <rect x={X} y={y(hi)} width={bw} height={Math.max(0, gap - 2)} rx={3} fill={`color-mix(in oklab, ${tone(d)} 26%, var(--surface))`} stroke={tone(d)} strokeWidth={1.25} />}
        {Math.abs(d) >= .05 && <text className="rl-in" x={X + bw / 2} y={gap > 22 ? (y(lo) + y(hi)) / 2 + 4 : y(hi) - 8} textAnchor="middle">{signed(d)}</text>}
        <line x1={X - 3} x2={X + bw + 3} y1={y(n)} y2={y(n)} stroke="var(--ink)" strokeWidth={4} strokeLinecap="round" />
        {(e.name.length > 9 ? [e.name.slice(0, cut), e.name.slice(cut + 1)] : [e.name]).map((t, k) => <text key={k} className="mark-label" x={X + bw / 2} y={306 + 16 * k} textAnchor="middle">{t}</text>)}
        <rect x={X + bw / 2 - 12} y={q(now)} width={24} height={q(0) - q(now)} rx={Math.min(3, (q(0) - q(now)) / 2)} fill={SHARE} /><line x1={X + bw / 2 - 19} x2={X + bw / 2 + 19} y1={q(e.p0)} y2={q(e.p0)} stroke="var(--ink)" strokeWidth={1.75} />
        <text className="rl-pct" x={X + bw / 2} y={442} textAnchor="middle"><tspan className="was">{Math.round(100 * e.p0)} → </tspan>{pct(now)}</text></g> })}
    <line className="axis" x1={L} x2={W} y1={420} y2={420} /><text className="axis-label" x={L} y={346}>Share</text>
  </svg>
}
/** Narrow: one row per answer. */
function Rows({ W, net, avg, p }: View) {
  const row = 49, top = 24, x = d3.scaleLinear([0, 17.5], [0, W - 6]), sx = W - 176
  return <svg width={W} height={top + row * 8} className="rl-block" aria-hidden>
    <text className="axis-label" x={W} y={12} textAnchor="end">Share of answers, start → now</text>
    {ANSWERS.map((e, i) => { const Y = top + i * row, n = net[i], d = n - e.score, lo = Math.min(n, e.score), hi = Math.max(n, e.score), gap = x(hi) - x(lo), now = p(i)
      return <g key={e.id}><text className="mark-label" x={0} y={Y + 14}>{e.name}</text>
        <rect x={sx} y={Y + 5} width={80 * now} height={9} rx={Math.min(3, 40 * now)} fill={SHARE} /><line x1={sx + 80 * e.p0} x2={sx + 80 * e.p0} y1={Y + 1} y2={Y + 18} stroke="var(--ink)" strokeWidth={1.75} />
        <text className="rl-pct" x={W} y={Y + 14} textAnchor="end"><tspan className="was">{Math.round(100 * e.p0)} → </tspan>{pct(now)}</text>
        <rect x={0} y={Y + 23} width={x(lo)} height={16} fill={KEPT} />{gap > .5 && <rect x={x(lo) + 2} y={Y + 23} width={Math.max(0, gap - 2)} height={16} rx={3} fill={`color-mix(in oklab, ${tone(d)} 26%, var(--surface))`} stroke={tone(d)} strokeWidth={1.25} />}
        {Math.abs(d) >= .05 && <text className="rl-in" x={x(hi) + 8} y={Y + 36}>{signed(d)}</text>}
        <line x1={x(n)} x2={x(n)} y1={Y + 21} y2={Y + 41} stroke="var(--ink)" strokeWidth={4} strokeLinecap="round" /><line className="ref" x1={x(avg)} x2={x(avg)} y1={Y + 41} y2={Y + 49} /></g> })}
  </svg>
}

/** Progress s runs from 0 to 1. The policy at s is the tilt with k = s / beta, the path an idealized (natural) policy gradient takes. */
export function Levelling() {
  const [s, setS] = useState(1), [beta, setBeta] = useState(3), [playing, setPlaying] = useState(false), [box, W] = useWidth()
  const loop = useFrameLoop(dt => { const n = Math.min(1, s + dt / 4); setS(n); if (n === 1) setPlaying(false) }, playing)
  const now = tilt(s / beta), view: View = { W, net: ANSWERS.map(e => e.score * (1 - s) + beta * now.logZ), avg: now.score - beta * now.kl, p: i => now.p[ANSWERS[i].id] }
  return <Figure title="Training stops when every answer is worth the same" illustrative="Invented answers, idealized training"
    caption="Press play to see it from the start. Answers that have become more likely are charged, those that have become less likely get a rebate, and the net scores meet at one level. Then try a $\beta$ of 1: padded takes far more."
    controls={<><div className="rl-player"><Player playing={playing} onPlaying={p => { if (p && s === 1) setS(0); setPlaying(p) }} /></div>
      <Slider label="Training progress" value={s} onChange={v => { setPlaying(false); setS(v) }} min={0} max={1} step={.01} format={v => `${Math.round(100 * v)}%`} />
      <Segmented label="Price of distance, β" options={[8, 3, 1].map(v => ({ value: v, label: String(v) }))} value={beta} onChange={setBeta} /></>}>
    <div ref={loop}><Legend items={[{ label: 'Net score', color: 'var(--ink)', shape: 'line' }, { label: 'Score kept', color: 'var(--ink-3)' }, { label: 'Charge taken off the score', color: 'var(--s8)' }, { label: 'Rebate added to it', color: 'var(--s1)' }]} />
      <div ref={box} role="img" aria-label={`Net scores at ${Math.round(100 * s)}% of training: ${ANSWERS.map((e, i) => `${e.name} ${view.net[i].toFixed(1)}, share ${pct(view.p(i))}`).join('; ')}`}>{W < 620 ? <Rows {...view} /> : <Columns {...view} />}</div>
      <p className="rl-under">Share: how often the policy gives that answer, with a line at its starting value. Dashed: average net score, {view.avg.toFixed(1)}.</p></div>
  </Figure>
}
