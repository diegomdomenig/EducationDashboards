import { useState } from 'react'
import { Figure, Plot, Segmented, Slider } from '@/ui'
import { C, fits, int, ms, prefill, step, T_WEIGHTS } from './model'
import './ic.css'

const LENGTHS = [2048, 8192, 32768], NAMES = ['2,048', '8,192', '32,768'], BATCHES = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512]
export function TradeOff() {
  const [sel, setSel] = useState(1), [i, setI] = useState(6)
  const at = (n: number, b: number) => { const t = step(b, n).total; return [1 / t, b / t] as const }
  const stops = (n: number) => { const m = fits(n); return BATCHES.filter(b => b < m).concat(m) }
  const n = LENGTHS[sel], mine = stops(n), b = mine[Math.min(i, mine.length - 1)], s = step(b, n), [each, all] = at(n, b), full = b === mine[mine.length - 1]
  const ratio = s.total / b / (prefill(1, n) / n), hold = Math.max(T_WEIGHTS, s.math)
  return <Figure title="Cheaper tokens for the operator, slower ones for the user" illustrative="Computed, ideal hardware"
    caption="Raise the requests and follow the point up and to the left. Each curve ends where memory is full. Longer conversations pull the whole curve down, and short ones let it go flat."
    controls={<><Slider label="Requests at once" value={Math.min(i, mine.length - 1)} min={0} max={mine.length - 1} onChange={setI} format={k => k === mine.length - 1 ? `${mine[k]} (memory full)` : `${mine[k]}`} /><Segmented label="Tokens per conversation" value={sel} onChange={setSel} options={NAMES.map((label, value) => ({ value, label }))} /></>}>
    <Plot label="Total tokens per second against tokens per second for each user" x={[0, 200]} y={[0, 25500]} yTicks={[0, 10000, 20000]} xLabel="Tokens per second for each user" yLabel="Tokens per second in total" height={380} margin={{ left: 58, right: 20 }}>
      {({ x, y, w }) => <>
        {LENGTHS.map((L, k) => { const m = fits(L), on = k === sel, pts = Array.from({ length: 121 }, (_, j) => at(L, m ** (j / 120))), end = at(L, m)
          return <g key={L}><path d={pts.map((p, j) => `${j ? 'L' : 'M'}${x(p[0])},${y(p[1])}`).join('')} fill="none" stroke={on ? C.cache : 'var(--ink-3)'} opacity={on ? 1 : .6} strokeWidth={on ? 3 : 2} strokeLinecap="round" />
            {on && stops(L).map(q => <circle key={q} cx={x(at(L, q)[0])} cy={y(at(L, q)[1])} r={4} fill={C.cache} stroke="var(--surface)" strokeWidth={2} />)}
            {<text className={on ? 'mark-label' : 'tick'} x={x(end[0]) - (on ? 15 : 9)} y={y(end[1]) + 4} textAnchor="end">{NAMES[k]}{w > 500 && ' tokens'}</text>}</g> })}
        <circle cx={x(each)} cy={y(all)} r={9} fill={C.cache} stroke="var(--ink)" strokeWidth={2.5} />
      </>}
    </Plot>
    <div className="ic-split"><p><b>{b}</b> {b === 1 ? 'user gets' : 'users each get'} <b>{int(each)}</b> tokens per second, <b>{int(all)}</b> in total. One step takes <b>{ms(s.total)}</b>{full && ', with memory full'}. A written token costs <b>{ratio < 10 ? ratio.toFixed(1) : Math.round(ratio)}×</b> a read one.</p>
      <div><i style={{ flexGrow: 1e3 * hold, background: s.math > T_WEIGHTS ? C.math : C.weights }} /><i style={{ flexGrow: 1e3 * s.cache, background: C.cache }} /></div>
      <div className="ic-key"><span><i style={{ background: s.math > T_WEIGHTS ? C.math : C.weights }} />{s.math > T_WEIGHTS ? 'arithmetic' : 'weights'}, {ms(hold)}</span><span><i style={{ background: C.cache }} />{b === 1 ? 'the cache' : `${b} caches`}, {ms(s.cache)}</span></div></div>
  </Figure>
}
