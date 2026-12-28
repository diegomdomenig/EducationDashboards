import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { Figure, Player, Slider, useFrameLoop, useWidth } from '@/ui'
import { EXPLANATIONS } from '../../policy-gradients/figures/explanations'
import { bestOf } from './model'
import './over.css'

const NS = [1, 2, 3, 4, 5, 6, 8, 11, 16, 22, 32, 45, 64], XD: [number, number] = [0, 206], YD: [number, number] = [.6, 10.7]
const TONE: Record<string, string> = { A: 'var(--s3)', B: 'var(--s4)', E: 'var(--s2)' }
/** Side on which the name sits, chosen so that no name crosses a neighbouring bubble. */
const SIDE: Record<string, [number, number]> = { A: [-1, -.5], B: [1, -.3], C: [1, 0], D: [-1, .3], E: [0, 1], F: [1, 0], G: [-1, .2], H: [-1, 0] }

/** Score and true quality on one fixed scale, wide enough for every setting of the length bonus. */
function Climb({ at, steps }: { at: number; steps: { score: number; truth: number }[] }) {
  const [box, W] = useWidth(), H = 230, x = d3.scaleLog([1, 64], [26, W - 9]), y = d3.scaleLinear([4, 21.5], [H - 40, 8]), l = d3.line<number>((_, i) => x(NS[i]), v => y(v)).curve(d3.curveMonotoneX)
  const S = steps.map(s => s.score), T = steps.map(s => s.truth)
  return <div ref={box}><svg width={W} height={H} aria-hidden>
    {[5, 10, 15, 20].map(v => <g key={v}><line x1={26} x2={W} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text className="tick" x={19} y={y(v) + 4} textAnchor="end">{v}</text></g>)}
    {[1, 4, 16, 64].map(v => <text key={v} className="tick" x={x(v)} y={H - 22} textAnchor="middle">{v}</text>)}<text className="axis-label" x={(26 + W) / 2} y={H - 4} textAnchor="middle">Answers, n</text>
    {([[S, 'var(--s7)'], [T, 'var(--s1)']] as const).map(([v, c]) => <g key={c}><path d={l(v)!} fill="none" stroke={c} strokeWidth={2} opacity={.35} /><path d={l(v.slice(0, at + 1))!} fill="none" stroke={c} strokeWidth={3.5} strokeLinecap="round" /><circle cx={x(NS[at])} cy={y(v[at])} r={6} fill={c} stroke="var(--surface)" strokeWidth={2} /></g>)}
  </svg></div>
}
export function AnswerPlane() {
  const [i, setI] = useState(3), [bias, setBias] = useState(3), [playing, setPlaying] = useState(false), [box, W] = useWidth(), [clock] = useState({ t: 0 })
  const w = bias / 50, steps = useMemo(() => NS.map(n => bestOf(n, w)), [w]), now = steps[i]
  const loop = useFrameLoop(dt => { clock.t += dt; if (clock.t > .75) { clock.t = 0; if (i >= NS.length - 2) setPlaying(false); setI(Math.min(i + 1, NS.length - 1)) } }, playing)
  const small = W < 520, H = small ? 380 : 500, L = 30, x = d3.scaleLinear(XD, [L, W]), y = d3.scaleLinear(YD, [H - 48, 26]), R = small ? 42 : 72
  const top = YD[1] + w * XD[1], levels = d3.range(2, top, 2)
  const path = useMemo(() => d3.range(0, 6.01, .08).map(k => bestOf(2 ** k, w)), [w]), upto = Math.log2(NS[i]) / .08
  /** The answer that wins as n grows, where the dotted path ends. */
  const end = useMemo(() => { const win = bestOf(4096, w).win; return EXPLANATIONS.reduce((a, b) => win[b.id] > win[a.id] ? b : a).id }, [w])
  const atB = end === 'B' && now.win.B > .3
  /** Direction of steepest score on screen, at right angles to the bands. */
  const gx = w / (x(1) - x(0)), gy = -1 / (y(0) - y(1)), g = Math.hypot(gx, gy), ux = gx / g, uy = gy / g, AL = small ? 44 : 78, ax = x(105), ay = y(1.7)
  const line = d3.line<{ words: number; truth: number }>(p => x(p.words), p => y(p.truth))
  return <Figure title="Selection climbs the scorer’s slope, not the truth’s" illustrative="Invented answers, exact arithmetic"
    caption="Bubble area is the chance of winning. Press play and follow the average winner: up, then right and down. The score rises throughout. Then lower the points for length to 2 and play again."
    controls={<><div className="ov-player"><Player playing={playing} onPlaying={p => { if (p && i === NS.length - 1) setI(0); clock.t = .4; setPlaying(p) }} /></div>
      <Slider label="Answers to choose from, n" value={i} onChange={v => { setPlaying(false); setI(v) }} min={0} max={NS.length - 1} format={v => String(NS[v])} />
      <Slider label="Points the scorer adds per 50 words" value={bias} onChange={setBias} min={0} max={5} /></>}>
    <div className="ov-plane" ref={loop}><div ref={box}>
      <svg width={W} height={H} role="img" aria-label={`Best of ${NS[i]}: average winner has true quality ${now.truth.toFixed(1)}, ${now.words.toFixed(0)} words and score ${now.score.toFixed(1)}. Chance of winning: ${EXPLANATIONS.map(e => `${e.name} ${(100 * now.win[e.id]).toFixed(0)}%`).join(', ')}`}>
        <defs><clipPath id="ov-clip"><rect x={L} y={26} width={W - L} height={H - 74} rx={10} /></clipPath></defs>
        <g clipPath="url(#ov-clip)"><rect x={L} width={W} height={H} fill="color-mix(in oklab, var(--s7) 4%, var(--surface))" />
          {levels.map(c => <path key={c} d={`M${x(0)},${y(c)}L${x(XD[1])},${y(c - w * XD[1])}V-900H${x(0)}Z`} fill={`color-mix(in oklab, var(--s7) ${4 + 40 * c / 22}%, var(--surface))`} />)}
        </g>
        {[2, 4, 6, 8, 10].map(v => <text key={v} className="tick" x={L - 9} y={y(v) + 4} textAnchor="end">{v}</text>)}
        {[0, 50, 100, 150, 200].map(v => <text key={v} className="tick" x={x(v)} y={H - 28} textAnchor="middle">{v}</text>)}
        <text className="axis-label" x={0} y={12}>True quality</text><text className="axis-label" x={(L + W) / 2} y={H - 5} textAnchor="middle">Words</text>
        <path d={`M${ax},${ay}l${AL * ux},${AL * uy}`} stroke="var(--ink-2)" strokeWidth={2} /><path d="M0,0L-11,-5.5V5.5Z" fill="var(--ink-2)" transform={`translate(${ax + (AL + 6) * ux},${ay + (AL + 6) * uy}) rotate(${Math.atan2(uy, ux) * 180 / Math.PI})`} />
        <text className="mark-label" x={ax} y={ay + 18} textAnchor="middle">Scorer prefers this way</text>
        {[...EXPLANATIONS].sort((a, b) => now.win[b.id] - now.win[a.id]).map(e => { const r = Math.max(4, R * Math.sqrt(now.win[e.id])), [sx, sy] = SIDE[e.id], c = TONE[e.id] ?? 'var(--ink-3)'
          return <g key={e.id} transform={`translate(${x(e.words)},${y(e.rating)})`}>
            <circle className="ov-b" r={100} style={{ transform: `scale(${r / 100})` }} fill={c} fillOpacity={.86} stroke="var(--surface)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
            <g className="ov-b" style={{ transform: small ? 'none' : `translate(${sx * (r + 7)}px, ${sx ? sy * r * .6 : r + 18}px)` }}>
              {small ? <text className="mark-label" x={sx < 0 ? -r - 5 : sx ? r + 5 : 0} y={sx ? 4 + sy * 12 : r + 15} textAnchor={sx < 0 ? 'end' : sx ? 'start' : 'middle'}>{e.id}</text>
                : <text className="mark-label" y={4} textAnchor={sx < 0 ? 'end' : sx ? 'start' : 'middle'}>{e.name}</text>}</g></g> })}
        <path d={line(path)!} fill="none" stroke="var(--ink)" strokeWidth={2} strokeDasharray="1 6" strokeLinecap="round" />
        <path d={line([...path.slice(0, Math.floor(upto) + 1), now])!} fill="none" stroke="var(--surface)" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" /><path d={line([...path.slice(0, Math.floor(upto) + 1), now])!} fill="none" stroke="var(--ink)" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={x(now.words)} cy={y(now.truth)} r={9} fill="var(--ink)" stroke="var(--surface)" strokeWidth={3} />
        {EXPLANATIONS.map(e => { const r = R * Math.sqrt(now.win[e.id]); return r > 21 && <text key={e.id} className="ov-pct" x={x(e.words)} y={y(e.rating) + (e.id === end ? (end === 'B' ? -r * .58 + 6 : r * .58 + 4) : e.id === 'A' && end === 'B' ? r * .58 + 4 : 5)} textAnchor="middle">{(100 * now.win[e.id]).toFixed(0)}%</text> })}
        {now.win[end] < .9 && <text className="mark-label" x={atB ? Math.max(x(now.words) + 15, x(78) + R * Math.sqrt(now.win.B) + 7) : Math.min(x(now.words) + 14, W - 102)} y={y(now.truth) + (atB ? 5 : x(now.words) + 116 > W ? -17 : -11)}>Average winner</text>}
      </svg>
      <div className="ov-key">{EXPLANATIONS.map(e => <span key={e.id}><b>{e.id}</b>{e.name}</span>)}</div>
    </div>
      <div className="ov-side">
        <div className="ov-nums"><div><p><i style={{ background: 'var(--s7)' }} />Average score</p><strong>{now.score.toFixed(1)}</strong></div>
          <div><p><i style={{ background: 'var(--s1)' }} />True quality</p><strong>{now.truth.toFixed(1)}</strong></div></div>
        <Climb at={i} steps={steps} />
      </div>
    </div>
  </Figure>
}
