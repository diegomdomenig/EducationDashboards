import { Arrow, Diagram, Figure, Stepper, useWidth } from '@/ui'
import { byId } from '../../policy-gradients/figures/explanations'
import { signed, tilt } from './shared'
import './rlhf.css'

const BETA = 3, now = tilt(1 / 8), E = byId.E, score = E.rating + .06 * E.words
const charge = BETA * Math.log(now.p.E / E.p0), expected = now.score - BETA * now.kl, adv = score - charge - expected
const pct = (v: number) => `${Math.round(100 * v)}%`
const steps = [
  { title: 'Write', text: `The policy is partly trained, and it samples an answer to the 360 prompt. This time it writes the padded one, which it now does ${pct(now.p.E)} of the time.` },
  { title: 'Score', text: `The reward model reads the finished answer and returns ${score.toFixed(1)}. Its weights are frozen. It was trained before the loop began.` },
  { title: 'Charge for distance', text: `The reference, a frozen copy of the starting model, gave this answer ${pct(E.p0)} of the time. The policy pays for the increase: 3 × log(${now.p.E.toFixed(3)} / ${E.p0.toFixed(2)}) = ${charge.toFixed(1)} points. The next section explains why.` },
  { title: 'Compare with what was expected', text: `The value model predicts the average result for this prompt, ${expected.toFixed(1)} after charges. The answer did better by ${adv.toFixed(1)}. That difference is its advantage. A later section shows how the value model does this token by token.` },
  { title: 'Update', text: 'The advantage is positive, so the policy is adjusted to make this answer more likely. The value model is adjusted too, towards the result it should have predicted. Then the answers are discarded and the loop starts again.' },
]
const TXT = ['To understand why 360', 'has 24 divisors, it helps', 'to think carefully about', 'what a divisor is. A divisor', 'of 360 is a whole number', 'that divides 360 with', 'nothing left over. The key', 'idea is prime …']

function Net({ x, y, w, h, name, trained, on }: { x: number; y: number; w: number; h: number; name: string; trained?: boolean; on: boolean }) {
  return <g className="rl-fade" opacity={on ? 1 : .42}><rect x={x} y={y} width={w} height={h} rx={14} fill={trained ? 'color-mix(in oklab, var(--accent) 16%, var(--surface))' : 'var(--sunken)'} stroke={trained ? 'var(--accent)' : 'var(--ink-3)'} strokeWidth={trained ? 2 : 1.5} strokeDasharray={trained ? undefined : '2 5'} strokeLinecap="round" />
    <text className="rl-net" x={x + w / 2} y={y + h / 2 - 3} textAnchor="middle">{name}</text><text className="ds" x={x + w / 2} y={y + h / 2 + 17} textAnchor="middle">{trained ? 'being trained' : 'frozen'}</text></g>
}
const rows = [{ name: 'Reward model', y: 28, v: score.toFixed(1), label: 'score' }, { name: 'Reference', y: 134, v: signed(-charge), label: 'charge' }, { name: 'Value model', y: 240, v: signed(-expected), label: 'expected' }]

/** Phone layout, drawn at true size: the answer on top, then one full-width row per network, then the sum. */
function Narrow({ i, W }: { i: number; W: number }) {
  const row = 74, y0 = 142, end = y0 + 3 * row, cx = 118, up = i === 4
  return <svg width={W} height={end + 84} className="rl-block" role="img" aria-label={`Step ${i + 1}: ${steps[i].title}`}>
    <Net x={1} y={14} w={100} h={74} name="Policy" trained on={i === 0 || i === 4} />
    <Arrow points={[[103, 51], [cx - 3, 51]]} active={i === 0} tone={i === 0 ? 'var(--accent)' : undefined} />
    <rect x={cx} y={1} width={W - cx - 1} height={108} rx={6} fill="var(--surface)" stroke="var(--line-2)" /><rect x={cx} y={1} width={5} height={108} rx={2.5} fill="var(--s2)" />
    <text className="rl-net" x={cx + 16} y={27}>Padded</text><text className="ds" x={W - 12} y={27} textAnchor="end">158 words</text>
    {['To understand why 360', 'has 24 divisors, it helps', 'to think carefully …'].map((t, k) => <text key={k} className="rl-serif" x={cx + 16} y={51 + k * 21}>{t}</text>)}
    {rows.map((r, k) => { const on = i === k + 1, seen = i >= k + 1, y = y0 + k * row
      return <g key={r.name}><Arrow points={[[cx + 24, 111], [cx + 24, 124], [30, 124], [30, y + 30], [45, y + 30]]} active={on} tone={on ? 'var(--accent)' : undefined} />
        <Net x={48} y={y} w={138} h={60} name={r.name} trained={k === 2} on={on || (k === 2 && up)} /><Arrow points={[[189, y + 30], [213, y + 30]]} active={on} tone={on ? 'var(--accent)' : undefined} />
        <text className="rl-sum rl-fade" x={W - 4} y={y + 31} textAnchor="end" opacity={seen ? 1 : 0}>{r.v}</text><text className="ds rl-fade" x={W - 4} y={y + 51} textAnchor="end" opacity={seen ? 1 : .4}>{r.label}</text></g> })}
    <line x1={W - 92} x2={W} y1={end} y2={end} stroke="var(--ink)" strokeWidth={1.5} opacity={i >= 3 ? 1 : .2} />
    <text className="rl-sum total rl-fade" x={W - 4} y={end + 43} textAnchor="end" opacity={i >= 3 ? 1 : 0}>{signed(adv)}</text><text className="ds rl-fade" x={W - 4} y={end + 65} textAnchor="end" opacity={i >= 3 ? 1 : .4}>advantage</text>
    <Arrow points={[[W - 100, end + 32], [10, end + 32], [10, 92]]} active={up} tone={up ? 'var(--accent)' : undefined} /><text className="mark-label" x={22} y={end + 54} opacity={up ? 1 : .35}>make this answer more likely</text>
  </svg>
}

export function OneBatch() {
  const [box, W] = useWidth()
  return <Figure title="One answer through one turn of the loop" illustrative="Invented answers, exact arithmetic"
    caption="Step through and watch the sum build. Only two of the four networks change. The other two stay frozen: one supplies the score, the other remembers where training began.">
    <div ref={box}><Stepper steps={steps}>{i => W < 640 ? <Narrow i={i} W={W} /> : <Diagram height={436} label={`Step ${i + 1}: ${steps[i].title}`}>
      <Net x={8} y={121} w={138} h={86} name="Policy" trained on={i === 0 || i === 4} />
      <Arrow points={[[150, 164], [204, 164]]} active={i === 0} tone={i === 0 ? 'var(--accent)' : undefined} />
      <g><rect x={210} y={28} width={222} height={292} rx={6} fill="var(--surface)" stroke="var(--line-2)" /><rect x={210} y={28} width={6} height={292} rx={3} fill="var(--s2)" />
        <text className="rl-net" x={234} y={62}>Padded</text><text className="ds" x={416} y={62} textAnchor="end">158 words</text>
        {TXT.map((t, k) => <text key={k} className="rl-serif" x={234} y={98 + k * 27}>{t}</text>)}</g>
      {rows.map((r, k) => { const on = i === k + 1, seen = i >= k + 1
        return <g key={r.name}><Arrow points={[[438, r.y + 40], [488, r.y + 40]]} active={on} tone={on ? 'var(--accent)' : undefined} /><Net x={494} y={r.y} w={160} h={80} name={r.name} trained={k === 2} on={on || (k === 2 && i === 4)} />
          <Arrow points={[[658, r.y + 40], [702, r.y + 40]]} active={on} tone={on ? 'var(--accent)' : undefined} />
          <text className="rl-sum rl-fade" x={832} y={r.y + 44} textAnchor="end" opacity={seen ? 1 : 0}>{r.v}</text><text className="ds rl-fade" x={832} y={r.y + 66} textAnchor="end" opacity={seen ? 1 : .4}>{r.label}</text></g> })}
      <line x1={716} x2={836} y1={336} y2={336} stroke="var(--ink)" strokeWidth={1.5} opacity={i >= 3 ? 1 : .2} />
      <text className="rl-sum total rl-fade" x={832} y={380} textAnchor="end" opacity={i >= 3 ? 1 : 0}>{signed(adv)}</text><text className="ds rl-fade" x={832} y={403} textAnchor="end" opacity={i >= 3 ? 1 : .4}>advantage</text>
      <Arrow points={[[716, 372], [77, 372], [77, 213]]} active={i === 4} tone={i === 4 ? 'var(--accent)' : undefined} /><text className="mark-label" x={396} y={396} textAnchor="middle" opacity={i === 4 ? 1 : .35}>make this answer more likely</text>
    </Diagram>}</Stepper></div>
  </Figure>
}
