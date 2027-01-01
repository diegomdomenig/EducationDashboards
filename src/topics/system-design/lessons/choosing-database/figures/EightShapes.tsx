import { useState, type ReactNode } from 'react'
import { Figure, Segmented } from '@/ui'
import { ASKS, DATA, FIELDS, GROUPS, least, ORDERS, RESULTS, visited, WANTED, type Ask, type Fact, type Field, type Order, type Result, type Shape } from './shapes'
import './choosing-database.css'

type Cell = (o: Order, f: Field, sealed?: boolean) => ReactNode
type Draw = (cell: Cell, r: Result, ask: Ask) => ReactNode
const WORDS: [string, Order[]][] = [['folk', ['B', 'C']], ['friday', ['A']], ['jazz', ['A']], ['sunday', ['B', 'C']]]
const POINTS: Record<Order, [number, number]> = { A: [34, 34], B: [116, 86], C: [138, 104] }, QUERY: [number, number] = [104, 112]
const hit = (r: Result, os: Order[], fs: Field[] = FIELDS) => os.some(o => fs.some(f => r.opened?.includes(`${o}.${f}`))) ? 'hit' : ''
const many = (n: number, w: string) => n === 1 ? w : w.endsWith('x') || w.endsWith('ch') ? `${w}es` : `${w}s`
const isOpen = (r: Result, o: Order) => FIELDS.every(f => r.opened?.includes(`${o}.${f}`))

const SHAPES: { id: Shape; name: string; how: string; draw: Draw }[] = [
  { id: 'relational', name: 'Relational', how: 'a row for each order', draw: (c, r) => <div className="es-rows">{ORDERS.map(o => <div key={o} className={hit(r, [o])}>{FIELDS.map(f => c(o, f))}</div>)}</div> },
  { id: 'document', name: 'Document', how: 'a nested record for each order', draw: (c, r) => <div className="es-docs">{ORDERS.map(o => <div key={o} className={hit(r, [o])}>{c(o, 'buyer')}<div>{c(o, 'event')}<div>{c(o, 'seat')}{c(o, 'price')}</div></div></div>)}</div> },
  { id: 'keyvalue', name: 'Key\u2011value', how: 'a closed box behind each key', draw: (c, r) => <div className="es-boxes">{ORDERS.map(o => <div key={o} className={isOpen(r, o) ? 'open' : ''}><b>{o}</b><div>{FIELDS.map(f => c(o, f, true))}</div></div>)}</div> },
  { id: 'wide', name: 'Wide-column', how: 'a stretch for each event', draw: (c, r) => <div className="es-wide">{([['A'], ['B', 'C']] as Order[][]).map(os => <div key={os[0]} className={hit(r, os)}>{os.map(o => <div key={o}>{FIELDS.map((_, i) => c(o, (['event', 'buyer', 'seat', 'price'] as Field[])[i]))}</div>)}</div>)}</div> },
  { id: 'analytical', name: 'Analytical', how: 'a strip for each column', draw: (c, r) => <div className="es-strips">{FIELDS.map(f => <div key={f} className={hit(r, ORDERS, [f])}>{ORDERS.map(o => c(o, f))}</div>)}</div> },
  { id: 'search', name: 'Search', how: 'from each word to its orders', draw: (_, r) => <div className="es-words">{WORDS.map(([w, os]) => <div key={w} className={r.finds?.includes(w) ? 'on' : ''}><b>{w}</b><i />{os.map(o => <span key={o} className={`o${o}`}>{o}</span>)}</div>)}</div> },
  { id: 'vector', name: 'Vector', how: 'similar things lie close', draw: (_, r) => <svg className={`es-plane ${r.finds ? 'on' : ''}`} viewBox="0 0 172 142" role="img" aria-label="Three events as points. The two folk evenings are close together, jazz is far away.">
    <rect x=".5" y=".5" width="171" height="141" rx="7" className="bg" />
    {r.finds && <g className="q">{(['B', 'C'] as Order[]).map(o => <line key={o} x1={QUERY[0]} y1={QUERY[1]} x2={POINTS[o][0]} y2={POINTS[o][1]} />)}<path d={`M${QUERY[0] - 6} ${QUERY[1]}h12M${QUERY[0]} ${QUERY[1] - 6}v12`} /><text x={QUERY[0] - 10} y={QUERY[1] + 17} textAnchor="end">acoustic</text></g>}
    {ORDERS.map(o => <circle key={o} className={`o${o}`} cx={POINTS[o][0]} cy={POINTS[o][1]} r="8" />)}
    <text x="48" y="38">Friday Jazz</text><text x="118" y="66" textAnchor="middle">Sunday Folk</text>
  </svg> },
  { id: 'object', name: 'Object', how: 'a sealed file for each order', draw: (c, r) => <div className="es-files">{ORDERS.map(o => <div key={o} className={isOpen(r, o) ? 'open' : ''}><div>{FIELDS.map(f => c(o, f, true))}</div><b>{o}.json</b></div>)}</div> },
]

export function EightShapes() {
  const [ask, setAsk] = useState<Ask>('total'), want = new Set<Fact>(WANTED[ask]), best = least(ask)
  return <Figure title="Twelve facts in eight shapes" illustrative="Counted from the drawings"
    controls={<Segmented label="Question" options={ASKS} value={ask} onChange={setAsk} />}
    caption="For each question, see which store opens the least, and what that same store does with the other questions. Strong outlines mark what was visited. Each family is drawn in its simplest form, without added indexes.">
    <ul className="es-key"><li><i className="oA" />Order A</li><li><i className="oB" />Order B</li><li><i className="oC" />Order C</li><li className="sep"><i className="k want" />opened, part of the answer</li><li><i className="k open" />opened along the way</li><li><i className="k" />not opened</li></ul>
    <div className="es" aria-live="polite">{SHAPES.map(({ id, name, how, draw }) => {
      const r = RESULTS[id][ask], open = new Set<Fact>(r.opened), n = open.size, ok = n > 0 || !!r.finds
      const cell: Cell = (o, f, sealed) => { const k = `${o}.${f}` as Fact, is = open.has(k); return <span key={k} className={`es-c o${o} f-${f} ${is ? want.has(k) ? 'want' : 'open' : ''}`}>{sealed && !is ? ' ' : DATA[o][f]}</span> }
      return <section key={id} className={ok ? best.includes(id) ? 'best' : '' : 'no'}><h5>{name}{best.includes(id) && <em>{ask === 'like' ? 'can answer' : 'opens least'}</em>}</h5><p>{how}</p><div className="es-d">{draw(cell, r, ask)}</div>
        <div className="es-v">{ok ? n ? <><span><b>{n}</b> facts</span><span><b>{visited(id, open)}</b> {many(visited(id, open), GROUPS[id]!.unit)}</span></> : <b className="w">{r.say}</b> : <b className="w">Cannot answer</b>}</div><p className="es-n">{r.note}</p></section>
    })}</div>
  </Figure>
}
