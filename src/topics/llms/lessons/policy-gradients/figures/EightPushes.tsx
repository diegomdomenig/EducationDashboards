import { useState } from 'react'
import { Button, Figure, Plot, Slider } from '@/ui'
import { ExplanationName, MEAN_RATING } from './explanations'
import { dot, P0, R, RANKED, signed } from './shared'
import './policy.css'

/** Sampling y gives the update (r − b)(one-hot(y) − π) on the eight logits. This is its component on y's own logit. */
const own = (y: number, b: number) => (R[y] - b) * (1 - P0[y])
const mean = P0.map((p, i) => p * (R[i] - MEAN_RATING))
const sumSq = dot(P0, P0), gradSq = dot(mean, mean)
const variance = (b: number) => P0.reduce((s, p, y) => s + p * (R[y] - b) ** 2 * (1 - 2 * p + sumSq), 0) - gradSq
const LO = -7.5, HI = 8.5, at = (v: number) => 100 * (v - LO) / (HI - LO)
const curve = Array.from({ length: 101 }, (_, i) => i / 10)

export function EightPushes() {
  const [b, setB] = useState(0), v = variance(b)
  return <Figure title="The baseline changes what each sample does and leaves the average alone" illustrative="Computed from the invented ratings"
    caption="With no baseline, every sampled answer pushes itself up, even the worst. Set the baseline to the average: answers rated below it now push themselves down, and most bars shrink. The upright marks have not moved."
    controls={<><Slider label="Baseline subtracted from every rating" value={b} onChange={setB} min={0} max={10} step={.01} format={x => x.toFixed(2)} /><Button onClick={() => setB(+MEAN_RATING.toFixed(2))}>Set to the average, 5.54</Button><Button onClick={() => setB(0)}>No baseline</Button></>}>
    <div className="pg-push">
      <div className="pg-own">
        <div className="head"><span>If sampled</span><span className="dirs"><span style={{ right: `${100 - at(0)}%` }}>← less likely</span><span style={{ left: `${at(0)}%` }}>more likely →</span></span><span /></div>
        {RANKED.map((e, i) => { const p = own(i, b); return <div key={e.id}><span><ExplanationName id={e.id} /><small>rated {e.rating}</small></span>
          <span className="track"><hr style={{ left: `${at(0)}%` }} /><i style={{ left: `${at(Math.min(0, p))}%`, width: `${at(Math.abs(p)) - at(0)}%`, background: `var(${p > 0 ? '--s1' : '--s8'})`, borderRadius: p > 0 ? '0 4px 4px 0' : '4px 0 0 4px' }} /><b style={{ left: `${at(mean[i])}%` }} /></span>
          <em>{signed(p, 1)}</em></div> })}
        <p className="key"><b />Average push on that answer, over all eight possible samples</p>
      </div>
      <div><h5>Variance of a one-sample update: {v.toFixed(1)}</h5>
        <Plot label="Variance of a one-sample update against the baseline" x={[0, 10]} y={[0, 32]} height={344} xTicks={5} yTicks={4} margin={{ left: 34, top: 10, right: 10 }} xLabel="Baseline">
          {({ x, y, h }) => <>
            <line className="ref" x1={x(MEAN_RATING)} x2={x(MEAN_RATING)} y1={y(20)} y2={h} /><text className="mark-label" x={x(MEAN_RATING)} y={y(20) - 9} textAnchor="middle">Average rating</text>
            <path d={curve.map((c, i) => `${i ? 'L' : 'M'}${x(c)},${y(variance(c))}`).join('')} fill="none" stroke="var(--ink-2)" strokeWidth={2} />
            <circle cx={x(b)} cy={y(v)} r={7} fill="var(--accent)" stroke="var(--surface)" strokeWidth={2} />
          </>}
        </Plot></div>
    </div>
  </Figure>
}
