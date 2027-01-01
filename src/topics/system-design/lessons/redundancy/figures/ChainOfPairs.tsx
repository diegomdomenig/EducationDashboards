import { useState } from 'react'
import { Button, Figure, Slider, useWidth } from '@/ui'
import './redundancy.css'

const PARTS = ['Balancer', 'Servers', 'Cache', 'Database', 'Payment provider'], MONTH = 30 * 86400
const DOWN = [.01, .005, .002, .001, .0005, .0002, .0001]
/** Two significant digits of the share that fails. */
const pct = (down: number) => `${+(100 - +(100 * down).toPrecision(2)).toFixed(9)}%`
const time = (s: number) => s < 1 ? `${+s.toPrecision(2)} s` : s < 10 ? `${s.toFixed(1)} s` : s < 100 ? `${s.toFixed(0)} s` : s < 5400 ? `${(s / 60).toFixed(0)} min` : `${(s / 3600).toFixed(1)} h`
const LO = .1, HI = 3.6e5, TICKS: [number, string][] = [[1, '1 s'], [60, '1 min'], [3600, '1 hour'], [86400, '1 day']]

export function ChainOfPairs() {
  const [k, setK] = useState(3), [two, setTwo] = useState([false, false, false, false, false]), [ref, w] = useWidth(760)
  const d = DOWN[k], each = two.map(t => t ? d * d : d), up = each.reduce((a, v) => a * (1 - v), 1), sum = 1 - up, secs = sum * MONTH, all = two.every(Boolean)
  const X = (s: number) => 8 + (w - 16) * Math.log(s / LO) / Math.log(HI / LO), one = X(d * MONTH), here = X(secs), near = Math.abs(here - one) < 150
  // Two close labels point away from each other and stay inside the drawing.
  const ONE = 98, ALL = 84, chainX = here < one ? Math.min(Math.max(here + 9, ALL), w - ONE - 10) : Math.min(here - 2, w - ALL), oneX = here < one ? Math.max(Math.min(one - 5, w - ONE), chainX + 10) : Math.min(one - 10, chainX - 10)
  return <Figure title="Five parts in a row, each with a possible second copy" illustrative="Calculated, assuming independent failures"
    controls={<><div className="rd-slider"><Slider label="Each copy works" value={k} onChange={setK} min={0} max={DOWN.length - 1} format={i => pct(DOWN[i])} /></div><Button onClick={() => setTwo(two.map(() => !all))}>{all ? 'Back to one of each' : 'Double everything'}</Button></>}
    caption="Click a part to give it a second copy. With four parts doubled, notice how much the single one still costs.">
    <div className="rd-chain">{PARTS.map((p, i) => <button type="button" key={p} aria-pressed={two[i]} aria-label={`${p}: ${two[i] ? 'two copies' : 'one copy'}, fails ${time(each[i] * MONTH)} in 30 days`} onClick={() => setTwo(two.map((t, j) => j === i ? !t : t))}>
      <span className={`rd-link ${two[i] ? 'two' : ''}`}><i /><i /></span><b>{p}</b><em>{time(each[i] * MONTH)}</em></button>)}</div>
    <div className="rd-sum" aria-live="polite"><div><b>{pct(sum)}</b><span>of the time a purchase works</span></div><div><b>{time(secs)}</b><span>of failure in 30 days</span></div></div>
    <div ref={ref} className="rd-ruler"><svg width={w} height={78} role="img" aria-label={`Failure in 30 days on a logarithmic scale: ${time(secs)} for the chain, ${time(d * MONTH)} for one copy of one part`}>
      <line x1={X(LO)} x2={X(HI)} y1={42} y2={42} className="axis" />
      {TICKS.map(([s, t]) => <g key={t}><line x1={X(s)} x2={X(s)} y1={38} y2={46} className="axis" /><text x={X(s)} y={66} textAnchor="middle">{t}</text></g>)}
      <circle cx={one} cy={42} r={5} className="one" /><circle cx={here} cy={42} r={9} className="here" style={{ transition: 'cx .35s' }} />
      <text x={near ? oneX : one} y={24} textAnchor={near ? here < one ? 'start' : 'end' : one > w - 90 ? 'end' : 'middle'}>one single part</text>
      <text x={near ? chainX : here} y={24} textAnchor={near ? here < one ? 'end' : 'start' : here < 60 ? 'start' : 'middle'} className="strong">whole chain</text>
    </svg></div>
  </Figure>
}
