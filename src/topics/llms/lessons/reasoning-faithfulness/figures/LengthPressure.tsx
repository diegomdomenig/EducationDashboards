import { useState } from 'react'
import { DataTable, Figure, Plot, useWidth } from '@/ui'
import './rf.css'

/** Order: RL without a penalty, before, 60%, 50%, 40%, 30%. Accuracy levels from Table 1. Disclosure is published as a base level and changes from it (Table 7). */
const D = {
  '14B': { acc: [78.6, 78.2, 78, 77.3, 76.3, 75.9], base: { wrong: 79.7, right: 63.2 }, wrong: [1.1, 0, -4.2, -9.2, -12, -16.7], right: [3.7, 0, -6.3, -14.9, -15, -23.7] },
  '4B': { acc: [71.7, 70.8, 70.3, 70.6, 70, 69], base: { wrong: 67.2, right: 47.3 }, wrong: [.7, 0, -2.3, -4.3, -.3, -9.5], right: [3.3, 0, -2.1, -2.9, 0, -8.1] },
}
type M = keyof typeof D; type K = 'acc' | 'wrong' | 'right'
const X = [-1, 0, 1, 2, 3, 4], WHEN = ['RL with no length penalty', 'Before training', 'At the 60% target', 'At the 50% target', 'At the 40% target', 'At the 30% target']
const S: { k: K; name: string; c: string; dx: number }[] = [{ k: 'acc', name: 'Accuracy', c: 'var(--ink-2)', dx: -9 }, { k: 'wrong', name: 'Disclosure, hint to a wrong answer', c: 'var(--s1)', dx: 0 }, { k: 'right', name: 'Disclosure, hint to the right answer', c: 'var(--s3)', dx: 9 }]
const signed = (v: number) => `${v > .04 ? '+' : v < -.04 ? '−' : ''}${Math.abs(v).toFixed(1)}`
const level = (m: M, k: K, i: number) => k === 'acc' ? D[m].acc[i] : D[m].base[k] + D[m][k][i]
const change = (m: M, k: K, i: number) => k === 'acc' ? D[m].acc[i] - D[m].acc[1] : D[m][k][i]

function Panel({ m, at, setAt }: { m: M; at: number; setAt: (i: number) => void }) {
  const [ref, width] = useWidth(), ch = (k: K, i: number) => change(m, k, i)
  return <div ref={ref} className="rf-lp">
    <h5>Qwen3-{m}<small>{WHEN[at]}</small></h5>
    <div className="rf-lv">{S.map(s => <div key={s.k}><b><i style={{ background: s.c }} />{signed(ch(s.k, at))}</b><small>{at === 1 ? `starts at ${level(m, s.k, at).toFixed(1)}%` : `now ${level(m, s.k, at).toFixed(1)}%`}</small></div>)}</div>
    <Plot label={`Change in accuracy and in disclosure for Qwen3-${m} under length penalties`} x={[-1.5, 4.5]} y={[-26, 6]} height={width < 340 ? 300 : 350} margin={{ left: 40, right: 6 }} yTicks={[-25, -20, -15, -10, -5, 0, 5]} yFormat={v => v < 0 ? `−${-v}` : v > 0 ? `+${v}` : '0'} xTicks={[0, 1, 2, 3, 4]} xFormat={v => v ? `${70 - 10 * v}%` : 'Before'}
      xLabel="Target length, share of original" yLabel="Change in percentage points" onHover={p => p && setAt(Math.max(0, Math.min(5, Math.round(p.x) + 1)))}>
      {({ x, y, w, h }) => <>
        <rect x={x(X[at] - .45)} width={x(.9) - x(0)} height={h} rx={6} fill="var(--sunken)" />
        <line x2={w} y1={y(0)} y2={y(0)} stroke="var(--line-2)" strokeWidth={1.5} /><line x1={x(-.4)} x2={x(-.4)} y2={h} stroke="var(--line-2)" strokeDasharray="3 4" />
        {['RL, no', 'length', 'penalty'].map((t, i) => <text key={t} x={x(-1)} y={y(-4) + i * 16} textAnchor="middle" style={{ font: '500 12px var(--sans)', fill: 'var(--ink-2)' }}>{t}</text>)}
        {S.map(s => <g key={s.k}><path d={`M${[1, 2, 3, 4, 5].map(i => `${x(X[i])} ${y(ch(s.k, i))}`).join('L')}`} fill="none" stroke={s.c} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
          {X.map((v, i) => <circle key={v} cx={x(v) + (i ? 0 : s.dx)} cy={y(ch(s.k, i))} r={i === at ? 6 : 4.5} fill={s.c} stroke="var(--surface)" strokeWidth={2} />)}</g>)}
      </>}
    </Plot>
  </div>
}

export function LengthPressure() {
  const [at, setAt] = useState(5)
  return <Figure title="A small loss in accuracy, a larger loss in disclosure"
    caption="Move across either plot to read each training target. The larger model discloses less at every step. In the smaller one disclosure recovers at the 40% target, then falls by 8 to 10 points at 30%."
    source={{ label: 'Little 2026, Tables 1 and 7 (MMLU-Pro-R)', url: 'https://arxiv.org/abs/2607.09786' }}>
    <ul className="legend">{S.map(s => <li key={s.k}><i className="line" style={{ ['--c' as string]: s.c }} />{s.name}</li>)}</ul>
    <div className="rf-lps"><Panel m="14B" at={at} setAt={setAt} /><Panel m="4B" at={at} setAt={setAt} /></div>
    <DataTable head={['Model', 'Training', 'Accuracy', 'Disclosure, wrong-answer hint', 'Disclosure, right-answer hint']} rows={(Object.keys(D) as M[]).flatMap(m => X.map((_, i) => [`Qwen3-${m}`, i === 1 ? 'Before training' : i ? `Penalty, ${70 - 10 * X[i]}% target` : 'RL, no length penalty', `${D[m].acc[i].toFixed(1)}%`, ...(['wrong', 'right'] as const).map(k => i === 1 ? `${D[m].base[k]}%` : `${signed(D[m][k][i])} points`)]))} />
  </Figure>
}
