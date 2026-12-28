import { useState } from 'react'
import { Figure, Plot, Segmented } from '@/ui'
import './limits.css'

/** Gekhman et al. 2024, Table 2, one row per training set (HighlyKnown, MaybeKnown, WeaklyKnown, Unknown): [peak, 50 epochs], on all test questions and on those the base model always answered correctly. */
const SETS = [
  { all: [40.5, 40.0], sure: [98.7, 98.4] },
  { all: [43.6, 43.2], sure: [98.4, 97.5] },
  { all: [39.2, 35.4], sure: [95.0, 73.5] },
  { all: [37.5, 25.8], sure: [95.6, 55.8] },
] as const
const INK = ['var(--ink-3)', 'var(--ink-3)', 'var(--ink-2)', 'var(--s2)']

export function KnownUnknown() {
  const [on, setOn] = useState<'sure' | 'all'>('sure'), sure = on === 'sure'
  const rows = SETS.map((s, i) => ({ i, a: s[on][0], b: s[on][1] })), last = rows[3]
  const labels = [
    { at: (rows[0].b + rows[1].b) / 2, n: `${rows[0].b.toFixed(1)}, ${rows[1].b.toFixed(1)}%`, t: 'it already knew' },
    { at: rows[2].b, n: `${rows[2].b}%`, t: 'it rarely got right' },
    { at: last.b, n: `${last.b}%`, t: 'it never got right' },
  ]
  return <Figure title="Memorizing unknown facts damages known ones" source={{ label: 'Gekhman et al. (2024), Table 2', url: 'https://arxiv.org/abs/2405.05904' }}
    caption="Each line is one fine-tuned model. The less the base model knew of the training facts, the further accuracy falls. The two models trained on facts it knew barely move. Switch to all questions, on a shorter axis, for the overall cost."
    controls={<Segmented label="Tested on" value={on} onChange={setOn} options={[{ value: 'sure', label: 'Questions the base model always got right' }, { value: 'all', label: 'All test questions' }]} />}>
    <Plot label="Accuracy at the peak and after fifty passes for four fine-tuning sets" x={[0, 1]} y={[0, sure ? 100 : 50]} height={430} margin={{ left: 42, right: 136, top: 56, bottom: 34 }} xTicks={[]} yTicks={sure ? [0, 25, 50, 75, 100] : [0, 10, 20, 30, 40, 50]} yFormat={v => `${v}%`} yLabel={sure ? 'Accuracy' : 'Accuracy, axis ends at 50%'}>
      {({ x, y, w, h }) => { const mid = w < 280 ? .8 : .56, my = y(last.a + (last.b - last.a) * mid); return <>
        <path d={`M0,${y(last.a)}L${w},${y(last.a)}L${w},${y(last.b)}Z`} fill="var(--s2)" opacity={.16} />
        {rows.map(r => <g key={r.i}>
          <line x1={0} x2={w} y1={y(r.a)} y2={y(r.b)} stroke={INK[r.i]} strokeWidth={r.i === 3 ? 5 : 2} strokeLinecap="round" />
          <circle cx={0} cy={y(r.a)} r={r.i === 3 ? 7 : 4} fill={INK[r.i]} stroke="var(--surface)" strokeWidth={2} /><circle cx={w} cy={y(r.b)} r={r.i === 3 ? 8 : 4} fill={INK[r.i]} stroke="var(--surface)" strokeWidth={2} />
        </g>)}
        {labels.map((l, i) => <g key={l.t} transform={`translate(${w + 16},${y(l.at)})`}><text className="mark-label" y={3} style={{ fontSize: i === 2 ? 24 : 15, fontWeight: 700 }}>{l.n}</text><text className="mark-label" y={20} style={{ fontWeight: i === 2 ? 600 : 400 }}>{l.t}</text></g>)}
        <text className="tick" x={w + 16} y={y(labels[0].at) - 20}>Trained on facts</text>
        {w < 280 ? <text className="mark-label" x={x(mid)} y={my + 52} textAnchor="end">from {last.a}%</text> : <text className="mark-label" x={2} y={y(last.a) + 30} style={{ fontSize: 17, fontWeight: 700 }}>{last.a}%</text>}
        <text className="mark-label" x={x(mid)} y={my + 34} textAnchor="end" style={{ fontSize: w < 280 ? 15 : 20, fontWeight: 700 }}>{Math.round(last.a - last.b)} points lost</text>
        <text className="tick" x={0} y={h + 24}>{w < 280 ? 'Peak' : 'Best stopping point'}</text><text className="tick" x={w} y={h + 24} textAnchor="end">{w < 280 ? '50 passes' : 'After 50 passes'}</text>
      </> }}
    </Plot>
  </Figure>
}
