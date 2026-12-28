import { useState } from 'react'
import { Figure, rng, Slider, useWidth } from '@/ui'
import './superposition.css'

const STOPS = [3, 5, 10, 20, 50, 100, 200, 500, 1000, 2048, 5120, 12288], SPOKES = 260, TOL = .1
type Spoke = { first: number; side: number; rest: number[] }
/** By symmetry the angle to a fixed direction depends on a random vector's first coordinate and on the length of the rest. */
const spokes: Spoke[] = (() => {
  const r = rng(1)
  return Array.from({ length: SPOKES }, () => {
    const first = r.normal(); let sum = 0, have = 1
    // Sum of squares of the added coordinates: exact for small steps, its normal limit for large ones.
    return { first, side: r() < .5 ? -1 : 1, rest: STOPS.map(d => { const m = d - have; if (m > 200) sum += m + Math.sqrt(2 * m) * r.normal(); else for (let i = 0; i < m; i++) sum += r.normal() ** 2; have = d; return sum }) }
  })
})()
const deg = (v: number) => v * 180 / Math.PI

function Fan({ i, side }: { i: number; side: number }) {
  const cos = spokes.map(s => s.first / Math.sqrt(s.first ** 2 + s.rest[i])), inside = cos.filter(c => Math.abs(c) < TOL).length / SPOKES, small = side < 300, d = STOPS[i].toLocaleString('en-US')
  const R = side / 2 - 6, a = Math.asin(TOL), wedge = (s: number) => `M0,0L${s * R * Math.cos(a)},${-R * Math.sin(a)}A${R},${R} 0 0 ${s > 0 ? 1 : 0} ${s * R * Math.cos(a)},${R * Math.sin(a)}z`
  const tip = small ? 13 : 22
  return <div className="sp-fan"><svg viewBox={`${-side / 2} ${-side / 2} ${side} ${side}`} width={side} height={side} role="img" aria-label={`${SPOKES} random directions in ${d} dimensions, by angle to a reference`}>
    <circle r={R} fill="none" stroke="var(--line)" /><path d={wedge(1)} fill="var(--accent)" opacity={.13} /><path d={wedge(-1)} fill="var(--accent)" opacity={.13} />
    {spokes.map((s, k) => <g key={k} className="sp-spoke" style={{ transform: `rotate(${s.side * deg(Math.acos(cos[k]))}deg)`, color: Math.abs(cos[k]) < TOL ? 'var(--accent)' : 'var(--ink-3)' }}><line y2={-R} stroke="currentColor" strokeWidth={small ? .8 : 1.1} opacity={.45} /><circle cy={-R} r={small ? 2.2 : 3.4} fill="currentColor" /></g>)}
    <line y2={-R + tip} stroke="var(--surface)" strokeWidth={small ? 6 : 9} /><line y2={-R + tip} stroke="var(--ink)" strokeWidth={small ? 2.5 : 4} /><path d={`M0,${-R + 1}l${tip * .45},${tip}h${-tip * .9}z`} fill="var(--ink)" stroke="var(--surface)" strokeWidth={1.5} /><circle r={small ? 3.5 : 5} fill="var(--ink)" />
  </svg><p><b>{d} dimensions</b>{(100 * inside).toFixed(0)}% in the wedge</p></div>
}

export function RandomDirections() {
  const [ref, width] = useWidth(), [i, setI] = useState(STOPS.indexOf(5120)), gap = width < 560 ? 14 : 44, big = Math.min((width - gap) * .64, 500)
  return <Figure title="In high dimensions, random directions are almost all perpendicular" illustrative="Simulated in your browser"
    caption="Each spoke is a random direction, drawn at its true angle from the upright arrow. In the shaded wedge it is within 5.7° of perpendicular. Lower the dimension on the right and watch the spokes spread out."
    controls={<Slider label="Dimensions, right" value={i} onChange={setI} min={0} max={STOPS.length - 1} format={k => STOPS[k].toLocaleString('en-US')} />}>
    <div ref={ref} className="sp-fans" style={{ gap }}><Fan i={0} side={big * .56} /><Fan i={i} side={big} /></div>
  </Figure>
}
