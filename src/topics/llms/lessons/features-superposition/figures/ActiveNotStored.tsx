import { useState } from 'react'
import { Figure, Plot, Segmented, Slider } from '@/ui'
import './superposition.css'

const D = 5120, BIN = .02, LO = -1.5, HI = 2.5, FIRE = .5
const density = (z: number) => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI)
/** Upper tail of the standard normal (Numerical Recipes erfc, relative error below 1.2e-7). */
const tail = (z: number): number => {
  if (z < 0) return 1 - tail(-z)
  const x = z / Math.SQRT2, t = 1 / (1 + x / 2)
  return .5 * t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (.37409196 + t * (.09678418 + t * (-.18628806 + t * (.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-.82215223 + t * .17087277)))))))))
}
const active = (e: number) => e > Math.log10(D) - .006 ? D : +(10 ** e).toPrecision(2)
const say = (v: number) => v >= 100 ? (+v.toPrecision(2)).toLocaleString('en-US') : v >= 1 ? v.toFixed(0) : v >= .05 ? v.toFixed(1) : 'fewer than 0.1'
const xs = Array.from({ length: 401 }, (_, i) => LO + i * (HI - LO) / 400)

export function ActiveNotStored() {
  const [e, setE] = useState(Math.log10(150)), [stored, setStored] = useState(1e6), k = active(e), sd = Math.sqrt(k / D)
  const falsely = stored * tail(FIRE / sd), missed = k * tail(FIRE / sd)
  return <Figure title="What spoils the read-out is how many features are active" illustrative="Computed for random directions"
    caption="Red marks false detections. Lower the number active to 50 and they almost vanish. Raise it and the two humps run together. Store ten times more and the grey hump gets taller, with ten times the false detections, but no wider."
    controls={<><Slider label="Active at once" value={e} onChange={setE} min={1} max={Math.log10(D)} step={.01} format={v => active(v).toLocaleString('en-US')} />
      <Segmented label="Stored in 5,120 dimensions" options={[{ value: 1e5, label: '100,000' }, { value: 1e6, label: '1 million' }, { value: 1e7, label: '10 million' }]} value={stored} onChange={setStored} /></>}>
    <Plot label="Number of features at each read-out value, for active and inactive features" x={[LO, HI]} y={[.1, 1e7]} yLog height={380} margin={{ left: 58, top: 34, right: 10 }} xTicks={[-1, 0, 1, 2]} yTicks={[.1, 10, 1e3, 1e5, 1e7]} xLabel="Read-out (a feature that is on should read 1)" yLabel="Features per 0.02 of read-out" clip>
      {({ x, y, h }) => {
        const hump = (n: number, mean: number, from = LO) => { const p = xs.filter(v => v >= from - 1e-9).map(v => [v, Math.max(.1, n * BIN / sd * density((v - mean) / sd))]); return `M${x(p[0][0])},${h}${p.map(([a, b]) => `L${x(a).toFixed(1)},${y(b).toFixed(1)}`).join('')}V${h}z` }
        return <><path d={hump(stored, 0)} fill="var(--neutral)" /><path d={hump(stored, 0, FIRE)} fill="var(--bad)" opacity={.75} />
          <path d={hump(k, 1)} fill="var(--accent)" opacity={.82} stroke="var(--surface)" strokeWidth={2} />
          <line className="ref" x1={x(FIRE)} x2={x(FIRE)} y1={0} y2={h} /><text className="mark-label" x={x(FIRE) + 8} y={14}>fires above 0.5</text>
          <text className="mark-label" x={x(0)} y={y(stored * BIN / sd * .4) - 10} textAnchor="middle">off</text>
          <text className="mark-label" x={x(1)} y={y(Math.max(1, k * BIN / sd * .4)) - 10} textAnchor="middle">on</text></>
      }}
    </Plot>
    <dl className="sp-stats row"><div><dt>Typical interference, √(k/d)</dt><dd>{sd.toFixed(2)}</dd></div><div><dt>False detections</dt><dd>{say(falsely)}</dd></div><div><dt>Active features missed</dt><dd>{say(missed)} of {k.toLocaleString('en-US')}</dd></div></dl>
  </Figure>
}
