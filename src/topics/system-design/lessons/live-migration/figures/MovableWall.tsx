import { useState } from 'react'
import { motion } from 'motion/react'
import { Button, Figure, useWidth } from '@/ui'
import './migration.css'

type Row = { id: string; name: string; kind: 'promise' | 'lookup'; kept: string; lost: string }
const ROWS: Row[] = [
  { id: 'seats', name: 'seats', kind: 'promise', kept: 'A seat is sold at most once', lost: 'The seat and its order can come apart' },
  { id: 'holds', name: 'holds', kind: 'promise', kept: 'A hold ends when its order is written', lost: 'An order can exist while its hold lives on' },
  { id: 'keys', name: 'idempotency keys', kind: 'promise', kept: 'A repeated request has one effect', lost: 'A repeat can charge a second time' },
  { id: 'jobs', name: 'jobs', kind: 'promise', kept: 'Every job an order needs is saved with it', lost: 'A ticket email can be forgotten' },
  { id: 'outbox', name: 'outbox', kind: 'promise', kept: 'Every order is announced', lost: 'An order can go unannounced' },
  { id: 'state', name: 'purchases in progress', kind: 'promise', kept: 'Every purchase finishes or is undone', lost: 'A purchase can be stuck halfway' },
  { id: 'limit', name: 'limit per buyer', kind: 'promise', kept: 'At most four tickets per person', lost: 'Two tabs can buy six tickets' },
  { id: 'events', name: 'events', kind: 'lookup', kept: 'Pages that list shows need the new database', lost: '“My tickets” asks a second database' },
  { id: 'venues', name: 'venues', kind: 'lookup', kept: 'Editing a seating plan needs the new database', lost: 'The receipt asks a second database' },
  { id: 'accounts', name: 'accounts', kind: 'lookup', kept: 'Every login needs the new database', lost: 'The organizer’s list asks a second database' },
]
const ALONE: string[] = [], WHOLE = ROWS.filter(r => r.kind === 'promise').map(r => r.id)

export function MovableWall() {
  const [moved, setMoved] = useState<string[]>(ALONE), [ref, w] = useWidth(), H = w < 620 ? 62 : 46, GAP = 16
  const on = (id: string) => moved.includes(id), broken = ROWS.filter(r => r.kind === 'promise' && !on(r.id)).length, asks = ROWS.filter(r => r.kind === 'lookup' && !on(r.id)).length, tied = 3 - asks
  const same = (a: string[]) => a.length === moved.length && a.every(on), flip = (id: string) => setMoved(m => m.includes(id) ? m.filter(x => x !== id) : [...m, id])
  const room = w < 620 ? w * .5 : w * .55, tile = Math.min(190, room - 44), cx = room / 2, lx = cx - tile / 2 - 11, rx = cx + tile / 2 + 11
  const rows = ['orders', ...ROWS.map(r => r.id)], topOf = (i: number) => i * H + (i >= 8 ? GAP : 0), height = topOf(11)
  // The wall passes to the left of a table in the new database and to the right of one in the old.
  let d = `M${lx} 0`; rows.forEach((id, i) => { const x = i === 0 || on(id) ? lx : rx, px = i < 2 ? lx : on(rows[i - 1]) ? lx : rx, y = topOf(i); const k = Math.sign(x - px) * 6; if (i) d += `L${px} ${y - 6}Q${px} ${y} ${px + k} ${y}L${x - k} ${y}Q${x} ${y} ${x} ${y + 6}` }); d += `L${on('accounts') ? lx : rx} ${height}`
  const spring = { duration: .35 }
  return <Figure title="Where the wall between the two databases runs" illustrative="Schematic, by fixed rules"
    controls={<><Button aria-pressed={same(ALONE)} className={same(ALONE) ? 'lm-on' : ''} onClick={() => setMoved(ALONE)}>Move the orders alone</Button><Button aria-pressed={same(WHOLE)} className={same(WHOLE) ? 'lm-on' : ''} onClick={() => setMoved(WHOLE)}>Move the whole purchase</Button></>}
    caption="Start from the whole purchase and put one table back. Each of the first seven is tied to the orders by a promise. The last three carry none. Left behind, each costs an extra query. Moved, each ties another part of Balcony to the new database.">
    <div className="lm lm-wall" ref={ref}>
      <div className="lm-rooms" style={{ width: room }}><span>Shared, old</span><span>New</span></div>
      <div className="lm-plan2" style={{ height }}>
        <svg width={room} height={height} aria-hidden><motion.path animate={{ d: `${d}L0 ${height}L0 0Z` }} initial={false} transition={spring} className="oldroom" /><motion.path animate={{ d: `${d}L${room} ${height}L${room} 0Z` }} initial={false} transition={spring} className="newroom" /><motion.path animate={{ d }} initial={false} transition={spring} className="wall" /></svg>
        {rows.map((id, i) => { const r = ROWS[i - 1], isNew = i === 0 || on(id), bad = r?.kind === 'promise' && !isNew
          return <div key={id} className="lm-wr" style={{ top: topOf(i), height: H }}>
            <div style={{ width: room }}>{r ? <button type="button" className={isNew ? 'new' : 'old'} style={{ width: tile }} aria-label={`${r.name}: ${isNew ? 'new' : 'old'} database. Move it.`} onClick={() => flip(id)}>{r.name}</button> : <span className="fixed" style={{ width: tile }}>orders, tickets</span>}</div>
            <p className={bad ? 'bad' : r?.kind === 'lookup' ? 'ask' : 'ok'}>{r ? <><i aria-hidden>{r.kind === 'lookup' ? '+' : bad ? '×' : '✓'}</i><span>{isNew ? r.kept : r.lost}</span></> : <span className="first">What follows</span>}</p></div> })}
      </div>
      <dl className="lm-sum" aria-live="polite"><div className={broken ? 'bad' : 'good'}><dt>Promises broken</dt><dd>{broken} of {WHOLE.length}</dd></div><div><dt>Extra queries across the wall</dt><dd>{asks}</dd></div><div><dt>Other parts tied to the new database</dt><dd>{tied}</dd></div></dl>
    </div>
  </Figure>
}
