import { useMemo, useState } from 'react'
import { Button, Figure, rng, Segmented, useWidth } from '@/ui'
import './events.css'

type Key = 'none' | 'order' | 'show'
type Ev = { order: number; show: 'S-58' | 'S-61'; what: 'sold' | 'refunded' | 'ticket issued'; left?: number }
const EVENTS: Ev[] = [
  { order: 9014, show: 'S-58', what: 'sold', left: 0 }, { order: 9016, show: 'S-61', what: 'sold', left: 41 }, { order: 9014, show: 'S-58', what: 'refunded', left: 1 }, { order: 9015, show: 'S-58', what: 'sold', left: 0 },
  { order: 9016, show: 'S-61', what: 'ticket issued' }, { order: 9015, show: 'S-58', what: 'refunded', left: 1 }, { order: 9018, show: 'S-58', what: 'sold', left: 0 }, { order: 9018, show: 'S-58', what: 'ticket issued' },
]
const LANE: Record<Key, (e: Ev, i: number) => number> = { none: (_, i) => i % 3, order: e => e.order === 9015 ? 1 : e.order === 9018 ? 2 : 0, show: e => e.show === 'S-58' ? 0 : 1 }

/** One way a reader can meet the entries: any partition may come next, but each is read from its top. */
function reading(key: Key, seed: number) {
  const r = rng(seed), lanes = [0, 1, 2].map(l => EVENTS.map((_, i) => i).filter(i => LANE[key](EVENTS[i], i) === l)), out: number[] = []
  while (out.length < EVENTS.length) { const open = lanes.filter(l => l.length); out.push(open[Math.floor(r() * open.length)].shift()!) }
  return out
}
function judge(seq: number[]) {
  const at = (i: number) => seq.indexOf(i), early = EVENTS.flatMap((e, i) => e.what === 'refunded' && at(i) < at(EVENTS.findIndex(x => x.order === e.order && x.what === 'sold')) ? [i] : [])
  const last = seq.filter(i => EVENTS[i].show === 'S-58' && EVENTS[i].left !== undefined).pop()!
  return { early, last, left: EVENTS[last].left! }
}
const START = 4 // both troubles are visible with no key

export function WhatStaysInOrder() {
  const [key, setKey] = useState<Key>('none'), [seed, setSeed] = useState(START), [ref, w0] = useWidth(), W = Math.max(280, w0)
  const seq = useMemo(() => reading(key, seed), [key, seed]), v = judge(seq), small = W < 620, row = 50, top = 34, ch = 40
  const gap = small ? 6 : 14, mid = small ? 46 : W < 760 ? 100 : 150, cw = small ? (W - 5 - 2 * gap - mid) / 4 : Math.min(150, (W - 5 - mid - 2 * gap) / 4), lx = (l: number) => 3 + l * (cw + gap), rx = W - cw - 1.5, y = (i: number) => top + i * row
  const load = [0, 1, 2].map(l => EVENTS.filter((e, i) => LANE[key](e, i) === l).length)
  const chip = (i: number, x: number, yy: number, marks: number[] = [], bad = marks.length > 0) => { const e = EVENTS[i], what = e.what === 'ticket issued' ? 'issued' : e.what
    return <g className={`ev-chip ${e.what === 'sold' ? 'sale' : e.what === 'refunded' ? 'refund' : 'other'} ${e.show === 'S-61' ? 'second' : ''}`} data-bad={bad || undefined} transform={`translate(${x} ${yy})`}>
      <rect width={cw} height={ch} rx={6} /><text x={small ? 5 : 10} y={17}><tspan className="b">{e.order}</tspan>{!small && ` ${what}`}</text><text x={small ? 5 : 10} y={33}>{small ? `${e.what === 'refunded' ? 'refund' : what}${e.left === undefined ? '' : `, ${e.left}`}` : `${e.show}${e.left === undefined ? '' : `, ${e.left} left`}`}</text>
      {marks.map((m, k) => <g className="mark" key={m} transform={`translate(${cw - 13 - 19 * (marks.length - 1 - k)} 13)`}><circle r={8.5} /><text textAnchor="middle" y={4.3}>{m}</text></g>)}</g> }
  const marksOf = (i: number) => [...(v.early.includes(i) ? [1] : []), ...(v.left !== 0 && v.last === i ? [2] : [])], mark = (n: number, on: boolean) => on && <i className="ev-mark">{n}</i>
  return <Figure title="The key decides what stays in order" illustrative="Invented events, computed readings"
    caption="Lines from one partition never cross each other. Try several reading orders for each key. With the order id, a refund never comes before its sale, but search can still end wrong. With the show id it cannot, and one partition does most of the work."
    controls={<><Segmented label="Key" value={key} onChange={setKey} options={[{ value: 'none', label: 'none' }, { value: 'order', label: 'order id' }, { value: 'show', label: 'show id' }]} /><Button onClick={() => setSeed(n => n + 1)}>Another possible reading</Button></>}>
    <div ref={ref} className="ev-sort"><svg width={W} height={top + 8 * row + 4} role="img" aria-label={`Read in this order: ${seq.map(i => `${EVENTS[i].order} ${EVENTS[i].what}`).join(', ')}`}>
      {[0, 1, 2].map(l => <g key={l}><rect className="lane" x={lx(l) - 3} y={top - 5} width={cw + 6} height={8 * row} rx={9} /><text className="axis-label" x={lx(l)} y={18}>{small ? `Part. ${l + 1}` : `Partition ${l + 1}`}</text></g>)}
      <text className="axis-label" x={rx} y={18}>{small ? 'Read' : 'As read'}</text>
      {EVENTS.map((e, i) => { const k = seq.indexOf(i), x0 = lx(LANE[key](e, i)) + cw, x1 = rx, bad = marksOf(i).length > 0, xm = lx(2) + cw + 4
        return <path key={i} className={bad ? 'link bad' : 'link'} d={`M${x0} ${y(i) + ch / 2}H${xm}C${xm + mid * .5} ${y(i) + ch / 2} ${x1 - mid * .5} ${y(k) + ch / 2} ${x1 - 2} ${y(k) + ch / 2}`} /> })}
      {EVENTS.map((e, i) => <g key={i}>{chip(i, lx(LANE[key](e, i)), y(i))}</g>)}
      {seq.map((i, k) => <g key={k}>{chip(i, rx, y(k), marksOf(i))}</g>)}
    </svg></div>
    <p className="ev-dash"><i />dashed outline: show S-61. All others: S-58, which has no places left at the end.{small && ' The number after a sale or refund is the places left.'}</p>
    <dl className="ev-verdict">
      <div data-bad={v.early.length > 0}><dt>{mark(1, v.early.length > 0)}Refund read before its sale</dt><dd>{v.early.length ? `yes, order ${v.early.map(i => EVENTS[i].order).join(' and ')}` : 'no'}</dd><small>{key === 'none' ? 'can happen' : 'cannot happen with this key'}</small></div>
      <div data-bad={v.left !== 0}><dt>{mark(2, v.left !== 0)}Last number read for S-58</dt><dd>{v.left} left{v.left ? ', but it is full' : ', correct'}</dd><small>{key === 'show' ? 'always correct with this key' : 'can end wrong'}</small></div>
      <div><dt>Events in each partition</dt><dd className="load">{load.map((n, l) => <span key={l}><i style={{ width: n * (small ? 14 : 20) }} />{n}</span>)}</dd></div>
    </dl>
  </Figure>
}
