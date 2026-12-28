import { useState } from 'react'
import * as d3 from 'd3'
import { Figure, Slider, useWidth } from '@/ui'
import './rlhf.css'

const X0 = .2, X1 = 1.8, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
function Side({ sign, rho, eps, onRho, small }: { sign: 1 | -1; small: boolean; rho: number; eps: number; onRho: (v: number) => void }) {
  const [box, W] = useWidth(400), axis = !small || sign < 0, H = small ? (axis ? 196 : 176) : 300, base = H - (axis ? 40 : 20), L = 4, R = W - 4, x = d3.scaleLinear([X0, X1], [L, R]), y = d3.scaleLinear(sign > 0 ? [.05, 1.95] : [-1.95, -.05], [base, 16])
  const f = (r: number) => Math.min(sign * r, sign * clamp(r, 1 - eps, 1 + eps)), edge = sign > 0 ? 1 + eps : 1 - eps
  const flat = sign > 0 ? rho >= edge : rho <= edge, tone = sign > 0 ? 'var(--s1)' : 'var(--s8)', [fa, fb] = sign > 0 ? [edge, X1] : [X0, edge], [la, lb] = sign > 0 ? [X0, edge] : [edge, X1]
  const seg = (a: number, b: number) => `M${x(a)},${y(f(a))}L${x(b)},${y(f(b))}`, px = x(rho), py = y(f(rho)), len = 58 * sign, words = x(fb) - x(fa) < 96 ? ['No push', 'here'] : ['No push here']
  const drag = (e: React.PointerEvent<SVGSVGElement>) => { if (e.type === 'pointermove' && !e.buttons) return; onRho(+clamp(x.invert(e.clientX - e.currentTarget.getBoundingClientRect().left), .5, 1.7).toFixed(2)) }
  return <div><h5>{sign > 0 ? 'Better than expected, advantage +1' : 'Worse than expected, advantage −1'}</h5>
    <p className="rl-state"><b>{flat ? 'No push' : sign > 0 ? 'Pushed up' : 'Pushed down'}</b><span>{flat ? 'it has moved far enough' : sign * (rho - 1) < -1e-9 ? 'it has moved the wrong way' : 'at full strength'}</span></p>
    <div ref={box}><svg width={W} height={H} className="rl-block rl-drag" onPointerDown={drag} onPointerMove={drag} role="img" aria-label={`Clipped objective for ${sign > 0 ? 'positive' : 'negative'} advantage. At ratio ${rho.toFixed(2)} the objective is ${f(rho).toFixed(2)}, ${flat ? 'flat, no push' : 'sloped, with a push'}`}>
      <rect x={x(fa)} y={12} width={x(fb) - x(fa)} height={base - 12} fill="var(--sunken)" rx={8} />{words.map((t, k) => <text key={t} className="axis-label" x={(x(fa) + x(fb)) / 2} y={base - 12 - 16 * (words.length - 1 - k)} textAnchor="middle">{t}</text>)}
      <line className="axis" x1={L} x2={R} y1={base} y2={base} /><line x1={x(1)} x2={x(1)} y1={12} y2={base} stroke="var(--line-2)" />
      <path d={`M${x(fa)},${y(sign * fa)}L${x(fb)},${y(sign * fb)}`} stroke="var(--ink-3)" strokeWidth={1.75} strokeDasharray="2 6" strokeLinecap="round" />
      <path d={seg(fa, fb)} stroke="var(--ink-3)" strokeWidth={5} strokeLinecap="round" /><path d={seg(la, lb)} stroke={tone} strokeWidth={5} strokeLinecap="round" />
      {!flat && <g className="rl-arrow"><path d={`M${px + 14 * sign},${py}h${len - 14 * sign}`} stroke="var(--ink)" strokeWidth={3.5} strokeLinecap="round" /><path d={`M${px + len + 12 * sign},${py}l${-14 * sign},-8v16z`} fill="var(--ink)" /></g>}
      <circle cx={px} cy={py} r={11} fill={flat ? 'var(--ink-3)' : tone} stroke="var(--surface)" strokeWidth={3} />
      {[.5, 1, 1.5].map(v => <text key={v} className="tick" x={x(v)} y={base + 18} textAnchor="middle">{v}</text>)}{axis && <text className="axis-label" x={W / 2} y={H - 3} textAnchor="middle">Probability now ÷ when sampled, ρ</text>}
    </svg></div></div>
}
export function ClippedPush() {
  const [rho, setRho] = useState(1.1), [eps, setEps] = useState(.2), [box, W] = useWidth(), small = W < 560
  return <Figure title="Gains stop counting at the edge, mistakes never do" illustrative="The PPO formula, computed"
    caption="Height is what the update is rewarded for; the arrow is the push on this answer. Drag either point. At 1.5 the good answer gets no push, and the bad one is still pushed all the way back."
    controls={<><Slider label="Probability ratio, ρ" value={rho} onChange={setRho} min={.5} max={1.7} step={.01} format={v => v.toFixed(2)} /><Slider label="Width of the band, ε" value={eps} onChange={setEps} min={.05} max={.4} step={.05} format={v => v.toFixed(2)} /></>}>
    <div className="rl-two" ref={box}><Side sign={1} rho={rho} eps={eps} onRho={setRho} small={small} /><Side sign={-1} rho={rho} eps={eps} onRho={setRho} small={small} /></div>
    <p className="rl-under">Dotted: the objective without clipping.</p>
  </Figure>
}
