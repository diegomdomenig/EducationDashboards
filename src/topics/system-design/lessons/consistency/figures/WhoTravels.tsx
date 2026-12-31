import { useState } from 'react'
import { Figure, Segmented, Slider, useWidth } from '@/ui'
import './consistency.css'

type Rule = 'any' | 'read' | 'write'
const NEAR = 1, VIEWS = 1000, FULL = 200, MOST = 100
const NAME: Record<Rule, string> = { any: 'Any copy answers', read: 'One copy, readers wait', write: 'One copy, writers wait' }
const cost = (rule: Rule, d: number) => ({ view: rule === 'read' ? d : NEAR, buy: rule === 'write' ? 2 * d : d })
const total = (rule: Rule, d: number) => (VIEWS * cost(rule, d).view + cost(rule, d).buy) / 1000
type Stop = { at: 'customer' | 'copy' | 'leader'; t: number; label?: string }

export function WhoTravels() {
  const [rule, setRule] = useState<Rule>('read'), [d, setD] = useState(50), [ref, width] = useWidth(760)
  const narrow = width < 560, left = 86, right = narrow ? 34 : 74, x = (t: number) => left + 6 + t / FULL * (width - left - 6 - right), c = cost(rule, d)
  // the leader lies further off the longer the trip; its labels need room between two stops
  const far = 26 + 50 * d / MOST, gap = x(d) - x(0), roomy = gap >= 36, lean = gap < 62 ? 17 : 0, BLOCK = 178
  const trip = (row: number, title: string, stops: Stop[], end: string, tone: string) => {
    const y0 = row * BLOCK + 52, at = { customer: y0, copy: y0 + 18, leader: y0 + 18 + far }, ms = stops[stops.length - 1].t
    return <g key={title}>
      <text x={0} y={y0 - 38} className="wt-title">{title}</text>
      {([['customer', 'customer'], ['copy', 'nearby copy'], ['leader', 'leader']] as const).map(([k, name]) => <g key={k}><text x={0} y={at[k] + 4}>{name}</text>
        <rect x={left} y={at[k] - 4} width={width - left} height={8} rx={4} fill={k === 'customer' ? 'var(--mid)' : 'var(--neutral)'} /></g>)}
      <path d={'M' + stops.map(p => `${x(p.t)} ${at[p.at]}`).join('L')} fill="none" stroke={tone} strokeWidth={3.5} strokeLinejoin="round" strokeLinecap="round" />
      {stops.slice(0, -1).map((p, i) => <g key={i}><circle cx={x(p.t)} cy={at[p.at]} r={3.5} fill={tone} />
        {p.label && roomy && <text x={x(p.t) + (p.at === 'leader' ? i > 1 ? lean : -lean : 0)} y={p.at === 'leader' ? at.leader + 20 : y0 - 12} textAnchor="middle">{p.label}</text>}</g>)}
      <circle cx={x(ms)} cy={y0} r={7} fill={tone} stroke="var(--surface)" strokeWidth={2} />
      <text x={Math.min(x(ms) + (stops.length > 3 ? lean : 0), width - 34)} y={y0 - 13} textAnchor="middle"><tspan className="wt-end">{ms} ms</tspan>{!narrow && <tspan dx={5}>{end}</tspan>}</text>
    </g>
  }
  const view: Stop[] = [{ at: 'customer', t: 0 }, rule === 'read' ? { at: 'leader', t: d / 2, label: 'answered' } : { at: 'copy', t: NEAR / 2 }, { at: 'customer', t: c.view }]
  const buy: Stop[] = [{ at: 'customer', t: 0 }, { at: 'leader', t: d / 2, label: 'recorded' },
    ...(rule === 'write' ? [{ at: 'copy', t: d, label: 'copied' }, { at: 'leader', t: 1.5 * d, label: 'all have it' }] as Stop[] : []), { at: 'customer', t: c.buy }]
  return <Figure title="On an ordinary day, someone makes the trip" illustrative="Computed; nothing has failed"
    caption="Change who waits, then bring the leader closer. The bars add up the waiting of 1,000 views and one purchase. A view answered nearby counts as 1 ms."
    controls={<><Segmented label="Promise" value={rule} onChange={setRule} options={(['any', 'read', 'write'] as const).map(value => ({ value, label: NAME[value] }))} />
      <Slider label="Round trip to the leader" value={d} min={2} max={MOST} step={2} onChange={setD} format={v => `${v} ms`} /></>}>
    <div ref={ref} className="wt"><svg width={width} height={2 * BLOCK + 22} role="img" aria-label={`One view waits ${c.view} ms, one purchase ${c.buy} ms`}>
      {trip(0, 'One view of the seat map', view, 'in all', 'var(--s1)')}{trip(1, 'One purchase', buy, 'in all', 'var(--s2)')}
      {[0, 50, 100, 150, 200].map(t => <g key={t}><line x1={x(t)} x2={x(t)} y1={2 * BLOCK - 2} y2={2 * BLOCK + 4} stroke="var(--line-2)" /><text x={x(t)} y={2 * BLOCK + 18} textAnchor="middle" className="wt-tick">{t}{t ? '' : ' ms'}</text></g>)}
    </svg></div>
    <div className="wt-sum"><h5>Waiting in all, for 1,000 views and one purchase</h5>
      {(['any', 'read', 'write'] as const).map(r => <div key={r} data-on={r === rule}><span>{NAME[r]}</span><div><i style={{ width: `${total(r, d) / total('read', MOST) * 100}%` }} /></div><b>{total(r, d).toFixed(1)} s</b></div>)}
      <p>Not counted: when writers wait, a view of a seat that is being sold at that moment waits as well.</p></div>
  </Figure>
}
