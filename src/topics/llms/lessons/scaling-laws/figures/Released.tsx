import { Figure, Legend, Plot, useWidth } from '@/ui'
import './scaling.css'

const ERA = ['var(--ink-3)', 'var(--s3)', 'var(--s7)']
type M = { name: string; n: number; d: number; era: number; dx?: number; dy?: number; end?: boolean; plus?: boolean }
const MODELS: M[] = [
  { name: 'GPT-3', n: 175e9, d: 3e11, era: 0, dx: -30, dy: 26 }, { name: 'Gopher', n: 280e9, d: 3e11, era: 0, dx: -4, dy: -14 }, { name: 'MT-NLG', n: 530e9, d: 2.7e11, era: 0, dx: 0, dy: 26, end: false },
  { name: 'Chinchilla', n: 70e9, d: 1.4e12, era: 1, dy: 18 }, { name: 'Llama 2 70B', n: 70e9, d: 2e12, era: 1, end: true, dx: -12, dy: -4 }, { name: 'Llama 2 7B', n: 7e9, d: 2e12, era: 1, dx: -4, dy: 26 },
  { name: 'Olmo 3 7B', n: 7e9, d: 5.93e12, era: 2, dx: 2, dy: 26 }, { name: 'Llama 3 8B', n: 8e9, d: 15e12, era: 2, plus: true }, { name: 'Olmo 3 32B', n: 32e9, d: 5.5e12, era: 2 }, { name: 'Llama 3 405B', n: 405e9, d: 15.6e12, era: 2, end: true, dx: -4, dy: -14 },
]
const NARROW: Record<string, Partial<M>> = { 'GPT-3': { end: true, dx: -12, dy: 4 }, 'MT-NLG': { end: true, dx: 8 }, 'Olmo 3 32B': { dx: -4, dy: -14 }, 'Llama 3 8B': { dx: 14, dy: -4 }, 'Llama 2 70B': { end: true, dx: 14, dy: -14 } }
const X: [number, number] = [4e9, 1e12], Y: [number, number] = [1e11, 4e13]
export function Released() {
  const [ref, W] = useWidth(), wide = W > 600
  return <Figure title="Small models moved furthest past the compute-optimal line" source={{ label: 'Chinchilla report, Table 1, for the early models', url: 'https://arxiv.org/abs/2203.15556' }}
    caption="The number beside each name is its tokens per parameter. Compare the two Llama 2 models, then find the models furthest above the line. The arrow marks a count published only as “15T+”.">
    <Legend items={['Before 2022', '2022 and 2023', '2024 and later'].map((label, i) => ({ label, color: ERA[i] }))} />
    <div ref={ref}><Plot x={X} y={Y} xLog yLog clip={false} height={wide ? 480 : 440} margin={{ right: wide ? 70 : 16 }} xTicks={[1e10, 1e11, 1e12]} yTicks={[1e11, 1e12, 1e13]} xLabel="Parameters" yLabel="Training tokens" label={`Released models by parameters and training tokens: ${MODELS.map(m => `${m.name} ${m.n / 1e9}B, ${m.d / 1e12}T`).join('; ')}.`}>
      {({ x, y, w }) => <>
        {(wide ? [2, 20, 200, 2000] : [20]).map(k => { const a = Math.max(X[0], Y[0] / k), b = Math.min(X[1], Y[1] / k), main = k === 20, top = b < X[1]
          return <g key={k}><line x1={x(a)} y1={y(a * k)} x2={x(b)} y2={y(b * k)} stroke={main ? 'var(--ink)' : 'var(--line-2)'} strokeWidth={main ? 2.5 : 1.25} strokeDasharray={main ? undefined : '5 5'} />
            {main && !wide ? <text className="sl-sub" x={x(7e9) + 12} y={y(1.4e11) + 8}>20 per parameter</text>
              : main ? <text className="sl-area" textAnchor="middle" transform={`translate(${x(1.45e10)},${y(20 * 1.45e10)}) rotate(${Math.atan2(y(1e12) - y(1e11), x(1e11) - x(1e10)) * 180 / Math.PI}) translate(0,-9)`}>Compute-optimal: 20 tokens per parameter</text>
              : <text className="sl-sub" x={top ? x(b) : w + 8} y={top ? -8 : y(b * k) + 4} textAnchor={top ? 'middle' : 'start'}>{k.toLocaleString('en-US')}{k === 2000 && ' per parameter'}</text>}</g> })}
        {MODELS.map(o => ({ ...o, ...(!wide && NARROW[o.name]) })).map(m => { const px = x(m.n), py = y(m.d), r = m.d / m.n
          return <g key={m.name}>
            {m.plus && <path d={`M${px},${py - 8}v-20m-5,6l5,-6l5,6`} fill="none" stroke={ERA[m.era]} strokeWidth={2} />}
            <circle cx={px} cy={py} r={8} fill={ERA[m.era]} stroke="var(--surface)" strokeWidth={2} />
            <text className="mark-label" x={px + (m.dx ?? 13)} y={py + (m.dy ?? 4)} textAnchor={m.end ? 'end' : 'start'}>{m.name}<tspan fontWeight={400} fill="var(--ink-2)">{` ${m.plus ? '1,900+' : r < 10 ? r.toFixed(1) : Math.round(r)}`}</tspan></text>
          </g> })}
      </>}
    </Plot></div>
  </Figure>
}
