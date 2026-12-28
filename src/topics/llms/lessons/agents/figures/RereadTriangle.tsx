import { useMemo, useState } from 'react'
import { Figure, Legend, Plot, PlotTip, Segmented } from '@/ui'
import './agents.css'

const TURNS = 100, OWN = 200, RESULT = 800, STUB = 20, KEEP = 5, BATCH = 20, REUSED_PRICE = .1
type Policy = 'keep' | 'every' | 'batch'
type Call = { cached: number; fresh: number }
/** Exact token arithmetic: a call can reuse everything before the first turn whose text has changed. */
function simulate(p: Policy): Call[] {
  let before: number[] = [], cleared = 0
  return Array.from({ length: TURNS }, (_, k) => {
    const t = k + 1
    if (p === 'every') cleared = Math.max(0, t - KEEP)
    if (p === 'batch' && t - KEEP - cleared >= BATCH) cleared += BATCH
    const now = Array.from({ length: t }, (_, i) => OWN + (i < cleared ? STUB : RESULT))
    let cached = 0, i = 0
    while (i < before.length && before[i] === now[i]) cached += now[i++]
    if (i < before.length) cached += OWN // the model's own words come before the changed result
    before = now
    return { cached, fresh: now.reduce((a, b) => a + b) - cached }
  })
}
const total = (c: Call[]) => { const cached = c.reduce((a, r) => a + r.cached, 0), fresh = c.reduce((a, r) => a + r.fresh, 0); return { read: cached + fresh, fresh, price: fresh + REUSED_PRICE * cached } }
const POLICIES: { value: Policy; label: string }[] = [{ value: 'keep', label: 'Keep all' }, { value: 'every', label: 'Clear every turn' }, { value: 'batch', label: 'Clear 20 at a time' }]
const cost = Object.fromEntries(POLICIES.map(q => [q.value, Math.round(100 * total(simulate(q.value)).price / total(simulate('keep')).price)])) as Record<Policy, number>
const m = (v: number) => `${(v / 1e6).toFixed(2)}M`
export function RereadTriangle() {
  const [p, setP] = useState<Policy>('keep'), [hover, setHover] = useState<number | null>(null)
  const calls = useMemo(() => simulate(p), [p]), s = total(calls), h = hover === null ? null : calls[hover]
  return <Figure title="Every turn reads the whole past again" illustrative="Computed for an invented run"
    controls={<Segmented label="Old tool results" value={p} onChange={setP} options={POLICIES} />}
    caption="Each row is one call, so the shaded area is everything the model reads. Clear every turn: the area collapses, but the orange part grows and the cost hardly moves. Then clear in batches.">
    <Legend items={[{ label: 'Reused from the cache', color: 'color-mix(in oklab, var(--seq-hi) 62%, var(--seq-lo))' }, { label: 'Processed from scratch', color: 'var(--s2)' }]} />
    <div className="ag-cq"><div className="ag-tri">
      <div className="ag-stats"><strong>{cost[p]}%</strong><span>of the input cost of keeping all, if reused tokens cost a tenth</span>
        <div className="ag-costs">{POLICIES.map(q => <div key={q.value} className={q.value === p ? 'on' : ''}><span>{q.label}</span><i style={{ width: `${cost[q.value]}%` }} /><em>{cost[q.value]}%</em></div>)}</div>
        <span>{m(s.read)} tokens read, {m(s.fresh)} from scratch</span></div>
      <Plot label={`Tokens read at each of 100 calls. Total ${m(s.read)}, of which ${m(s.fresh)} processed from scratch.`} x={[0, 100000]} y={[100, 0]} yTicks={[1, 25, 50, 75, 100]} xTicks={5} height={470} xLabel="Tokens read in one call" yLabel="Turn"
        onHover={q => setHover(q && Math.max(0, Math.min(TURNS - 1, Math.floor(q.y))))}
        overlay={a => h && hover !== null && <PlotTip x={a.x(h.cached + h.fresh)} y={a.y(hover + .5)} w={a.w}><b>Turn {hover + 1}</b><span>{h.cached.toLocaleString('en-US')} reused</span><span>{h.fresh.toLocaleString('en-US')} from scratch</span></PlotTip>}>
        {a => { const rh = a.h / TURNS; return calls.map((c, i) => <g key={i} shapeRendering="crispEdges" opacity={hover === null || hover === i ? 1 : .55}>
          <rect y={i * rh} height={rh + .3} width={a.x(c.cached)} style={{ fill: 'color-mix(in oklab, var(--seq-hi) 62%, var(--seq-lo))', transition: 'width .5s' }} />
          <rect y={i * rh} height={rh + .3} x={a.x(c.cached)} width={a.x(c.fresh)} style={{ fill: 'var(--s2)', transition: 'x .5s, width .5s' }} /></g>) }}
      </Plot>
    </div></div>
  </Figure>
}
