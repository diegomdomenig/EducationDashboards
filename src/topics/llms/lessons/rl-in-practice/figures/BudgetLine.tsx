import { useMemo, useState } from 'react'
import { Figure, Plot, Segmented, Slider, useWidth } from '@/ui'
import './rip.css'

/** Forty problems. need = tokens a careful attempt takes, as a multiple of the problem's budget (log-normal). Every eighth attempt is wrong however long it takes. */
const inv = (p: number): number => { if (p > .5) return -inv(1 - p); const t = Math.sqrt(-2 * Math.log(p)); return -(t - (2.515517 + .802853 * t + .010328 * t * t) / (1 + 1.432788 * t + .189269 * t * t + .001308 * t ** 3)) }
const PROBLEMS = Array.from({ length: 40 }, (_, i) => ({ need: .95 * Math.exp(.78 * inv((i + .5) / 40)), able: i % 8 !== 5 }))
const GUESS = .1, SQUEEZE = 1.4, MAX = 5.8
type Out = { len: number; reward: -1 | 0 | 1 }
const outcome = (p: typeof PROBLEMS[number], tau: number, trained: boolean): Out =>
  p.need <= tau ? { len: p.need, reward: p.able ? 1 : 0 } : !trained ? { len: p.need, reward: -1 } : p.need <= tau * SQUEEZE ? { len: tau, reward: p.able ? 1 : 0 } : { len: GUESS, reward: 0 }
const stats = (o: Out[], right: number) => ({ acc: right / 40, len: o.reduce((a, b) => a + b.len, 0) / 40, reward: o.reduce((a, b) => a + b.reward, 0) / 40 })
const at = (tau: number, trained: boolean) => { const o = PROBLEMS.map(p => outcome(p, tau, trained)); return { o, ...stats(o, trained ? o.filter(x => x.reward === 1).length : PROBLEMS.filter(p => p.able).length) } }
const PRESETS = [['Max', 4], ['High', 2], ['Low', 1]] as const, TONE = { 1: 'var(--good)', 0: 'var(--ink-3)', [-1]: 'var(--bad)' }

export function BudgetLine() {
  const [e, setE] = useState(0), [when, setWhen] = useState<'before' | 'after'>('after'), [ref, W] = useWidth(), tau = 2 ** e, trained = when === 'after', now = at(tau, trained)
  const curve = useMemo(() => Array.from({ length: 60 }, (_, i) => at(2 ** (-1.5 + 4 * i / 59), true)).map(s => [s.len, s.acc] as const), [])
  const row = W > 480 ? 9 : 7.5, H = 40 * row, PW = W - 72, x = (v: number) => PW * v / MAX, quit = now.o.map(o => trained && o.len === GUESS), guesses = quit.filter(Boolean).length, from = quit.indexOf(true) * row, to = H - 2
  return <Figure title="A tight budget teaches the model to give up on some problems" illustrative="Invented attempts, computed rewards"
    caption="Slight overruns have squeezed under the line. The rest have become quick guesses, because 0 beats −1. Pale bars show the old lengths. Raise the multiplier to bring the model back to these problems, or switch to see the rule before training responds."
    controls={<><Slider label="Multiplier τ" value={e} onChange={setE} min={-1.5} max={2.25} step={.05} format={v => (2 ** v).toFixed(2)} /><Segmented label="Attempts" options={[{ value: 'before', label: 'As the rule arrives' }, { value: 'after', label: 'After training on it' }]} value={when} onChange={setWhen} /></>}>
    <ul className="legend"><li><i style={{ ['--c' as string]: 'var(--good)' }} />Right, earns 1</li><li><i style={{ ['--c' as string]: 'var(--ink-3)' }} />Wrong, earns 0</li>
      <li>{trained ? <><i className="rip-hollow" />Quick guess, earns 0</> : <><i style={{ ['--c' as string]: 'var(--bad)' }} />Over budget, earns −1</>}</li></ul>
    <div className="rip-budget">
      <div ref={ref}><svg width={W} height={H + 46} role="img" aria-label={`Forty attempts. At multiplier ${tau.toFixed(2)}: ${now.o.filter(o => o.reward === 1).length} earn 1, ${now.o.filter(o => o.reward === 0).length} earn 0, ${now.o.filter(o => o.reward === -1).length} earn minus 1.`}>
        {trained && PROBLEMS.map((p, i) => <rect key={i} y={i * row} height={row - 2} rx={2} width={x(Math.min(p.need, MAX))} fill="var(--line)" opacity={.55} />)}
        {now.o.map((o, i) => <rect key={i} className="rip-att" x={0} y={i * row} height={row - 2} rx={2} width={Math.max(4, x(Math.min(o.len, MAX)))} fill={quit[i] ? 'var(--surface)' : TONE[o.reward]} stroke={quit[i] ? 'var(--ink)' : 'none'} strokeWidth={1.3} />)}
        {guesses > 0 && <><path d={`M${PW + 2},${from} h5 V${to} h-5`} fill="none" stroke="var(--ink-2)" strokeWidth={1.5} /><text className="mark-label" x={PW + 14} y={(from + to) / 2 - 3}>{guesses}</text><text className="mark-label" x={PW + 14} y={(from + to) / 2 + 13}>gave up</text></>}
        <g className="rip-cut" style={{ transform: `translateX(${x(tau)}px)` }}><line y1={-4} y2={H + 4} stroke="var(--ink)" strokeWidth={2} /></g>
        {[0, 1, 2, 3, 4, 5].map(v => <text key={v} className="tick" x={x(v)} y={H + 20} textAnchor={v ? 'middle' : 'start'}>{v}</text>)}
        <text className="axis-label" x={0} y={H + 41}>Tokens used, as a multiple of the problem's budget</text>
      </svg></div>
      <div className="rip-side">
        <div className="rip-read"><div><strong>{now.reward < 0 ? '−' : ''}{Math.abs(now.reward).toFixed(2)}</strong><span>average reward</span></div></div>
        <h5>The model now, and where each τ leads</h5>
        <Plot height={250} x={[0, 1.4]} y={[0, 1]} xTicks={[0, .5, 1]} yTicks={[0, .5, 1]} yFormat={v => `${100 * v}%`} xLabel="Average tokens, in budgets" yLabel="Accuracy" margin={{ left: 44, right: 14 }} label={`Accuracy against average length for models trained at different multipliers. Now ${Math.round(100 * now.acc)} percent at ${now.len.toFixed(2)} budgets.`}>{({ x, y }) => <>
          <path d={curve.map((p, i) => `${i ? 'L' : 'M'}${x(p[0])},${y(p[1])}`).join('')} fill="none" stroke="var(--line-2)" strokeWidth={2} />
          {PRESETS.map(([n, t]) => { const s = at(t, true); return <g key={n}><circle cx={x(s.len)} cy={y(s.acc)} r={4} fill="var(--ink-3)" /><text className="tick" x={x(s.len) + 9} y={y(s.acc) + 19}>{n}</text></g> })}
          <circle className="rip-dot" cx={x(now.len)} cy={y(now.acc)} r={7} fill="var(--accent)" stroke="var(--surface)" strokeWidth={2} />
        </>}</Plot>
      </div>
    </div>
  </Figure>
}
