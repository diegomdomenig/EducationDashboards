import { useMemo, useState } from 'react'
import { Button, Figure, Plot, rng, Segmented, Slider, useWidth } from '@/ui'
import { Shuffle } from 'lucide-react'
import { ANSWERS, NS, pick, SCATTERED, SHARED, voteCurve } from './shared'
import './itc.css'

const ROWS = 9, FLOOR = 318, pct = (v: number) => `${Math.round(100 * v)}%`

export function AnswerPiles() {
  const [j, setJ] = useState(3), [errors, setErrors] = useState<'shared' | 'scattered'>('shared'), [seed, setSeed] = useState(2134), [ref, W] = useWidth()
  const w = errors === 'shared' ? SHARED : SCATTERED, n = NS[j]
  const us = useMemo(() => { const r = rng(seed * 101 + 3); return Array.from({ length: 256 }, () => r()) }, [seed]), tie = useMemo(() => rng(seed + 77)(), [seed])
  const curves = useMemo(() => ({ shared: voteCurve(SHARED), scattered: voteCurve(SCATTERED) }), []), vote = curves[errors], cover = NS.map(k => 1 - .7 ** k)
  const counts = ANSWERS.map(() => 0), bricks = us.slice(0, n).map(u => { const a = pick(u, w); return { a, k: counts[a]++ } })
  const top = Math.max(...counts), tied = counts.flatMap((c, i) => c === top ? [i] : []), kept = tied[Math.floor(tie * tied.length)]
  const per = Math.max(1, Math.ceil(top / ROWS)), BH = Math.min(66, 270 / Math.ceil(top / per)), pitch = W / 5, pw = Math.min(118, pitch - 12), left = (i: number) => i * pitch + (pitch - pw) / 2
  const height = (i: number) => Math.ceil(counts[i] / per) * BH, small = pitch < 90
  return <Figure title="The right answer can be in the pile and still lose the vote" illustrative="Simulated in your browser; answer rates invented"
    caption="Raise the attempts. 960 is soon certain to be in the pile, but past about 16 the vote gets worse, because 1,728 is more common. Then let the wrong answers scatter. 960 is no more frequent, yet with many attempts voting now finds it."
    controls={<><Slider label="Attempts" value={j} onChange={setJ} min={0} max={8} format={v => String(NS[v])} />
      <Segmented label="Wrong answers" options={[{ value: 'shared', label: 'Agree on 1,728' }, { value: 'scattered', label: 'Scatter' }]} value={errors} onChange={setErrors} />
      <Button onClick={() => setSeed(s => s + 1)}><Shuffle size={15} />Draw again</Button></>}>
    <div className="itc-lab">
      <div ref={ref}><svg width={W} height={FLOOR + 48} role="img" aria-label={`${n} attempts: ${ANSWERS.map((a, i) => `${counts[i]} say ${a.name}`).join(', ')}. The vote keeps ${ANSWERS[kept].name}.`} style={{ display: 'block', overflow: 'visible' }}>
        {ANSWERS.map((a, i) => <g key={a.name}>
          <line x1={left(i) - 2} x2={left(i) + pw} y1={FLOOR + 1} y2={FLOOR + 1} stroke="var(--line-2)" strokeWidth={2} />
          <text className="itc-ans" x={left(i) + pw / 2} y={FLOOR + 27} textAnchor="middle" style={small ? { fontSize: 13.5 } : undefined}>{a.name}{i ? '' : '\u2009✓'}</text>
          <text className="tick" x={left(i) + pw / 2} y={FLOOR + 45} textAnchor="middle">{small ? counts[i] : `${counts[i]} of ${n}`}</text></g>)}
        {bricks.map(({ a, k }, i) => { const bw = pw / per
          return <g key={`${seed}-${i}`} className="itc-drop" style={{ animationDelay: `${n <= 16 ? i * 45 : Math.max(0, i - n / 2) * (500 / n)}ms` }}><rect className="itc-brick" style={{ x: left(a) + (k % per) * bw, y: FLOOR - (Math.floor(k / per) + 1) * BH, width: bw - 2, height: BH - 2 } as React.CSSProperties} rx={per > 5 ? 2 : 4} fill={a ? 'var(--neutral)' : 'var(--s1)'} /></g> })}
        <rect className="itc-brick" fill="none" stroke="var(--s2)" strokeWidth={3} rx={7} style={{ x: left(kept) - 5, y: FLOOR - height(kept) - 4, width: pw + 8, height: height(kept) + 7 } as React.CSSProperties} />
        <g className="itc-move" style={{ transform: `translate(${left(kept) + pw / 2}px, ${FLOOR - height(kept) - 13}px)` }}><text className="itc-flag" textAnchor="middle">{tied.length > 1 ? (small ? 'Tie' : 'Tie, picked at random') : small ? 'Vote' : 'Vote keeps this'}</text></g>
      </svg></div>
      <div>
      <div className="itc-key">{[['var(--s1)', cover[j], '960 is present'], ['var(--s2)', vote[j], 'Vote is right']].map(([c, v, name]) => <p key={name as string}><b>{pct(v as number)}</b><span><i style={{ background: c as string }} />{name}</span></p>)}</div>
      <Plot x={[1, 256]} y={[0, 1]} xLog xTicks={[1, 4, 16, 64, 256]} yTicks={[0, .5, 1]} yFormat={pct} xLabel="Attempts" height={272} margin={{ top: 12, right: 16, left: 44 }} label={`Over many draws at ${n} attempts, 960 is present in ${pct(cover[j])} and wins the vote in ${pct(vote[j])}.`}>
        {({ x, y, h }) => { const line = (v: number[]) => v.map((p, i) => `${i ? 'L' : 'M'}${x(NS[i])},${y(p)}`).join('')
          const mark = (v: number, c: string) => <g key={c} className="itc-move" style={{ transform: `translate(${x(n)}px, ${y(v)}px)` }}><circle r={7} fill={c} stroke="var(--surface)" strokeWidth={2} /></g>
          return <><line x1={x(n)} x2={x(n)} y2={h} stroke="var(--line-2)" />
            <path d={line(cover)} fill="none" stroke="var(--s1)" strokeWidth={2.5} strokeLinejoin="round" /><path d={line(vote)} fill="none" stroke="var(--s2)" strokeWidth={2.5} strokeLinejoin="round" />
            {mark(cover[j], 'var(--s1)')}{mark(vote[j], 'var(--s2)')}</> }}
      </Plot></div>
    </div>
  </Figure>
}
