import { useMemo, useState } from 'react'
import { Figure, Legend, Plot, Slider } from '@/ui'
import './batch.css'

const DAY = 200_000, EVERY = [1440, 720, 360, 180, 60, 30, 15, 5, 1]
const name = (m: number) => m === 1440 ? 'once a day' : m > 60 ? `every ${m / 60} hours` : m === 60 ? 'every hour' : m === 1 ? 'every minute' : `every ${m} minutes`
const rows = (n: number) => n >= 1e6 ? `${+(n / 1e6).toPrecision(3)} million` : n.toLocaleString('en-US')

export function ReadAgain() {
  const [i, setI] = useState(4), every = EVERY[i], n = 1440 / every, total = DAY * (n + 1) / 2, times = (n + 1) / 2, often = times === 1 ? 'each read once' : `each read ${times > 100 ? `about ${Math.round(times - .1)}` : times} times`
  const runs = useMemo(() => Array.from({ length: n }, (_, k) => k + 1), [n])
  return <Figure title="What each run reads, when it starts from nothing" illustrative="Illustrative, orders spread evenly over the day"
    caption="Each column is one run, as tall as the rows it reads, and only its tip is new. Move the slider: the columns get more numerous, not taller. The scale below shows what they add up to in a day."
    controls={<Slider label="Recompute today’s total" value={i} min={0} max={EVERY.length - 1} format={v => name(EVERY[v])} onChange={setI} />}>
    <Legend items={[{ label: 'new since the last run', color: 'var(--s1)' }, { label: 'read before, read again', color: 'var(--neutral)' }]} />
    <Plot x={[0, 24]} y={[0, DAY]} height={270} margin={{ right: 24 }} xTicks={[0, 6, 12, 18, 24]} yTicks={[0, 100_000, 200_000]} xFormat={h => `${String(h).padStart(2, '0')}:00`} yLabel="Rows read by the run" xLabel="Time of the run" label={`${n} runs a day read ${rows(total)} rows in total, each order ${times} times on average.`}>
      {({ x, y, h, w }) => { const slot = w / n, bw = Math.max(.35, Math.min(24, slot > 5 ? slot - 3 : slot > 2 ? slot * .8 : slot + .4)), path = (f: (k: number) => [number, number]) => runs.map(k => { const [a, b] = f(k), l = x(k * every / 60) - bw; return `M${l} ${y(a)}H${l + bw}V${y(b)}H${l}Z` }).join('')
        return <><path d={path(k => [0, DAY * (k - 1) / n])} fill="var(--neutral)" /><path d={path(k => [DAY * (k - 1) / n, DAY * k / n])} fill="var(--s1)" stroke={n > 200 ? 'var(--s1)' : undefined} strokeWidth={1.5} /><line className="axis" x2={w} y1={h} y2={h} /></> }}
    </Plot>
    <Plot x={[1e5, 2e8]} xLog y={[0, 1]} yTicks={[]} height={172} margin={{ left: 12, right: 24 }} yLabel="Rows read in a whole day (each step is ten times more)" label={`Rows read in a day: ${rows(total)} when recomputing ${name(every)}, 200,000 when updating with each order.`}>
      {({ x, h, w }) => { const a = x(DAY), b = x(total), one = 'updating with each order: 200,000', mine = w < 480 ? `${rows(total)}, ${often}` : `recomputing ${name(every)}: ${rows(total)}, ${often}`
        // labels sit above their dot, kept inside the plot
        const at = (c: number, s: string) => Math.max(s.length * 3.5, Math.min(w - s.length * 3.5 + 12, c))
        return <><line x1={a} x2={a} y1={26} y2={h} className="grid" />
          <circle cx={a} cy={26} r={6} fill="var(--ink-2)" /><text className="mark-label" x={at(a, one)} y={12} textAnchor="middle">{one}</text>
          <line x1={a} x2={b} y1={72} y2={72} stroke="var(--neutral)" strokeWidth={6} /><circle cx={b} cy={72} r={7} fill="var(--s1)" /><text className="mark-label" x={at(b, mine)} y={57} textAnchor="middle">{mine}</text></> }}
    </Plot>
  </Figure>
}
