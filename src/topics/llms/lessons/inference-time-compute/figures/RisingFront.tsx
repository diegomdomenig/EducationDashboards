import { useMemo, useState } from 'react'
import { Figure, Segmented, Slider, useWidth } from '@/ui'
import './itc.css'

const N = 100, DECADES = [1, 10, 100, 1000, 10000], TOP = 34
/** Inverse normal CDF (Acklam's central and tail fits, enough for a drawing). */
function inv(p: number): number {
  if (p > .5) return -inv(1 - p)
  const t = Math.sqrt(-2 * Math.log(p))
  return -(t - (2.515517 + .802853 * t + .010328 * t * t) / (1 + 1.432788 * t + .189269 * t * t + .001308 * t ** 3))
}
/** Success rates of 100 invented problems, easiest first: a wide logit-normal spread. */
const SPREAD = Array.from({ length: N }, (_, i) => 1 / (1 + Math.exp(5 + 4 * inv((i + .5) / N))))
const MEAN = SPREAD.reduce((a, b) => a + b) / N, EQUAL = SPREAD.map(() => MEAN)
const solved = (p: number, k: number) => 1 - (1 - p) ** k

const share = (ps: number[], k: number) => `${(100 * ps.reduce((a, p) => a + solved(p, k), 0) / N).toFixed(0)}%`

export function RisingFront() {
  const [e, setE] = useState(2), [mix, setMix] = useState<'spread' | 'equal'>('spread'), [ref, W] = useWidth()
  const k = Math.round(10 ** e), spread = mix === 'spread', ps = spread ? SPREAD : EQUAL, wide = W > 600, H = wide ? 300 : 230, cw = W / N, gap = wide ? 1.5 : 0, count = k.toLocaleString('en-US')
  const front = (d: number) => SPREAD.map((p, i) => `${i ? 'L' : 'M'}${((i + .5) * cw).toFixed(1)},${(H * (1 - solved(p, d))).toFixed(1)}`).join('')
  const fronts = useMemo(() => DECADES.map((d, i) => { const at = SPREAD.findIndex(p => solved(p, d) < .93)
    return { d, x: i ? (at + .5) * cw : 0, tip: ((i ? at : 0) + .5) * cw, y: H * (1 - solved(SPREAD[i ? at : 0], d)), path: front(d), name: i ? (wide || d < 1000 ? d.toLocaleString('en-US') : `${d / 1000}K`) : wide ? '1 attempt' : '1' } }), [cw, H, wide])
  return <Figure title="Each tenfold increase in attempts solves about the same number of new problems" illustrative="Invented problems, exact formula"
    caption="One bar per problem. Its height is the chance that some attempt is right. Each curve shows the bars at the number of attempts marked on it, and the curves are roughly evenly spaced. Set all problems equal and a hundred attempts solve everything."
    controls={<><Slider label="Attempts per problem" value={e} onChange={setE} min={0} max={4} step={.25} format={v => Math.round(10 ** v).toLocaleString('en-US')} />
      <Segmented label="Difficulty of the problems" options={[{ value: 'spread', label: 'Spread out' }, { value: 'equal', label: 'All equal' }]} value={mix} onChange={setMix} /></>}>
    <div className="itc-read"><strong>{share(ps, k)}</strong><span>{spread ? `pass@${count}, the average height of the bars` : `pass@${count} if all are equal, against ${share(SPREAD, k)} if spread out (outline)`}</span></div>
    <div ref={ref}><svg width={W} height={TOP + H + 26} role="img" aria-label={`One hundred problems. With ${count} attempts, pass at k is ${share(ps, k)}.`} style={{ display: 'block' }}>
      <g transform={`translate(0,${TOP})`}>
        {ps.map((p, i) => <g key={i}><rect x={i * cw} width={cw - gap} height={H} fill="var(--sunken)" /><rect className="itc-bar" x={i * cw} width={cw - gap + (gap ? 0 : .3)} height={H} fill="var(--s1)" style={{ transform: `translateY(${H * (1 - solved(p, k))}px) scaleY(${solved(p, k)})` }} /></g>)}
        {spread ? fronts.map(f => { const on = f.d === k
          return <g key={f.d}><path d={f.path} fill="none" stroke="var(--ink)" strokeWidth={on ? 2.5 : 1} opacity={on ? 1 : .4} /><line x1={f.tip} x2={f.tip} y1={-9} y2={f.y} stroke="var(--ink)" strokeWidth={on ? 2 : 1} opacity={on ? 1 : .5} />
            <text className="itc-dec" x={f.x} y={-15} textAnchor={f.x ? 'middle' : 'start'} style={on ? { fontWeight: 700, fill: 'var(--ink)' } : undefined}>{f.name}</text></g> })
          : <path d={front(k)} fill="none" stroke="var(--ink)" strokeWidth={2} />}
        {spread ? <><text className="tick" x={0} y={H + 19}>Easiest problem</text><text className="tick" x={W} y={H + 19} textAnchor="end">Hardest problem</text></> : <text className="tick" x={0} y={H + 19}>100 problems, each solved in {(100 * MEAN).toFixed(0)}% of attempts</text>}
      </g>
    </svg></div>
  </Figure>
}
