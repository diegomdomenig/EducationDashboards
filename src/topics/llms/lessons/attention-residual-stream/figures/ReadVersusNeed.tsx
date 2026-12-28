import { useState } from 'react'
import { Figure, Legend, Segmented, useWidth } from '@/ui'
import { JOHN, MARY, SENTENCE, pct } from './shared'
import './ars.css'

// GPT-2 small. attn: head 9.6 from the last "to" (sources not listed round to 0). mary, john: probabilities after the last position is barred from reading that token in all layers.
const ATTN = [.33, .49, 0, .12, 0, 0, 0, 0, 0, .06, 0, 0, 0], BASE = .446
const AFTER = [[.001, 0], [.046, .126], [.412, .067], [.426, .019], [.475, .06], [.458, .06], [.452, .059], [.47, .058], [.473, .068], [.16, .086], [.241, .068], [.411, .055], [.025, .004]]
const ROW = 38, TOP = 46
type Order = 'text' | 'read' | 'need'

export function ReadVersusNeed() {
  const [order, setOrder] = useState<Order>('text'), [ref, w] = useWidth(), small = w < 560
  const mid = small ? 62 : 96, cx = w * (small ? .39 : .42), L = cx - mid / 2, R = cx + mid / 2, sl = (L - 44) / .5, sr = (w - R - 44) / .5
  const idx = AFTER.map((_, i) => i), sorted = order === 'text' ? idx : [...idx].sort((a, b) => order === 'read' ? ATTN[b] - ATTN[a] : AFTER[a][0] - AFTER[b][0])
  return <Figure title="Where a head looks, and what the prediction needs" illustrative="Measured on GPT-2 small for this lesson"
    controls={<Segmented label="Order words by" value={order} onChange={setOrder} options={[{ value: 'text', label: 'Sentence' }, { value: 'read', label: 'Weight in head 9.6' }, { value: 'need', label: 'Damage when cut' }]} />}
    caption="Left: how head 9.6 spreads its weight from the last “to” (a dot is about zero). Right: the prediction when no head may read that word from “to”. In shaded rows Mary falls below 10%. Sort by one side and compare the other.">
    <Legend items={[{ label: 'Head 9.6 weight', color: 'var(--ink-3)' }, { label: 'Mary, after the cut', color: MARY }, { label: 'John, after the cut', color: JOHN }]} />
    <div ref={ref}><svg width={w} height={TOP + 13 * ROW + 6} className="ars-svg" style={{ display: 'block' }} role="img" aria-label="Attention weight of head 9.6 on each word, and the probability of Mary and John when that word is blocked">
      <text x={L} y={14} textAnchor="end" fontSize={14} fontWeight={600} fill="var(--ink)">{small ? 'Read' : 'Where head 9.6 reads'}</text><text x={R} y={14} fontSize={14} fontWeight={600} fill="var(--ink)">{small ? 'Prediction once cut' : 'Prediction with that word cut off'}</text>
      {AFTER.map(([m], i) => m < .1 && <rect key={i} x={0} y={1} width={w} height={ROW - 2} rx={8} fill="var(--sunken)" style={{ transform: `translateY(${TOP + sorted.indexOf(i) * ROW}px)`, transition: 'transform .6s ease' }} />)}
      <line x1={R + BASE * sr} x2={R + BASE * sr} y1={TOP - 6} y2={TOP + 13 * ROW} stroke="var(--ink-2)" strokeWidth={1.5} strokeDasharray="5 4" /><text x={R + BASE * sr} y={TOP - 12} textAnchor="middle" fontSize={12.5} fill="var(--ink-2)">Mary, no cut 45%</text>
      {AFTER.map(([m, j], i) => { const row = sorted.indexOf(i), hurt = m < .1
        return <g key={i} style={{ transform: `translateY(${TOP + row * ROW}px)`, transition: 'transform .6s ease' }}>
          <text x={cx} y={ROW / 2} dy=".35em" textAnchor="middle" fontSize={small ? 14.5 : 16.5} fontWeight={hurt ? 700 : 500} fill="var(--ink)">{SENTENCE[i]}</text>
          {ATTN[i] > 0 && <><rect x={L - ATTN[i] * sl} y={9} width={ATTN[i] * sl} height={20} rx={4} fill="var(--ink-3)" /><text x={L - ATTN[i] * sl - 7} y={ROW / 2} dy=".35em" textAnchor="end" fontSize={13} fontWeight={600} fill="var(--ink)">{pct(ATTN[i])}</text></>}
          {!ATTN[i] && <circle cx={L - 3} cy={ROW / 2} r={2.5} fill="var(--line-2)" />}
          <rect x={R} y={5} width={Math.max(2, m * sr)} height={15} rx={4} fill={MARY} /><rect x={R} y={23} width={Math.max(1.5, j * sr)} height={8} rx={3} fill={JOHN} />
          <text x={R + (m * sr + 46 < BASE * sr ? m : Math.max(m, BASE)) * sr + 8} y={12.5} dy=".35em" fontSize={13} fontWeight={600} fill="var(--ink)">{pct(m)}</text>
          {j > m && <text x={R + j * sr + 8} y={27.5} dy=".35em" fontSize={13} fontWeight={600} fill="var(--ink)">{pct(j)}</text>}
        </g> })}
    </svg></div>
  </Figure>
}
