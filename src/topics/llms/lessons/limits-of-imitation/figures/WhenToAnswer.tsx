import { useRef, useState } from 'react'
import { Figure, Segmented, Slider, useWidth } from '@/ui'
import './limits.css'

/** 100 questions in 20 bands of stated confidence, more of them near the ends. */
const COUNT = [9, 7, 6, 5, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 5, 6, 7, 7], BINS = COUNT.length
const TRUE_RATE = { honest: (s: number) => s, inflated: (s: number) => s * s }
type Kind = keyof typeof TRUE_RATE
/** How many in each band are answered correctly, carrying the remainder so that totals follow the true rate. */
const rights = (k: Kind) => { let carry = .5; return COUNT.map((n, i) => { const e = n * TRUE_RATE[k]((i + .5) / BINS) + carry, r = Math.min(n, Math.floor(e)); carry = e - r; return r }) }
const RIGHT = { honest: rights('honest'), inflated: rights('inflated') }
const pct = (v: number) => `${Math.round(100 * v)}%`, sign = (v: number) => `${v < 0 ? '−' : v > 0 ? '+' : ''}${+Math.abs(v).toFixed(1)}`

export function WhenToAnswer() {
  const [pen, setPen] = useState(1), [cut, setCut] = useState(.25), [kind, setKind] = useState<Kind>('honest'), [ref, width] = useWidth(), svg = useRef<SVGSVGElement>(null), held = useRef(false)
  const need = pen / (1 + pen), small = width < 560
  const L = small ? 70 : 104, R = small ? 10 : 22, W = Math.max(100, width - L - R), band = W / BINS, step = small ? 10 : 15, r = small ? 4.4 : 6.6
  const across = Math.max(1, Math.floor(band / step)), tall = Math.ceil(9 / across) * step, T = tall + 34, H = small ? 225 : 290, B = T + H, total = B + tall + (small ? 46 : 54)
  const X = (c: number) => L + c * W, Y = (share: number) => B - share * H, zero = Y(need)
  const right = RIGHT[kind], asked = COUNT.map((_, i) => (i + .5) / BINS >= cut)
  const nr = right.reduce((a, n, i) => a + (asked[i] ? n : 0), 0), na = COUNT.reduce((a, n, i) => a + (asked[i] ? n : 0), 0), score = nr - pen * (na - nr)
  const dots = COUNT.flatMap((n, i) => Array.from({ length: n }, (_, j) => {
    const ok = j < right[i], group = !asked[i] ? n : ok ? right[i] : n - right[i], at = asked[i] && !ok ? j - right[i] : j, row = Math.floor(at / across), inRow = Math.min(across, group - row * across)
    const x = X((i + .5) / BINS) + (at % across - (inRow - 1) / 2) * step, rows = Math.ceil(group / across)
    const y = !asked[i] ? zero + (row - (rows - 1) / 2) * step : ok ? T - 9 - row * step : B + 9 + row * step
    return { key: `${i}-${j}`, x, y, state: !asked[i] ? 'idk' : ok ? 'right' : 'wrong' }
  }))
  const curve = Array.from({ length: 41 }, (_, i) => i / 40), line = curve.map((s, i) => `${i ? 'L' : 'M'}${X(s)},${Y(TRUE_RATE[kind](s))}`).join('')
  const drag = (e: React.PointerEvent) => { const c = (e.clientX - svg.current!.getBoundingClientRect().left - L) / W; setCut(Math.abs(c - need) < .025 ? need : Math.max(0, Math.min(1, Math.round(c * 100) / 100))) }
  const slide = (c: number) => setCut(Math.round(c * 100) === Math.round(need * 100) ? need : c), left = need >= (small ? .55 : .5)
  const cx = X(cut), tick = (y: number, n: string, t: string) => <g transform={`translate(${L - 12},${y})`} className="li-shift"><text className="li-pt" textAnchor="end" dy=".1em">{n}</text><text className="tick" textAnchor="end" y={16}>{t}</text></g>
  return <Figure title="A penalty decides which guesses are worth making" illustrative="Simulated questions"
    caption="Drag the upright line: questions to its left get “I don’t know”. Stop at the rule’s mark, then change the penalty. At zero, no cut beats answering everything. Then inflate the confidence and see which answers the rule now accepts."
    controls={<><Slider label="Points lost for a wrong answer" value={pen} onChange={setPen} min={0} max={4} step={.25} /><Slider label="Answer only above confidence" value={cut} onChange={slide} min={0} max={1} step={.01} format={pct} />
      <Segmented label="Stated confidence" value={kind} onChange={setKind} options={[{ value: 'honest', label: 'Calibrated' }, { value: 'inflated', label: 'Inflated' }]} /></>}>
    <div className="li-read"><div className="big"><b>{sign(score)}</b><span>points on 100 questions</span></div><div><b className="r">{nr}</b><span>right</span></div><div><b className="w">{na - nr}</b><span>wrong</span></div><div><b>{100 - na}</b><span>“I don’t know”</span></div></div>
    <div ref={ref} className="li-field"><svg ref={svg} width={width} height={total} role="img" aria-label={`One hundred questions by confidence. Penalty ${pen}, answering above ${pct(cut)}: ${nr} right, ${na - nr} wrong, score ${sign(score)}`}
      onPointerDown={e => { held.current = true; e.currentTarget.setPointerCapture(e.pointerId); drag(e) }} onPointerMove={e => held.current && drag(e)} onPointerUp={() => { held.current = false }} onPointerCancel={() => { held.current = false }}>
      <defs><clipPath id="li-over"><rect className="li-shift" x={L} width={W} y={0} height={H} style={{ transform: `translateY(${zero - H}px)` }} /></clipPath><clipPath id="li-under"><rect className="li-shift" x={L} width={W} y={0} height={H * 2} style={{ transform: `translateY(${zero}px)` }} /></clipPath></defs>
      <path d={`${line}L${X(1)},${B + 600}L${X(0)},${B + 600}Z`} fill="var(--good)" opacity={.1} clipPath="url(#li-over)" />
      <path d={`${line}L${X(1)},${T - 600}L${X(0)},${T - 600}Z`} fill="var(--bad)" opacity={.1} clipPath="url(#li-under)" />
      <line x1={L} x2={X(1)} y1={T} y2={T} className="grid" /><line x1={L} x2={X(1)} y1={B} y2={B} className="grid" />
      {kind === 'inflated' && <line x1={X(0)} y1={B} x2={X(1)} y2={T} stroke="var(--ink-3)" strokeWidth={1.5} strokeDasharray="5 5" />}
      <path d={line} fill="none" stroke="var(--ink)" strokeWidth={2.5} />
      <line x1={L} x2={X(1)} y1={0} y2={0} stroke="var(--ink-2)" strokeWidth={1.5} className="li-shift" style={{ transform: `translateY(${zero}px)` }} />
      {tick(T, '+1', small ? 'right' : 'right answer')}{pen > 0 && <g className="li-shift" style={{ transform: `translateY(${zero}px)` }}>{tick(0, '0', small ? 'declined' : '“I don’t know”')}</g>}{tick(B, pen ? `−${pen}` : '0', small ? 'wrong' : pen ? 'wrong answer' : 'any other')}
      {dots.map(d => <circle key={d.key} r={r} className={`li-dot ${d.state}`} style={{ transform: `translate(${d.x}px,${d.y}px)` }} />)}
      <g style={{ transform: `translateX(${X(need)}px)` }}><line y1={T + 6} y2={zero - 5} stroke="var(--ink-2)" strokeWidth={1.5} strokeDasharray="2 4" /><circle cy={zero} r={5} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2.5} />
        <text className="li-rule" x={left ? -10 : 10} y={T + 20} textAnchor={left ? 'end' : 'start'}>{small ? `Rule: ${pct(need)}` : `The rule: answer from ${pct(need)} up`}</text></g>
      <g className="li-cut"><line x1={cx} x2={cx} y1={18} y2={total - 40} /><rect x={cx - 7} y={T + H * .78 - 18} width={14} height={36} rx={7} /><path d={`M${cx - 2},${T + H * .78 - 7}v14M${cx + 2},${T + H * .78 - 7}v14`} /></g>
      {[0, .25, .5, .75, 1].map(v => <text key={v} className="tick" x={X(v)} y={total - 24} textAnchor={v === 1 ? 'end' : 'middle'}>{pct(v)}</text>)}
      <text className="axis-label" x={X(.5)} y={total - 4} textAnchor="middle">Confidence the model states</text>
    </svg></div>
  </Figure>
}
