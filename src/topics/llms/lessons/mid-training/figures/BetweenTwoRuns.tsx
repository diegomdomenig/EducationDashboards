import { useEffect, useMemo, useRef, useState } from 'react'
import { Shuffle } from 'lucide-react'
import { Button, Figure, prefersReducedMotion, rng, Slider, useWidth } from '@/ui'
import './mid.css'

type P = [number, number]
/** Two long valleys that cross. Ordinary text fixes y sharply and x loosely; maths fixes x sharply and y loosely. */
const FLAT = .12, MATHS: P = [3, 2.4], START: P = [.25, .12], N = 70, RATE = .24, NOISE = .8, MANY = 400
const general = ([x, y]: P) => .5 * (FLAT * x * x + y * y), maths = ([x, y]: P) => .5 * ((x - MATHS[0]) ** 2 + FLAT * (y - MATHS[1]) ** 2)
function run(keep: number, seed: number): P[] {
  const r = rng(seed), out: P[] = [START]; let [x, y] = START
  for (let i = 0; i < N; i++) {
    const eta = RATE * (1 - i / N), gx = keep * FLAT * x + (1 - keep) * (x - MATHS[0]), gy = keep * y + (1 - keep) * FLAT * (y - MATHS[1])
    x -= eta * (gx + NOISE * r.normal()); y -= eta * (gy + NOISE * r.normal()); out.push([x, y])
  }
  return out
}
const middle = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], mean = (ps: P[], f: (p: P) => number) => ps.reduce((s, p) => s + f(p), 0) / ps.length
const H = 470, S = 100, X = (x: number) => 290 + S * x, Y = (y: number) => 380 - S * y
const RINGS = [2.6, 1.7, 1, .5, .18]
const gem = (r: number) => `M0,${-r}L${r},0L0,${r}L${-r},0Z`, CROSS = 'M-9,0H9M0,-9V9'

export function BetweenTwoRuns() {
  const [box, width] = useWidth(), narrow = width < 520, left = narrow ? 215 : 0, W = narrow ? 480 : 860, unit = W / (width || W), fs = 13.5 * unit, m = narrow ? 1.25 : 1
  const [keep, setKeep] = useState(30), [pair, setPair] = useState(376), [u, setU] = useState(1), raf = useRef(0), q = keep / 100
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  const runs = useMemo(() => [run(q, 11 + 2 * pair), run(q, 12 + 2 * pair)], [q, pair]), ends = runs.map(r => r[N]), avg = middle(ends[0], ends[1])
  const many = useMemo(() => Array.from({ length: MANY }, (_, i) => run(q, 900 + i)[N]), [q]), pairs = useMemo(() => Array.from({ length: MANY / 2 }, (_, i) => middle(many[2 * i], many[2 * i + 1])), [many])
  const again = () => { setPair(pair + 1); cancelAnimationFrame(raf.current); if (prefersReducedMotion()) return; const t0 = performance.now(), tick = (now: number) => { const v = Math.min(1, Math.max(0, (now - t0) / 1600)); setU(v); if (v < 1) raf.current = requestAnimationFrame(tick) }; setU(0); raf.current = requestAnimationFrame(tick) }
  const k = Math.round(u * N), best: P = [(1 - q) * MATHS[0] / (q * FLAT + 1 - q), (1 - q) * FLAT * MATHS[1] / (q + (1 - q) * FLAT)], mix = (p: P) => q * general(p) + (1 - q) * maths(p)
  const rows = [['Ordinary text', general], ['Maths', maths], ['Mixture, above its best', (p: P) => mix(p) - mix(best)]] as const
  const valley = (c: P, tall: boolean, color: string) => RINGS.map(l => { const steep = Math.sqrt(2 * l) * S, flat = Math.sqrt(2 * l / FLAT) * S; return <ellipse key={l} cx={X(c[0])} cy={Y(c[1])} rx={tall ? steep : flat} ry={tall ? flat : steep} fill={color} fillOpacity={.07} stroke={color} strokeOpacity={.4} strokeWidth={1} /> })
  const at = (p: P) => `translate(${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)})`
  return <Figure title="Two runs, and the point between them" illustrative="Simulated in your browser"
    caption="Draw new pairs a few times: the average can lose to one of its runs. Over many pairs at 30%, it has about half the excess loss of one run. Then slide the ordinary text to zero and watch its loss rise."
    controls={<><Slider label="Ordinary text kept in the mixture" value={keep} onChange={v => { cancelAnimationFrame(raf.current); setU(1); setKeep(v) }} min={0} max={100} step={5} format={v => `${v}%`} /><Button onClick={again}><Shuffle size={15} />Two runs with new noise</Button></>}>
    <ul className="legend mt-key">
      <li><svg viewBox="-9 -9 18 18"><circle cx={-4} r={4.5} fill="var(--s1)" /><circle cx={4} r={4.5} fill="var(--s7)" /></svg>Two runs</li><li><svg viewBox="-9 -9 18 18"><path d={gem(8)} fill="var(--ink)" /></svg>Their average</li>
      <li><svg viewBox="-9 -9 18 18"><path d={CROSS} stroke="var(--ink)" strokeWidth={3} /></svg>Best point for the mixture</li><li><svg viewBox="-9 -9 18 18"><circle r={3.5} fill="var(--ink-3)" /></svg>Ends of 70 other runs</li>
    </ul>
    <div ref={box}><svg className="mt-map" style={{ ['--fs' as string]: `${fs}px` }} viewBox={`${left} 0 ${W} ${H}`} role="img" aria-label="Two crossing valleys of low loss, two training runs from one starting point, and the average of their end points">
      {valley([0, 0], false, 'var(--ink-3)')}{valley(MATHS, true, 'var(--s2)')}
      {many.slice(0, 70).map((p, i) => <circle key={i} transform={at(p)} r={2.6 * m} fill="var(--ink-3)" opacity={.7} />)}
      {runs.map((r, j) => <polyline key={j} points={r.slice(0, k + 1).map(p => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ')} fill="none" stroke={j ? 'var(--s7)' : 'var(--s1)'} strokeWidth={1.75} strokeOpacity={.6} strokeLinejoin="round" />)}
      <circle transform={at(START)} r={7 * m} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2.5} /><text className="dt mt-fs mt-halo" x={X(START[0])} y={Y(START[1]) + 14 + fs} textAnchor="middle">Checkpoint</text>
      {u === 1 && <line x1={X(ends[0][0])} y1={Y(ends[0][1])} x2={X(ends[1][0])} y2={Y(ends[1][1])} stroke="var(--ink)" strokeWidth={2} />}
      {runs.map((r, j) => <circle key={j} transform={at(r[k])} r={8.5 * m} fill={j ? 'var(--s7)' : 'var(--s1)'} stroke="var(--surface)" strokeWidth={2} />)}
      {u === 1 && <path d={gem(10.5 * m)} transform={at(avg)} fill="var(--ink)" stroke="var(--surface)" strokeWidth={2} />}
      <g transform={`${at(best)} scale(${1.25 * m})`} fill="none"><path d={CROSS} stroke="var(--surface)" strokeWidth={5} strokeLinecap="round" /><path d={CROSS} stroke="var(--ink)" strokeWidth={2.2} /></g>
      <text className="dt mt-fs" x={left + 14} y={H - 16}>{narrow ? 'Ordinary text' : 'Low loss on ordinary text'}</text><text className="dt mt-fs" x={X(3)} y={H - 16} textAnchor="middle">{narrow ? 'Maths' : 'Low loss on maths'}</text>
    </svg></div>
    <table className="mt-loss"><thead><tr><th>Mean loss over {MANY} runs</th><th>Checkpoint</th><th>One run</th><th>Average of two</th></tr></thead><tbody>{rows.map(([l, f]) => <tr key={l}><th>{l}</th><td>{f(START).toFixed(3)}</td><td>{mean(many, f).toFixed(3)}</td><td className="avg">{mean(pairs, f).toFixed(3)}</td></tr>)}</tbody></table>
  </Figure>
}
