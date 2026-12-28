import { Figure, useWidth } from '@/ui'
import './over.css'

const DAYS = ['Thu 24', 'Fri 25', 'Sat 26', 'Sun 27', 'Mon 28', 'Tue 29']
const CHECKS = [
  { by: 'Offline evaluations', q: 'generally looked good', note: 'No test for sycophancy was among them.', c: 'var(--good)' },
  { by: 'A/B test with users', q: 'liked it', note: 'A small group preferred the new version.', c: 'var(--good)' },
  { by: 'Expert testers', q: 'slightly off', note: 'Some said the behaviour felt this way. OpenAI launched anyway.', c: 'var(--warn)' },
]
export function FourDays() {
  const [box, W] = useWidth(), small = W < 620, H = small ? 190 : 146, x = (d: number) => W * d / DAYS.length, T = small ? 110 : 66, B = H - 34
  const notes: [number, string[], 'start' | 'end'][] = [[.35, ['Rollout starts'], 'start'], [3.8, small ? ['Emergency change', 'to the system prompt'] : ['Late Sunday: emergency change to the system prompt'], 'end'], [4.4, ['Rollback starts'], 'start']]
  return <Figure title="Two of three checks said yes, and the update lasted four days" source={{ label: 'OpenAI, 2 May 2025', url: 'https://openai.com/index/expanding-on-sycophancy/' }}
    caption="GPT-4o, April 2025. The evaluations and the A/B test agreed. Only some expert testers had doubts, and they had no measurement to support them. Dates are OpenAI’s. The slopes between them are schematic.">
    <div className="ov-votes">{CHECKS.map(c => <div key={c.by} style={{ ['--c' as string]: c.c }}><h5>{c.by}</h5><q>{c.q}</q><p>{c.note}</p></div>)}</div>
    <div ref={box}><svg width={W} height={H} style={{ display: 'block', overflow: 'visible' }} role="img" aria-label="Share of users on the update: rises from 24 to 25 April, stays full until 28 April, then falls over about 24 hours">
      <text className="ov-big" x={0} y={16}>Share of users on the update <tspan style={{ fontWeight: 400, fill: 'var(--ink-2)' }}>(schematic)</tspan></text>
      <path d={`M${x(.35)},${B}C${x(.9)},${B} ${x(1)},${T} ${x(1.6)},${T}H${x(4.4)}C${x(4.8)},${T} ${x(5)},${B} ${x(5.4)},${B}Z`} fill="color-mix(in oklab, var(--s5) 45%, var(--surface))" />
      <line x1={0} x2={W} y1={B} y2={B} stroke="var(--line-2)" />
      {DAYS.map((d, i) => <text key={d} className="tick" x={x(i + .5)} y={B + 22} textAnchor="middle">{small ? d.slice(4) : d}</text>)}
      {notes.map(([d, t, a], i) => { const y0 = T - 8, up = small && i === 1 ? 34 : 0
        return <g key={i}><line x1={x(d)} x2={x(d)} y1={i ? T : B} y2={y0 - up} stroke="var(--ink)" strokeWidth={1.5} />{t.map((s, k) => <text key={s} className="mark-label" x={i === 0 ? 0 : i === 2 ? Math.min(x(d), W - 94) : x(d)} y={y0 - up - 8 - (t.length - 1 - k) * 16} textAnchor={i === 0 ? 'start' : a}>{s}</text>)}</g> })}
    </svg></div>
  </Figure>
}
