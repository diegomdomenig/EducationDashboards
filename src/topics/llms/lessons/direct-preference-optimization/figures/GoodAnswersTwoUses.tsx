import { useState } from 'react'
import { Button, Figure, useWidth } from '@/ui'
import { signed, SOURCE } from './model'
import './dpo.css'

const LO = 30, HI = 90, START = 70.3
const LANES = [
  { id: 'sft', name: 'Imitate the good answers', how: 'Fine-tune on them directly', real: 64.5, color: 'var(--ink-3)' },
  { id: 'dpo', name: 'Prefer good over bad', how: 'Train on the pairs', real: 72.9, color: 'var(--s1)' },
] as const

export function GoodAnswersTwoUses() {
  const [guess, setGuess] = useState<number[]>([START, START]), [shown, setShown] = useState(false), [box, W] = useWidth()
  const small = W < 560, x = (v: number) => (v - LO) / (HI - LO) * W
  const top = small ? 60 : 56, lane = 180, H = top + 2 * lane + 34, marks = [35.1, START, 83.2]
  return <Figure title="The same good answers, used in two ways" source={SOURCE}
    caption="Drag each handle to the average you expect after training, then reveal the results. This is one 7B development model, scored on ten benchmarks."
    controls={<><Button primary disabled={shown} onClick={() => setShown(true)}>Reveal the results</Button><Button disabled={!shown} onClick={() => { setShown(false); setGuess([START, START]) }}>Guess again</Button></>}>
    <div ref={box} className="dp-guess" style={{ height: H }}>
      <svg width={W} height={H} aria-hidden>
        {([[35.1, 'Tiny model', 'wrote the bad answers', 'start'], [START, 'Before training', '', 'middle'], [83.2, 'Large model', 'wrote the good answers', 'end']] as const).map(([v, a, b, side]) => <g key={a}>
          <text className="mark-label" x={!small ? x(v) : side === 'start' ? 0 : side === 'end' ? W : x(v)} y={small && !b ? 40 : 14} textAnchor={small ? side : 'middle'}>{a}, {v}</text>{!small && b && <text className="ds" x={x(v)} y={31} textAnchor="middle">{b}</text>}</g>)}
        {[30, 40, 50, 60, 70, 80, 90].filter(v => !small || v % 20 === 10).map(v => <text key={v} className="tick" x={x(v)} y={H - 24} textAnchor={v === 30 ? 'start' : v === 90 ? 'end' : 'middle'}>{v}</text>)}
        <text className="axis-label" x={W / 2} y={H - 3} textAnchor="middle">Average score on ten benchmarks</text>
        {LANES.map((l, i) => { const y = top + i * lane + 92, g = guess[i], r = x(l.real), s = x(START), dir = Math.sign(l.real - START)
          return <g key={l.id}>
            <line x1={0} x2={W} y1={y} y2={y} stroke="var(--line)" strokeWidth={8} strokeLinecap="round" />
            <line x1={s} x2={x(g)} y1={y} y2={y} stroke={l.color} strokeWidth={shown ? 0 : 8} opacity={.35} />
            {marks.map(v => <line key={v} x1={x(v)} x2={x(v)} y1={y - 15} y2={y + 15} stroke={v === START ? 'var(--ink)' : 'var(--ink-3)'} strokeWidth={2} />)}
            {shown && <>
              <g className="dp-grow" style={{ transformOrigin: `${s}px ${y}px` }}><rect x={Math.min(s, r)} width={Math.abs(r - s)} y={y - 12} height={24} fill={l.color} /></g>
              <g className="dp-late"><circle cx={r} cy={y} r={15} fill={l.color} stroke="var(--surface)" strokeWidth={3} />
                <text className="dp-huge" x={r + dir * -14} y={y + 50} textAnchor={dir < 0 ? 'end' : 'start'}>{signed(l.real - START)}</text><text className="dp-now" x={r + dir * -14} y={y + 71} textAnchor={dir < 0 ? 'end' : 'start'}>{START} → {l.real}</text></g>
              <path d={`M${x(g) - 6},${y - 27}h12l-6,9z`} fill="var(--ink-2)" />
              <text className="mark-label dp-soft" x={Math.min(Math.max(x(g), 54), W - 54)} y={y - 33} textAnchor="middle">Your guess, {g.toFixed(1)}</text></>}
            {!shown && <g className="dp-handle"><circle cx={x(g)} cy={y} r={15} fill={l.color} stroke="var(--surface)" strokeWidth={3} /><path d={`M${x(g) - 4},${y - 4}l-4,4l4,4M${x(g) + 4},${y - 4}l4,4l-4,4`} fill="none" stroke="var(--surface)" strokeWidth={2} />
              <text className="mark-label" x={x(g) + (x(g) > W - 90 ? -10 : 10)} y={y + 36} textAnchor={x(g) > W - 90 ? 'end' : 'start'}>{g === START ? 'No change' : `${g.toFixed(1)}`}</text></g>}
          </g> })}
      </svg>
      {LANES.map((l, i) => <div key={l.id} className="dp-lane" style={{ top: top + i * lane }}><b><i style={{ background: l.color }} />{l.name}</b><span>{l.how}</span>
        <input type="range" min={LO} max={HI} step={.1} value={guess[i]} disabled={shown} aria-label={`Your guess: average after "${l.name}"`} onChange={e => setGuess(guess.map((v, k) => k === i ? +e.target.value : v))} style={{ '--h': '44px' } as React.CSSProperties} /></div>)}
    </div>
    <p className="dp-sr" aria-live="polite">{shown && LANES.map(l => `${l.name}: ${l.real}, a change of ${signed(l.real - START)}.`).join(' ')}</p>
  </Figure>
}
