import { useMemo, useRef, useState } from 'react'
import { Button, Figure, Player, rng, Slider, useFrameLoop, useWidth } from '@/ui'
import { RefreshCw } from 'lucide-react'
import './rlvr.css'

const N = 72, SIZES = [2, 4, 8, 16, 32, 64], END = 40, STEP = 1
const signal = (p: number, g: number) => 1 - p ** g - (1 - p) ** g, sig = (z: number) => 1 / (1 + Math.exp(-z)), pct = (v: number) => `${Math.round(100 * v)}%`
type Problem = { z: number; from: number }
/** Mixed difficulty: many problems far too hard, some far too easy, some between. */
const fresh = (): Problem[] => { const r = rng(5); return Array.from({ length: N }, () => { const z = -2.4 + 3 * r.normal(); return { z, from: z } }) }
/** Each problem has two outcomes. A group of g is sampled; its centred policy-gradient step moves the logit. */
const train = (ps: Problem[], g: number, r: () => number) => ps.map(p => { let k = 0; const q = sig(p.z); for (let i = 0; i < g; i++) if (r() < q) k++; return { ...p, z: p.z + STEP * (k / g) * (1 - k / g) } })
const swap = (ps: Problem[], r: () => number) => ps.map(p => { const q = sig(p.z); if (q > .1 && q < .9) return p; const n = .12 + .4 * r(), z = Math.log(n / (1 - n)); return { z, from: z } })

export function SignalArch() {
  const [k, setK] = useState(2), [t, setT] = useState(0), [ps, setPs] = useState(fresh), [playing, setPlaying] = useState(false), [spent, setSpent] = useState(0), [box, W] = useWidth()
  const g = SIZES[k], dice = useRef(rng(21)), clock = useRef(0)
  const ref = useFrameLoop(dt => { clock.current += dt * 12; if (clock.current < 1) return; clock.current = 0; setPs(q => train(q, g, dice.current)); setT(t + 1); setSpent(n => n + N * g); if (t + 1 >= END) setPlaying(false) }, playing)
  const reset = () => { dice.current = rng(21); setPlaying(false); setT(0); setSpent(0); setPs(fresh()) }
  const L = 6, w = W - 12, x = (p: number) => L + w * p, small = W < 560, TOP = 56, AH = 190, y = (s: number) => TOP + AH * (1 - s), note = TOP + AH + 84, lanes = note + (small ? 92 : 28), LH = 3.1, H = lanes + N * LH + 8
  const arch = useMemo(() => Array.from({ length: 201 }, (_, i) => `${i ? 'L' : 'M'}${x(i / 200).toFixed(1)},${y(signal(i / 200, g)).toFixed(1)}`).join(''), [g, W])
  const useful = ps.reduce((s, p) => s + signal(sig(p.z), g), 0) / N, solved = ps.reduce((s, p) => s + sig(p.z), 0) / N
  const shade = (p: number) => `color-mix(in oklab, var(--s1) ${Math.round(100 * signal(p, g))}%, var(--neutral))`
  return <Figure title="Only the middle of the range teaches" illustrative="Curve exact; 72 simulated problems"
    caption="Each dot is a problem, with a stem up to its chance of a useful group. Press play. Problems in the middle move right until they are solved and stop teaching. Most near 0% are still there at the end. Then swap in new problems."
    controls={<><Player playing={playing} onPlaying={p => { if (p && t >= END) setT(0); setPlaying(p) }} onReset={reset} />
      <Button onClick={() => setPs(q => swap(q, dice.current))}><RefreshCw size={15} />Swap out problems under 10% or over 90%</Button>
      <Slider label="Attempts per group" value={k} onChange={setK} min={0} max={5} format={v => String(SIZES[v])} /></>}>
    <div ref={ref}><div ref={box}><svg className="rv-svg" width={W} height={H} role="img" aria-label={`After ${t} updates with groups of ${g}, ${pct(useful)} of groups contain both right and wrong attempts. Average success rate ${pct(solved)}.`}>
      <path d={`${arch}L${x(1)},${y(0)}L${x(0)},${y(0)}Z`} fill="color-mix(in oklab, var(--s1) 10%, var(--surface))" /><path d={arch} fill="none" stroke="var(--s1)" strokeWidth={2.5} />
      <text className="rv-sub" x={0} y={16}>Chance that a group has both</text><text className="rv-sub" x={0} y={34}>right and wrong attempts</text>
      {ps.map((p, i) => { const q = sig(p.z); return <line key={i} x1={x(q)} x2={x(q)} y1={y(0)} y2={y(signal(q, g))} stroke="var(--s1)" strokeWidth={2} opacity={.55} /> })}
      <text className="rv-huge" x={-3} y={note}>{pct(useful)}</text><text className="rv-sub" x={122} y={note - 24}>of groups on the 72 problems</text><text className="rv-sub" x={122} y={note - 5}>below teach something</text>
      <g transform={small ? `translate(0,${note + 32})` : `translate(${W},${note - 24})`}><text className="rv-strong" textAnchor={small ? 'start' : 'end'}>{(N * g).toLocaleString('en-US')} attempts per update</text><text className="rv-sub" y={19} textAnchor={small ? 'start' : 'end'}>{spent.toLocaleString('en-US')} sampled so far</text></g>
      <line x1={x(0)} x2={x(1)} y1={y(0)} y2={y(0)} stroke="var(--line-2)" />
      {[0, .25, .5, .75, 1].map(v => <text key={v} className="tick" x={x(v)} y={y(0) + 21} textAnchor={v ? v === 1 ? 'end' : 'middle' : 'start'}>{pct(v)}{v === .5 && (W > 560 ? ' of attempts are right' : ' right')}</text>)}
      {ps.map((p, i) => { const q = sig(p.z), a = x(sig(p.from)), b = x(q), cy = lanes + ((i * 29) % N + .5) * LH
        return <g key={i}><line x1={a} x2={b} y1={cy} y2={cy} stroke={shade(q)} strokeWidth={2} opacity={.45} /><circle cx={b} cy={cy} r={4.5} fill={shade(q)} stroke="var(--surface)" strokeWidth={1} /></g> })}
    </svg></div></div>
    <p className="rv-count" style={{ margin: '12px 0 0' }}>{t} updates. Average success rate {pct(solved)}. Each dot moves by its own sampled groups.</p>
  </Figure>
}
