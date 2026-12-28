import { useMemo, useState } from 'react'
import { Button, Figure, Slider, rng, useWidth } from '@/ui'
import './ts.css'

const N = 100, R = 8, REAL = .1, BELIEF = .13, MAX = 25
const cooled = (T: number) => T === 0 ? 0 : 1 / (1 + Math.exp(Math.log((1 - BELIEF) / BELIEF) / T))
/** Exact probability of k tails in 100 tosses, for k = 0..25. */
function binomial(p: number) { const out = [(1 - p) ** N]; for (let k = 1; k <= MAX; k++) out.push(out[k - 1] * (N - k + 1) / k * p / (1 - p)); return out }
const TRUE = binomial(REAL)

export function TwoCoins() {
  const [T, setT] = useState(1), [seed, setSeed] = useState(43), [ref, W] = useWidth(780), p = cooled(T), model = binomial(p)
  const u = useMemo(() => { const r = rng(seed); return Array.from({ length: 2 * R }, () => Array.from({ length: N }, r)) }, [seed])
  const small = W < 520, cw = W - 32, cell = cw / N, rh = 10, pitch = 13, gap = small ? .3 : 1
  const block = (rows: number[][], q: number, y0: number, color: string) => <g>{rows.map((r, i) => {
    const y = y0 + i * pitch; let d = ''; r.forEach((v, j) => { if (v < q) d += `M${j * cell} ${y}h${cell - gap}v${rh}h${gap - cell}z` })
    return <g key={i}><rect x={0} y={y} width={cw} height={rh} fill="var(--sunken)" /><path d={d} fill={color} /><text x={W} y={y + 9.5} textAnchor="end" style={{ fontSize: 12 }}>{r.filter(v => v < q).length}</text></g> })}</g>
  const a = 62, b = a + R * pitch + 32, top = b + R * pitch + 62, h = 150, floor = top + h, H = floor + 44
  const step = (W - 4) / (MAX + 1), X = (k: number) => 2 + (k + .5) * step, peak = Math.max(.15, ...model), Y = (v: number) => floor - v / peak * h
  const outline = `M${X(-.5)} ${floor}` + TRUE.map((v, k) => `V${Y(v)}H${X(k + .5)}`).join('') + `V${floor}`
  return <Figure title="Too many surprises, or none" illustrative="Simulated in your browser"
    controls={<><Slider label="Temperature of the model's coin" value={T} onChange={setT} min={0} max={1.2} step={.01} format={v => v.toFixed(2)} /><Button onClick={() => setSeed(seed + 1)}>New rows</Button></>}
    caption="Cool the model’s coin until its bars fill the outline of the real one, at about 0.87. Then go on to 0. Every row becomes the most probable one, which lies outside the range where nearly all real rows fall.">
    <div ref={ref}><svg className="ts-coin" width={W} height={H} style={{ display: 'block', overflow: 'visible' }} role="img" aria-label={`Rows of 100 coin tosses. Real coin: 10 tails expected per row. Model's coin: ${(100 * p).toFixed(1)} expected.`}>
      <text className="hd" x={0} y={12}>{small ? 'Most probable row: all heads' : 'The single most probable row: all heads'}</text><text x={W} y={12} textAnchor="end">tails</text><rect x={0} y={20} width={cw} height={rh} fill="var(--sunken)" stroke="var(--line-2)" /><text x={W} y={29.5} textAnchor="end" style={{ fontSize: 12 }}>0</text>
      <text x={0} y={a - 9}><tspan className="hd">Real coin</tspan><tspan dx={8}>expected 10 per row</tspan></text>{block(u.slice(0, R), REAL, a, 'var(--ink-2)')}
      <text x={0} y={b - 9}><tspan className="hd">Model’s coin</tspan><tspan dx={8}>expected {(100 * p).toFixed(1)} per row</tspan></text>{block(u.slice(R), p, b, 'var(--accent)')}
      <text className="hd" x={0} y={top - 32}>How many tails a row has</text>
      <rect x={X(4.5)} y={top - 20} width={11 * step} height={h + 20} fill="var(--sunken)" /><text x={X(10)} y={top - 6} textAnchor="middle">94% of real rows</text>
      {model.map((v, k) => <rect key={k} x={X(k) - step / 2 + 1} width={step - 2} y={Y(v)} height={floor - Y(v)} fill="var(--accent)" fillOpacity={.75} />)}
      <path d={outline} fill="none" stroke="var(--ink)" strokeWidth={2} />
      <line x1={0} x2={W} y1={floor} y2={floor} stroke="var(--line-2)" />
      {[0, 5, 10, 15, 20, 25].map(k => <text key={k} x={X(k)} y={floor + 18} textAnchor="middle">{k}</text>)}
      <path d={`M${X(0) - 5} ${floor + 24}h10l-5 -4z`} fill="var(--ink)" /><text x={0} y={floor + 38}>all heads</text>
      <g transform={`translate(${W - (small ? 78 : 98)},${top + 6})`}><rect width={14} height={12} y={-10} fill="var(--accent)" fillOpacity={.75} /><text x={20}>{small ? 'model' : 'model’s coin'}</text><path d="M0 21v-10h14v10" fill="none" stroke="var(--ink)" strokeWidth={2} /><text x={20} y={21}>{small ? 'real' : 'real coin'}</text></g>
    </svg></div>
  </Figure>
}
