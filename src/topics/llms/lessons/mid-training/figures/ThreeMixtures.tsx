import { useState } from 'react'
import { Button, Figure, Plot, Segmented } from '@/ui'
import { KINDS, type Kind } from './olmo'
import './mid.css'

const PARTS: [Kind, string][] = [['web', 'Web'], ['qa', 'Questions'], ['instruction', 'Instructions'], ['maths', 'Maths'], ['code', 'Code'], ['worked', 'Worked solutions']]
const MIXES: { id: string; name: string; has: Kind[]; maths: number; code: number; qa: number }[] = [
  { id: 'general', name: 'General', has: ['web', 'qa', 'instruction'], maths: 27.5, code: 11.9, qa: 72.5 },
  { id: 'skills', name: 'Maths and code', has: ['web', 'maths', 'code', 'worked'], maths: 60.8, code: 35.6, qa: 65.9 },
  { id: 'both', name: 'Balanced', has: PARTS.map(p => p[0]), maths: 57.3, code: 31.2, qa: 73.1 },
]
export function ThreeMixtures() {
  const [axis, setAxis] = useState<'maths' | 'code'>('maths'), [guess, setGuess] = useState<[number, number] | null>(null), [shown, setShown] = useState(false)
  const dom: [number, number] = axis === 'maths' ? [10, 80] : [4, 46], [a, b, c] = MIXES
  return <Figure title="Three ways to spend 100 billion tokens" source={{ label: 'Olmo 3, Table 7', url: 'https://arxiv.org/abs/2512.13961' }}
    caption="Up and to the right is better on both. The report gives no score from before the stage, so the plane compares alternatives and cannot show forgetting.">
    <div className="mt-ask">{shown ? <Segmented label="Score across" value={axis} onChange={setAxis} options={[{ value: 'maths', label: 'Maths' }, { value: 'code', label: 'Code' }]} />
      : <><span>{guess ? 'Your guess is marked. Click again to move it.' : 'Where does the balanced mixture land? Click to guess, or go straight to the answer.'}</span><Button primary onClick={() => setShown(true)}>Show where it landed</Button></>}</div>
    <div className="mt-plane" style={{ cursor: shown ? undefined : 'crosshair' }} onClick={e => { if (shown) return; const g = e.currentTarget.querySelector('.plot-overlay')!.getBoundingClientRect(), u = (e.clientX - g.left) / g.width, v = (e.clientY - g.top) / g.height; if (u > 0 && u < 1 && v > 0 && v < 1) setGuess([dom[0] + u * (dom[1] - dom[0]), 76 - v * 14]) }}>
      <Plot label={`General questions against ${axis} for three mixtures`} x={dom} y={[62, 76]} height={390} xLabel={axis === 'maths' ? 'Maths score' : 'Code score'} yLabel="Score on general questions" margin={{ left: 44 }} overlay={() => null}>
        {({ x, y, w }) => <>
          <line x1={x(a[axis])} y1={y(a.qa)} x2={x(b[axis])} y2={y(b.qa)} stroke="var(--line-2)" strokeWidth={2} strokeDasharray="6 6" />
          {[a, b].map((m, i) => <g key={m.id}><circle cx={x(m[axis])} cy={y(m.qa)} r={9} fill="var(--ink)" stroke="var(--surface)" strokeWidth={2} /><text className="mt-name mt-halo" x={x(m[axis])} y={y(m.qa) + (i ? 29 : -18)} textAnchor="middle">{m.name}</text></g>)}
          {guess && axis === 'maths' && <><g transform={`translate(${x(guess[0])},${y(guess[1])})`} stroke="var(--ink-2)" strokeWidth={2.5}><path d="M-7,-7L7,7M7,-7L-7,7" /></g>
            {(!shown || w > 460 && Math.hypot(x(guess[0]) - x(c.maths), y(guess[1]) - y(c.qa)) > 60) && <text className="mark-label mt-halo" x={x(guess[0])} y={y(guess[1]) + 25} textAnchor="middle">Your guess</text>}</>}
          {shown && <><circle cx={x(c[axis])} cy={y(c.qa)} r={13} fill="var(--accent)" stroke="var(--surface)" strokeWidth={3} /><text className="mt-name mt-halo" x={x(c[axis])} y={y(c.qa) - 22} textAnchor="middle">{c.name}</text></>}
        </>}
      </Plot>
    </div>
    <div className="mt-mixes" role="table" aria-label="What each mixture contains">{MIXES.map(m => <div role="row" key={m.id}><b role="rowheader">{m.name}</b>{PARTS.map(([p, label]) => { const on = m.has.includes(p); return <span role="cell" key={p} className={on ? '' : 'off'}><i style={{ background: on ? KINDS.find(k => k.id === p)!.color : undefined }} />{on ? label : `No ${label.toLowerCase()}`}</span> })}</div>)}</div>
  </Figure>
}
