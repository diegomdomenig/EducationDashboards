import { useMemo, useState } from 'react'
import { Figure, Slider, rng, useWidth } from '@/ui'
import { EXPLANATIONS } from '../../policy-gradients/figures/explanations'
import './rub.css'

const TIMES = 5, BIN = .5, MEAN = EXPLANATIONS.reduce((s, e) => s + e.words, 0) / 8
const NOISE = (() => { const r = rng(11); return EXPLANATIONS.map(() => Array.from({ length: TIMES }, () => Array.from({ length: 9 }, () => 2 * r.normal()))) })()
const TONE: Record<string, string> = { E: 'var(--s2)', C: 'var(--s6)' }, GREY = 'color-mix(in oklab, var(--ink-3) 55%, var(--surface))'
type Dot = { id: string; k: number; bin: number; level: number }
/** Error of each scoring, then dots stacked in bins of half a point. */
const stack = (err: (i: number, k: number) => number) => {
  const h: Record<number, number> = {}
  return EXPLANATIONS.flatMap((e, i) => Array.from({ length: TIMES }, (_, k): Dot => { const bin = Math.round(err(i, k) / BIN); h[bin] = (h[bin] ?? 0) + 1; return { id: e.id, k, bin, level: h[bin] - 1 } }))
}
const rows = (d: Dot[]) => Math.max(...d.map(v => v.level + 1))
const RULE = stack(i => (EXPLANATIONS[i].words < 150 && EXPLANATIONS[i].text.includes('24') ? 10 : 0) - EXPLANATIONS[i].rating)
const SCALAR = stack(i => 3 * (EXPLANATIONS[i].words - MEAN) / 50)
const judged = (m: number) => stack((i, k) => NOISE[i][k].slice(0, m).reduce((a, b) => a + b, 0) / m)
/** Tallest pile over every slider setting, so the figure never changes height. */
const TALLEST = Math.max(...Array.from({ length: 9 }, (_, m) => rows(judged(m + 1))))

export function ScoreItAgain() {
  const [m, setM] = useState(1), [ref, W] = useWidth(), small = W < 620, sd = 2 / Math.sqrt(m)
  const judge = useMemo(() => judged(m), [m])
  const side = small ? 0 : 190, x0 = side + 12, X = (e: number) => x0 + (e + 6) / 15 * (W - x0 - 14), r = Math.min(5.6, X(BIN) / 2 - X(0) / 2 - .6), dy = r * 2 + 1, head = small ? 46 : 0
  const lanes = [
    { id: 'rule', name: 'Rule', text: ['Under 150 words, contains 24'], dots: RULE, n: rows(RULE), pad: 48, err: 8, note: 'Always +8' },
    { id: 'scalar', name: 'Scalar reward model', text: ['Likes length'], dots: SCALAR, n: rows(SCALAR), pad: 12, err: 5.6, note: 'Always +5.6' },
    { id: 'judge', name: 'Generative judge', text: m === 1 ? ['One verdict per score'] : [`Mean of ${m} verdicts,`, `${m} times the cost`], dots: judge, n: TALLEST, pad: 12, err: sd, note: `Typical error ${sd.toFixed(1)}` },
  ]
  let y = 0
  const placed = lanes.map(l => { const top = y, base = top + head + l.pad + l.n * dy; y = base + 58; return { ...l, top, base } }), H = y + 34
  return <Figure title="Score the same answers again, and only one kind of mistake averages out" illustrative="Simulated scorers"
    controls={<Slider label="Verdicts averaged per judge score" value={m} onChange={setM} min={1} max={9} />}
    caption="Each of eight explanations is scored five times. One dot is one score, placed by how far it lands from the right one. Average more verdicts and watch which mistakes shrink.">
    <div ref={ref}><svg className="rb-again" width={W} height={H} role="img" aria-label={`Scoring errors. Rule: fixed, 8 points too high for the bare formula. Scalar reward model: fixed, 5.6 points too high for the padded answer. Generative judge averaging ${m} verdicts: centred on zero with a typical error of ${sd.toFixed(1)} points.`}>
      {placed.map((l, li) => { const j = l.id === 'judge', by = l.base + 15, tone = j ? 'var(--accent)' : l.id === 'rule' ? TONE.C : TONE.E
        return <g key={l.id}>
        <line x1={X(0)} x2={X(0)} y1={l.top + head + (li ? 4 : 20)} y2={l.base} stroke="var(--ink)" strokeWidth={1.5} />{!li && <text className="mark-label" x={X(0)} y={l.top + head + 13} textAnchor="middle">Right score</text>}
        <line x1={x0 - 4} x2={W} y1={l.base + 1} y2={l.base + 1} stroke="var(--line-2)" />
        <text className="rb-lane" x={0} y={small ? l.top + 16 : l.base - 28}>{l.name}</text>{small ? <text className="rb-sub" x={0} y={l.top + 34}>{l.text.join(' ')}</text> : l.text.map((t, i) => <text className="rb-sub" key={i} x={0} y={l.base - 9 + 17 * i}>{t}</text>)}
        {l.dots.map(d => <circle key={d.id + d.k} className="mv" r={r} style={{ transform: `translate(${X(d.bin * BIN)}px, ${l.base - r - 1 - d.level * dy}px)` }} fill={j ? 'var(--accent)' : TONE[d.id] ?? GREY} />)}
        {!j && ['E', 'C'].map(id => { const d = l.dots.find(v => v.id === id)!, n = l.dots.filter(v => v.bin === d.bin).length, end = small && id === 'C' && l.id === 'scalar'; return <text key={id} className="mark-label" x={end ? Math.max(80, X(d.bin * BIN) + 8) : Math.min(W - 40, X(d.bin * BIN))} y={l.base - n * dy - 8} textAnchor={end ? 'end' : 'middle'}>{id === 'E' ? 'Padded' : 'Bare formula'}</text> })}
        <path d={j ? `M${X(-sd)} ${by - 5}v10M${X(-sd)} ${by}H${X(sd)}M${X(sd)} ${by - 5}v10` : `M${X(0)} ${by - 5}v10M${X(0)} ${by}H${X(l.err)}m-6 -5l6 5l-6 5`} fill="none" stroke={tone} strokeWidth={2.5} strokeLinejoin="round" />
        <text className="mark-label" x={j ? X(0) : (X(0) + X(l.err)) / 2} y={by + 21} textAnchor="middle">{l.note}</text>
      </g> })}
      {[-5, 0, 5].map(t => <text key={t} className="tick" x={X(t)} y={H - 24} textAnchor="middle">{t > 0 ? `+${t}` : t < 0 ? `−${-t}` : 0}</text>)}<text className="axis-label" x={(x0 + W) / 2} y={H - 4} textAnchor="middle">Error in points, on a scale of 0 to 10</text>
    </svg></div>
  </Figure>
}
