import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { GripVertical } from 'lucide-react'
import { Button, Figure, Legend, prefersReducedMotion, Segmented, useWidth } from '@/ui'
import { drawing, limits, move, ORDERS, run, STEPS, type Order, type Tile, type Version, type Who } from './order'
import './concurrency.css'

const NAME: Record<Who, string> = { A: 'Ana', B: 'Ben' }
const VERSIONS = [{ value: 'proposal', label: 'The agent’s' }, { value: 'lock', label: 'Lock' }, { value: 'conditional', label: 'Conditional update' }, { value: 'unique', label: 'Uniqueness constraint' }] as const
const SHORT: Record<string, string> = { 'Insert order and ticket': 'Insert ticket', 'Mark sold where still free': 'Mark sold if free', 'Mark sold, commit': 'Sold, commit', 'Lock 14C and read it': 'Lock and read' }

const told = (tiles: Tile[], who: Who, v: Version) => {
  const stop = tiles.find(t => t.who === who && t.fate === 'stop')
  return !stop ? 'Confirmed. Your seat is 14C.' : v === 'unique' && stop.k === 1 ? 'Ticket refused, all undone.' : 'Sorry, 14C has just been sold.'
}
/** A sequence of six steps in miniature: Ana's on the left, Ben's on the right. */
function Mini({ order }: { order: Order }) {
  return <svg viewBox="0 0 22 38" aria-hidden>{[...order].map((c, i) => <rect key={i} x={c === 'A' ? 2 : 12} y={2 + i * 6} width={8} height={4} rx={1} />)}</svg>
}

export function TwoPurchases() {
  const [version, setVersion] = useState<Version>('proposal'), [order, setOrder] = useState<Order>('ABABAB')
  const [tried, setTried] = useState<Record<string, true>>({ 'proposal:ABABAB': true })
  const [drag, setDrag] = useState<{ id: string; y: number } | null>(null), grab = useRef(0), stage = useRef<HTMLDivElement>(null)
  const [wrap, width] = useWidth(790), narrow = width < 540, R = narrow ? 76 : 62, [said, setSaid] = useState('')
  const mid = (row: number) => row * R + R / 2, box = (from: number, to: number): CSSProperties => ({ top: mid(from), height: mid(to) - mid(from) })
  const o = useMemo(() => run(order, version), [order, version])
  const results = useMemo(() => ORDERS.map(x => run(x, version).tickets.length), [version])
  const go = (next: Order, v = version) => { setSaid(''); setOrder(next); setTried(t => ({ ...t, [`${v}:${next}`]: true })) }
  /** The nearest change of the drawing in that direction, if there is one. */
  const shift = (t: Tile, to: number) => {
    const [lo, hi] = limits(o.tiles, t), d = Math.sign(to - t.row)
    for (let row = to; d && row >= lo && row <= hi; row += d) { const next = move(o.tiles, t, row); if (drawing(run(next, version)) !== drawing(o)) { go(next); return true } }
    const w = o.tiles.find(x => x.done !== x.row)?.who
    setSaid(d && to >= lo && to <= hi && w ? `${NAME[w]} is waiting, so ${w === 'A' ? 'her' : 'his'} later steps cannot run yet.` : 'Each buyer’s own steps keep their order.')
    return false
  }
  const seen = ORDERS.map(x => !!tried[`${version}:${x}`]), count = seen.filter(Boolean).length, twice = results.filter((n, i) => seen[i] && n > 1).length
  const labels = STEPS[version]

  const down = (e: PointerEvent, t: Tile) => {
    if (e.pointerType !== 'mouse' && !(e.target as Element).closest('.cc-grip')) return
    const y = e.clientY - stage.current!.getBoundingClientRect().top
    grab.current = y - t.row * R; e.currentTarget.setPointerCapture(e.pointerId); setDrag({ id: t.who + t.k, y: t.row * R })
  }
  const drift = (e: PointerEvent, t: Tile) => {
    if (drag?.id !== t.who + t.k) return
    const [lo, hi] = limits(o.tiles, t), y = Math.max(lo * R - 8, Math.min(hi * R + 8, e.clientY - stage.current!.getBoundingClientRect().top - grab.current))
    setDrag({ id: drag.id, y })
    const to = Math.round(y / R)
    if (to !== t.row) shift(t, to)
  }
  const key = (e: KeyboardEvent, t: Tile) => {
    const d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0
    if (!d) return
    e.preventDefault()
    if (!shift(t, t.row + d) && !prefersReducedMotion()) e.currentTarget.animate([{ translate: '0 0' }, { translate: `0 ${d * 6}px` }, { translate: '0 0' }], 220)
  }
  const held = drag && o.tiles.find(t => t.who + t.k === drag.id), track = held && limits(o.tiles, held)
  const two = o.tickets.length > 1

  return <Figure title="Find a sequence that is safe" illustrative="Computed; the purchases are invented"
    caption="Drag a step up or down, or focus it and use the arrow keys. With the agent’s code, look for a sequence that sells one ticket. Then change the code and look for one that sells two."
    controls={<Segmented label="Code version" options={VERSIONS} value={version} onChange={v => { setVersion(v); go(order, v) }} />}>
    <div ref={wrap} className={narrow ? 'cc-narrow' : undefined}>
    <div className="cc-cols cc-heads"><b style={{ ['--c' as string]: 'var(--s1)' }}>Ana’s purchase</b><b>Seat 14C, as committed</b><b style={{ ['--c' as string]: 'var(--s2)' }}>Ben’s purchase</b></div>
    <div className="cc-stage" ref={stage} style={{ height: 6 * R + 6 }}>
      <div className="cc-band">
        {o.seat.map((s, i) => { const from = i ? mid(s.from) : 0, to = o.seat[i + 1] ? mid(o.seat[i + 1].from) : 6 * R + 6
          const h = !i && o.held[0] ? mid(o.held[0].from) : to
          return <div key={i} className={`cc-fact ${s.owner ?? 'free'}`} style={{ top: from, height: to - from }}><span style={{ height: Math.min(h, to) - from }}>{(i || h >= 40) && (s.owner ? `sold to ${NAME[s.owner]}` : 'free')}</span></div> })}
        {o.held.map(h => <div key={h.who} className={`cc-held ${h.who}`} style={box(h.from, h.to)}><span>{version === 'unique' ? `${NAME[h.who]}’s ticket, not yet committed` : `free, but claimed by ${NAME[h.who]}`}</span></div>)}
      </div>
      {track && <div className={`cc-track ${held.who}`} style={{ top: track[0] * R, height: (track[1] - track[0] + 1) * R }} />}
      {o.belief.map(b => <div key={b.who} className={`cc-belief ${b.who}`}>
        {b.stale !== null && b.stale < b.to && <><div className="cc-stale" style={{ top: mid(b.stale), height: mid(b.to) - mid(b.stale) }} /><span className="cc-still" style={{ top: mid(b.stale), height: R / 2 + 4 }}>still believes free</span></>}
        <i className="ok" style={box(b.from, b.stale ?? b.to)} />{b.stale !== null && (b.stale < b.to ? <i className="stale" style={box(b.stale, b.to)} /> : <i className="cut" style={{ top: mid(b.to) - 7 }} />)}
      </div>)}
      {o.tiles.filter(t => t.fate !== 'skipped').map(t => (t.k !== 1 || t.done !== t.row) && <i key={t.who + t.k} className={`cc-link ${t.who} ${t.fate}`} style={{ top: mid(t.done) - 1 }} />)}
      {o.tiles.map(t => {
        const id = t.who + t.k, on = drag?.id === id, wait = t.done - t.row, label = narrow ? SHORT[labels[t.k]] ?? labels[t.k] : labels[t.k]
        const late = wait > 0 && version === 'unique'
        return <button type="button" key={id} className={`cc-tile ${t.who} ${t.fate}`} data-drag={on || undefined} style={{ top: on ? drag!.y + 4 : t.row * R + 4, height: R - 8 + wait * R }}
          onPointerDown={e => down(e, t)} onPointerMove={e => drift(e, t)} onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)} onKeyDown={e => key(e, t)}
          aria-label={`${NAME[t.who]}, step ${t.k + 1}: ${labels[t.k]}. ${t.fate === 'skipped' ? 'Not run' : `${wait ? 'Waits. ' : ''}Result: ${t.result}`}. Position ${t.row + 1} of 6. Arrow keys move it.`}>
          <span className="cc-grip"><GripVertical size={14} aria-hidden /></span>
          <span className="cc-what">{label}</span>
          {wait > 0 && <span className="cc-wait">waits for {NAME[t.who === 'A' ? 'B' : 'A']}</span>}
          <em>{t.fate === 'skipped' ? 'not run' : late ? 'belief out of date, insert refused' : t.result}</em>
        </button>
      })}
    </div>
    <div className="cc-cols cc-foot" aria-live="polite">
      {(['A', 'B'] as const).map(w => { const has = o.tickets.includes(w); return <div key={w} className={`cc-end ${w}`}>
        <div className={`cc-ticket ${has ? w : 'none'}`}>{has ? <><b>14C</b><span>{NAME[w]}</span></> : <span>no ticket</span>}</div><p>{told(o.tiles, w, version)}</p></div> })}
      <div className={`cc-verdict ${two ? 'bad' : 'good'}`}><b>{two ? '2 tickets' : '1 ticket'}</b><span>for one seat</span></div>
    </div>
    <div className="cc-note" aria-live="polite">{said ? <p>{said}</p> : <Legend items={[{ label: 'belief that the seat is free, still true', color: 'var(--ink-3)', shape: 'line' }, { label: 'the same belief, now false', color: 'var(--bad)', shape: 'line' }]} />}</div>
    <div className="cc-orders">
      <div className="cc-orders-top"><p>All 20 possible sequences. <b>Tried: {count}. Seat sold twice: {twice}.</b></p><Button onClick={() => setTried(t => ({ ...t, ...Object.fromEntries(ORDERS.map(x => [`${version}:${x}`, true])) }))}>Try every sequence</Button></div>
      <div className="cc-minis">{ORDERS.map((x, i) => <button type="button" key={x} aria-pressed={x === order} className={seen[i] ? results[i] > 1 ? 'bad' : 'good' : ''} onClick={() => go(x)} aria-label={`Sequence ${i + 1}: ${[...x].map(c => NAME[c as Who]).join(', ')}. ${seen[i] ? results[i] > 1 ? 'Sold twice' : 'Sold once' : 'Not tried'}`}><Mini order={x} /></button>)}</div>
      <div className="cc-minis-ends"><span>Ana, then Ben</span><span>{version === 'proposal' ? 'One-buyer tests cover only the first and the last' : 'Order of asking. A buyer who waits is pushed back above.'}</span><span>Ben, then Ana</span></div>
    </div>
    </div>
  </Figure>
}
