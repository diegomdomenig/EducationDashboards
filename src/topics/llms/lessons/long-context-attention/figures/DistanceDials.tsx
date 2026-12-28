import { useState } from 'react'
import { Figure, Segmented, Slider } from '@/ui'
import './lca.css'

const DIM = 128, TRAINED = 8192, TAU = 2 * Math.PI
const PAIRS = [{ i: 0, name: 'Fastest pair' }, { i: 40, name: 'A middle pair' }, { i: 63, name: 'Slowest pair' }]
const pt = (a: number, r: number) => [100 + r * Math.sin(a), 100 - r * Math.cos(a)]
/** ring or wedge from angle a, sweeping s radians clockwise */
const sweep = (a: number, s: number, r: number) => { const f = Math.min(s, TAU - 1e-3), [x, y] = pt(a, r), [X, Y] = pt(a + f, r); return `M${x} ${y}A${r} ${r} 0 ${+(f > Math.PI)} 1 ${X} ${Y}` }
const deg = (r: number) => { const d = r * 360 / TAU; return `${d >= 10 ? d.toFixed(0) : d >= .1 ? d.toFixed(1) : d.toFixed(d >= .001 ? 3 : 4)}°` }
const turns = (n: number) => n >= 1e6 ? `${(n / 1e6).toFixed(1)} million` : n >= 100 ? (+n.toPrecision(2)).toLocaleString('en-US') : n.toFixed(1)

export function DistanceDials() {
  const [pos, setPos] = useState(0), [g, setG] = useState(26), [fix, setFix] = useState<'none' | 'squeeze' | 'slow'>('none')
  const gap = Math.round(2 ** (g / 2)), base = fix === 'slow' ? 5e5 : 1e4, k = fix === 'squeeze' ? 4 : 1
  return <Figure title="The angle knows the distance" illustrative="Computed"
    caption="Move both tokens: the hands turn, the angle between them stays. Then stretch the distance past 8,192. The slowest pair leaves the trained arc. Try each remedy and see what it does to the other dials."
    controls={<><Slider label="Distance apart" value={g} onChange={setG} min={0} max={30} format={() => gap.toLocaleString('en-US')} />
      <Slider label="Move both tokens by" value={pos} onChange={setPos} min={0} max={20000} step={1} format={v => v.toLocaleString('en-US')} />
      <Segmented label="Remedy" options={[{ value: 'none', label: 'None' }, { value: 'squeeze', label: 'Squeeze by 4' }, { value: 'slow', label: 'Slower rotations' }]} value={fix} onChange={setFix} /></>}>
    <div className="lca-dials">{PAIRS.map(({ i, name }) => {
      const w = base ** (-2 * i / DIM) / k, key = w * pos, diff = w * gap, shown = diff % TAU, trained = Math.min(TAU, (fix === 'squeeze' ? w * k : w) * TRAINED), out = shown > trained * 1.0001 && trained < TAU, tone = out ? 'var(--warn)' : 'var(--accent)'
      const [kx, ky] = pt(key, 74), [qx, qy] = pt(key + shown, 74), [wx, wy] = pt(key, 46)
      return <div key={i}><svg viewBox="0 0 200 200" role="img" aria-label={`${name}: angle ${deg(shown)}${out ? ', outside the trained range' : ''}`}>
        <circle cx={100} cy={100} r={90} fill="none" stroke="var(--line)" strokeWidth={9} />
        <path d={sweep(key, trained, 90)} fill="none" stroke="color-mix(in oklab, var(--accent) 45%, var(--surface))" strokeWidth={9} />
        <path d={`M100 100L${wx} ${wy}${sweep(key, shown, 46).replace('M', 'L')}Z`} fill={tone} opacity={.24} />
        <line x1={100} y1={100} x2={kx} y2={ky} stroke="var(--ink-3)" strokeWidth={5} strokeLinecap="round" />
        <line x1={100} y1={100} x2={qx} y2={qy} stroke={tone} strokeWidth={5} strokeLinecap="round" /><circle cx={100} cy={100} r={6} fill="var(--ink)" />
      </svg><p><b>{name}: {deg(shown)}</b>{out ? 'Outside the angles seen in training' : trained >= TAU * .999 ? 'Every angle was seen in training' : 'Inside the trained arc'}<br />One turn: {turns(TAU / w)} tokens<br />Neighbours: {deg(w)} apart</p></div> })}</div>
    <ul className="lca-key"><li><svg width={20} height={16} aria-hidden><path d="M2 8H18" stroke="var(--ink-3)" strokeWidth={4} strokeLinecap="round" /></svg>Key (earlier token)</li><li><svg width={20} height={16} aria-hidden><path d="M2 8H18" stroke="var(--accent)" strokeWidth={4} strokeLinecap="round" /></svg>Query (later token)</li><li><svg width={20} height={16} aria-hidden><path d="M2 12Q10 0 18 12" fill="none" stroke="color-mix(in oklab, var(--accent) 45%, var(--surface))" strokeWidth={5} /></svg>Angles seen when training on 8,192 tokens</li><li><svg width={20} height={16} aria-hidden><path d="M2 8H18" stroke="var(--warn)" strokeWidth={4} strokeLinecap="round" /></svg>Query outside those angles</li></ul>
  </Figure>
}
