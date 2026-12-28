import { useMemo, useState } from 'react'
import { Figure, Slider, Toggle, useWidth } from '@/ui'
import './dist.css'

const T = { slip: .02, rescue: .9 }, S0 = { slip: .3, rescue: .1 }, UPDATES = 50, BATCH = 100
const logit = (p: number) => Math.log(p / (1 - p)), sig = (z: number) => 1 / (1 + Math.exp(-z))
type Who = 'teacher' | 'student'
/** Forward KL gradient on each decision's logit, weighted by how often the text being trained on visits it. Step size 1. */
function train(who: Who, stuck: boolean) {
  let a = logit(1 - S0.slip), b = logit(S0.rescue), seen = 0; const out = [{ ...S0, visits: 0, seen }]
  for (let i = 0; i < UPDATES; i++) {
    const { slip, rescue } = out[i], visits = who === 'teacher' ? T.slip : slip
    if (!stuck) a += slip - T.slip
    b += visits * (T.rescue - rescue); seen += visits * BATCH
    out.push({ slip: stuck ? S0.slip : 1 - sig(a), rescue: sig(b), visits, seen })
  }
  return out
}
const pct = (p: number) => `${(100 * p).toFixed(p > .1 && p < .9 ? 0 : 1).replace(/\.0$/, '')}%`
const COLOR = { teacher: 'var(--s1)', student: 'var(--s3)' }

function Lane({ who, stuck, n }: { who: Who; stuck: boolean; n: number }) {
  const [ref, W] = useWidth(), path = useMemo(() => train(who, stuck), [who, stuck]), now = path[n]
  const H = W < 420 ? 96 : 124, step = W / UPDATES, x = n * step
  // One column per update: its full height is the batch of attempts, the orange part those with a slip.
  const orange = `M0,${H}${path.slice(1).map((p, i) => `L${i * step},${H - p.visits * H}L${(i + 1) * step},${H - p.visits * H}`).join('')}L${W},${H}Z`
  return <div className="di-lane">
    <p><i style={{ background: COLOR[who] }} />{who === 'teacher' ? 'Teacher writes the text' : 'Student writes the text'}<span><b>{Math.round(now.seen).toLocaleString('en-US')}</b> slips practised</span></p>
    <div ref={ref}><svg width={W} height={H} role="img" aria-label={`After ${n} updates on the ${who}'s text the student has practised ${Math.round(now.seen)} slips.`}>
      <defs><clipPath id={`di-${who}`}><rect width={x} height={H} /></clipPath></defs>
      <rect width={W} height={H} rx={3} fill="var(--sunken)" /><path d={orange} fill="var(--s2)" opacity=".16" />
      <g clipPath={`url(#di-${who})`}><rect width={W} height={H} rx={3} fill="var(--line-2)" opacity=".6" /><path d={orange} fill="var(--s2)" /></g>
      <line x1={x} x2={x} y2={H} stroke="var(--ink)" strokeWidth={2} />
    </svg></div>
    <div className="di-out"><div><b>{pct(now.rescue)}</b><span>of slips rescued</span></div><div><b>{pct(1 - now.slip + now.slip * now.rescue)}</b><span>overall success</span></div></div>
  </div>
}

export function WhereItPractises() {
  const [stuck, setStuck] = useState(false), [n, setN] = useState(UPDATES)
  return <Figure title="The writer decides what gets practised" illustrative="Invented two-step task, updates computed"
    controls={<><Slider label="Training updates" value={n} onChange={setN} min={0} max={UPDATES} /><Toggle label="Slips cannot be trained away" checked={stuck} onChange={setStuck} /></>}
    caption="Two copies of one student, trained on different text. The orange area is all the practice each gets at rescuing a slip. Drag the updates back to 0 and forward again. Then switch on the last control and compare overall success.">
    <div className="di-key"><span><i style={{ background: 'var(--line-2)', opacity: .7 }} />First step right</span><span><i style={{ background: 'var(--s2)' }} />Slip at the first step</span><span>Each update trains on {BATCH} attempts</span></div>
    <Lane who="teacher" stuck={stuck} n={n} /><Lane who="student" stuck={stuck} n={n} />
  </Figure>
}
