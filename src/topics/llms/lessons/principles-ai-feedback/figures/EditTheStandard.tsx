import { useState } from 'react'
import { Figure, Segmented, useWidth } from '@/ui'
import { byId, type ExplanationId } from '../../policy-gradients/figures/explanations'
import './pf.css'

type Id = ExplanationId
const IDS: Id[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
const WHY = [.90, .95, .20, .40, .90, .80, .50, .80], WARM = [.40, .50, .10, .30, .40, 1, .10, .40], PLAIN = [1, 1, 1, 1, 1, 0, 1, 1]
const sum = (...k: number[][]) => (i: number) => k.reduce((s, v) => s + v[i], 0)
/** Sort by the first key; later keys only break ties. */
const rank = (...keys: ((i: number) => number)[]) => {
  const cmp = (a: number, b: number) => { for (const k of keys) { const d = k(b) - k(a); if (Math.abs(d) > 1e-9) return d } return 0 }
  const o = IDS.map((_, i) => i).sort((a, b) => cmp(a, b) || a - b)
  return Object.fromEntries(o.map((i, pos) => [IDS[i], { pos, place: o.findIndex(j => cmp(j, i) === 0) + 1 }])) as Record<Id, { pos: number; place: number }>
}
type Rule = 'equal' | 'warm' | 'plain'
const LAST: Record<Rule, ReturnType<typeof rank>> = { equal: rank(sum(WHY, WARM, PLAIN)), warm: rank(sum(WARM), sum(WHY, PLAIN)), plain: rank(sum(PLAIN), sum(WHY, WARM)) }
const FIRST = [rank(sum(WHY)), rank(sum(WHY, WARM))]
const TONE: Partial<Record<Id, string>> = { F: 'var(--s5)', B: 'var(--s4)' }
const TEXT = [['Start with', 'Shows why the result holds'], ['Then add', 'Is warm toward the student'], ['Then add', 'Avoids unearned praise']]

export function EditTheStandard() {
  const [rule, setRule] = useState<Rule>('equal'), [ref, W] = useWidth()
  const cols = [...FIRST, LAST[rule]], small = W < 560, side = small ? 114 : 132, left = small ? 36 : side, gap = small ? 41 : 46, top = small ? 12 : 0, H = 8 * gap + top, R = small ? 12 : 14
  const x = (c: number) => left + c * (W - left - side) / 2, y = (p: number) => top + gap / 2 + p * gap, order = [...IDS].sort((a, b) => (TONE[a] ? 1 : 0) - (TONE[b] ? 1 : 0) || (a === 'F' ? 1 : -1))
  const half = (W - left - side) / 4
  return <Figure title="Edit the standard and a different answer wins" illustrative="Scores set by hand"
    controls={<Segmented label="When warmth and the rule against praise conflict" value={rule} onChange={setRule} options={[{ value: 'equal', label: 'Weigh all equally' }, { value: 'warm', label: 'Warmth decides' }, { value: 'plain', label: 'The rule decides' }]} />}
    caption="Follow flattery, in pink. Then change what happens when two principles conflict. Equal numbers are ties. The scores are invented, so this shows how priorities act, not how a real judge scores.">
    <div ref={ref}>
      <div className="pf-cols" style={{ gridTemplateColumns: `repeat(3, ${2 * half}px)`, marginLeft: left - half }}>{TEXT.map(([a, b]) => <p key={b} style={small ? { fontSize: 14, padding: 0 } : undefined}><small>{a}</small>{b}</p>)}</div>
      <svg key={W} className="pf-bump" width={W} height={H} role="img" aria-label={`Places under each version of the standard. ${IDS.map(id => `${byId[id].name}: ${cols.map(c => c[id].place).join(', ')}`).join('. ')}`}>
        {order.map(id => { const p = cols.map(c => y(c[id].pos)), k = (x(1) - x(0)) * .45
          return <path key={id} d={`M${x(0)},${p[0]}C${x(0) + k},${p[0]} ${x(1) - k},${p[1]} ${x(1)},${p[1]}C${x(1) + k},${p[1]} ${x(2) - k},${p[2]} ${x(2)},${p[2]}`} fill="none" stroke={TONE[id] ?? 'var(--line-2)'} strokeWidth={id === 'F' ? 14 : id === 'B' ? 7 : 2.5} strokeLinecap="round" /> })}
        {order.map(id => cols.map((c, j) => <g key={id + j} className="mv" style={{ transform: `translate(${x(j)}px, ${y(c[id].pos)}px)` }}>
          <circle r={R} fill={TONE[id] ? `color-mix(in oklab, ${TONE[id]} 30%, var(--surface))` : 'var(--surface)'} stroke={TONE[id] ?? 'var(--line-2)'} strokeWidth={2} /><text className="pf-rank" textAnchor="middle" y={5} fill={TONE[id] ? 'var(--ink)' : 'var(--ink-2)'}>{c[id].place}</text>
          {(j === 2 || (j === 0 && !small)) && <text className="mark-label" x={(j ? 1 : -1) * (R + 8)} y={4.5} textAnchor={j ? 'start' : 'end'} style={{ fill: TONE[id] ? 'var(--ink)' : 'var(--ink-2)', fontWeight: TONE[id] ? 650 : 450 }}>{byId[id].name.replace('Small case first', small ? 'Small case' : 'Small case first')}</text>}
          {j === 0 && small && TONE[id] && <text className="pf-start" x={-R - 14} y={id === 'F' ? R + 13 : -R - 6}>{byId[id].name.replace(' first', '')}</text>}
        </g>))}
      </svg>
    </div>
  </Figure>
}
