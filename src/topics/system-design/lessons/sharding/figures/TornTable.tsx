import { useRef, useState } from 'react'
import { animate } from 'motion/react'
import { Figure, prefersReducedMotion, Segmented, useWidth } from '@/ui'
import './sharding.css'

type Cut = 'buyer' | 'event' | 'order'
type Row = { id: string; buyer: string; event: string; seat: string; order: number; shard: Record<Cut, 0 | 1> }
const ROWS: Row[] = [
  { id: 'a14', buyer: 'Ana', event: 'Friday', seat: '14C', order: 9001, shard: { buyer: 0, event: 0, order: 0 } },
  { id: 'a3', buyer: 'Ana', event: 'Saturday', seat: '3A', order: 9001, shard: { buyer: 0, event: 1, order: 0 } },
  { id: 'old', buyer: 'Ana', event: 'In May', seat: '22F', order: 8740, shard: { buyer: 0, event: 1, order: 1 } },
  { id: 'b14', buyer: 'Ben', event: 'Friday', seat: '14C', order: 9002, shard: { buyer: 1, event: 0, order: 1 } },
  { id: 'cleo', buyer: 'Cleo', event: 'Saturday', seat: '3B', order: 8995, shard: { buyer: 1, event: 1, order: 0 } },
]
const RULES = [
  { id: 'seat', rows: ['a14', 'b14'], tone: 'var(--s2)', bad: 'sold twice', name: 'Seat 14C on Friday is sold once', lost: 'Neither shard sees both rows. The seat is sold twice.', kept: 'The database refuses Ben’s ticket.' },
  { id: 'mine', rows: ['a14', 'a3', 'old'], tone: 'var(--s7)', bad: 'slower', name: '“My tickets” is one lookup', lost: 'The page has to ask every shard.', kept: 'All of Ana’s tickets are on one shard.' },
  { id: 'basket', rows: ['a14', 'a3'], tone: 'var(--s3)', bad: 'can be half done', name: 'Order 9001 is whole or absent', lost: 'One ticket may be stored and the other not.', kept: 'One transaction covers both tickets.' },
]
const CUTS = [{ value: 'buyer', label: 'Buyer' }, { value: 'event', label: 'Event' }, { value: 'order', label: 'Order number' }] as const
const R = 44, HEAD = 40, GAP = 44

/** Where everything stands for a key: the tear, and the middle of each row. */
const place = (cut: Cut) => {
  const parts = [0, 1].map(s => ROWS.filter(r => r.shard[cut] === s)), tear = HEAD + parts[0].length * R + 10
  return { tear, y: ROWS.map(r => (r.shard[cut] ? tear + GAP : 0) + HEAD + parts[r.shard[cut]].indexOf(r) * R + R / 2) }
}
const crosses = (rule: (typeof RULES)[number], cut: Cut) => new Set(rule.rows.map(i => ROWS.find(q => q.id === i)!.shard[cut])).size > 1

export function TornTable() {
  const [cut, setCut] = useState<Cut>('buyer'), [at, setAt] = useState(() => place('buyer')), move = useRef<{ stop: () => void } | null>(null), [box, W] = useWidth(780), small = W < 560
  /** Rows, tear and threads all follow this one set of positions. */
  const change = (next: Cut) => {
    const from = at, to = place(next), mix = (a: number, b: number, p: number) => a + (b - a) * p
    setCut(next); move.current?.stop()
    if (prefersReducedMotion()) return setAt(to)
    move.current = animate(0, 1, { duration: .6, ease: [.3, .7, .2, 1], onUpdate: p => setAt({ tear: mix(from.tear, to.tear, p), y: from.y.map((v, i) => mix(v, to.y[i], p)) }) })
  }
  const lane = small ? 19 : 34, gutter = RULES.length * lane + (small ? 10 : 24)
  const tear = at.tear, startB = tear + GAP, total = 2 * HEAD + ROWS.length * R + 20 + GAP
  const y = (id: string) => at.y[ROWS.findIndex(q => q.id === id)]
  const seatKept = cut === 'event', paper = W - gutter
  const teeth = (top: number, dir: 1 | -1) => { const n = Math.round(paper / 13), pts: string[] = []; for (let i = 0; i <= n; i++) pts.push(`${(i * paper / n).toFixed(1)},${top + (i % 2 ? 7 * dir : 0)}`); return pts }
  const sheet = (s: 0 | 1) => s ? `M${teeth(startB, 1).join('L')}V${total}H0Z` : `M0,0H${paper}V${tear}L${teeth(tear, -1).reverse().join('L')}Z`
  return <Figure title="Each key keeps some rules inside a shard and cuts through others" illustrative="Invented tickets"
    controls={<Segmented label="Divide the tickets by" options={CUTS} value={cut} onChange={change} />}
    caption="Two of many shards. Change the key and watch which threads cross the tear. They are not equal: some losses make a page slower, and one puts two people at the same door.">
    <div ref={box} className="sh-torn" style={{ height: total }}>
      <svg width={W} height={total} role="img" aria-label={`Tickets divided by ${cut}. ${RULES.map(r => `${r.name}: ${crosses(r, cut) ? r.bad : 'kept'}`).join('. ')}`}>
        <path className="sh-sheet" d={sheet(0)} /><path className="sh-sheet" d={sheet(1)} />
        {RULES.map((rule, k) => {
          const ys = rule.rows.map(y).sort((a, b) => a - b), x = paper + 14 + k * lane + (small ? 0 : 8), mid = tear + GAP / 2, broken = ys[0] < mid && ys[ys.length - 1] > mid, end = ys[ys.length - 1]
          const upper = ys.filter(v => v < mid), lower = ys.filter(v => v >= mid)
          return <g key={rule.id} stroke={rule.tone} fill="none" strokeWidth={k ? 2 : 4.5} strokeLinecap="round">
            {ys.map((v, i) => <line key={i} x1={paper - 7} x2={x} y1={v + (k - 1) * 9} y2={v + (k - 1) * 9} strokeWidth={k ? 1.5 : 3} />)}
            {broken ? <><path d={`M${x},${upper[0] + (k - 1) * 9}V${tear - 2}q0,9 -7,13`} /><path d={`M${x},${lower[lower.length - 1] + (k - 1) * 9}V${startB + 2}q0,-9 7,-13`} /></> : <path d={`M${x},${ys[0] + (k - 1) * 9}V${end + (k - 1) * 9}`} />}
            {ys.map((v, i) => <circle key={i} cx={paper - 7} cy={v + (k - 1) * 9} r={k ? 3.5 : 4.5} fill={rule.tone} stroke="var(--surface)" strokeWidth={1.5} />)}
          </g> })}
      </svg>
      {[0, 1].map(s => <div key={s} className="sh-head" style={{ top: s ? startB + 7 : 4, width: paper - (small ? 13 : 16) }}><b>Shard {s ? 'B' : 'A'}</b><span>Event</span><span>Seat</span><span>Order</span><span>{small ? '' : 'Purchase'}</span></div>)}
      {ROWS.map(r => { const refused = seatKept && r.id === 'b14', is14 = r.seat === '14C', twice = is14 && !seatKept
        return <div key={r.id} className={`sh-row ${is14 ? 'seat' : ''} ${refused ? 'no' : ''} ${twice ? 'twice' : ''}`} style={{ transform: `translateY(${y(r.id) - R / 2}px)`, width: paper - (small ? 13 : 16) }}><b>{r.buyer}</b><span>{r.event}</span><span>{r.seat}</span><span>{r.order}</span><em>{refused ? 'refused' : twice ? 'sold twice' : small ? 'sold' : 'confirmed'}</em></div> })}
    </div>
    <ul className="sh-rules">{RULES.map(r => { const lost = crosses(r, cut)
      return <li key={r.id} className={lost ? r.id === 'seat' ? 'lost' : 'lost mild' : undefined} style={{ ['--c' as string]: r.tone }}><b>{r.name}</b><em>{lost ? r.bad : 'kept'}</em><span>{lost ? r.lost : r.kept}</span>{r.id === 'seat' && <strong>This one must never break.</strong>}</li> })}</ul>
  </Figure>
}
