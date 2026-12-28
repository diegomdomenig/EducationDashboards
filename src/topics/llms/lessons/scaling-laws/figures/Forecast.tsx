import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { Button, Figure, Plot, rng, Slider, useWidth } from '@/ui'
import { bestLoss, E } from './law'
import './scaling.css'

const X = [18, 18.5, 19, 19.5, 20, 20.5, 21], LATER = [22, 23, 24, 25]
function setup() {
  const r = rng(4), small = X.map(e => [e, bestLoss(10 ** e) + .012 * r.normal()] as [number, number]), large = LATER.map(e => [e, bestLoss(10 ** e) + .004 * r.normal()] as [number, number])
  // Least squares of log(loss - floor) on log C, for a given floor.
  const fit = (floor: number) => {
    const ys = small.map(p => Math.log(p[1] - floor)), mx = d3.mean(X)!, my = d3.mean(ys)!, k = d3.sum(X, (x, i) => (x - mx) * (ys[i] - my)) / d3.sum(X, x => (x - mx) ** 2)
    const f = (x: number) => floor + Math.exp(my + k * (x - mx)); return { floor, f, sse: d3.sum(small, p => (p[1] - f(p[0])) ** 2) }
  }
  return { small, large, straight: fit(0), floored: d3.range(0, 2.25, .005).map(fit).reduce((a, b) => b.sse < a.sse ? b : a) }
}
const FLOOR = 'var(--s8)'
/** Label heights, top to bottom, kept at least 19px apart and centred on the values they crowd around. */
function spread(ys: number[]) {
  const out = [...ys]
  for (let k = 0; k < 60; k++) for (let i = 1; i < out.length; i++) { const gap = 19 - (out[i] - out[i - 1]); if (gap > 0) { out[i] += gap / 2; out[i - 1] -= gap / 2 } }
  return out
}
export function Forecast() {
  const { small, large, straight, floored } = useMemo(setup, []), [guess, setGuess] = useState(2.2), [shown, setShown] = useState(false), [box, W] = useWidth()
  const ends = [{ name: 'You', v: guess, c: 'var(--accent)' }, ...(shown ? [{ name: 'Measured', v: large[3][1], c: 'var(--ink)' }, { name: 'With floor', v: floored.f(25), c: FLOOR }, { name: 'No floor', v: straight.f(25), c: 'var(--ink-2)' }] : [])].sort((a, b) => b.v - a.v)
  const path = (f: (x: number) => number, x: (v: number) => number, y: (v: number) => number) => d3.line<number>(e => x(10 ** e), e => y(f(e)))(d3.range(18, 25.01, .1))!
  return <Figure title="Forecast a run ten thousand times larger" illustrative="Simulated runs"
    caption="Set your forecast for $10^{25}$ FLOPs, then reveal the large runs and two power laws fitted to the small ones alone, with and without a floor. Compare how far each fit misses on the left with how far it misses on the right."
    controls={<><Slider label="Your forecast" value={guess} onChange={setGuess} min={1.2} max={2.4} step={.01} format={v => v.toFixed(2)} /><Button primary={!shown} onClick={() => setShown(!shown)}>{shown ? 'Hide the large runs' : 'Reveal the large runs'}</Button></>}>
    <div ref={box}><Plot x={[7e17, 1.6e25]} y={[1.1, 3.6]} xLog height={400} margin={{ right: W > 600 ? 124 : 106 }} yTicks={5} xTicks={W > 600 ? 8 : [1e18, 1e21, 1e25]} yFormat={v => v.toFixed(1)} xLabel="Training compute (FLOPs)" yLabel="Loss (nats per token)" label={`Loss of seven small runs. ${shown ? `Measured at 10^25: ${large[3][1].toFixed(2)}. Power law with floor predicts ${floored.f(25).toFixed(2)}; without, ${straight.f(25).toFixed(2)}.` : 'Large runs hidden.'} Your forecast: ${guess.toFixed(2)}.`}>
      {({ x, y, h, w }) => <>
        <rect x={x(10 ** 21.25)} width={w - x(10 ** 21.25)} height={h} fill="var(--sunken)" opacity={.7} />
        <text className="tick" x={x(10 ** 21.25) + 10} y={16}>{W > 600 ? 'Too expensive to try' : 'Too costly'}</text>
        {shown && <><line className="ref" x2={w} y1={y(E)} y2={y(E)} /><text className="mark-label" x={4} y={y(E) + 19}>True floor, {E.toFixed(2)}</text>
          <path d={path(straight.f, x, y)} fill="none" stroke="var(--ink-2)" strokeWidth={2} strokeDasharray="7 5" /><path d={path(floored.f, x, y)} fill="none" stroke={FLOOR} strokeWidth={3} />
          {large.map(p => <circle key={p[0]} cx={x(10 ** p[0])} cy={y(p[1])} r={6} fill="var(--ink)" stroke="var(--surface)" strokeWidth={2} />)}</>}
        {small.map(p => <circle key={p[0]} cx={x(10 ** p[0])} cy={y(p[1])} r={6} fill="var(--ink)" stroke="var(--surface)" strokeWidth={2} />)}
        <circle cx={x(1e25)} cy={y(guess)} r={9} fill="none" stroke="var(--accent)" strokeWidth={3.5} />
        {spread(ends.map(e => y(e.v))).map((ly, i) => <g key={ends[i].name}><path d={`M${x(1e25) + 11},${y(ends[i].v)}L${w + 14},${ly}`} stroke={ends[i].c} strokeWidth={1.5} fill="none" /><text className="mark-label" x={w + 19} y={ly + 4.5}>{ends[i].name} {ends[i].v.toFixed(2)}</text></g>)}
      </>}
    </Plot></div>
  </Figure>
}
