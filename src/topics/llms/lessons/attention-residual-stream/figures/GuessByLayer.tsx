import { useState } from 'react'
import { Figure, Legend, useWidth } from '@/ui'
import { MARY, pct } from './shared'
import './ars.css'

// GPT-2 small, last position of the sentence, final layer norm and output matrix applied after each layer.
const KEYS = [{ k: 'Mary', c: MARY }, { k: 'them', c: 'var(--s3)' }, { k: 'the', c: 'var(--s4)' }, { k: 'drink', c: 'var(--s7)' }] as const
const STOPS: { top: string; p: number; v: number[] }[] = [
  { top: 'destro', p: .744, v: [0, 0, 0, 0] }, { top: 'get', p: .164, v: [0, 0, .012, .001] }, { top: 'get', p: .161, v: [0, 0, .013, .002] },
  { top: 'be', p: .079, v: [0, 0, .034, .009] }, { top: 'fill', p: .221, v: [0, 0, .040, .083] }, { top: 'drink', p: .2, v: [0, 0, .035, .2] },
  { top: 'drink', p: .306, v: [0, .001, .022, .306] }, { top: 'accompany', p: .274, v: [0, .003, .048, .116] }, { top: 'the', p: .485, v: [0, .04, .485, .003] },
  { top: 'them', p: .836, v: [0, .836, .054, 0] }, { top: 'them', p: .758, v: [.231, .758, .003, 0] }, { top: 'Mary', p: .607, v: [.607, .367, .005, 0] }, { top: 'Mary', p: .446, v: [.446, .212, .071, 0] },
]
const name = (i: number) => i ? `After layer ${i - 1}` : 'Before any layer'
const H = 42, BAR = 22

export function GuessByLayer() {
  const [sel, setSel] = useState(10), [ref, w] = useWidth(), small = w < 560
  const x0 = small ? 128 : 260, W = w - x0 - 8
  const rows = STOPS.map(s => { const other = KEYS.some(k => k.k === s.top) ? 0 : s.p; let a = 0; return [...s.v, other].map(v => { const seg = [a, a + v]; a += v; return seg }) })
  const colors = [...KEYS.map(k => k.c as string), 'var(--neutral)'], y = (i: number) => i * H + H / 2
  const X = (v: number) => x0 + v * W
  const cur = STOPS[sel], tone = (t: string) => KEYS.find(k => k.k === t)?.c ?? 'var(--neutral)'
  const read = [{ k: cur.top, p: cur.p }, ...KEYS.map((k, j) => ({ k: k.k as string, p: cur.v[j] })).filter(r => r.k !== cur.top && r.p >= .0005).sort((a, b) => b.p - a.p)]
  return <Figure title="What GPT-2 would say after “to” if it stopped at each layer" illustrative="Measured on GPT-2 small for this lesson"
    caption="Read down. Each bar shows how the probability is shared among a few candidates, and the empty part is every other word. Watch where Mary first appears, and what the last layer does to it. Select a row for its numbers.">
    <Legend items={[...KEYS.map(k => ({ label: k.k, color: k.c })), { label: 'another top guess', color: 'var(--neutral)' }]} />
    <div ref={ref} className="ars-river">
      {small && <div className="ars-layer">Layer</div>}
      <svg width={w} height={STOPS.length * H} role="group" aria-label="Top guess and candidate probabilities after each layer">
        {STOPS.map((s, i) => <g key={i} className={`row ${sel === i ? 'on' : ''}`} role="button" tabIndex={0} aria-pressed={sel === i} aria-label={`${name(i)}: top guess ${s.top}, ${pct(s.p)}`} onClick={() => setSel(i)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(i) } }}>
          <rect className="hit" x={0} y={i * H + 1} width={w} height={H - 2} rx={8} />
          <text x={8} y={y(i)} dy=".34em" fontSize={13} fill="var(--ink-2)">{small ? (i ? i - 1 : 'in') : name(i)}</text>
          <text x={x0 - 14} y={y(i)} dy=".34em" textAnchor="end" fontSize={small ? 13.5 + 5 * s.p : 14 + 12 * s.p} fontWeight={650} fill={s.p > .15 ? 'var(--ink)' : 'var(--ink-2)'}>{s.top}</text>
        </g>)}
        <g pointerEvents="none">
          {rows.slice(0, -1).map((r, i) => r.map(([a, b], k) => { const [c, d] = rows[i + 1][k]; if (b - a + d - c < .004) return null
            const t = y(i) + BAR / 2, u = y(i + 1) - BAR / 2, m = (t + u) / 2
            return <path key={`${i}-${k}`} d={`M${X(a)},${t}C${X(a)},${m} ${X(c)},${m} ${X(c)},${u}L${X(d)},${u}C${X(d)},${m} ${X(b)},${m} ${X(b)},${t}Z`} fill={colors[k]} opacity={.3} /> }))}
          {rows.map((r, i) => <g key={i}><rect x={x0} y={y(i) - BAR / 2} width={W} height={BAR} rx={4} fill="none" stroke="var(--line)" />
            {r.map(([a, b], k) => b - a > .002 && <rect key={k} x={X(a)} y={y(i) - BAR / 2} width={Math.max(1.5, (b - a) * W - 1.5)} height={BAR} rx={3} fill={colors[k]} />)}</g>)}
        </g>
      </svg>
      <div className="ars-read"><b>{name(sel)}</b>{read.map(r => <span key={r.k}><i style={{ background: tone(r.k) }} />{r.k} <b>{pct(r.p)}</b></span>)}</div>
    </div>
  </Figure>
}
