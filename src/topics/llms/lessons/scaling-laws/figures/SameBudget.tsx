import * as d3 from 'd3'
import { Figure, Plot, useWidth } from '@/ui'
import './scaling.css'

const GOPHER = 280 * .3
const MODELS = [
  { name: 'Olmo 3 32B', n: 32, d: 5.5, c: 'var(--s7)', cost: '1.06 × 10²⁴' },
  { name: 'Chinchilla', n: 70, d: 1.4, c: 'var(--s3)', cost: '5.9 × 10²³' },
  { name: 'Gopher', n: 280, d: .3, c: 'var(--ink-3)', cost: '5.0 × 10²³' },
]
export function SameBudget() {
  const [ref, W] = useWidth(), wide = W > 600
  return <Figure title="Three training runs, drawn to scale" source={{ label: 'Chinchilla report, Table 1', url: 'https://arxiv.org/abs/2203.15556' }}
    caption="The area of each rectangle is what the run cost. Gopher and Chinchilla cost about the same. Olmo 3 32B had about twice as much to spend, and its model is the smallest of the three.">
    <div ref={ref}><Plot x={[0, 6]} y={[0, 300]} height={wide ? 430 : 380} xTicks={[0, 1, 2, 3, 4, 5, 6]} yTicks={[0, 100, 200, 300]} xFormat={v => v ? `${v}T` : '0'} yFormat={v => v ? `${v}B` : '0'} xLabel="Training tokens" yLabel="Parameters"
      label="Rectangles of parameters by tokens. Gopher: 280 billion by 0.3 trillion. Chinchilla: 70 billion by 1.4 trillion. Olmo 3 32B: 32 billion by 5.5 trillion.">
      {({ x, y, h }) => {
        const curve = d3.line<number>(d => x(d), d => y(GOPHER / d))(d3.range(GOPHER / 300, 6.001, .02))!
        return <>
          <path d={curve} fill="none" stroke="var(--ink-2)" strokeWidth={1.5} strokeDasharray="6 4" />
          {MODELS.map(m => <rect key={m.name} x={0} y={y(m.n)} width={x(m.d)} height={h - y(m.n)} fill={`color-mix(in oklab, ${m.c} 24%, var(--surface))`} fillOpacity={.86} stroke={m.c} strokeWidth={2.5} />)}
          <text className="sl-area" x={x(.3) + 14} y={y(280) + 14}>Gopher</text><text className="sl-sub" x={x(.3) + 14} y={y(280) + 32}>{wide ? '280B × 0.3T = 5.0 × 10²³ FLOPs' : '5.0 × 10²³ FLOPs'}</text>
          <text className="sl-area" x={x(1.4) + 14} y={y(70) - 26}>Chinchilla</text><text className="sl-sub" x={x(1.4) + 14} y={y(70) - 8}>{wide ? '70B × 1.4T = 5.9 × 10²³ FLOPs' : '5.9 × 10²³ FLOPs'}</text>
          <text className="sl-area" x={x(5.5)} y={y(32) - 26} textAnchor="end">Olmo 3 32B</text><text className="sl-sub" x={x(5.5)} y={y(32) - 8} textAnchor="end">{wide ? '32B × 5.5T = 1.06 × 10²⁴ FLOPs' : '1.06 × 10²⁴'}</text>
          <text className="sl-sub" x={x(.62)} y={y(158)}>{wide ? 'Same cost as Gopher everywhere on this curve' : 'Same cost as Gopher'}</text>
        </>
      }}
    </Plot></div>
  </Figure>
}
