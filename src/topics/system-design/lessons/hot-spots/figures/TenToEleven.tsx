import { useEffect, useMemo, useRef, useState } from 'react'
import { Button, Figure, rng, Segmented, useWidth } from '@/ui'
import './hot.css'

type Rule = 'mod' | 'table' | 'ring'
const KEYS = 330, OLD = 10, NEW = 11, PIECES = 110, POINTS = 100, SPAN = 2 ** 32
const random = rng(1030), hashes = Array.from({ length: KEYS }, () => Math.floor(random() * SPAN))
const points = Array.from({ length: NEW * POINTS }, (_, i) => ({ at: Math.floor(random() * SPAN), shard: Math.floor(i / POINTS) })).sort((a, b) => a.at - b.at)
const onRing = (h: number, shards: number) => { const own = points.filter(p => p.shard < shards); return (own.find(p => p.at >= h) ?? own[0]).shard }
const piece = (h: number) => Math.floor(h / SPAN * PIECES), taken = (p: number) => Math.floor(p / OLD) === (p % OLD) // each old shard hands over one of its eleven
const place = (rule: Rule, h: number, shards: number) => rule === 'mod' ? h % shards : rule === 'ring' ? onRing(h, shards) : shards === NEW && taken(piece(h)) ? OLD : piece(h) % OLD

type Spot = { row: number; slot: number }
/** Keys that stay keep their spot. Arrivals fill the holes first. */
function layout(rule: Rule) {
  const from = hashes.map(h => place(rule, h, OLD)), to = hashes.map(h => place(rule, h, NEW)), order = hashes.map((_, i) => i).sort((a, b) => piece(hashes[a]) - piece(hashes[b]))
  const before: Spot[] = [], after: Spot[] = [], used = Array.from({ length: NEW }, () => new Set<number>())
  for (let row = 0; row < OLD; row++) { let slot = 0, last = -1; for (const i of order) if (from[i] === row) { const p = piece(hashes[i]); if (rule === 'table' && last >= 0 && p !== last) slot += .8; last = p; before[i] = { row, slot: slot++ } } }
  for (const i of order) if (to[i] === from[i]) { after[i] = before[i]; used[to[i]].add(before[i].slot) }
  // close the gaps: a key that stays may slide along its own row
  const size = Array(NEW).fill(0) as number[]; for (const r of to) size[r]++
  if (rule === 'mod') for (const i of order) if (to[i] === from[i] && before[i].slot >= size[to[i]]) { const row = to[i]; let slot = 0; while (used[row].has(slot)) slot++; used[row].delete(before[i].slot); used[row].add(slot); after[i] = { row, slot } }
  let extra = 0, last = -1
  for (const i of order) if (to[i] !== from[i]) { const row = to[i]; if (rule === 'table') { const p = piece(hashes[i]); if (last >= 0 && p !== last) extra += .8; last = p; after[i] = { row, slot: extra++ }; continue } let slot = 0; while (used[row].has(slot)) slot++; used[row].add(slot); after[i] = { row, slot } }
  const counts = (a: number[]) => Array.from({ length: NEW }, (_, r) => a.filter(v => v === r).length)
  return { before, after, moved: hashes.map((_, i) => from[i] !== to[i]), counts: [counts(from), counts(to)] }
}
const arc = (a: number, b: number, r: number) => { const p = (t: number) => `${95 + r * Math.sin(t * 2 * Math.PI)} ${95 - r * Math.cos(t * 2 * Math.PI)}`; return `M${p(a)}A${r} ${r} 0 ${b - a > .5 ? 1 : 0} 1 ${p(b)}` }

function RuleView({ rule, added }: { rule: Rule; added: boolean }) {
  if (rule === 'mod') return <div className="hs-rule"><h5>How one key finds its shard</h5><dl><div><dt>its hash</dt><dd>7,243</dd></div><div><dt>divided by 10 leaves</dt><dd>3, so shard 3</dd></div>{added && <div><dt>divided by 11 leaves</dt><dd className="new">5, so shard 5</dd></div>}</dl><p>Remainder 0 means the last shard.</p></div>
  if (rule === 'table') return <div className="hs-rule"><h5>The table of 110 partitions</h5><svg width={190} height={132} role="img" aria-label="Ten of 110 partitions change their entry in the table">{Array.from({ length: PIECES }, (_, p) => <rect key={p} x={(Math.floor(p / OLD)) * 17} y={(p % OLD) * 13} width={14} height={10} rx={2} fill={added && taken(p) ? 'var(--s2)' : 'var(--neutral)'} style={{ transition: 'fill .4s' }} />)}</svg><p>Each line is one old shard, {added ? 'and each has handed over one partition.' : 'and any one partition can be given to another shard.'} On the left, a clump of dots is one partition{added ? ', and a wide hole is where one has left.' : '.'}</p></div>
  const own = points.map((p, i) => ({ from: i ? points[i - 1].at : 0, to: p.at, shard: p.shard }))
  return <div className="hs-rule"><h5>The ring of hash values</h5><svg width={190} height={190} role="img" aria-label="A ring in which shard 11 has taken about a hundred short stretches"><circle cx={95} cy={95} r={78} fill="none" stroke="var(--neutral)" strokeWidth={22} />{added && own.filter(s => s.shard === OLD).map(s => <path key={s.to} d={arc(s.from / SPAN, s.to / SPAN, 78)} fill="none" stroke="var(--s2)" strokeWidth={22} />)}<text className="hs-small" x={95} y={92} textAnchor="middle">100 points</text><text className="hs-small" x={95} y={109} textAnchor="middle">per shard</text></svg><p>{added ? 'The stretches that shard 11 has taken over.' : 'All stretches belong to the ten old shards.'}</p></div>
}

export function TenToEleven() {
  const [rule, setRule] = useState<Rule>('mod'), [added, setAdded] = useState(true), [box, W] = useWidth(600), timer = useRef(0), data = useMemo(() => layout(rule), [rule])
  useEffect(() => () => clearTimeout(timer.current), [])
  const pick = (r: Rule) => { clearTimeout(timer.current); setRule(r); setAdded(false); timer.current = window.setTimeout(() => setAdded(true), 900) }
  const spots = added ? data.after : data.before, longest = Math.max(...data.before.map(s => s.slot), ...data.after.map(s => s.slot)) + 1, L = 66, R = 34, pitch = (W - L - R) / longest, r = Math.min(4.8, pitch * .42), ROW = 23, moved = data.moved.filter(Boolean).length, counts = data.counts[added ? 1 : 0]
  return <Figure title="The eleventh shard arrives" illustrative="Computed in your browser"
    controls={<><Segmented label="Rule that places a key" options={[{ value: 'mod', label: 'Remainder' }, { value: 'table', label: 'Fixed partitions' }, { value: 'ring', label: 'Ring' }]} value={rule} onChange={pick} />
      <Button primary={!added} onClick={() => { clearTimeout(timer.current); setAdded(!added) }}>{added ? 'Take it away again' : 'Add shard 11'}</Button></>}
    caption="Each dot is one of 330 keys, and an orange dot has had to move. Change the rule and watch who travels. Under two of the rules, no key moves from one old shard to another.">
    <div className="hs-nums">
      <div><b>{added ? `${Math.round(100 * moved / KEYS)}%` : '0%'}</b><span>of the keys have moved</span></div>
      <div><b>{added ? moved : 0}</b><span>keys copied to another machine</span></div>
      <div><b>30</b><span>keys would fill the new shard fairly</span></div>
      <div><b>{Math.max(...counts)}</b><span>keys on the fullest shard</span></div></div>
    <div className="hs-move"><div ref={box}><svg className="hs-svg" width={W} height={NEW * ROW + 4} role="img" aria-label={`Keys on each shard: ${counts.join(', ')}. ${added ? moved : 0} of 330 have moved.`}>
      {counts.map((c, i) => { const row = i === OLD && !added ? OLD : rule === 'mod' ? (i || (added ? NEW : OLD)) - 1 : i, name = row + 1; return <g key={i} opacity={row === OLD && !added ? .35 : 1}><text className="hs-small" x={0} y={row * ROW + 16}>shard {name}</text><line x1={L} x2={W - R} y1={row * ROW + ROW - .5} y2={row * ROW + ROW - .5} stroke="var(--line)" /><text className="hs-small" x={W} y={row * ROW + 16} textAnchor="end">{c}</text></g> })}
      {spots.map((s, i) => { const row = rule === 'mod' ? (s.row || (added ? NEW : OLD)) - 1 : s.row; return <circle key={i} className="dot" r={r} style={{ transform: `translate(${L + (s.slot + .5) * pitch}px, ${row * ROW + 11.5}px)`, transitionDelay: `${(i % 30) * 8}ms` }} fill={added && data.moved[i] ? 'var(--s2)' : 'var(--hs-rest)'} /> })}
    </svg></div><RuleView rule={rule} added={added} /></div>
  </Figure>
}
