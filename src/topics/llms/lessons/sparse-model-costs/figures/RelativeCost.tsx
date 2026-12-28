import * as d3 from 'd3'
import { Figure, Plot, useWidth } from '@/ui'
import { C, pairRatio } from './model'

const xs = d3.range(0, 15.01, .05).map(v => 2 ** v)
export function RelativeCost() {
  const [box, W] = useWidth(), wide = W >= 600
  return <Figure title="Sparse is cheaper at both ends, and dearer in between" illustrative="Computed, same H100 and assumptions"
    caption="The sparse model's chip time per token, divided by that of the equally good dense model. The axis marks the two crossings, 12 and 425 tokens, and the peak at 148. Storage, idle chips and the network are not counted.">
    <div ref={box}><Plot label="Relative chip time per token: 0.14 at 1 token, 1 at 12 tokens, 2.9 at 148, 1 at 425, and 0.14 from about 3,000 tokens" height={wide ? 330 : 300} x={[1, 32768]} y={[.075, 5]} xLog yLog xTicks={wide ? [1, 12, 148, 425, 3000, 32768] : [1, 12, 148, 425, 3000]} yTicks={[.125, .25, .5, 1, 2, 4]} xFormat={v => v.toLocaleString('en-US')} yFormat={v => v < 1 ? `1/${1 / v}` : `${v} ×`} xLabel="Tokens per step" yLabel="Chip time per token, sparse relative to dense">
      {({ x, y, w }) => {
        const to1 = (f: (r: number) => number) => d3.area<number>(b => x(b), y(1), b => y(f(pairRatio(b))))(xs)!, mid = x(Math.sqrt(12 * 425))
        return <>
          <path d={to1(r => Math.min(1, r))} fill={C.sparse} opacity={.18} /><path d={to1(r => Math.max(1, r))} fill={C.dense} opacity={.22} />
          <line x2={w} y1={y(1)} y2={y(1)} stroke="var(--ink)" strokeWidth={2.5} /><text className="mark-label" x={w} y={y(1) - 9} textAnchor="end">Equal cost</text>
          <path d={d3.line<number>(b => x(b), b => y(pairRatio(b)))(xs)!} fill="none" stroke={C.sparse} strokeWidth={3} strokeLinejoin="round" />
          {[1, 148, 32768].map(b => <circle key={b} cx={x(b)} cy={y(pairRatio(b))} r={6} fill={C.sparse} stroke="var(--surface)" strokeWidth={2} />)}
          <text className="mark-label" x={x(148)} y={y(pairRatio(148)) - 14} textAnchor="middle">{wide ? 'Worst case: 2.9 ×' : 'Dense cheaper, up to 2.9 ×'}</text>
          {wide && <text className="mark-label" x={mid} y={y(1) - 12} textAnchor="middle">Dense is cheaper</text>}
          <text className="mark-label" x={x(1) + 14} y={y(.14) + 5}>One user: 0.14 ×</text>
          <text className="mark-label" x={w} y={y(.14) + 22} textAnchor="end">{wide ? 'Large service: 0.14 ×' : 'Large: 0.14 ×'}</text>
        </>
      }}
    </Plot></div>
  </Figure>
}
