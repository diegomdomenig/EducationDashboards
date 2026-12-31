import { useEffect, useMemo, useRef, useState } from 'react'
import { Button, Figure, useWidth } from '@/ui'
import { Lanes, PlayBar, usePlay, type Item, type Lane, type Run, type StateRow } from '../../../shared/lanes'
import { N2, N3, READS, told, type Copy, type Read } from './reads'
import './consistency.css'

const SOLD = 'var(--s1)', LAG = { N2, N3 }, CALL = 660
const log = (...e: number[]): StateRow[] => [{ cells: e.map(n => ({ text: String(n), tone: n === 512 ? SOLD : undefined })) }]
const holds = (r: Read) => r.at >= LAG[r.copy]

function scene(reads: Read[], narrow: boolean): Run {
  const old = log(510, 511), now = log(511, 512)
  const lanes: Lane[] = [{ id: 'Ben', name: 'Ben', look: 'line' }, { id: 'Ana', name: 'Ana', look: 'line' },
    ...([['N1', 'leader'], ['N2', 'follower'], ['N3', 'slow follower']] as const).map(([id, sub]): Lane => ({ id, name: id, sub, fill: { label: 'free' }, state: old }))]
  const lands = (lane: string, at: number, say?: string): Item[] => [{ kind: 'fill', lane, at, label: 'sold', tone: SOLD, say }, { kind: 'state', lane, at, rows: now }]
  const items: Item[] = [
    { kind: 'message', id: 'buy', from: 'Ana', to: 'N1', at: -30, arrive: 0, label: 'buy 14C', say: 'Ana buys 14C.' },
    ...lands('N1', 0),
    { kind: 'message', id: 'yes', from: 'N1', to: 'Ana', at: 0, arrive: 30, label: 'bought', tone: SOLD, say: 'N1 records the sale as entry 512, confirms it, and sends the entry to both followers.' },
    { kind: 'message', id: 'n2', from: 'N1', to: 'N2', at: 0, arrive: N2 }, { kind: 'message', id: 'n3', from: 'N1', to: 'N3', at: 0, arrive: N3, label: narrow ? undefined : 'entry 512' },
    ...lands('N2', N2, 'N2 has replayed entry 512.'), ...lands('N3', N3, 'N3 has replayed entry 512. All three copies agree.'),
    { kind: 'message', id: 'call', from: 'Ana', to: 'Ben', at: 640, arrive: CALL, label: 'phone call', dashed: true, say: 'Ana phones Ben. No machine knows about this.' },
    ...reads.map((r): Item => ({ kind: 'pin', id: r.id, lane: r.copy, at: r.at, label: narrow ? r.who : `${r.who}, ${r.at} ms`, note: told(r.who, holds(r)), drag: ['N2', 'N3'], say: `${r.who} asks ${r.copy} and is told “${told(r.who, holds(r))}”.` })),
  ]
  return { label: 'A purchase, two followers that hear of it late, and four reads', lanes, items, scale: 'time', end: 1000, ticks: [0, N2, N3], format: t => t < 0 ? '' : `${Math.round(t)} ms` }
}

/** One person's answers in order. Between two of them, what changed for that person. */
function Answers({ who, reads, now }: { who: Read['who']; reads: Read[]; now: number }) {
  const own = reads.filter(r => r.who === who).sort((a, b) => a.at - b.at)
  const clash = (r: Read) => holds(r) ? '' : who === 'Ana' ? 'she has bought it' : r.at >= CALL ? 'Ana has told him' : ''
  return <div><h5>{who} is told</h5><ol>{own.map((r, i) => { const prev = own[i - 1], on = now >= r.at, back = prev && holds(prev) && !holds(r)
    return <li key={r.id}>{prev && <span className="co-link" data-back={back} data-on={on}>{back ? 'goes backwards' : holds(r) && !holds(prev) ? 'sale appears' : 'no change'}</span>}
      <div className="co-tile" data-sold={holds(r)} data-on={on}><span>{r.at} ms, {r.copy}</span><b>{told(who, holds(r))}</b><em>{clash(r)}</em></div></li> })}</ol></div>
}

export function FourAnswers() {
  const [ref, width] = useWidth(860), narrow = width < 560
  const [reads, setReads] = useState(READS), run = useMemo(() => scene(reads, narrow), [reads, narrow]), play = usePlay(run), moved = reads !== READS
  const box = useRef<HTMLDivElement>(null), press = useRef({ x: 0, y: 0, still: false })
  // On a narrow screen Lanes opens at the left edge. Show the reads first; the purchase is a scroll or a replay away.
  useEffect(() => {
    let live = true
    document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => { const view = box.current?.querySelector('.ln-scroll'); if (live && view) view.scrollLeft = view.scrollWidth - view.clientWidth - 46 })))
    return () => { live = false }
  }, [narrow])
  return <Figure title="Four reads of one sale" illustrative
    caption="Blue is a copy that knows of the sale. Drag a read along its lane, or to the other follower, and see which contradictions appear or go away."
    controls={<Button disabled={!moved} onClick={() => setReads(READS)}>Put the reads back</Button>}>
    {/* a click on a read's label is not a drag */}
    <div ref={box} className="co-lanes" onPointerDownCapture={e => { press.current = { x: e.clientX, y: e.clientY, still: false } }}
      onPointerUpCapture={e => { const p = press.current; p.still = Math.hypot(e.clientX - p.x, e.clientY - p.y) < 4 }} onPointerUp={() => { press.current.still = false }}>
      <Lanes run={run} play={play} snap={t => Math.min(990, Math.max(40, Math.round(t / 10) * 10))}
        onPinMove={(id, to) => { if (!press.current.still) setReads(rs => rs.map(r => r.id === id ? { ...r, at: to.at, copy: to.lane as Copy } : r)) }} /></div>
    <PlayBar play={play} idle="14C is free, and all three copies agree." />
    <div ref={ref} className="co-told"><Answers who="Ana" reads={reads} now={play.now} /><Answers who="Ben" reads={reads} now={play.now} /></div>
  </Figure>
}
