import { useMemo, useState } from 'react'
import { Figure, rng, Segmented, useWidth } from '@/ui'
import './hot.css'

type First = 'time' | 'event' | 'random'
const N = 120, R = 10
function land(first: First) {
  const r = rng(5)
  if (first === 'time') return Array(N).fill(R - 1) as number[]
  if (first === 'random') return Array.from({ length: N }, () => Math.floor(r() * R))
  // 2,000 events of uneven popularity; an event's number says nothing about how popular it is
  const ids = Array.from({ length: 2000 }, (_, i) => i); for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]] }
  const w = ids.map((_, k) => (k + 1) ** -.8), sum = w.reduce((a, b) => a + b)
  return Array.from({ length: N }, () => { let u = r() * sum, k = 0; while ((u -= w[k]) > 0) k++; return Math.floor(ids[k] / 200) })
}
const labels: Record<First, (i: number, small: boolean) => string> = {
  time: (i, small) => i === 0 ? (small ? 'Jan' : 'from Jan 1') : i === R - 1 ? 'now' : small ? '' : ['', 'Feb', 'Mar', 'Apr', 'May', 'Jul', 'Aug', 'Sep', 'Oct', ''][i],
  event: (i, small) => small ? (i % 3 ? '' : String(i * 200 + 1)) : `from ${i * 200 + 1}`,
  random: i => `${i}…`,
}

/** Which shards hold tonight's records of event 812, and how many hold the last hour of all events. */
const reads: Record<First, { tonight: number[]; hour: number }> = { time: { tonight: [R - 1], hour: 1 }, event: { tonight: [4], hour: R }, random: { tonight: Array.from({ length: R }, (_, i) => i), hour: R } }

export function NextRecord() {
  const [first, setFirst] = useState<First>('time'), [box, W] = useWidth(820), where = useMemo(() => land(first), [first]), small = W < 560
  const step = W / R, per = small ? 5 : 10, d = (step - (small ? 6 : 12)) / per, TOP = small ? 40 + N / per * d : 24 + Math.ceil(N / per) * d, BAND = 28, counts = Array(R).fill(0) as number[]
  const dots = where.map(s => { const k = counts[s]++; return { s, x: s * step + (small ? 3 : 6) + (k % per + .5) * d, y: TOP - 8 - (Math.floor(k / per) + .5) * d } }), most = Math.max(...counts)
  return <Figure title="Where the next 120 records go" illustrative="Simulated in your browser"
    controls={<Segmented label="The key begins with" options={[{ value: 'time', label: 'The time' }, { value: 'event', label: 'The event' }, { value: 'random', label: 'A random number' }]} value={first} onChange={setFirst} />}
    caption="Ten shards each hold one stretch of keys in order. Change what the key begins with. Compare how evenly the new records land with how many shards each question needs. (With the event first, a famous event would still be a hot key.)">
    <div className="hs-keyline"><code>{first === 'time' ? <><b>12-31 20:00:01</b> · 812 · visitor</> : first === 'event' ? <><b>812</b> · 12-31 20:00:01 · visitor</> : <><b>7f3a…</b> · 812 · 12-31 20:00:01</>}</code></div>
    <div className="hs-nums three">
      <div><b className={most === N ? 'over' : ''}>{most} of 120</b><span>new records go to the busiest shard</span></div>
      <div><b>{reads[first].tonight.length} of 10</b><span>shards asked for tonight’s records of event 812</span></div>
      <div><b>{reads[first].hour} of 10</b><span>shards asked for the last hour of all events</span></div></div>
    <div ref={box}><svg className="hs-svg" width={W} height={TOP + BAND + 24} role="img" aria-label={`New records on the ten shards: ${counts.join(', ')}`}>
      {counts.map((_, i) => <g key={i}><rect x={i * step + 1.5} y={TOP} width={step - 3} height={BAND} rx={4} fill="var(--neutral)" />{reads[first].tonight.includes(i) && <rect x={i * step + 2.5} y={TOP + 1} width={step - 5} height={BAND - 2} rx={3} fill="none" stroke="var(--s1)" strokeWidth={2.5} />}<text className="hs-small" x={i === R - 1 && first === 'time' ? W : i ? (i + .5) * step : 0} y={TOP + BAND + 19} textAnchor={i === R - 1 && first === 'time' ? 'end' : i ? 'middle' : 'start'}>{labels[first](i, small)}</text></g>)}
      <g key={first}>{dots.map((p, i) => <circle key={i} className="hs-fall" cx={p.x} cy={p.y} r={d * .4} fill="var(--s2)" style={{ animationDelay: `${i * 9}ms` }} />)}</g>
    </svg></div>
    <div className="hs-key"><span><i className="round" style={{ background: 'var(--s2)' }} />a new record</span><span><i style={{ background: 'var(--neutral)' }} />already stored, the same amount on every shard</span><span><i style={{ boxShadow: 'inset 0 0 0 2.5px var(--s1)' }} />asked for tonight’s records of event 812</span></div>
  </Figure>
}
