import { useState } from 'react'
import { DataTable, Figure, Segmented, useWidth } from '@/ui'
import './mid.css'

const TESTS = [['GSM8K', 'word problems'], ['MATH', 'competition maths'], ['HumanEval', 'programs'], ['MBPP', 'programs'], ['MMLU', 'exam questions'], ['C-Eval', 'exams in Chinese'], ['CMMLU', 'exams in Chinese']]
const DATA = {
  small: { plain: [34.2, 7.9, 43.9, 30.5, 47.9, 40.9, 41.5], doubled: [34.4, 7.3, 43.9, 29.8, 47.9, 41.2, 42], mixed: [31.8, 10.5, 44.5, 32.8, 49.6, 49.1, 46.8] },
  large: { plain: [27.7, 5.1, 27.7, 24.4, 44.6, 40, 41.5], doubled: null, mixed: [42.3, 5.4, 30.4, 30.3, 50.9, 52.6, 51.1] },
}
const LO = -4, HI = 16, signed = (v: number) => `${v < 0 ? '−' : v ? '+' : ''}${Math.abs(v)}`
/** Change in each score from the version whose decay used ordinary text. */
export function SameLaterTraining() {
  const [size, setSize] = useState<keyof typeof DATA>('large'), d = DATA[size], [ref, w] = useWidth(600), x = (v: number) => 8 + (w - 16) * (v - LO) / (HI - LO)
  return <Figure title="What curated text in the decay changed" source={{ label: 'MiniCPM, Table 1', url: 'https://arxiv.org/abs/2404.06395' }}
    caption={d.doubled ? 'The hollow rings stay near zero: twice as much later training changed almost nothing. Curated text in the decay moved six scores up and one down.' : 'Every score rose, most of them by more than five points, though both versions had the same later training. Switch to the smaller model for the control and an exception.'}
    controls={<Segmented label="Model" value={size} onChange={setSize} options={[{ value: 'large', label: '2.4B weights' }, { value: 'small', label: '1.2B weights' }]} />}>
    <ul className="legend"><li><i style={{ background: 'var(--accent)' }} />Curated text mixed into the decay</li>{d.doubled && <li><i className="mt-ring" />Ordinary decay, later training doubled</li>}</ul>
    <div className="mt-rows">
      <div className="mt-row head"><span><small>Score after ordinary decay</small></span><div><svg aria-hidden="true"><text className="axis-label" x={x(6)} y={12} textAnchor="middle">Change in score</text>{[-4, 0, 4, 8, 12, 16].map(v => <text key={v} className="tick" x={x(v)} y={36} textAnchor="middle">{signed(v)}</text>)}</svg></div></div>
      {TESTS.map(([name, what], i) => { const m = +(d.mixed[i] - d.plain[i]).toFixed(1), r = d.doubled ? d.doubled[i] - d.plain[i] : 0
        return <div className="mt-row" key={name}><span><em>{d.plain[i].toFixed(1)}</em>{name}<small>{what}</small></span><div ref={i ? undefined : ref}><svg role="img" aria-label={`${name}: ${d.plain[i]} with ordinary text, ${d.mixed[i]} with curated text`}>
          {[-4, 4, 8, 12, 16].map(v => <line key={v} className="grid" x1={x(v)} x2={x(v)} y1={0} y2={52} />)}<line x1={x(0)} x2={x(0)} y1={0} y2={52} stroke="var(--ink-2)" strokeWidth={1.5} />
          <line x1={x(0)} x2={x(m)} y1={32} y2={32} stroke="var(--accent)" strokeWidth={5} opacity={.4} />
          <circle cx={x(m)} cy={32} r={7.5} fill="var(--accent)" stroke="var(--surface)" strokeWidth={2} />
          {d.doubled && <circle cx={x(r)} cy={32} r={5} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2} />}
          <text className="mark-label mt-halo" x={x(m) + (m > 0 && m < 2 ? 6 : 0)} y={17} textAnchor={m > 0 && m < 2 ? 'start' : 'middle'}>{signed(m)}</text>
        </svg></div></div> })}
    </div>
    <DataTable head={['Test', 'Ordinary', ...(d.doubled ? ['Later training doubled'] : []), 'Curated']} rows={TESTS.map(([n], i) => [n, d.plain[i], ...(d.doubled ? [d.doubled[i]] : []), d.mixed[i]])} />
  </Figure>
}
