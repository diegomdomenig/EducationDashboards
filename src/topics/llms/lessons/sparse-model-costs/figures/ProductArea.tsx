import { useRef, useState } from 'react'
import { Figure, Segmented, Slider, useWidth } from '@/ui'
import { sig } from './model'
import './smc.css'

type Mode = 'none' | 'v4' | 'k3'
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x))
/** The gate factor is x times sigmoid(x). K3 caps x inside, so recover x from the factor by bisection. */
const inside = (gate: number) => { let a = 0, b = gate + 2; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (m * sigmoid(m) < gate) a = m; else b = m } return a }
/** The two factors after each design. */
const cap: Record<Mode, (value: number, gate: number) => [number, number]> = {
  none: (v, g) => [v, g],
  v4: (v, g) => [Math.min(v, 10), Math.min(g, 10)],
  k3: (v, g) => { const x = inside(g); return [25 * Math.tanh(v / 25), 4 * Math.tanh(x / 4) * sigmoid(x)] },
}
export function ProductArea() {
  const [mode, setMode] = useState<Mode>('v4'), [v, setV] = useState(58), [g, setG] = useState(31), [box, W] = useWidth(), svg = useRef<SVGSVGElement>(null)
  const wide = W >= 560, mx = wide ? 80 : 60, my = wide ? 40 : 50, L = 44, B = 46, T = 26, k = (W - L - 12) / mx, H = my * k, x = (n: number) => L + n * k, y = (n: number) => T + H - n * k
  const val = Math.min(v, mx), gate = Math.min(g, my), out = cap[mode](val, gate), a = val * gate, z = out[0] * out[1], cut = mode !== 'none' && val - out[0] > 25
  const drag = (e: React.PointerEvent) => { if (e.type === 'pointermove' && !e.buttons) return; const r = svg.current!.getBoundingClientRect(), cl = (n: number, m: number) => Math.max(1, Math.min(m, Math.round(n))); setV(cl((e.clientX - r.left - L) / k, mx)); setG(cl((T + H - e.clientY + r.top) / k, my)) }
  return <Figure title="Two large factors make an enormous product, unless each is capped" illustrative="Computed for chosen inputs"
    caption="Drag the corner. Far out, the product grows without limit, and both caps hold it at 100 or less. Then bring it close to the origin, to 2 by 2. The clamp leaves the product of 4 alone, and the smooth cap takes off about a tenth."
    controls={<div className="smc-ctl"><Segmented label="Cap" value={mode} onChange={setMode} options={[{ value: 'none', label: 'None' }, { value: 'v4', label: 'DeepSeek-V4 clamp' }, { value: 'k3', label: 'Kimi K3 smooth cap' }]} /><div><Slider label="Value" min={1} max={mx} value={val} onChange={setV} /><Slider label="Gate" min={1} max={my} value={gate} onChange={setG} /></div></div>}>
    <div className="smc-pair"><p>Product<b>{sig(a)}</b></p><p>{mode === 'none' ? 'With no cap' : 'After the cap'}<b className="hot">{sig(z)}</b></p></div>
    <div ref={box}><svg ref={svg} width={W} height={H + T + B} className="smc-plane" role="img" aria-label={`Value ${val} times gate ${gate} gives ${sig(a)}, ${sig(z)} after the cap`}>
      <rect x={L} y={T} width={mx * k} height={H} fill="var(--sunken)" onPointerDown={e => { (e.target as Element).setPointerCapture(e.pointerId); drag(e) }} onPointerMove={drag} />
      <g pointerEvents="none">
        {Array.from({ length: mx / 10 - 1 }, (_, i) => <line key={i} className="grid" x1={x(10 * i + 10)} x2={x(10 * i + 10)} y1={T} y2={T + H} />)}
        {Array.from({ length: my / 10 - 1 }, (_, i) => <line key={i} className="grid" x1={L} x2={x(mx)} y1={y(10 * i + 10)} y2={y(10 * i + 10)} />)}
        <rect x={x(0)} y={y(gate)} width={val * k} height={gate * k} fill={mode === 'none' ? 'var(--bad)' : 'color-mix(in oklab, var(--bad) 22%, var(--surface))'} />
        {mode !== 'none' && <rect x={x(0)} y={y(out[1])} width={out[0] * k} height={out[1] * k} fill="var(--accent)" style={{ transition: 'all .25s' }} />}
        {cut && gate > 14 && <text className="mark-label plain" x={x(val) - 16} y={y(gate) + 28} textAnchor="end">Cut off</text>}
        {cut && gate > 6 && <text className="mark-label plain" x={x(out[0]) + 10} y={y(out[1] / 2) + 5}>Passes on</text>}
        {Array.from({ length: mx / 20 + 1 }, (_, i) => <text key={i} className="tick" x={x(20 * i)} y={T + H + 18} textAnchor="middle">{20 * i}</text>)}
        {Array.from({ length: Math.floor(my / 20) }, (_, i) => <text key={i} className="tick" x={L - 9} y={y(20 * i + 20) + 4} textAnchor="end">{20 * i + 20}</text>)}
        <text className="axis-label" x={L + mx * k / 2} y={T + H + 40} textAnchor="middle">Value</text><text className="axis-label" x={4} y={14}>Gate</text>
        <circle cx={x(val)} cy={y(gate)} r={9} fill="var(--surface)" stroke="var(--ink)" strokeWidth={3} />
      </g>
    </svg></div>
  </Figure>
}
