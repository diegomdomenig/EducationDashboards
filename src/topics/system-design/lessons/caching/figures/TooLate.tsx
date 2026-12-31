import { useState } from 'react'
import { motion } from 'motion/react'
import { Figure, prefersReducedMotion, Segmented, Stepper, useWidth } from '@/ui'
import './caching.css'

type Mode = 'plain' | 'permit'
const steps = (m: Mode) => [
  { title: 'Server A looks in the cache and misses', text: m === 'permit' ? 'The cache has no copy. It hands server A permit 51, which allows one store under this name.' : 'The cache has no copy of the event, so server A has to ask the database.' },
  { title: 'Server A reads the database', text: 'The show is on Friday. That is correct at this moment.' },
  { title: 'Server A is held up', text: 'It is busy for a fraction of a second and has not stored the answer yet. It carries “Friday” with it.' },
  { title: 'The organizer moves the show', text: 'Server B writes “Saturday” to the database. What server A carries is now out of date, and nothing tells it so.' },
  { title: 'Server B deletes the cached copy', text: m === 'permit' ? 'There is no copy to delete. The delete also cancels permit 51.' : 'There is no copy, so there is nothing to delete. As far as server B can tell, its duty is done.' },
  { title: m === 'permit' ? 'The cache refuses server A' : 'Server A stores what it read', text: m === 'permit' ? 'Permit 51 has been cancelled, so “Friday” is not stored. The next visitor misses and fetches “Saturday”.' : 'The cache now says “Friday”. The delete has already been and gone, so the wrong date stays until the copy expires.' },
]

export function TooLate() {
  const [mode, setMode] = useState<Mode>('plain'), [box, W] = useWidth(780), small = W < 560
  return <Figure title="Read before the change, stored after the delete" illustrative="Constructed example"
    controls={<Segmented label="The cache" options={[{ value: 'plain', label: 'Stores whatever arrives' }, { value: 'permit', label: 'Permit checked' }]} value={mode} onChange={setMode} />}
    caption="From step 2, follow the slip that says “Friday”. With “Stores whatever arrives”, both servers have finished after the last step, and nothing will correct the date before the copy expires.">
    <div ref={box}><Stepper steps={steps(mode)}>{i => <><Scene i={i} mode={mode} W={W} small={small} /><Order i={i} permit={mode === 'permit'} /></>}</Stepper></div>
  </Figure>
}

/** What has happened so far, in order. */
function Order({ i, permit }: { i: number; permit: boolean }) {
  const all = [{ at: 1, t: 'A reads “Friday”' }, { at: 3, t: 'B writes “Saturday”' }, { at: 4, t: 'B deletes' }, { at: 5, t: permit ? 'A’s “Friday” is refused' : 'A stores “Friday”', bad: !permit }]
  return <ol className="ca-order" aria-label="Order of events">{all.map(e => <li key={e.at} className={`${i >= e.at ? 'past' : ''} ${e.bad ? 'bad' : ''}`} aria-hidden={i < e.at}><span>{e.t}</span></li>)}</ol>
}

function Scene({ i, mode, W, small }: { i: number; mode: Mode; W: number; small: boolean }) {
  const H = small ? 350 : 316, cw = small ? 120 : 226, ch = 104, sw = small ? 76 : 132, mid = W / 2, permit = mode === 'permit', done = i === 5, refused = done && permit
  const db = { x: mid - cw / 2, y: 6 }, ca = { x: mid - cw / 2, y: H - ch - 6 }, sy = H / 2, ax = sw / 2 + 2, bx = W - sw / 2 - 2
  const t = { duration: prefersReducedMotion() ? 0 : .55, ease: 'easeInOut' as const }, pw = small ? 66 : 82
  // where the slip that says "Friday" is
  const at = i === 0 ? { x: mid, y: db.y + 68, o: 0 } : i < 5 ? { x: ax, y: sy + 48, o: 1 } : refused ? (small ? { x: ax, y: ca.y + 50, o: 1 } : { x: mid - cw / 2 - pw / 2 - 24, y: ca.y + 52, o: 1 }) : { x: mid, y: ca.y + 70, o: 1 }
  const line = (from: [number, number], to: [number, number], on: boolean, bad = false) => <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} className={`ca-line ${on ? 'on' : ''} ${bad ? 'bad' : ''}`} />
  const eA = ax + sw / 2, eB = bx - sw / 2, card = (o: { x: number; y: number }, title: string, on: boolean) => <><rect x={o.x} y={o.y} width={cw} height={ch} rx={10} className={`ca-card ${on ? 'on' : ''}`} /><text className="tick" x={mid} y={o.y + 23} textAnchor="middle">{title}</text></>
  const stale = i >= 3, fresh = i >= 3
  return <svg width={W} height={H} className="ca-scene" role="img" aria-label={`Database: ${fresh ? 'Saturday' : 'Friday'}. Cache: ${done && !permit ? 'Friday, which is wrong' : 'empty'}. Server A ${i ? 'has read Friday' : 'has read nothing'}.`}>
    {line([eA, sy - 14], [db.x, db.y + ch / 2 + 8], i === 1)}{line([eA, sy + 14], [ca.x, ca.y + ch / 2 - 8], i === 0 || done, done)}
    {line([eB, sy - 14], [db.x + cw, db.y + ch / 2 + 8], i === 3)}{line([eB, sy + 14], [ca.x + cw, ca.y + ch / 2 - 8], i === 4)}
    {card(db, 'Database', i === 1 || i === 3)}
    <motion.text key={fresh ? 's' : 'f'} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={t} className="ca-day" x={mid} y={db.y + 70} textAnchor="middle" style={{ fontSize: small ? 23 : 32 }}>{fresh ? 'Saturday' : 'Friday'}</motion.text>
    {card(ca, 'Cache, event:812', i === 0 || i >= 4)}
    {!(done && !permit) && <text className="ca-none" x={mid} y={ca.y + 60} textAnchor="middle">{i === 4 ? small ? 'nothing here' : 'delete: nothing here' : 'no copy'}</text>}
    {permit && <text className="tick" x={mid} y={ca.y + 85} textAnchor="middle" style={i >= 4 ? { textDecoration: 'line-through' } : undefined}>permit 51 {i >= 4 ? '' : 'given out'}</text>}
    {[{ x: ax, n: 'Server A', s: i === 0 ? (permit ? 'gets permit 51' : 'misses') : i === 2 ? 'held up' : '', on: i !== 3 && i !== 4 }, { x: bx, n: 'Server B', s: i === 3 ? 'writes' : i === 4 ? 'deletes' : '', on: i === 3 || i === 4 }].map(s => <g key={s.n} opacity={s.on ? 1 : .55}>
      <rect x={s.x - sw / 2} y={sy - 27} width={sw} height={54} rx={10} className={`ca-card ${s.on ? 'on' : ''}`} /><text className="ca-name" x={s.x} y={s.s ? sy - 2 : sy + 5} textAnchor="middle">{s.n}</text>{s.s && <text className="tick" x={s.x} y={sy + 16} textAnchor="middle">{s.s}</text>}</g>)}
    <motion.g initial={false} animate={{ x: at.x, y: at.y, opacity: at.o }} transition={t}>
      <rect x={-pw / 2} y={-15} width={pw} height={30} rx={4} fill={stale ? 'var(--bad)' : 'var(--s1)'} />{i > 0 && <text className="ca-slip" textAnchor="middle" dy=".35em">Friday</text>}
      {refused && <text className="mark-label" textAnchor="middle" y={34}>refused</text>}
    </motion.g>
  </svg>
}
