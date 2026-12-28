import { useState } from 'react'
import { Figure, rng, Segmented, useWidth } from '@/ui'
import './cot.css'

const R = 12.5, FULL = 32, H = FULL * R, TABLE = 40
/** A path through a table of 40 entries that never revisits one: entry[i] is where lookup i lands. */
const entry = (() => { const d = rng(12), a = Array.from({ length: TABLE }, (_, i) => i); for (let i = TABLE - 1; i; i--) { const j = Math.floor(d() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a })()
const range = (n: number) => Array.from({ length: n }, (_, i) => i)

export function TwoShapes() {
  const [n, setN] = useState(32), [ref, W] = useWidth(), wide = W >= 620
  const gap = wide ? 70 : 30, w = (W - gap) / 2, rounds = Math.log2(n), y = (r: number) => H - r * R
  const leaf = (r: number, i: number) => 4 + (i + .5) * 2 ** r * (w - 8) / FULL, slot = w / TABLE, hop = (i: number) => (entry[i] + .5) * slot
  const tree = (m: number) => range(Math.log2(m)).flatMap(r => range(m / 2 ** (r + 1)).map(i => `M${leaf(r, 2 * i)},${y(r)}L${leaf(r + 1, i)},${y(r + 1)}L${leaf(r, 2 * i + 1)},${y(r)}`)).join('')
  const walk = (m: number) => range(m + 1).map(i => `${i ? 'L' : 'M'}${hop(i)},${y(i)}`).join('')
  return <Figure title="Additions spread out sideways, lookups can only stack up" illustrative="Drawn from the two procedures"
    caption="Each round can use only results from lower rounds. On the right, a dot's horizontal position is the table entry read in that round. Change the size: doubling the additions adds one round, doubling the lookups doubles the height."
    controls={<Segmented label="How many" value={n} onChange={setN} options={[8, 16, 32].map(value => ({ value, label: String(value) }))} />}>
    <div ref={ref}><svg width={W} height={H + (wide ? 136 : 168)} role="img" aria-label={`Adding ${n} numbers in pairs takes ${rounds} rounds. Following ${n} lookups takes ${n} rounds.`}>
      <g transform="translate(0,28)">
        {[0, 8, 16, 24, 32].map(r => <g key={r}><line className="grid" x1={0} x2={w} y1={y(r)} y2={y(r)} /><line className="grid" x1={w + gap} x2={W} y1={y(r)} y2={y(r)} /><text className="tick" x={w + gap / 2} y={y(r) + 4} textAnchor="middle">{r}</text></g>)}
        <text className="tick" x={w + gap / 2} y={-14} textAnchor="middle">Round</text>
        <g fill="none" strokeWidth={1.8} strokeLinejoin="round">
          {n < FULL && <><path d={tree(FULL)} stroke="var(--line)" /><path d={walk(FULL)} stroke="var(--line)" transform={`translate(${w + gap},0)`} /></>}
          <path d={tree(n)} stroke="var(--s1)" /><path d={walk(n)} stroke="var(--s7)" transform={`translate(${w + gap},0)`} />
        </g>
        {range(rounds + 1).flatMap(r => range(n / 2 ** r).map(i => <circle key={`${r}-${i}`} cx={leaf(r, i)} cy={y(r)} r={r === rounds ? 6 : wide ? 3.6 : 2} fill="var(--s1)" />))}
        <text className="tick" x={0} y={H + 38}>The {n} numbers</text>
        <g transform={`translate(${w + gap},0)`}>
          {range(n + 1).map(i => <circle key={i} cx={hop(i)} cy={y(i)} r={i === n ? 6 : 3.6} fill="var(--s7)" />)}
          {range(TABLE).map(i => <rect key={i} x={i * slot + .5} y={H + 10} width={slot - 1} height={11} rx={1} fill={entry.slice(0, 3).includes(i) ? 'var(--s7)' : 'var(--line)'} />)}
          <text className="tick" y={H + 38}>{wide ? `Position in the table. Entry ${entry[0] + 1} says ${entry[1] + 1}, ` : 'Position in the table.'}{wide && `entry ${entry[1] + 1} says ${entry[2] + 1}.`}</text>
          {!wide && <text className="tick" y={H + 55}>{entry[0] + 1} says {entry[1] + 1}, {entry[1] + 1} says {entry[2] + 1}.</text>}
        </g>
        {[[0, `${rounds} rounds`, `Add ${n} numbers`, 'in pairs'], [w + gap, `${n} rounds`, `Follow ${n} lookups`, wide ? 'each says where to look next' : 'each gives the next']].map(([x, a, b, c]) =>
          <g key={b} transform={`translate(${x},${H + (wide ? 78 : 92)})`}><text className="cot-big">{a}</text><text className="cot-sub" y={24}>{b}{wide ? `, ${c}` : ''}</text>{!wide && <text className="cot-sub" y={43}>{c}</text>}</g>)}
      </g>
    </svg></div>
  </Figure>
}
