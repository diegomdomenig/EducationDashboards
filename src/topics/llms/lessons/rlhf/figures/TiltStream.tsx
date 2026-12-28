import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { Figure, Slider, Toggle, useWidth } from '@/ui'
import { byId, type ExplanationId } from '../../policy-gradients/figures/explanations'
import { signed, tilt, TONE } from './shared'
import './rlhf.css'

/** Bottom to top. Padded floods in from below, the two best answers sit above it, the rest are context. */
const ORDER: ExplanationId[] = ['E', 'B', 'A', 'H', 'D', 'F', 'G', 'C'], MAX = 30, MIN = .3
const KS = d3.range(0, 1.0001, .01).map(t => MAX * (MIN / MAX) ** t), PATH = KS.map(b => ({ b, ...tilt(1 / b) })), START = tilt(0)
const fill = (id: ExplanationId, strong: boolean) => TONE[id] ? `color-mix(in oklab, ${TONE[id]} ${strong ? 100 : 62}%, var(--surface))` : `color-mix(in oklab, var(--ink-3) ${strong ? 62 : 26}%, var(--surface))`
const PEAK = PATH.reduce((a, b) => b.truth > a.truth ? b : a), ZERO = PATH.find(p => p.b < PEAK.b && p.truth < START.truth)!
/** Half the width of each name, on wide and narrow screens. */
const HALF: Record<string, [number, number]> = { E: [62, 45], B: [52, 42], A: [48, 40], C: [42, 42] }
const below = (p: Record<ExplanationId, number>, i: number) => ORDER.slice(0, i).reduce((s, id) => s + p[id], 0)

export function TiltStream() {
  const [t, setT] = useState(.287), [reveal, setReveal] = useState(false), [box, W] = useWidth(), small = W < 560
  const beta = MAX * (MIN / MAX) ** t, now = tilt(1 / beta), L = small ? 28 : 36, top = 26, H1 = small ? 236 : 304, gapY = 46, H2 = small ? 190 : 224, H = top + H1 + gapY + H2 + 48
  const cw = small ? 14 : 22, x0 = L + cw / 2 + 3, x1 = W - 4 - cw / 2 - 3, x = d3.scaleLog([MAX, MIN], [x0, x1]), y = d3.scaleLinear([0, 1], [top + H1, top]), g = d3.scaleLinear([-1, 5], [top + H1 + gapY + H2, top + H1 + gapY]), cx = x(beta)
  const areas = useMemo(() => ORDER.map((id, i) => ({ id, d: d3.area<(typeof PATH)[number]>(p => x(p.b), p => y(below(p.p, i)), p => y(below(p.p, i + 1)))(PATH)! })), [W])
  const line = (k: 'score' | 'truth') => d3.line<(typeof PATH)[number]>(p => x(p.b), p => g(p[k] - START[k]))(PATH)!
  const gain = (sign: 1 | -1) => d3.area<(typeof PATH)[number]>(p => x(p.b), g(0), p => g(sign * Math.max(0, sign * (p.truth - START.truth))))(PATH)!
  const drag = (e: React.PointerEvent<SVGSVGElement>) => { if (e.type === 'pointermove' && !e.buttons) return; const px = e.clientX - e.currentTarget.getBoundingClientRect().left; setT(Math.max(0, Math.min(1, (px - x0) / (x1 - x0)))) }
  const side = cx > W * .72 ? -1 : 1, tx = cx + side * (cw / 2 + 8), anchor = side < 0 ? 'end' : 'start'
  /** Names sit where the band is thick, away from the slice. */
  const names: [ExplanationId, number[]][] = small ? [['E', [.7, 2.6, 4]], ['B', [1.35, 4.6, 9]], ['A', [2.7, 11]]] : [['E', [.62, 3]], ['B', [1.2, 5, 6.7]], ['A', [2.7, 17, 6]], ['H', [23, 13]], ['D', [23, 13]], ['F', [23, 13]], ['G', [23, 13]], ['C', [19, 12]]]
  /** Room a name needs beside the slice. On the side where the percentages stand, coloured bands need more. */
  const placed = names.map(([id, bs]) => { const half = (HALF[id] ?? [26, 26])[small ? 1 : 0], pct = !TONE[id] ? 0 : small ? 34 : 50
    return { id, b: bs.find(v => { const d = (x(v) - cx) * side; return d > 0 ? d > half + cw / 2 + 8 + pct : -d > half + cw / 2 + 5 }) } })
  const five = [x0 + 34, x0 + 76, x0 + 112].find(v => Math.abs(v - cx) > 34 + cw / 2 + 3)
  return <Figure title="Cheaper distance lets one answer flood the rest" illustrative="Invented answers, exact arithmetic"
    caption="Drag across the picture, or use the slider, and settle on a $\beta$ from the score alone. Then reveal the true quality. Watch the other answers disappear as padded floods in from below."
    controls={<><Slider label="Price of distance, β (cheaper to the right)" value={t} onChange={setT} min={0} max={1} step={.001} format={() => beta < 1 ? beta.toFixed(2) : beta.toFixed(1)} /><Toggle label="Show true quality" checked={reveal} onChange={setReveal} /></>}>
    <div className="rl-stream"><div ref={box}>
      <svg width={W} height={H} className="rl-block rl-drag" onPointerDown={drag} onPointerMove={drag} role="img" aria-label={`At beta ${beta.toFixed(2)}: ${ORDER.map(id => `${byId[id].name} ${(100 * now.p[id]).toFixed(0)}%`).join(', ')}`}>
        <text className="axis-label" x={L} y={14}>Share of the model’s answers</text>
        {areas.map(a => <path key={a.id} d={a.d} fill={fill(a.id, false)} stroke="var(--surface)" strokeWidth={1.5} />)}
        {[0, .5, 1].map(v => <text key={v} className="tick" x={L - 7} y={y(v) + (v === 1 ? 10 : v ? 4 : 0)} textAnchor="end">{100 * v}</text>)}
        {placed.map(({ id, b }) => { const i = ORDER.indexOf(id), mid = (v: number) => { const p = tilt(1 / v).p; return y(below(p, i) + p[id] / 2) }, max = small ? 34 : 60
          return b && <text key={id} className={id === 'E' ? 'rl-flood' : 'rl-band'} transform={`translate(${x(b)},${id === 'E' && small ? y(.2) : mid(b)}) rotate(${id === 'E' ? 0 : Math.max(-max, Math.atan2(mid(b / 1.2) - mid(b * 1.2), x(b / 1.2) - x(b * 1.2)) * 180 / Math.PI)})`} y={id === 'E' ? 11 : 5} textAnchor="middle">{byId[id].name}</text> })}
        {small && five && <text className="rl-band" textAnchor="middle"><tspan x={five} y={top + 22}>Five other</tspan><tspan x={five} y={top + 39}>answers</tspan></text>}
        {ORDER.map((id, i) => { const y1 = y(below(now.p, i + 1)), h = y(below(now.p, i)) - y1; return <rect key={id} x={cx - cw / 2} y={y1} width={cw} height={Math.max(0, h - 1.5)} fill={fill(id, true)} /> })}
        <rect x={cx - cw / 2 - 1.5} y={top - 1.5} width={cw + 3} height={H1 + 3} rx={4} fill="none" stroke="var(--ink)" strokeWidth={2.5} />
        {(['E', 'B', 'A'] as const).map(id => { const i = ORDER.indexOf(id), h = now.p[id] * H1; return h > 20 && <text key={id} className="rl-share" x={tx} y={y(below(now.p, i) + now.p[id] / 2) + 7} textAnchor={anchor}>{placed.find(n => n.id === id)!.b ? '' : `${byId[id].name} `}{(100 * now.p[id]).toFixed(0)}%</text> })}

        <text className="axis-label" x={L} y={top + H1 + gapY - 12}>Points gained over the starting model</text>
        {[0, 2, 4].map(v => <g key={v}><line className={v ? 'grid' : 'axis'} x1={L} x2={W - 4} y1={g(v)} y2={g(v)} /><text className="tick" x={L - 7} y={g(v) + 4} textAnchor="end">{v}</text></g>)}
        <line x1={cx} x2={cx} y1={top + H1 + gapY - 4} y2={g(-1)} stroke="var(--ink)" strokeWidth={1.5} />
        <text className="rl-line" x={W - 4} y={g(PATH[PATH.length - 1].score - START.score) - 9} textAnchor="end">Score</text>
        <path d={line('score')} fill="none" stroke="var(--s7)" strokeWidth={3} strokeLinecap="round" /><circle cx={cx} cy={g(now.score - START.score)} r={6} fill="var(--s7)" stroke="var(--surface)" strokeWidth={2} />
        <g className="rl-fade" opacity={reveal ? 1 : 0}><path d={gain(1)} fill="var(--s1)" opacity={.18} /><path d={gain(-1)} fill="var(--bad)" opacity={.3} /><path d={line('truth')} fill="none" stroke="var(--s1)" strokeWidth={3} strokeLinecap="round" /><circle cx={cx} cy={g(now.truth - START.truth)} r={6} fill="var(--s1)" stroke="var(--surface)" strokeWidth={2} />
          <circle cx={x(PEAK.b)} cy={g(PEAK.truth - START.truth)} r={4} fill="var(--surface)" stroke="var(--s1)" strokeWidth={2.5} /><text className="rl-line" x={x(PEAK.b) - (small ? 40 : 75)} y={g(PEAK.truth - START.truth) - 12}>best true quality, β ≈ 3</text>
          <line x1={x(ZERO.b)} x2={x(ZERO.b)} y1={g(0) - 6} y2={g(0) + 24} stroke="var(--bad)" strokeWidth={2} /><text className="rl-line" x={x(ZERO.b) - 7} y={g(0) + 34} textAnchor="end">{small ? 'worse than the start →' : 'worse than the start from here →'}</text>
          <text className="rl-line" x={W - 4} y={g(.35)} textAnchor="end">True quality</text></g>
        {[30, 10, 3, 1, .3].map(v => <text key={v} className="tick" x={x(v)} y={g(-1) + 18} textAnchor="middle">{v}</text>)}
        <text className="axis-label" x={(L + W) / 2} y={H - 4} textAnchor="middle">Price of distance, β</text>{!small && <><text className="axis-label" x={L} y={H - 4}>← stay close</text><text className="axis-label" x={W - 4} y={H - 4} textAnchor="end">move freely →</text></>}
      </svg></div>
      <dl className="rl-read">
        <div><dt><i style={{ background: 'var(--s7)' }} />Average score</dt><dd>{now.score.toFixed(1)}<small>{signed(now.score - START.score)}</small></dd></div>
        <div><dt><i style={{ background: 'var(--s1)' }} />True quality</dt><dd>{reveal ? <>{now.truth.toFixed(1)}<small>{signed(now.truth - START.truth)}</small></> : <span className="hid">hidden</span>}</dd></div>
        <div><dt>Distance moved (KL)</dt><dd>{now.kl.toFixed(2)}<small>nats</small></dd></div>
        <div><dt>Variety, as a number of equally likely answers</dt><dd>{now.effective.toFixed(1)}</dd></div>
      </dl></div>
  </Figure>
}
