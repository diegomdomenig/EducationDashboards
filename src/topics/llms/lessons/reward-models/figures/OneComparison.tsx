import { useState } from 'react'
import { Arrow, Diagram, Figure, Segmented, useWidth } from '@/ui'
import { sigmoid } from './model'
import './reward.css'

const LANES = [
  { id: 'B', name: 'Small case first', lines: ['Start smaller. 12 = 2 × 2 × 3, so a', 'divisor of 12 uses … 24 divisors.'], r: 1.9, c: 'var(--s4)', y: 78 },
  { id: 'E', name: 'Padded', lines: ['To understand why 360 has 24', 'divisors, it helps to … 360 is 24.'], r: -.9, c: 'var(--s2)', y: 238 },
] as const

export function OneComparison() {
  const [win, setWin] = useState<'B' | 'E'>('B'), [ref, width] = useWidth(), gap = 2.8, p = win === 'B' ? sigmoid(gap) : sigmoid(-gap), push = 1 - p, len = 8 + 46 * push
  return <Figure title="One network reads both answers, and one choice corrects it" illustrative
    caption="The arrows show how hard this choice pushes the two scores. Switch the choice: a result the network already expected barely moves them, and a surprise moves them a lot."
    controls={<Segmented label="The person chose" options={[{ value: 'B', label: 'Small case first' }, { value: 'E', label: 'Padded' }]} value={win} onChange={setWin} />}>
    <div ref={ref}>{width < 560 ? <div className="rm-stack">
      <div className="rm-net"><b>Language model</b><span>same weights for both, one number each</span></div>
      {LANES.map(l => { const s = l.id === win ? -1 : 1
        return <div className="rm-lane" key={l.id}><p><b><i style={{ background: l.c }} />{l.name}</b><span>{l.id === win ? 'chosen' : 'not chosen'}</span></p><strong>{l.r < 0 ? '−0.9' : '1.9'}</strong>
          <svg width={28} height={70} aria-hidden><g transform="translate(14,35)"><line y1={-s * len / 2} y2={s * (len / 2 - 6)} stroke={l.c} strokeWidth={6} /><path d={`M-10,${s * (len / 2 - 8)}h20l-10,${s * 13}z`} fill={l.c} /></g></svg></div> })}
      <dl><div><dt>Gap in score</dt><dd>2.8</dd></div><div><dt>Chance of this choice</dt><dd>{Math.round(100 * p)}%</dd></div><div><dt>Size of the push</dt><dd>{push.toFixed(2)}</dd></div></dl>
    </div> : <Diagram width={860} height={316} label={`Two answers go through the same network and get scores 1.9 and minus 0.9. The observed choice had predicted probability ${p.toFixed(2)}, so each score is pushed with weight ${push.toFixed(2)}.`}>
      <rect x={292} y={6} width={150} height={304} rx={18} fill="color-mix(in oklab, var(--accent) 15%, var(--surface))" />
      {Array.from({ length: 11 }, (_, i) => <rect key={i} x={308 + i * 11} y={24} width={5} height={214} rx={2.5} fill="var(--accent)" opacity={.18 + .055 * i} />)}
      <text className="dt" x={367} y={270} textAnchor="middle">Language model</text><text className="ds" x={367} y={289} textAnchor="middle">same weights for both</text>
      {LANES.map(l => { const up = l.id === win, s = up ? -1 : 1, cy = l.id === 'B' ? 78 : 188
        return <g key={l.id}>
          <circle cx={7} cy={cy - 31} r={5.5} fill={l.c} /><text className="dt" x={20} y={cy - 26}>{l.name}{up ? ', chosen' : ''}</text>
          {l.lines.map((t, i) => <text key={t} x={0} y={cy + i * 21} className="rm-serif">{t}</text>)}
          <Arrow points={[[254, cy], [286, cy]]} /><Arrow points={[[448, cy], [486, cy]]} />
          <text className="rm-score" x={536} y={cy + 13} textAnchor="middle">{l.r < 0 ? '−0.9' : '1.9'}</text>
          <g style={{ transition: 'opacity .2s' }}><line x1={596} x2={596} y1={cy - s * len / 2} y2={cy + s * (len / 2 - 6)} stroke={l.c} strokeWidth={6} strokeLinecap="butt" /><path d={`M586,${cy + s * (len / 2 - 8)}h20l-10,${s * 13}z`} fill={l.c} /></g>
        </g> })}
      <path d="M622,64h12v138h-12" fill="none" stroke="var(--line-2)" strokeWidth={1.5} />
      <text className="ds" x={654} y={64}>Gap in score</text><text className="rm-mid" x={654} y={89}>2.8</text>
      <text className="ds" x={654} y={122}>Predicted chance of this choice</text><text className="rm-mid" x={654} y={147}>{Math.round(100 * p)}%</text>
      <text className="ds" x={654} y={180}>Size of the push</text><text className="rm-mid" x={654} y={205}>{push.toFixed(2)}</text>
      <text className="ds" x={536} y={270} textAnchor="middle">one number,</text><text className="ds" x={536} y={287} textAnchor="middle">read at the end</text>
    </Diagram>}</div>
  </Figure>
}
