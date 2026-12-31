import { useMemo, useState } from 'react'
import { Figure, Plot, Slider, rng } from '@/ui'
import { Facts } from '../../../shared/lanes'

const LIMITS = [1, 2, 3, 5, 7, 10, 15, 20, 30, 45, 60, 90, 120], N = 100, TOP = 420, DIED = 19.5
/** 100 silences whose lengths follow "longer than t seconds happens 100 / t times", spread over 30 days. */
const month = () => {
  const r = rng(12), slots = Array.from({ length: N }, (_, i) => ({ day: (i + .5) / N * 30, k: r() })).sort((a, b) => a.k - b.k)
  return slots.map((s, i) => ({ day: s.day + (r() - .5) * .12, length: N / (i + .5) })).map(s => Math.abs(s.day - DIED) < .28 ? { ...s, day: DIED + (s.day < DIED ? -.36 : .36) } : s)
}
const say = (s: number) => s < 60 ? `${s} second${s > 1 ? 's' : ''}` : s === 60 ? '1 minute' : `${s / 60} minutes`

export function SilentMonth() {
  const [i, setI] = useState(5), limit = LIMITS[i], all = useMemo(month, []), over = Array.from({ length: N }, (_, k) => N / (k + .5)).filter(l => l > limit).length
  return <Figure title="A month of silences, and the moment N2 stops waiting" illustrative="Simulated from an invented pattern"
    controls={<Slider label="Timeout" value={i} min={0} max={LIMITS.length - 1} format={k => say(LIMITS[k])} onChange={setI} />}
    caption="Move the timeout. Lower it and more needles of a healthy leader cross the line. Raise it and the line, which is also the time everyone waits after a real death, climbs with it. Heights are on a logarithmic scale: 1 to 10 seconds takes as much room as 10 to 100.">
    <Plot x={[0, 30]} y={[1, TOP]} yLog height={350} margin={{ left: 62, right: 68, top: 34 }} xTicks={[0, 5, 10, 15, 20, 25, 30]} yTicks={[1, 10, 60, 300]} yFormat={v => v < 60 ? `${v} s` : `${v / 60} min`} xLabel="Day of the month" yLabel="How long N1 was silent"
      label={`100 silences of N1 in a month. ${over} last longer than ${limit} seconds. On day 20 N1 really dies and its silence never ends.`}>
      {p => { const y = p.y(limit), wide = p.w > 480, X = p.x(DIED)
        return <>
          <rect x={0} y={0} width={p.w} height={y} fill="var(--bad)" opacity={.045} />
          {all.map(s => { const x = p.x(s.day), top = p.y(s.length), w = wide ? 3 : 1.6
            return <g key={s.day}><line x1={x} x2={x} y1={p.h} y2={Math.max(top, y)} stroke="var(--ink-3)" strokeOpacity={.75} strokeWidth={w} strokeLinecap="round" />
              {top < y && <><line x1={x} x2={x} y1={y} y2={top} stroke="var(--bad)" strokeWidth={w} strokeLinecap="round" />{over <= 40 && <circle cx={x} cy={y} r={wide ? 5 : 3.5} fill="var(--bad)" stroke="var(--surface)" strokeWidth={1.5} />}</>}</g> })}
          <line x1={X} x2={X} y1={p.h} y2={y} stroke="var(--ink)" strokeWidth={wide ? 5 : 3.5} /><line x1={X} x2={X} y1={y} y2={4} stroke="var(--ink)" strokeWidth={wide ? 5 : 3.5} strokeDasharray="2 6" /><path d={`M${X - 7} 9 L${X} -3 L${X + 7} 9`} fill="none" stroke="var(--ink)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
          <text className="mark-label" x={X + 14} y={8}>{wide ? 'N1 dies. This silence never ends.' : 'N1 dies'}</text>
          <line x2={p.w} y1={y} y2={y} stroke="var(--ink)" strokeWidth={1.75} /><circle cx={X} cy={y} r={7} fill="var(--surface)" stroke="var(--ink)" strokeWidth={3} />
          {['N2 takes', 'over here'].map((s, k) => <text key={s} className="mark-label" x={p.w + 8} y={Math.min(y, p.h - 14) - 3 + k * 16}>{s}</text>)}
        </> }}
    </Plot>
    <Facts items={[{ label: 'Healthy leaders replaced this month', value: String(over), tone: 'var(--bad)', strong: true }, { label: 'Waiting when N1 really dies', value: say(limit), tone: 'var(--ink)', strong: true }]} />
  </Figure>
}
