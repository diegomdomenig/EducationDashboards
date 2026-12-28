import { useState } from 'react'
import { Figure, Segmented, Slider, useWidth } from '@/ui'
import { C, ms, T_TOKEN, T_WEIGHTS } from './model'
import './ic.css'

const MAX = 450, END = MAX * T_TOKEN, TOP = 6, ROW = 78, BAR = 52
export function OneFetch() {
  const [n, setN] = useState(64), [bits, setBits] = useState(16), [ref, W] = useWidth()
  const left = W > 500 ? 150 : 92, x = (s: number) => left + (W - left - 22) * s / END
  const fetch = T_WEIGHTS * bits / 16, math = n * T_TOKEN, even = Math.round(fetch / T_TOKEN), busy = 100 * Math.min(1, math / fetch), balanced = Math.abs(n - even) < 2
  const idle = Math.abs(fetch - math), from = Math.min(fetch, math), gap = x(from + idle) - x(from), base = TOP + ROW + BAR + 14, near = x(fetch) < left + 70
  const bar = (row: number, end: number, fill: string, name: string) => <g>
    <text className="mark-label" y={TOP + row * ROW + 22}>{name}</text><text className="tick" y={TOP + row * ROW + 41}>{ms(end)}</text>
    {(row ? math < fetch : fetch < math) && !balanced && <><rect className="idle" x={x(from) + 1} y={TOP + row * ROW + 1} width={Math.max(0, gap - 2)} height={BAR - 2} />{gap > 96 && <text className="tick" x={x(from) + gap / 2} y={TOP + row * ROW + BAR / 2 + 5} textAnchor="middle">idle, {ms(idle)}</text>}</>}
    <rect x={left} y={TOP + row * ROW} width={Math.max(2, x(end) - left)} height={BAR} fill={fill} />
  </g>
  return <Figure title="The arithmetic catches up when enough tokens share the fetch" illustrative="Computed, ideal hardware"
    caption="Slide from one token upward. The top bar stays the same, because the weights are carried once however many tokens use them. Then choose fewer bits: the fetch gets shorter and the balance comes sooner. Caches are left out here."
    controls={<><Slider label="Tokens sharing one pass" value={n} min={1} max={MAX} onChange={setN} /><Segmented label="Bits per weight" value={bits} onChange={setBits} options={[16, 8, 4].map(v => ({ value: v, label: `${v}` }))} /></>}>
    <p className="ic-say"><b>{busy < 10 ? busy.toFixed(1) : Math.round(busy)}%</b> of the pass, the arithmetic units are busy. <span>{balanced ? 'Neither side waits.' : math < fetch ? 'Memory is the limit.' : 'Arithmetic is the limit.'}</span></p>
    <div ref={ref}><svg className="ic-fetch" width={W} height={base + 52} role="img" aria-label={`Fetching weights takes ${ms(fetch)}, arithmetic for ${n} tokens takes ${ms(math)}. They balance at ${even} tokens.`}>
      {bar(0, fetch, C.weights, W > 500 ? 'Fetch the weights' : 'Fetch')}
      {bar(1, math, C.math, `${W > 500 ? 'Compute ' : ''}${n} ${n === 1 ? 'token' : 'tokens'}`)}
      <line className="axis" x1={left} x2={W} y1={base} y2={base} />
      {(W > 500 ? [0, 2, 4, 6, 8] : [0, 4, 8]).map(t => <text key={t} className="tick" x={x(t / 1e3)} y={base + 19} textAnchor={t ? 'middle' : 'start'}>{t} ms</text>)}
      <line x1={x(fetch)} x2={x(fetch)} y1={0} y2={base + 5} className="ref" />
      <text className="mark-label" x={near ? left : x(fetch)} y={base + 43} textAnchor={near ? 'start' : 'middle'}>Balance: {even} tokens</text>
    </svg></div>
  </Figure>
}
