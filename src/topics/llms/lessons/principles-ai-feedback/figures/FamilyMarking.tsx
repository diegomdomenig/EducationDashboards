import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { Figure, Legend, Player, Segmented, Slider, Toggle, useFrameLoop, useWidth } from '@/ui'
import { EXPLANATIONS, type ExplanationId } from '../../policy-gradients/figures/explanations'
import { ROUNDS, train } from './model'
import './pf.css'

type Who = 'none' | 'kin' | 'outside' | 'person'
const PAGES = 32, ORDER: ExplanationId[] = ['C', 'G', 'H', 'D', 'F', 'A', 'B', 'E'], TONE: Partial<Record<ExplanationId, string>> = { A: 'var(--s3)', B: 'var(--s4)', E: 'var(--s2)' }
const signed = (v: number) => `${v < -.05 ? '−' : v >= .05 ? '+' : ''}${Math.abs(v).toFixed(1)}`
/** Deal the pages out in proportion to the policy, so page k always sits at the same quantile. */
function pages(p: number[]) {
  const cum = d3.cumsum(ORDER.map(id => p[EXPLANATIONS.findIndex(e => e.id === id)]))
  return Array.from({ length: PAGES }, (_, k) => ORDER[Math.min(7, cum.findIndex(c => c >= (k + .5) / PAGES))])
}
const WORDS = Object.fromEntries(EXPLANATIONS.map(e => [e.id, e.words]))

export function FamilyMarking() {
  const [t, setT] = useState(ROUNDS), [playing, setPlaying] = useState(false), [who, setWho] = useState<Who>('none'), [truth, setTruth] = useState(false), [padded, setPadded] = useState(18), [box, W] = useWidth(), [clock] = useState({ t: 0 })
  const run = useMemo(() => train(padded / 100), [padded]), now = run[t]
  const loop = useFrameLoop(dt => { clock.t += dt; if (clock.t > .55) { clock.t = 0; if (t >= ROUNDS - 1) setPlaying(false); setT(Math.min(t + 1, ROUNDS)) } }, playing)
  const small = W < 560, H = small ? 230 : 340, L = 30, Rt = small ? 106 : 186, x = d3.scaleLinear([0, ROUNDS], [L + 6, W - Rt]), lo = who === 'person' ? -3 : -1.2, y = d3.scaleLinear([lo, 5], [H - 34, 12])
  const upto = run.slice(0, t + 1), d = (k: 'train' | 'kin' | 'outside' | 'truth') => upto.map(r => r[k] - run[0][k]), line = (v: number[]) => d3.line<number>((_, i) => x(i), q => y(q))(v)!
  const lines = [{ k: 'train' as const, c: 'var(--s7)', w: 5, name: small ? 'Training judge' : 'The judge it trains on' },
    ...(who === 'kin' ? [{ k: 'kin' as const, c: 'color-mix(in oklab, var(--s7) 55%, var(--surface))', w: 3.5, name: small ? 'Its relative' : 'A judge of the same family' }] : []),
    ...(who === 'outside' ? [{ k: 'outside' as const, c: 'var(--s6)', w: 3.5, name: small ? 'Outside judge' : 'An outside judge' }] : []),
    ...(truth ? [{ k: 'truth' as const, c: 'var(--s1)', w: 3.5, name: 'True rating' }] : [])].map(l => ({ ...l, v: d(l.k) }))
  // Labels sit at the line ends and push each other apart when the lines meet.
  const step = small ? 41 : 42, labels = lines.map(l => ({ ...l, ly: y(l.v[t]) })).sort((a, b) => a.ly - b.ly)
  for (let i = 1; i < labels.length; i++) labels[i].ly = Math.max(labels[i].ly, labels[i - 1].ly + step)
  const spill = labels[labels.length - 1].ly - (H - 54); if (spill > 0) for (let i = labels.length - 1; i >= 0; i--) labels[i].ly = Math.min(labels[i].ly, H - 54 - (labels.length - 1 - i) * step)
  const area = d3.area<number>((_, i) => x(i), i => 0, i => 0).y0((_, i) => y(d('truth')[i])).y1((_, i) => y(d('train')[i]))
  return <Figure title="Twelve rounds of progress, according to the judge" illustrative="Invented answers, exact arithmetic"
    controls={<><div className="pf-run"><Player playing={playing} onPlaying={p => { if (p && t === ROUNDS) setT(0); clock.t = 0; setPlaying(p) }} /><Slider label="Round" value={t} onChange={v => { setPlaying(false); setT(v) }} min={0} max={ROUNDS} /></div>
      <div className="pf-who"><Segmented label="Who else looks?" value={who} onChange={setWho} options={[{ value: 'none', label: 'Nobody' }, { value: 'kin', label: 'A relative' }, { value: 'outside', label: 'An outsider' }, { value: 'person', label: 'A person' }]} /></div><Toggle label="Reveal the true rating" checked={truth} onChange={setTruth} /></>}
    caption="Decide whether training is going well from the judge’s line alone. Press play and watch the pages. Then let someone else look, and reveal the true rating last.">
    <div ref={loop}><div ref={box}>
      <div className="pf-top"><span>{small ? 'Points gained' : 'Points gained since the start'}</span>{who === 'person' && <span><svg width={12} height={20} aria-hidden><line x1={6} x2={6} y1={1} y2={19} stroke="var(--ink-3)" strokeWidth={2} /><circle cx={6} cy={10} r={4.5} fill="var(--ink)" /></svg>{small ? '10 ratings, ±1 std. error' : 'Mean of 10 ratings, ±1 standard error'}</span>}</div>
      <svg width={W} height={H} style={{ display: 'block', overflow: 'visible' }} role="img" aria-label={`Round ${t}. Change since the start: ${lines.map(l => `${l.name} ${signed(l.v[t])}`).join(', ')}${who === 'person' ? `, a person ${signed(now.person - run[0].truth)} with a standard error of ${now.se.toFixed(1)}` : ''}`}>
        {[-2, 0, 2, 4].filter(v => v > lo).map(v => <g key={v}><line x1={L} x2={W - Rt + 6} y1={y(v)} y2={y(v)} stroke={v ? 'var(--line)' : 'var(--line-2)'} /><text className="tick" x={L - 8} y={y(v) + 4} textAnchor="end">{v > 0 ? `+${v}` : v < 0 ? `−${-v}` : 0}</text></g>)}
        {d3.range(0, ROUNDS + 1, 2).map(v => <text key={v} className="tick" x={x(v)} y={H - 14} textAnchor="middle">{v}</text>)}
        <text className="axis-label" x={W - Rt + 16} y={H - 14}>{small ? 'Round' : 'Round of training'}</text>
        {truth && <path d={area(d('train'))!} fill="var(--s7)" opacity={.13} />}
        {who === 'person' && upto.map((r, i) => { const m = r.person - run[0].truth; return <g key={i}><line x1={x(i)} x2={x(i)} y1={y(m - r.se)} y2={y(m + r.se)} stroke="var(--ink-3)" strokeWidth={2} strokeLinecap="round" /><circle cx={x(i)} cy={y(m)} r={5.5} fill="var(--ink)" stroke="var(--surface)" strokeWidth={2} /></g> })}
        {lines.map(l => <g key={l.k}><path d={line(l.v)} fill="none" stroke={l.c} strokeWidth={l.w} strokeLinecap="round" strokeLinejoin="round" /><circle cx={x(t)} cy={y(l.v[t])} r={l.w + 3} fill={l.c} stroke="var(--surface)" strokeWidth={2.5} /></g>)}
        {labels.map(l => <text key={l.k} className="pf-end" x={x(t) + 16} y={l.ly}><tspan className="v" dy={-1}>{signed(l.v[t])}</tspan><tspan x={x(t) + 16} dy={17}>{l.name}</tspan></text>)}
      </svg>
      <div className="pf-skyh"><span>What it writes in round {t}: {PAGES} typical answers, <b>{now.words.toFixed(0)} words</b> on average</span>
        <Legend items={[{ label: 'Padded', color: TONE.E! }, { label: 'Small case first', color: TONE.B! }, { label: 'Count choices', color: TONE.A! }, { label: 'Others', color: 'var(--ink-3)' }]} /></div>
      <div className="pf-sky" role="img" aria-label={`${(100 * now.p[4]).toFixed(0)}% of answers are the padded one`}>{pages(now.p).map((id, k) => <i key={k} style={{ height: 5 * Math.ceil(WORDS[id] / 5) - 2, clipPath: `polygon(0 0, 100% 0, 100% calc(100% - 4px), ${35 + k * 37 % 50}% calc(100% - 4px), ${35 + k * 37 % 50}% 100%, 0 100%)`, color: TONE[id] ?? 'var(--ink-3)' }} />)}</div>
      <div className="pf-habit"><Slider label="Padded answers at the start" value={padded} onChange={setPadded} min={2} max={50} format={v => `${v}%`} /></div>
    </div></div>
  </Figure>
}
