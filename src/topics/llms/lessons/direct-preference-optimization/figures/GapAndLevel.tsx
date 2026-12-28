import { useEffect, useId, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import { animate } from 'motion/react'
import { Figure, Player, prefersReducedMotion, Segmented, Slider, useFrameLoop, useWidth } from '@/ui'
import { byId, EXPLANATIONS, type ExplanationId } from '../../policy-gradients/figures/explanations'
import { gain, loss, trained, type Freedom, type Pair } from './model'
import './dpo.css'

const MAX = 3, GAPS = d3.range(0, MAX + .001, .05)
const TONE: Partial<Record<ExplanationId, string>> = { A: 'var(--s3)', B: 'var(--s4)', C: 'var(--s5)', E: 'var(--s2)' }
const PAIRS: Record<string, Pair & { x: [number, number]; y: [number, number] }> = {
  AE: { chosen: 'A', rejected: 'E', outside: 'C', x: [-.9, 2], y: [-4.3, .7] },
  BC: { chosen: 'B', rejected: 'C', outside: 'E', x: [-2.7, 3.3], y: [-6.3, 1.2] },
}
const NAMES: Record<Freedom, string> = { length: 'Taste for length', separate: 'Each answer separately' }
const BY_LENGTH = [...EXPLANATIONS].sort((a, b) => a.words - b.words).map(e => e.id)
const num = (v: number) => v < 0 ? `−${-v}` : v
const pct = (v: number) => v < .01 ? '<1%' : `${Math.round(100 * v)}%`

/** Every point is a possible trained model. The loss is constant along each diagonal. */
function Plane({ pair, how, gap }: { pair: keyof typeof PAIRS; how: Freedom; gap: number }) {
  const [box, W] = useWidth(), clip = useId(), P = PAIRS[pair], small = W < 420 && innerWidth < 760, H = small ? 310 : 450, L = 38, B = H - 46, T = 24
  // a change of pair glides to the new axis range, so the change of scale is visible
  const [view, setView] = useState({ x: P.x, y: P.y }), from = useRef(view); from.current = view
  useEffect(() => { const mix = d3.interpolate(from.current, { x: P.x, y: P.y }); if (prefersReducedMotion()) return setView({ x: P.x, y: P.y })
    const run = animate(0, 1, { duration: .6, onUpdate: t => { const v = mix(t); setView({ x: [...v.x], y: [...v.y] }) } }); return () => run.stop() }, [P])
  const x = d3.scaleLinear(view.x, [L, W - 4]), y = d3.scaleLinear(view.y, [B, T]), step = .5
  const at = (h: Freedom, g: number): [number, number] => { const p = trained(P, h, g); return [gain(p, P.chosen), gain(p, P.rejected)] }
  const line = d3.line<[number, number]>(p => x(p[0]), p => y(p[1]))
  const lo = view.x[0] - view.y[1], hi = view.x[1] - view.y[0], bands = d3.range(Math.floor(lo / step) * step, hi, step)
  const now = at(how, gap), other: Freedom = how === 'length' ? 'separate' : 'length', twin = at(other, gap)
  // the diagonal x − y = gap, and its angle on screen
  const a = [view.x[0], view.x[0] - gap], b = [view.x[1], view.x[1] - gap], out = Math.min(view.x[1], view.y[1] + gap), angle = Math.atan2(y(b[1]) - y(a[1]), x(b[0]) - x(a[0])) * 180 / Math.PI
  return <div ref={box}><svg width={W} height={H} role="img" aria-label={`Chosen answer log-probability change ${now[0].toFixed(2)}, rejected ${now[1].toFixed(2)}, loss ${loss(gap).toFixed(2)}`}>
    <defs><clipPath id={clip}><rect x={L} y={T} width={W - 4 - L} height={B - T} rx={14} /></clipPath></defs>
    <g clipPath={`url(#${clip})`}><rect x={L} y={T} width={W} height={H} fill="color-mix(in oklab, var(--s7) 62%, var(--surface))" />
      {bands.map(c => <path key={c} d={`M${x(view.x[0])},${y(view.x[0] - c)}L${x(view.x[1])},${y(view.x[1] - c)}V${H + 900}H${x(view.x[0])}Z`} fill={`color-mix(in oklab, var(--s7) ${(4 + 40 * Math.min(1.45, loss(c + step / 2))).toFixed(1)}%, var(--surface))`} />)}
      <line x1={x(0)} x2={x(0)} y1={0} y2={H} stroke="var(--ink-2)" strokeWidth={1} opacity={.55} /><line x1={L} x2={W} y1={y(0)} y2={y(0)} stroke="var(--ink-2)" strokeWidth={1} opacity={.55} />
      <line x1={x(a[0])} y1={y(a[1])} x2={x(b[0])} y2={y(b[1])} stroke="var(--s7)" strokeWidth={3} />
      <path d={line(GAPS.map(g => at(other, g)))!} fill="none" stroke="var(--ink-2)" strokeWidth={2} strokeDasharray="1 6" strokeLinecap="round" />
      <path d={line(GAPS.map(g => at(how, g)))!} fill="none" stroke="var(--ink)" strokeWidth={2} strokeDasharray="1 6" strokeLinecap="round" />
      <path d={line([...GAPS.filter(g => g < gap), gap].map(g => at(how, g)))!} fill="none" stroke="var(--surface)" strokeWidth={9} strokeLinecap="round" /><path d={line([...GAPS.filter(g => g < gap), gap].map(g => at(how, g)))!} fill="none" stroke="var(--ink)" strokeWidth={4.5} strokeLinecap="round" />
    </g>
    <circle cx={x(0)} cy={y(0)} r={5} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2} />
    {gap >= .3 && <text className="mark-label" x={x(0) + 11} y={y(0) - 10}>Before training</text>}
    <circle cx={x(twin[0])} cy={y(twin[1])} r={7} fill="var(--surface)" stroke="var(--ink-2)" strokeWidth={2} />
    <circle cx={x(now[0])} cy={y(now[1])} r={12} fill="var(--ink)" stroke="var(--surface)" strokeWidth={3} />
    {gap >= 1.2 && <text className="dp-diag" transform={`translate(${x(out)},${y(out - gap)}) rotate(${angle})`} x={out < view.x[1] ? -30 : -10} y={-9} textAnchor="end">Same loss</text>}
    {([[how, at(how, MAX)], [other, at(other, MAX)]] as const).map(([h, p]) => { const t = NAMES[h].split(' '), k = h === 'length' ? 3 : 2
      return <text key={h} className={h === how ? 'dp-path on' : 'dp-path'} x={x(p[0]) + 15} y={y(p[1]) + 19}>{[t.slice(0, k), t.slice(k)].filter(l => l.length).map((l, i) => <tspan key={i} x={x(p[0]) + 15} dy={i * 16}>{l.join(' ')}</tspan>)}</text> })}
    {y.ticks(5).map(v => <text key={v} className="tick" x={L - 9} y={y(v) + 4} textAnchor="end">{num(v)}</text>)}
    <text className="axis-label" x={0} y={13}>Change in log-probability, rejected</text>
    {x.ticks(5).map(v => <text key={v} className="tick" x={x(v)} y={B + 18} textAnchor="middle">{num(v)}</text>)}
    <text className="axis-label" x={(L + W) / 2} y={H - 5} textAnchor="middle">Change in log-probability, chosen</text>
  </svg></div>
}

/** All eight answers as one stacked stream; the width of a band is its probability. */
function River({ pair, how, gap }: { pair: keyof typeof PAIRS; how: Freedom; gap: number }) {
  const [box, W] = useWidth(), P = PAIRS[pair], H = W < 420 && innerWidth < 760 ? 280 : 450, G = 0, R = 150, T = 24, B = H - 46
  const bands = useMemo(() => { const ps = GAPS.map(g => trained(P, how, g)); const acc = GAPS.map(() => 0)
    return BY_LENGTH.map(id => ({ id, pts: GAPS.map((g, i) => { const y0 = acc[i]; acc[i] += ps[i][id]; return [g, y0, acc[i]] as const }) })) }, [P, how])
  const x = d3.scaleLinear([0, MAX], [G, W - R]), y = d3.scaleLinear([0, 1], [T, B]), area = d3.area<readonly [number, number, number]>(d => x(d[0]), d => y(d[1]), d => y(d[2]))
  const now = trained(P, how, gap), roles = ([[P.outside, 'in no pair'], [P.chosen, 'chosen'], [P.rejected, 'rejected']] as const).toSorted((a, b) => byId[a[0]].words - byId[b[0]].words)
  // labels sit at the right-hand end of their bands, kept 58px apart
  const ys = roles.map(([id]) => { const [, a, b] = bands.find(b => b.id === id)!.pts.at(-1)!; return y((a + b) / 2) })
  ys[0] = Math.max(T + 16, Math.min(ys[0], B - 164)); ys[1] = Math.max(ys[0] + 64, Math.min(ys[1], B - 100)); ys[2] = Math.max(ys[1] + 64, Math.min(ys[2], B - 36))
  const clip = useId()
  return <div ref={box}><svg width={W} height={H} role="img" aria-label={`Probabilities now: ${EXPLANATIONS.map(e => `${e.name} ${pct(now[e.id])}`).join(', ')}`}>
    <defs><clipPath id={clip}><rect width={x(gap)} height={H} /></clipPath></defs>
    {[.22, 1].map(o => <g key={o} opacity={o} clipPath={o === 1 ? `url(#${clip})` : undefined}>{bands.map(b => { const role = roles.some(r => r[0] === b.id)
      return <path key={b.id} d={area(b.pts)!} fill={role ? TONE[b.id] : 'var(--line-2)'} stroke="var(--surface)" strokeWidth={role ? 2 : 1} /> })}</g>)}
    <line x1={x(gap)} x2={x(gap)} y1={T - 4} y2={B + 4} stroke="var(--ink)" strokeWidth={2.5} />
    {roles.map(([id, role], i) => <g key={id} transform={`translate(${W - R + 14},${ys[i]})`}><rect x={0} y={-15} width={5} height={52} rx={2.5} fill={TONE[id]} /><text className="dp-name" x={13} y={-3}>{byId[id].name}</text><text className="ds" x={13} y={14}>{byId[id].words} words, {role}</text><text className="dp-now" x={13} y={35}>{pct(byId[id].p0)} → {pct(now[id])}</text></g>)}
    <text className="axis-label" x={0} y={13}>Probability, shortest answer at the top</text>
    {[0, 1, 2, 3].map(v => <text key={v} className="tick" x={x(v)} y={B + 18} textAnchor={v === 0 ? 'start' : 'middle'}>{v}</text>)}
    <text className="axis-label" x={(G + W - R) / 2} y={H - 5} textAnchor="middle">Gap opened by training</text>
  </svg></div>
}

export function GapAndLevel() {
  const [pair, setPair] = useState('AE'), [how, setHow] = useState<Freedom>('length'), [gap, setGap] = useState(MAX), [playing, setPlaying] = useState(false)
  const loop = useFrameLoop(dt => setGap(g => { const n = Math.min(MAX, g + dt * .55); if (n >= MAX) setPlaying(false); return n }), playing)
  const play = (p: boolean) => { if (p && prefersReducedMotion()) return setGap(g => g >= MAX ? 0 : Math.min(MAX, g + .5)); if (p && gap >= MAX) setGap(0); setPlaying(p) }
  return <Figure title="The loss fixes the gap. What the model shares decides the rest." illustrative="Invented answers, exact arithmetic"
    caption="Press play. The loss falls while the chosen answer shrinks and an answer nobody compared takes over. Then let each answer move separately: same loss, opposite outcome."
    controls={<><Player playing={playing} onPlaying={play} />
      <Slider label="Gap, chosen minus rejected" value={gap} onChange={v => { setPlaying(false); setGap(v) }} min={0} max={MAX} step={.05} format={v => v.toFixed(1)} />
      <Segmented label="Training can change" value={how} onChange={setHow} options={[{ value: 'length', label: NAMES.length }, { value: 'separate', label: NAMES.separate }]} /></>}>
    <div className="dp-two" ref={loop}>
      <div><h5>Where training goes <span>Loss 0.69 → {loss(gap).toFixed(2)}</span></h5><Plane {...{ pair, how, gap }} /></div>
      <div className="dp-river"><h5>What the model now writes</h5><River {...{ pair, how, gap }} /></div>
    </div>
    <div className="dp-pair"><Segmented label="The training pair" value={pair} onChange={setPair} options={[{ value: 'AE', label: 'Teaches shorter' }, { value: 'BC', label: 'Teaches longer' }]} /></div>
  </Figure>
}
