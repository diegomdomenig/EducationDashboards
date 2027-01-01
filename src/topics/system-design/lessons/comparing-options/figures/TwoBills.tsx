import { useState } from 'react'
import * as d3 from 'd3'
import { motion } from 'motion/react'
import { Figure, Plot, Segmented, useWidth } from '@/ui'
import { costs, invoice, STAGES } from './model'
import './comparing.css'

const X: [number, number] = [10_000, 10_000_000], Y: [number, number] = [100, 200_000], DAYS = 4
const grid = d3.range(0, 121).map(i => X[0] * (X[1] / X[0]) ** (i / 120)), SHOWN = STAGES.slice(0, 2)
type Mode = 'invoice' | 'full'
const bill = (visits: number, mode: Mode) => { if (mode === 'invoice') return invoice(visits); const c = costs(visits, 1, DAYS); return { engine: c.engine.total, hosted: c.hosted.total } }
/** traffic at which the two bills are equal */
const equal = (mode: Mode) => { let a = X[0], b = X[1]; for (let i = 0; i < 50; i++) { const m = Math.sqrt(a * b), c = bill(m, mode); if (c.hosted < c.engine) a = m; else b = m } return a }
const AT: Record<Mode, number> = { invoice: equal('invoice'), full: equal('full') }
const money = (v: number) => `$${Math.round(v).toLocaleString('en-US')}`, about = (v: number) => (+v.toPrecision(2)).toLocaleString('en-US')
const MOVE = { duration: .6, ease: 'easeInOut' } as const

export function TwoBills() {
  const [mode, setMode] = useState<Mode>('invoice'), [box, W] = useWidth(), small = W < 560, cross = AT[mode]
  return <Figure title="Leaving out the people moves the point where the winner changes" illustrative="Work estimates illustrative, list prices real"
    controls={<Segmented label="Count" options={[{ value: 'invoice', label: 'Invoices only' }, { value: 'full', label: 'People included' }]} value={mode} onChange={setMode} />}
    caption="Switch to people included. The flat line rises more than the sloping one, so they meet at about nine times the traffic. Launch changes sides, and Growth does not.">
    <div ref={box} className="co-bills">
      <Plot x={X} y={Y} xLog yLog height={small ? 330 : 400} margin={{ right: 10, left: small ? 46 : 56 }} xLabel="visits a day, one search each" yLabel="Dollars a month" xTicks={[1e4, 1e5, 1e6, 1e7]} yTicks={[100, 1e3, 1e4, 1e5]} xFormat={v => v >= 1e6 ? `${v / 1e6}M` : `${v / 1e3}K`} yFormat={v => v >= 1e3 ? `$${v / 1e3}K` : `$${v}`}
        label={`Monthly cost of the engine and the hosted service by traffic. They are equal at about ${about(cross)} visits a day.`}>
        {({ x, y, h }) => { const path = (id: 'engine' | 'hosted') => d3.line<number>(v => x(v), v => y(bill(v, mode)[id]))(grid)!, g = bill(1e6, mode)
          return <>
            <rect x={x(AT.invoice)} width={x(AT.full) - x(AT.invoice)} height={h} fill="var(--co-band)" style={{ opacity: mode === 'full' ? 1 : 0, transition: 'opacity .3s' }} />
            {SHOWN.map(s => { const b = bill(s.visits, mode); return <g key={s.id}><motion.line initial={false} animate={{ y2: y(Math.min(b.engine, b.hosted)) }} transition={MOVE} x1={x(s.visits)} x2={x(s.visits)} y1={22} stroke="var(--ink-3)" strokeWidth={1} /><text className="co-stage" x={x(s.visits)} y={14} textAnchor="middle">{s.id}</text></g> })}
            {(['engine', 'hosted'] as const).map(id => <motion.path key={id} initial={false} animate={{ d: path(id) }} transition={MOVE} fill="none" stroke={`var(--co-${id})`} strokeWidth={3} strokeLinecap="round" />)}
            {SHOWN.map(s => { const b = bill(s.visits, mode); return (['engine', 'hosted'] as const).map(id => <motion.circle key={s.id + id} initial={false} animate={{ cy: y(b[id]) }} transition={MOVE} cx={x(s.visits)} r={5} fill={`var(--co-${id})`} stroke="var(--surface)" strokeWidth={2} />) })}
            <motion.circle initial={false} animate={{ cx: x(cross), cy: y(bill(cross, mode).engine) }} transition={MOVE} r={7.5} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2.5} />
            <text className="eq" x={x(cross) + 2} y={y(bill(cross, mode).engine) + 27}>equal at {about(cross)}</text>
            <text className="name" x={x(1e6) - 12} y={y(g.hosted) - 12} textAnchor="end">Hosted service</text>
            <text className="name" x={x(X[1])} y={y(g.engine) - 12} textAnchor="end">Own engine</text>
          </> }}
      </Plot>
      <p className="key">{mode === 'full' ? <><i />traffic at which the invoices alone pick the wrong option</> : 'Counted here: the engine’s servers and the service’s fee, without any work.'}</p>
      <table aria-live="polite"><thead><tr><th>A month</th><th>Own engine</th><th>Hosted service</th></tr></thead><tbody>{SHOWN.map(s => { const b = bill(s.visits, mode), e = b.engine < b.hosted
        return <tr key={s.id}><th>{s.id}</th><td className={e ? 'win' : ''}>{money(b.engine)}</td><td className={e ? '' : 'win'}>{money(b.hosted)}</td></tr> })}</tbody></table>
    </div>
  </Figure>
}
