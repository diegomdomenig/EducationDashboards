import { useState } from 'react'
import * as d3 from 'd3'
import { Figure, Plot, Slider } from '@/ui'
import { sigmoid } from './model'
import './reward.css'

const N = 20, X: [number, number] = [-1.5, 7], GS = d3.range(X[0], X[1] + .01, .05)

export function GapFromUpsets() {
  const [k, setK] = useState(2), best = Math.log((N - k) / k)
  const ll = (g: number) => (N - k) * Math.log(sigmoid(g)) + k * Math.log(sigmoid(-g)), top = k ? ll(best) : 0, like = (g: number) => Math.exp(ll(g) - top)
  return <Figure title="Upsets set the size of the gap" illustrative="Invented choices, exact calculation"
    caption="The curve shows how well each possible gap explains twenty choices between the same two answers. Move the slider to zero: the peak disappears, because a larger gap always explains the choices a little better."
    controls={<Slider label="Times padded won, out of 20" value={k} onChange={setK} min={0} max={10} />}>
    <div className="rm-votes" role="img" aria-label={`Small case first won ${N - k} times, padded ${k} times`}>
      <span>Small case first won {N - k}</span><div>{Array.from({ length: N }, (_, i) => <i key={i} style={{ background: i < N - k ? 'var(--s4)' : 'var(--s2)' }} />)}</div><span>Padded won {k}</span>
    </div>
    <Plot label={k ? `Likelihood of the gap, highest at ${best.toFixed(1)}` : 'Likelihood of the gap, rising without a peak'} x={X} y={[0, 1.22]} height={300} margin={{ left: 34, right: 8 }} xTicks={[0, 1, 2, 3, 4, 5, 6, 7]} yTicks={[0, .5, 1]} xLabel="Gap in score between small case first and padded" yLabel="Likelihood of the choices, best fit = 1">
      {({ x, y, w, h }) => <>
        <path d={d3.area<number>(g => x(g), h, g => y(like(g)))(GS)!} fill="var(--accent)" opacity={.16} />
        <path d={d3.line<number>(g => x(g), g => y(like(g)))(GS)!} fill="none" stroke="var(--accent)" strokeWidth={3} />
        {k ? <><line x1={x(best)} x2={x(best)} y1={y(1)} y2={h} stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="2 4" /><circle cx={x(best)} cy={y(1)} r={8} fill="var(--accent)" stroke="var(--surface)" strokeWidth={3} />
          <text className="rm-huge" x={x(best)} y={y(1) - 17} textAnchor="middle">{Math.abs(best).toFixed(1)}</text></>
          : <text className="rm-huge" x={w - 6} y={y(1) - 14} textAnchor="end">No best gap</text>}
      </>}
    </Plot>
  </Figure>
}
