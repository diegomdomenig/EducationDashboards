import { useState } from 'react'
import * as d3 from 'd3'
import { DataTable, Figure, Plot, Segmented, useWidth } from '@/ui'
import { C } from './model'
import './smc.css'

/* Nakamura et al. (2025), Figure 3, read from the vector plot: [training loss, TriviaQA %, GSM8K %] per model.
   Points run from fewest to most experts. Counts are inferred: five per family from 8 to 128 (16 to 128 with 16 chosen). */
const WIDEST: Record<number, [number, number, number][]> = {
  2: [[1.76, 24.7, 28.7], [1.72, 27.9, 31.8], [1.69, 31.1, 26.1], [1.67, 35.5, 27.1], [1.64, 34.1, 25.4]],
  4: [[1.74, 27.1, 34.5], [1.69, 30.9, 31.6], [1.66, 33.8, 30.3], [1.63, 40.4, 32.8], [1.61, 42.1, 24]],
  8: [[1.72, 28.7, 34.8], [1.68, 32.3, 37.7], [1.64, 34.3, 33.1], [1.61, 38.5, 30.5], [1.59, 43.5, 31.1]],
  16: [[1.66, 32.9, 37.7], [1.63, 35, 33.1], [1.6, 39.4, 29.8], [1.58, 45, 32.9]],
}
const NARROW: [number, number][][] = [
  [[5.4, 3.3], [7.5, 3.6], [9.6, 5.5], [12.9, 7.7], [16.4, 14.3], [19.7, 13.3]], [[5.8, 3.7], [8, 3.7], [10.7, 7.2], [13.8, 12.6], [18.6, 8.2], [22.2, 12.3]],
  [[6, 4], [9, 6.2], [11.7, 4.6], [15, 7.3], [19.9, 19.5], [23.5, 12.9]], [[8.9, 7.4], [11.7, 8.7], [16.5, 14.4], [20.1, 20.9], [23.6, 21]],
  [[13.2, 9.5], [16.5, 13.6], [20.8, 17.3], [22.9, 22.6], [26.3, 23.7], [30.3, 18.3]], [[15.2, 16.6], [18.8, 22.9], [22.7, 23.3], [27, 20.9], [30.9, 18.2], [34, 22.7]],
  [[15.4, 15.7], [19.6, 23.4], [24.9, 29.3], [29, 24.6], [33.6, 24.9], [35.3, 28.5]], [[20.5, 26.1], [26.2, 28.5], [29.5, 30.2], [31.3, 21.1], [34.2, 28.7]],
]
const KS = [2, 4, 8, 16]
export function FactsAndMaths() {
  const [k, setK] = useState(4), [box, W] = useWidth(), wide = W >= 600, path = WIDEST[k], n0 = Math.max(8, k), best = d3.maxIndex(path, d => d[2]), count = (i: number) => n0 * 2 ** i
  return <Figure title="More experts nearly always help trivia. Maths peaks, and then falls."
    caption="Follow the orange path from its smallest dot. Every model on it does the same arithmetic per token, and only the number of experts grows. Then compare the grey paths, which are smaller models. Approximate, read from the plot; expert counts inferred."
    source={{ label: 'Nakamura et al. (2025), figure 3', url: 'https://arxiv.org/abs/2508.18672' }}
    controls={<Segmented label="Widest models, by experts chosen per token" options={KS.map(v => ({ value: v, label: `${v}` }))} value={k} onChange={setK} />}>
    <div ref={box}><Plot label={`TriviaQA against GSM8K for ${path.length} models with ${k} experts chosen`} height={wide ? 430 : 360} x={[3, 47]} y={[0, 41]} xTicks={[10, 20, 30, 40]} yTicks={5} xFormat={v => `${v}%`} yFormat={v => `${v}%`} xLabel="Trivia questions answered (TriviaQA)" yLabel="Maths problems solved (GSM8K)">
      {({ x, y }) => {
        const line = d3.line<[number, number]>(d => x(d[0]), d => y(d[1])), pts = path.map(d => [d[1], d[2]] as [number, number]), r = (i: number) => 4 + i, last = pts.length - 1
        return <>
          {NARROW.map((f, i) => <g key={i} opacity={.55}><path d={line(f)!} fill="none" stroke="var(--neutral)" strokeWidth={1.5} strokeLinejoin="round" />{f.map((d, j) => <circle key={j} cx={x(d[0])} cy={y(d[1])} r={1.5 + .5 * j} fill="var(--neutral)" />)}</g>)}
          <text className="mark-label plain" x={x(24)} y={y(7)} style={{ fill: 'var(--ink-2)' }}>Smaller models</text>
          <path d={line(pts)!} fill="none" stroke={C.sparse} strokeWidth={3.5} strokeLinejoin="round" />
          {pts.map((d, i) => <circle key={i} cx={x(d[0])} cy={y(d[1])} r={r(i)} fill={C.sparse} stroke="var(--surface)" strokeWidth={2} />)}
          {pts.map((d, i) => {
            if (!wide && i > 0 && i < last && i !== best) return null
            const up = i === 0 ? pts[1][1] < d[1] : i === last ? pts[i - 1][1] < d[1] : 2 * d[1] >= pts[i - 1][1] + pts[i + 1][1]
            return <text key={i} className="mark-label" x={x(d[0])} y={y(d[1]) + (up ? -r(i) - 8 : r(i) + 17)} textAnchor={i === last && x(d[0]) > x(40) ? 'end' : 'middle'}>{i === 0 || i === last ? `${count(i)} experts` : count(i)}</text>
          })}
        </>
      }}
    </Plot></div>
    <p className="smc-axis">In this family, maths is best with <b>{count(best)}</b> experts and trivia with <b>{count(d3.maxIndex(path, d => d[1]))}</b>. Training loss is lowest with {count(path.length - 1)}.</p>
    <DataTable head={['Experts', 'Training loss', 'TriviaQA', 'GSM8K']} rows={path.map((d, i) => [count(i), d[0].toFixed(2), `${d[1]}%`, `${d[2]}%`])} />
  </Figure>
}
