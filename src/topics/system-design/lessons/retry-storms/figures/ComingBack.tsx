import { useMemo, useState } from 'react'
import { Figure, Legend, Plot, Segmented } from '@/ui'
import { Readouts } from '../../../shared/queue/views'
import { BIN, CAPACITY, comingBack, DOWN, FRESH, type Fault, type Policy } from './callers'
import './retry.css'

const policies: { value: Policy; label: string }[] = [{ value: 'fixed', label: 'Always 2 s' }, { value: 'growing', label: '2 s, then 4 s' }, { value: 'random', label: 'Random, up to 2 s, then 4 s' }, { value: 'budget', label: 'Random, with a 10% budget' }]

export function ComingBack() {
  const [policy, setPolicy] = useState<Policy>('growing'), [fault, setFault] = useState<Fault>('instant')
  const run = useMemo(() => comingBack(policy, fault), [policy, fault]), top = fault === 'instant' ? 1400 : 500
  return <Figure title="When do the failed calls come back?" illustrative="Simulated in your browser"
    controls={<><Segmented label="The fault" options={[{ value: 'instant', label: '300 calls cut off at once' }, { value: 'lasting', label: 'Every call fails for 15 s' }]} value={fault} onChange={setFault} /><Segmented label="Wait before the next attempt" options={policies} value={policy} onChange={setPolicy} /></>}
    caption="With the brief fault, go through the four waits: the waves dissolve only when the wait is random. Then choose the 15-second fault, where a random wait no longer helps and only the budget keeps the load down.">
    <Legend items={[{ label: 'first attempts', color: 'var(--rs-first)' }, { label: 'repeated attempts', color: 'var(--s2)' }, { label: `room for ${CAPACITY}`, color: 'var(--ink-2)', shape: 'dash' }]} />
    <Plot x={[-1, run.end]} y={[0, top]} height={330} yLabel="Calls arriving, per second" xLabel="Seconds since the fault began" label={`Calls arriving over time. The highest quarter second is at a rate of ${Math.round(run.peak)} a second against a capacity of ${CAPACITY}.`} xTicks={9} yTicks={fault === 'instant' ? [0, 400, 800, 1200] : [0, 100, 200, 300, 400, 500]}>
      {({ x, y, w, h }) => { const bw = Math.max(1, x(BIN) - x(0) - (w > 600 ? 2 : 1)); return <>
        {fault === 'lasting' ? <><rect x={x(0)} width={x(DOWN) - x(0)} height={h} fill="var(--ink-3)" opacity={.12} /><text className="tick" x={x(0) + 8} y={16}>every call fails</text></>
          : <><line x1={x(0)} x2={x(0)} y1={0} y2={h} stroke="var(--ink-3)" strokeDasharray="3 4" /><text className="tick" x={x(0) + 8} y={16}>300 calls cut off</text></>}
        <rect x={x(-1)} width={x(run.end) - x(-1)} y={y(FRESH)} height={h - y(FRESH)} fill="var(--rs-first)" />
        {run.bins.map(b => { const a = y((b.fresh + b.again) / BIN); return b.again > 0 && <rect key={b.t} x={x(b.t)} width={bw} y={a} height={Math.max(1, y(FRESH) - a - 1)} rx={Math.min(2, bw / 3)} fill="var(--s2)" /> })}
        <line className="ref" x2={w} y1={y(CAPACITY)} y2={y(CAPACITY)} />
      </> }}
    </Plot>
    <div className="rs-gap"><Readouts items={[fault === 'instant' ? { label: 'highest rate of calls', value: Math.round(run.peak).toLocaleString('en-US'), unit: 'per second', big: true } : { label: 'calls arriving, average from second 5 to 15', value: Math.round(run.during), unit: 'per second', big: true }, { label: 'repeated calls in all', value: run.extra.toLocaleString('en-US'), big: true }, { label: `of ${run.asked.toLocaleString('en-US')} callers never got an answer`, value: run.lost.toLocaleString('en-US'), big: true }]} /></div>
  </Figure>
}
