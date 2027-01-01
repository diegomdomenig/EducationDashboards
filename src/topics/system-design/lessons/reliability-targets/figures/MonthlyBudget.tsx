import { useState } from 'react'
import { Figure, Plot, Segmented } from '@/ui'
import './reliability.css'

const FAULTS = [
  { day: 5, name: 'Faulty release', short: 'release', min: 35, share: 1.5 },
  { day: 11, name: 'Payment provider down', short: 'provider', min: 20, share: 100 },
  { day: 17, name: 'Database restart', short: 'database', min: 2, share: 100 },
  { day: 23, name: 'Everything down', short: 'everything', min: 50, share: 100 },
]
const cost = (f: typeof FAULTS[number]) => f.min * f.share / 100
const TOP = 80, M = { left: 44, right: 14 }
const STATES = [{ name: 'Release as usual', short: 'As usual', mix: 'color-mix(in oklab, var(--good) 26%, var(--surface))' }, { name: 'Careful changes only', short: 'Careful', mix: 'color-mix(in oklab, var(--warn) 42%, var(--surface))' }, { name: 'Repairs only', short: 'Repairs', mix: 'color-mix(in oklab, var(--bad) 32%, var(--surface))' }]
const say = (m: number) => m >= 10 ? String(Math.round(m)) : String(+m.toFixed(1))

export function MonthlyBudget() {
  const [target, setTarget] = useState(99.9), [on, setOn] = useState([true, true, false, false])
  const budget = Math.round((100 - target) * 432 * 1000) / 1000, live = FAULTS.filter((_, i) => on[i])
  let sum = 0
  const steps = live.map(f => ({ ...f, from: sum, to: sum += cost(f) })), left = 1 - sum / budget
  const stateOf = (used: number) => used >= budget ? 2 : used >= budget / 2 ? 1 : 0
  const spans = [{ x: 0, s: 0 }, ...steps.map(s => ({ x: s.day, s: stateOf(s.to) }))].filter((p, i, a) => !i || p.s !== a[i - 1].s).map((p, i, a) => ({ ...p, end: a[i + 1]?.x ?? 30 }))
  const stair = `M0 0${steps.map(s => `H${s.day}V${s.to}`).join('')}H30`
  return <Figure title="One month of faults against what the target permits" illustrative
    controls={<Segmented label="Target" value={target} onChange={setTarget} options={[{ value: 99, label: '99%' }, { value: 99.9, label: '99.9%' }, { value: 99.99, label: '99.99%' }]} />}
    caption="Switch faults on and off, then change the target. The same month is comfortable at 99.9%. At 99.99%, one fault at the provider uses the budget more than four times over. All minutes assume the average rate of sales: an outage in a busy evening costs more.">
    <div className="rt-cards" role="group" aria-label="Faults in this month">{FAULTS.map((f, i) => <button type="button" key={f.name} aria-pressed={on[i]} onClick={() => setOn(on.map((v, k) => k === i ? !v : v))}><b>{f.name}</b><small>{f.min} min × {f.share}% of purchases</small><small>counts as {say(cost(f))} min</small></button>)}</div>
    <Plot x={[0, 30]} y={[0, TOP]} height={310} margin={{ ...M, bottom: 68, top: 34 }} xTicks={[]} yTicks={[0, 20, 40, 60, 80]} yLabel="Minutes of complete failure so far" label={`Failure adds up to ${say(sum)} minutes. The target ${target}% permits ${say(budget)} minutes.`}>
      {p => { const wide = p.w > 520, y = Math.min(budget, TOP), path = stair.replace(/([MHV])([\d. ]+)/g, (_, c, v) => c === 'M' ? `M0 ${p.y(0)}` : c === 'H' ? `H${p.x(+v)}` : `V${p.y(Math.min(+v, TOP))}`)
        // the budget label goes to the rightmost place above its line where neither the stair nor a step label runs through it
        const names = steps.map(s => ({ ...s, text: wide ? `${s.short} +${say(s.to - s.from)}` : `+${say(s.to - s.from)}`, hide: s.to - s.from < 1 && Math.abs(p.y(s.to) - p.y(y)) < 20 }))
        const by = p.y(y) - 9, bw = 138, clear = (x: number) => steps.every((s, i) => {
          const px = p.x(s.day), end = p.x(steps[i + 1]?.day ?? 30), hi = p.y(Math.min(s.to, TOP)), lo = p.y(Math.min(s.from, TOP)), over = (a: number, b: number) => a < by + 5 && b > by - 15
          return !(px > x - 5 && px < x + bw + 5 && over(hi, lo)) && !(px < x + bw && end > x && over(hi - 2, hi + 2)) && !(!names[i].hide && px + 7 < x + bw && px + 15 + names[i].text.length * 7.5 > x && over(hi - 21, hi - 4)) })
        let bx = p.w - bw; while (bx > 6 && !clear(bx)) bx -= 6
        return <>
          <rect width={p.w} y={p.y(y)} height={p.h - p.y(y)} fill="color-mix(in oklab, var(--good) 9%, var(--surface))" />
          <path d={`${path}V${p.h}H0Z`} fill="color-mix(in oklab, var(--bad) 20%, var(--surface))" />
          <path d={path} fill="none" stroke="var(--bad)" strokeWidth={2.5} strokeLinejoin="round" />
          {budget < TOP && <line className="ref" x2={p.w} y1={p.y(budget)} y2={p.y(budget)} />}
          <text className="mark-label" x={budget < TOP ? Math.max(6, bx) : 6} y={budget < TOP ? by : 16}>{budget < TOP ? `${target}% permits ${say(budget)}` : `99% permits 432, five times the height of this chart`}</text>
          {names.map(s => !s.hide && <text key={s.day} className="mark-label" x={p.x(s.day) + 7} y={p.y(s.to) - 8}>{s.text}</text>)}
          {spans.map(s => { const w = p.x(s.end) - p.x(s.x) - 2; return <g key={s.x} transform={`translate(${p.x(s.x)},${p.h + 8})`}><rect width={w} height={24} rx={4} fill={STATES[s.s].mix} />{w > 62 && <text className="mark-label" x={9} y={16.5} style={{ stroke: 'none' }}>{w > 160 ? STATES[s.s].name : STATES[s.s].short}</text>}</g> })}
          {[1, 10, 20, 30].map(d => <text key={d} className="tick" x={p.x(d)} y={p.h + 52} textAnchor={d === 30 ? 'end' : d === 1 ? 'start' : 'middle'}>{d === 1 ? 'day 1' : d}</text>)}
        </> }}
    </Plot>
    <p className="rt-key rt-states">{STATES.map(s => <span key={s.name}><i style={{ background: s.mix }} />{s.name}</span>)}</p>
    <div className="rt-reads" aria-live="polite"><div><b>{say(sum)} min</b>of complete failure</div><div><b>{say(budget)} min</b>permitted in 30 days</div><div><b className={left < 0 ? 'bad' : ''}>{left < 0 ? `${(sum / budget).toFixed(1)}×` : `${Math.round(left * 100)}%`}</b>{left < 0 ? 'the budget has been used' : 'of the budget left'}</div></div>
  </Figure>
}
