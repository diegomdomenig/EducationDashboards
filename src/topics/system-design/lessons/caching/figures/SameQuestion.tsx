import { useState } from 'react'
import { Figure, Segmented, Slider, useWidth } from '@/ui'
import './caching.css'

const RATE = 40
type Mode = 'all' | 'wait' | 'old'
const ms = (v: number) => v < 1000 ? `${Math.round(v)} ms` : `${+(v / 1000).toFixed(1)} s`

export function SameQuestion() {
  const [q, setQ] = useState(200), [mode, setMode] = useState<Mode>('all'), [box, W] = useWidth(780)
  const n = Math.round(RATE * q / 1000), gap = 1000 / RATE, span = q * 2.12, L = 4, x = (t: number) => L + t / span * (W - L - 6), top = 34, area = 236, row = Math.min(26, area / n), H = top + area + 52
  const hits = Array.from({ length: Math.floor((span - q) / gap) }, (_, i) => q + (i + .5) * gap), bh = Math.max(1.6, row - (row > 6 ? 5 : row > 3 ? 1.2 : .7)), queries = mode === 'all' ? n : 1
  // with one query, its bar stays thick enough to see and the waiting lookups share the rest
  const first = mode === 'all' ? bh : Math.max(10, bh), rest = mode === 'all' ? row : Math.min(26, (area - first - 5) / Math.max(1, n - 1)), at = (i: number) => mode === 'all' || !i ? top + i * row : top + first + 5 + (i - 1) * rest
  const ref = mode === 'all' && q > 200, corner = [[0, 0], [200, 0], [375, 7], [375, 8], [175, 8], [0, 1]].map(([t, r]) => `${x(t)},${top - 1 + r * row}`).join(' ')
  return <Figure title="The same question, asked by everyone who arrives before the answer" illustrative
    controls={<><div className="ca-wide"><Slider label="Time the query takes" value={q} min={50} max={2000} step={25} format={ms} onChange={setQ} /></div>
      <Segmented label="Lookups that miss" options={[{ value: 'all', label: 'Each start a query' }, { value: 'wait', label: 'Wait for the first' }, { value: 'old', label: 'Get the old copy' }]} value={mode} onChange={setMode} /></>}
    caption="Each line is one visitor's lookup, 40 a second, evenly spaced for clarity. Slow the query down: the outline keeps the size of the 200 ms pile for comparison. Then let one query serve everyone.">
    <div className="ca-count"><b>{queries}</b><span>{queries === 1 ? 'query' : 'identical queries'} for one answer</span></div>
    <div ref={box}><svg width={W} height={H} className="ca-time" role="img" aria-label={`The copy expires at zero. The query takes ${ms(q)}. ${queries} queries run for one answer.`}>
      <rect x={x(q)} y={top - 8} width={W - x(q)} height={area + 30} fill="color-mix(in oklab, var(--s1) 9%, var(--surface))" />
      <line x1={x(0)} x2={x(0)} y1={top - 8} y2={top + area + 22} stroke="var(--ink-3)" /><line x1={x(q)} x2={x(q)} y1={top - 8} y2={top + area + 22} stroke="var(--s1)" strokeWidth={2} />
      <text className="tick" x={0} y={14}>the copy expires</text><text className="tick" x={x(q)} y={14}>the first answer is stored</text>
      {Array.from({ length: n }, (_, i) => { const t = i * gap, y = at(i), real = mode === 'all' || !i
        return real ? <rect key={i} x={x(t) + 1} y={y} width={x(t + q) - x(t)} height={first} rx={Math.min(3, first / 2)} fill="var(--s2)" />
          : mode === 'wait' ? <line key={i} x1={x(t) + 1} x2={x(q) - 1} y1={y + bh / 2} y2={y + bh / 2} stroke="var(--ink-3)" strokeWidth={Math.min(2, bh)} strokeDasharray="2 4" />
          : <circle key={i} cx={x(t) + 3} cy={y + bh / 2} r={Math.min(4, Math.max(1.6, bh / 2))} fill="var(--ink-3)" /> })}
      {ref && <><polygon points={corner} fill="none" stroke="var(--ink)" strokeWidth={1.5} /><line x1={x(87.5)} x2={x(87.5)} y1={top - 1 + 4.5 * row} y2={top + area - 16} stroke="var(--ink)" strokeWidth={1.5} /><text className="tick" x={Math.max(x(0) + 5, x(87.5) - 54)} y={top + area - 3}>200 ms: 8 queries</text></>}
      {hits.map(t => <circle key={t} cx={x(t)} cy={top + area + 12} r={n > 40 ? 1.6 : 3} fill="var(--s1)" />)}
      {[0, 1, 2].map(k => <g key={k}><line x1={x(k * q)} x2={x(k * q)} y1={H - 27} y2={H - 21} stroke="var(--ink-3)" /><text className="tick" x={k ? x(k * q) : 0} y={H - 6} textAnchor={k ? 'middle' : 'start'}>{k ? ms(k * q) : '0'}</text></g>)}
    </svg></div>
    <div className="ca-key three"><span><i style={{ background: 'var(--s2)' }} />a query running</span>{mode !== 'all' && <span><i className={mode === 'wait' ? 'dots' : 'round'} style={mode === 'wait' ? undefined : { background: 'var(--ink-3)' }} />{mode === 'wait' ? 'waiting for its result' : 'answered at once with the old copy'}</span>}<span><i className="round" style={{ background: 'var(--s1)' }} />answered from the new copy</span></div>
  </Figure>
}
