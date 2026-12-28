import { useState } from 'react'
import * as d3 from 'd3'
import { Figure, Plot, Slider, useWidth } from '@/ui'
import { C, saving, sig, totalPerActive } from './model'
import './smc.css'

const LOW = .008, BUDGET = 1e22, xs = d3.range(0, 1.0001, .02).map(t => LOW ** t), PAIR = .034
const pct = (a: number) => `${+(100 * a).toPrecision(2)}%`, part = (v: number) => v > .95 ? 'All' : `1/${sig(1 / v)}`
const math = (s: number) => Math.min(1, 1 / saving(s, BUDGET)), store = (s: number) => Math.max(1, totalPerActive(s) / saving(s, BUDGET))
export function EqualModels() {
  const [t, setT] = useState(.7), [box, W] = useWidth(), wide = W >= 600, a = LOW ** t
  return <Figure title="At equal loss, sparsity trades arithmetic for storage" illustrative="Formula, extended to 10²² FLOP"
    caption="Slide toward fewer active experts. Arithmetic falls quickly and then levels off, while storage keeps climbing. The dashed curves are predictions from smaller training runs. The rings are a real pair of models, the only test at this budget."
    source={{ label: 'Tian et al. (2025), equation 13 and section 5', url: 'https://arxiv.org/abs/2507.17702' }}
    controls={<Slider label="Experts active per token" value={t} min={0} max={1} step={.01} onChange={setT} format={v => pct(LOW ** v)} />}>
    <div ref={box} className="smc-two"><p><i style={{ background: C.store }} /><b>{sig(store(a))} ×</b> the weights to store</p><p><i style={{ background: C.math }} /><b>{part(math(a))}</b> of the arithmetic per token</p></div>
    <Plot label={`Relative to an equally good dense model, with ${pct(a)} of experts active: arithmetic ${sig(math(a))}, storage ${sig(store(a))}`} height={wide ? 380 : 340} x={[1, LOW]} y={[.09, 16]} xLog yLog margin={{ left: 58, right: 22 }} xTicks={wide ? [1, .5, .25, .125, .0625, .031, .0156, .008] : [1, .25, .0625, .0156]} xFormat={pct} yTicks={[.125, .25, .5, 1, 2, 4, 8, 16]} yFormat={v => v < 1 ? `1/${1 / v}` : `${v} ×`} xLabel="Share of experts active per token" yLabel="Relative to a dense model with the same loss">
      {({ x, y, w, h }) => {
        const line = (f: (s: number) => number) => d3.line<number>(s => x(s), s => y(f(s)))(xs)!, fill = (f: (s: number) => number) => d3.area<number>(s => x(s), y(1), s => y(f(s)))(xs)!
        return <>
          <path d={fill(store)} fill={C.store} opacity={.2} /><path d={fill(math)} fill={C.math} opacity={.2} />
          <line x2={w} y1={y(1)} y2={y(1)} stroke="var(--ink)" strokeWidth={1.5} /><text className="mark-label plain" x={w - 8} y={y(1) + 19} textAnchor="end">{wide ? 'The equally good dense model' : 'Dense model'}</text>
          <path d={line(store)} fill="none" stroke={C.store} strokeWidth={3} strokeDasharray="9 5" /><path d={line(math)} fill="none" stroke={C.math} strokeWidth={3} strokeDasharray="9 5" />
          <circle cx={x(a)} cy={y(store(a))} r={7} fill={C.store} stroke="var(--surface)" strokeWidth={2} /><circle cx={x(a)} cy={y(math(a))} r={7} fill={C.math} stroke="var(--surface)" strokeWidth={2} />
          {[17.5 / 6.1, .855 / 6.1].map(v => <circle key={v} cx={x(PAIR)} cy={y(v)} r={12} fill="none" stroke="var(--ink)" strokeWidth={1.75} />)}
          <text className="mark-label" x={x(PAIR) - 18} y={y(17.5 / 6.1) - 16} textAnchor="end">{wide ? 'Measured: 17.5B stored, against 6.1B' : '17.5B vs 6.1B stored'}</text>
          <text className="mark-label" x={x(PAIR) - 18} y={Math.min(h - 8, y(.855 / 6.1) + 16)} textAnchor="end">{wide ? 'Measured: 0.85B active, against 6.1B' : '0.85B vs 6.1B active'}</text>
        </>
      }}
    </Plot>
  </Figure>
}
