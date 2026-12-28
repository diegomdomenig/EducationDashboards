import { useState } from 'react'
import { DataTable, Figure, Legend, Segmented, useWidth } from '@/ui'
import { END, KINDS, LOW, MAIN, MID, PEAK, rate, RESTART, SCORES } from './olmo'
import './mid.css'

const STAGES = [[0, MAIN], [MAIN, MID], [MID, END]] as const, CUT = 5400
const TOP = 24, SMALL = 104, FAN = 74, BIG = 290, A = TOP + SMALL, B = A + FAN, C = B + BIG, H = C + 142

/** Layers of text under the learning-rate curve, bottom to top. */
function Strata({ from, x, y, seam }: { from: number; x: (t: number) => number; y: (r: number) => number; seam?: boolean }) {
  return <>{STAGES.flatMap(([a, b], k) => {
    const a0 = Math.max(a, from), n = k ? 2 : 90, ts = Array.from({ length: n + 1 }, (_, i) => a0 + (b - a0) * i / n), r = (t: number) => rate(t >= b ? b - 1e-6 : t)
    let below = 0
    return KINDS.map(kind => {
      const share = kind.mix[k] / 100, p = below; below += share
      if (!share) return null
      return <path key={`${k}${kind.id}`} fill={kind.color} stroke={seam ? 'var(--surface)' : undefined} strokeWidth={1.5} strokeLinejoin="round" d={`M${ts.map(t => `${x(t).toFixed(2)},${y(r(t) * (p + share)).toFixed(2)}`).join('L')}L${[...ts].reverse().map(t => `${x(t).toFixed(2)},${y(r(t) * p).toFixed(2)}`).join('L')}Z`} />
    })
  })}</>
}

/** The whole run at true scale, and its end magnified below. Width is tokens, height is the learning rate, colour is the kind of text. */
export function EndOfRun() {
  const [pick, setPick] = useState<keyof typeof SCORES>('maths'), [ref, width] = useWidth(), narrow = width < 520
  const L = 34, W = width - L - 4, x1 = (t: number) => L + W * t / END, x2 = (t: number) => L + W * (t - CUT) / (END - CUT)
  const y1 = (r: number) => A - SMALL * r / PEAK, y2 = (r: number) => C - BIG * r / 2.62, s = SCORES[pick]
  const marks = [[MAIN, s.main, narrow ? 'main run' : 'after the main run'], [MID, s.avg, narrow ? 'mid-training' : 'after mid-training'], [END, s.end, narrow ? 'long docs' : 'after long documents']] as const
  return <Figure title="Olmo 3 32B: the whole run, and its end magnified" source={{ label: 'Olmo 3, Tables 4, 5, 11, 13 and 35', url: 'https://arxiv.org/abs/2512.13961' }}
    caption="Height is the learning rate and colour is the kind of text. Follow the score along the bottom: the largest change comes from one narrow, colourful wedge."
    controls={<Segmented label="Score" value={pick} onChange={setPick} options={(['maths', 'code', 'mmlu'] as const).map(value => ({ value, label: SCORES[value].label }))} />}>
    <Legend items={[...KINDS].reverse().map(k => ({ label: k.label, color: k.color }))} />
    <div className="mt-end" ref={ref}><svg width={width} height={H} role="img" aria-label={`Learning rate and text mixture over the run, with the ${s.label} score after each stage: ${s.main}, ${s.avg}, ${s.end}`}>
      <path d={`M${x1(CUT)},${A}C${x1(CUT)},${A + 44} ${L},${A + 26} ${L},${B}L${L},${C}L${L + W},${C}L${L + W},${A}Z`} fill="var(--accent)" opacity={.08} />
      <Strata from={0} x={x1} y={y1} />
      <line className="axis" x1={L} x2={L + W} y1={A} y2={A} />
      <text className="mark-label" x={x1(narrow ? 2700 : 2900)} y={TOP + 14}>{narrow ? 'Main run, 5.5T tokens' : 'Main run, 5.5 trillion tokens'}</text>
      {[0, 1, 2, 3, 4].map(v => <text key={v} className="tick" x={x1(v * 1000)} y={A + 18} textAnchor="middle">{v ? `${v}T` : '0'}</text>)}
      <text className="mark-label" x={L + W - 12} y={B - 12} textAnchor="end">{narrow ? 'Last 300B tokens, magnified' : 'The last 300 billion tokens, magnified'}</text>
      {[0, 1, 2].map(v => <g key={v}><line className="grid" x1={L} x2={L + W} y1={y2(v)} y2={y2(v)} /><text className="tick" x={L - 6} y={y2(v)} dy=".32em" textAnchor="end">{v}</text></g>)}
      <text className="axis-label" x={L + 6} y={B + 12}>Rate ×10⁻⁴</text>
      <Strata from={CUT} x={x2} y={y2} seam />
      <text className="axis-label" x={x2(MAIN) - 8} y={y2(LOW) - 10} textAnchor="end">{LOW.toFixed(2)}</text>
      {([[MAIN, 'Mid-training', narrow ? RESTART : `${RESTART.toFixed(2)}, 3.3 times higher`], [MID, narrow ? 'Long docs' : 'Long documents', narrow ? RESTART : `${RESTART.toFixed(2)} again`]] as const).map(([t, name, note]) => <g key={t}><text className="mark-label" x={x2(t)} y={y2(RESTART) - 27}>{name}</text><text className="axis-label" x={x2(t)} y={y2(RESTART) - 9}>{typeof note === 'number' ? note.toFixed(2) : note}</text></g>)}
      <text className="mark-label" x={x2(MAIN) - 8} y={y2(LOW) - 28} textAnchor="end">Main run</text>
      <line className="axis" x1={L} x2={L + W} y1={C} y2={C} />
      {[5.4, 5.5, 5.6, 5.7].map(v => <text key={v} className="tick" x={x2(v * 1000)} y={C + 19} textAnchor={v === 5.7 ? 'end' : 'middle'}>{v}T</text>)}
      {marks.map(([t, v, label], i) => <g key={t} transform={`translate(${x2(t)},0)`} textAnchor={i === 2 ? 'end' : 'middle'}>
        <line y1={C + 28} y2={C + 44} stroke={i === 1 ? 'var(--ink)' : 'var(--line-2)'} strokeWidth={2} /><text className={`mt-score ${i === 1 ? 'on' : ''}`} x={narrow && i === 1 ? -8 : 0} y={C + 84}>{v.toFixed(1)}</text><text className="axis-label" x={narrow && i === 1 ? -10 : 0} y={C + 105}>{label}</text>
        {i === 1 && !narrow && <text className="axis-label" y={C + 125}>two runs: {s.runs[0]} and {s.runs[1]}; averaged: {s.avg}</text>}
      </g>)}
      <text className="mark-label" x={0} y={C + (narrow ? 135 : 78)}>{s.label} score{narrow ? ` after each stage (two runs: ${s.runs[0]}, ${s.runs[1]})` : ''}</text>
    </svg></div>
    <DataTable head={['Text', 'Main run', 'Mid-training', 'Long documents']} rows={KINDS.map(k => [k.label, ...k.mix.map(v => `${+v.toFixed(1)}%`)])} />
  </Figure>
}
