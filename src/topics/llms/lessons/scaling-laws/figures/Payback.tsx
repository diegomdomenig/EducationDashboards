import { useState } from 'react'
import * as d3 from 'd3'
import { Figure, Plot, PlotTip } from '@/ui'
import { big, flops, loss, tokensToMatch } from './law'
import './scaling.css'

const TARGET = loss(70e9, 1.4e12)
const MODELS = [{ n: 70e9, c: 'var(--s6)' }, { n: 30e9, c: 'var(--s4)' }, { n: 20e9, c: 'var(--s5)' }].map(m => { const d = m.n === 70e9 ? 1.4e12 : tokensToMatch(m.n, TARGET); return { ...m, d, train: 6 * m.n * d } })
const total = (m: typeof MODELS[number], t: number) => m.train + 2 * m.n * t
const cross = (a: number, b: number) => (MODELS[b].train - MODELS[a].train) / (2 * (MODELS[a].n - MODELS[b].n))
const CUT = [1e11, cross(0, 1), cross(1, 2), 1e15], TS = d3.range(11, 15.001, .04).map(e => 10 ** e)
export function Payback() {
  const [t, setT] = useState<number | null>(null)
  return <Figure title="Three models with the same predicted loss" illustrative="Computed from a published fit" source={{ label: 'Epoch AI refit', url: 'https://arxiv.org/abs/2404.10102' }}
    caption="Each line starts at the cost of training and turns upward once serving costs more. The thick line is the cheapest choice. Notice that the best size falls with use, while the loss stays the same.">
    <Plot x={[1e11, 1e15]} y={[2.5e23, 2e26]} xLog yLog height={420} margin={{ right: 24 }} xTicks={[1e11, 1e12, 1e13, 1e14, 1e15]} xFormat={v => v >= 1e15 ? '1,000T' : big(v)} yTicks={[1e24, 1e25, 1e26]} yFormat={flops} xLabel="Tokens read and written over the model’s lifetime" yLabel="Training plus serving (FLOPs)" onHover={p => setT(p?.x ?? null)}
      label={`Total compute against tokens served. The 30B model becomes cheaper than the 70B after ${big(CUT[1])} tokens, and the 20B cheaper than the 30B after ${big(CUT[2])}.`}
      overlay={({ w, h }) => t !== null && <PlotTip x={0} y={h * .3} w={w}><b>{big(t)} tokens served</b>{MODELS.map(m => <span key={m.n}><i style={{ background: m.c }} />{big(m.n)}<em>{flops(total(m, t))}</em></span>)}</PlotTip>}>
      {({ x, y, w, h }) => {
        const line = (m: typeof MODELS[number], ts: number[]) => d3.line<number>(v => x(v), v => y(total(m, v)))(ts)!
        return <>
          {CUT.slice(1, 3).map((c, i) => <g key={c}><line x1={x(c)} x2={x(c)} y1={0} y2={h} stroke="var(--line-2)" /></g>)}
          {MODELS.map((m, i) => <text key={m.n} className="sl-area" x={(x(CUT[i]) + x(CUT[i + 1])) / 2} y={14} textAnchor="middle">{big(m.n)}{w > 500 && ' is cheapest'}</text>)}
          {MODELS.map(m => <path key={m.n} d={line(m, TS)} fill="none" stroke={m.c} strokeWidth={2} opacity={.75} />)}
          {MODELS.map((m, i) => <path key={m.n} d={line(m, [CUT[i], ...TS.filter(v => v > CUT[i] && v < CUT[i + 1]), CUT[i + 1]])} fill="none" stroke={m.c} strokeWidth={8} strokeLinecap="round" />)}
          {CUT.slice(1, 3).map((c, i) => <g key={c}><circle cx={x(c)} cy={y(total(MODELS[i], c))} r={6} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2} /><text className="sl-sub" x={x(c) + 12} y={y(total(MODELS[i], c)) + 26}>{big(c)}</text></g>)}
          {MODELS.map((m, i) => <text key={m.n} className="sl-sub" x={4} y={y(m.train) + (i === 0 ? 24 : -12)}>{big(m.n)} {w > 500 ? 'trained on' : 'on'} {big(m.d)}</text>)}
          {t !== null && <><line x1={x(t)} x2={x(t)} y1={26} y2={h} stroke="var(--ink-3)" />{MODELS.map(m => <circle key={m.n} cx={x(t)} cy={y(total(m, t))} r={5} fill={m.c} stroke="var(--surface)" strokeWidth={2} />)}</>}
        </>
      }}
    </Plot>
  </Figure>
}
