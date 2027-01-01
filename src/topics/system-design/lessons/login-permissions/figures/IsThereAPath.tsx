import { useMemo, useState, type KeyboardEvent } from 'react'
import { Button, Figure, Segmented, Toggle, useWidth } from '@/ui'
import { byRole, FACTS, may, NAME, type Action, type Order, type Who } from './facts'
import './permissions.css'

type Node = { x: number; y: number; w: number; text: string; kind: 'person' | 'place' | 'show' | 'order' }
/** A fact as drawn: its line, the point where it can be selected, its label, and a second place for "not view" when it does not cover the action. */
type Edge = { d: string; m: [number, number]; l: [number, number]; n?: [number, number]; at?: 'start' | 'end'; short?: string }
const WIDE: Record<string, Node> = {
  agent: { x: 62, y: 44, w: 122, text: 'Refund agent', kind: 'person' }, olu: { x: 62, y: 146, w: 84, text: 'Olu', kind: 'person' }, dev: { x: 62, y: 238, w: 84, text: 'Dev', kind: 'person' }, mina: { x: 62, y: 352, w: 84, text: 'Mina', kind: 'person' },
  blue: { x: 290, y: 146, w: 118, text: 'Blue Door', kind: 'place' }, harbour: { x: 290, y: 238, w: 118, text: 'Harbour Hall', kind: 'place' }, varley: { x: 290, y: 352, w: 118, text: 'Varley Hall', kind: 'place' }, owl: { x: 290, y: 444, w: 118, text: 'Night Owl', kind: 'place' },
  folk: { x: 476, y: 192, w: 122, text: 'Sunday Folk', kind: 'show' }, friday: { x: 476, y: 398, w: 122, text: 'Friday’s show', kind: 'show' },
  9042: { x: 614, y: 192, w: 68, text: '9042', kind: 'order' }, 9043: { x: 614, y: 352, w: 68, text: '9043', kind: 'order' }, 9041: { x: 614, y: 444, w: 68, text: '9041', kind: 'order' },
  ben: { x: 758, y: 272, w: 60, text: 'Ben', kind: 'person' }, ana: { x: 758, y: 444, w: 60, text: 'Ana', kind: 'person' },
}
const WIDE_E: Record<string, Edge> = {
  acts: { d: 'M62 66V124', m: [62, 95], l: [74, 100], at: 'start' }, grant: { d: 'M123 44H446Q476 44 476 74V170', m: [290, 44], l: [290, 32], n: [290, 67] },
  olu: { d: 'M104 146H231', m: [168, 146], l: [168, 134], n: [168, 169] }, dev: { d: 'M104 238H231', m: [168, 238], l: [168, 226], n: [168, 261] }, mina: { d: 'M104 352H231', m: [168, 352], l: [168, 340] },
  'folk-by': { d: 'M415 192C382 192 382 146 349 146', m: [382, 169], l: [368, 136] }, 'folk-at': { d: 'M415 192C382 192 382 238 349 238', m: [382, 215], l: [368, 258] },
  'fri-at': { d: 'M415 398C382 398 382 352 349 352', m: [382, 375], l: [368, 342] }, 'fri-by': { d: 'M415 398C382 398 382 444 349 444', m: [382, 421], l: [368, 464] },
  '9042-for': { d: 'M580 192H537', m: [558, 192], l: [558, 180] }, '9043-for': { d: 'M580 352C558 352 560 398 537 398', m: [559, 375], l: [562, 341] }, '9041-for': { d: 'M580 444C558 444 560 398 537 398', m: [559, 421], l: [562, 465] },
  '9042-buyer': { d: 'M758 250Q758 192 648 192', m: [690, 196], l: [690, 181], n: [690, 220] }, '9043-buyer': { d: 'M758 294Q758 352 648 352', m: [690, 348], l: [692, 374], n: [692, 391] }, '9041-buyer': { d: 'M728 444H648', m: [688, 444], l: [688, 432], n: [688, 467] },
}
const TALL: Record<string, Node> = {
  agent: { x: 72, y: 24, w: 108, text: 'Refund agent', kind: 'person' }, olu: { x: 60, y: 116, w: 78, text: 'Olu', kind: 'person' }, dev: { x: 146, y: 116, w: 78, text: 'Dev', kind: 'person' }, mina: { x: 232, y: 116, w: 78, text: 'Mina', kind: 'person' },
  blue: { x: 60, y: 232, w: 78, text: 'Blue\nDoor', kind: 'place' }, harbour: { x: 146, y: 232, w: 78, text: 'Harbour\nHall', kind: 'place' }, varley: { x: 232, y: 232, w: 78, text: 'Varley\nHall', kind: 'place' }, owl: { x: 318, y: 232, w: 78, text: 'Night\nOwl', kind: 'place' },
  folk: { x: 103, y: 342, w: 126, text: 'Sunday Folk', kind: 'show' }, friday: { x: 275, y: 342, w: 126, text: 'Friday’s show', kind: 'show' },
  9042: { x: 103, y: 446, w: 74, text: '9042', kind: 'order' }, 9043: { x: 232, y: 446, w: 74, text: '9043', kind: 'order' }, 9041: { x: 318, y: 446, w: 74, text: '9041', kind: 'order' },
  ben: { x: 168, y: 546, w: 70, text: 'Ben', kind: 'person' }, ana: { x: 318, y: 546, w: 70, text: 'Ana', kind: 'person' },
}
const TALL_E: Record<string, Edge> = {
  acts: { d: 'M60 46V94', m: [60, 70], l: [71, 75], at: 'start' }, grant: { d: 'M18 24Q8 24 8 36V330Q8 342 20 342H40', m: [8, 272], l: [14, 296], n: [14, 311], at: 'start', short: 'refunds' },
  olu: { d: 'M60 138V208', m: [60, 153], l: [66, 177], n: [66, 193], at: 'start' }, dev: { d: 'M146 138V208', m: [146, 153], l: [152, 177], n: [152, 193], at: 'start', short: 'door staff' }, mina: { d: 'M232 138V208', m: [232, 153], l: [238, 177], at: 'start' },
  'folk-by': { d: 'M103 320C103 286 60 294 60 256', m: [81, 289], l: [73, 275], at: 'start' }, 'folk-at': { d: 'M103 320C103 286 146 294 146 256', m: [125, 289], l: [150, 281], at: 'start' },
  'fri-at': { d: 'M275 320C275 286 232 294 232 256', m: [253, 289], l: [228, 281], at: 'end' }, 'fri-by': { d: 'M275 320C275 286 318 294 318 256', m: [297, 289], l: [322, 281], at: 'start' },
  '9042-for': { d: 'M103 424V364', m: [103, 394], l: [113, 399], at: 'start' }, '9043-for': { d: 'M232 424C232 394 275 398 275 364', m: [253, 395], l: [228, 404], at: 'end' }, '9041-for': { d: 'M318 424C318 394 275 398 275 364', m: [297, 395], l: [322, 404], at: 'start' },
  '9042-buyer': { d: 'M168 524C168 496 103 500 103 468', m: [135, 497], l: [98, 495], n: [98, 511], at: 'end' }, '9043-buyer': { d: 'M168 524C168 496 232 500 232 468', m: [200, 497], l: [208, 521], n: [208, 537], at: 'start' }, '9041-buyer': { d: 'M318 524V468', m: [318, 510], l: [310, 486], n: [310, 501], at: 'end' },
}
const RULES: { a: Action; who: string }[] = [
  { a: 'view', who: 'its buyer, the organizer’s administrator, the hall’s manager' }, { a: 'scan', who: 'the hall’s door staff, the hall’s manager' }, { a: 'refund', who: 'the organizer’s administrator, the hall’s manager' },
]
const PEOPLE: { value: Who; label: string }[] = [{ value: 'mina', label: 'Mina' }, { value: 'olu', label: 'Olu' }, { value: 'agent', label: 'Agent' }, { value: 'dev', label: 'Dev' }, { value: 'ben', label: 'Ben' }, { value: 'ana', label: 'Ana' }]

export function IsThereAPath() {
  const [who, setWho] = useState<Who>('mina'), [action, setAction] = useState<Action>('refund'), [order, setOrder] = useState<Order>('9042')
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set()), [roles, setRoles] = useState(false)
  const [box, width] = useWidth(860), tall = width < 740, N = tall ? TALL : WIDE, E = tall ? TALL_E : WIDE_E, [W, H] = tall ? [360, 572] : [790, 480]
  const a = useMemo(() => may(who, action, order, gone), [who, action, order, gone]), r = useMemo(() => byRole(who, action, gone), [who, action, gone])
  const yes = roles ? r.yes : a.yes, wrong = roles && r.yes !== a.yes
  const stops = (id: string) => !roles && !gone.has(id) ? a.blocked[id] : undefined
  const tone = (id: string) => stops(id) ? '' : roles ? (id === r.fact ? 'caller' : '') : a.path.includes(id) ? 'path' : a.caller.includes(id) ? 'caller' : a.order.includes(id) ? 'order' : ''
  const flip = (id: string) => setGone(g => { const n = new Set(g); if (!n.delete(id)) n.add(id); return n })
  const key = (e: KeyboardEvent, id: string) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(id) } }
  const nodeTone = (id: string) => id === who ? (a.yes && !roles ? 'path' : 'caller') : id === order ? (a.yes && !roles ? 'path' : 'order') : FACTS.reduce((t, f) => (f.a === id || f.b === id) && !gone.has(f.id) && tone(f.id) && t !== 'path' ? tone(f.id) : t, '')
  const step = (id: string) => { const k = (a.yes ? a.path : tone(id) === 'caller' ? a.caller : a.order).indexOf(id); return `${Math.max(0, k) * .16}s` }

  return <Figure title="Is there a path from the caller to the order?" illustrative="Invented example"
    caption="Try the agent with 9042: refund, then view. Then remove “administers” and ask for the refund again. “Roles only” forgets where people work."
    controls={<><Segmented label="May" options={PEOPLE} value={who} onChange={setWho} /><Segmented label="do this" options={[{ value: 'view', label: 'View' }, { value: 'scan', label: 'Scan' }, { value: 'refund', label: 'Refund' }]} value={action} onChange={setAction} /><Segmented label="to order" options={[{ value: '9041', label: '9041' }, { value: '9042', label: '9042' }, { value: '9043', label: '9043' }]} value={order} onChange={setOrder} /></>}>
    <div className={`lp-answer ${wrong ? 'wrong' : yes ? 'yes' : ''}`} aria-live="polite"><b>{yes ? 'Yes' : 'No'}</b><p>{roles ? <>{r.why}{wrong && <strong> The right answer is {a.yes ? 'yes' : 'no'}.</strong>}</> : a.why}</p></div>
    <div className="lp-key"><span><i style={{ background: 'var(--caller)' }} />facts about the caller</span><span><i style={{ background: 'var(--order)' }} />facts about the order</span><span><i className="both" style={{ background: 'var(--accent)' }} />they meet: allowed</span><b>Select a line to remove that fact</b></div>
    <div ref={box}><svg className={`lp-graph ${tall ? 'tall' : ''}`} viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Facts about people, places, shows and orders. ${NAME[who]} asks to ${action} order ${order}: ${yes ? 'yes' : 'no'}.`}>
      {FACTS.map(f => { const e = E[f.id], off = gone.has(f.id), t = off ? '' : tone(f.id), stop = stops(f.id)
        return <g key={f.id} className={`lp-edge ${t} ${off ? 'off' : ''} ${stop ? 'stop' : ''}`} role="button" tabIndex={0} aria-pressed={off} aria-label={`${f.words}. ${off ? 'Removed. Select to restore' : 'Select to remove this fact'}`} onClick={() => flip(f.id)} onKeyDown={k => key(k, f.id)}>
          <path className="hit" d={e.d} /><path className="base" d={e.d} />
          {t && <path key={`${who}${action}${order}${t}${a.yes}`} className="lit" d={e.d} pathLength={1} style={{ animationDelay: step(f.id) }} />}
          {stop ? <><circle className="gap" cx={e.m[0]} cy={e.m[1]} r={11} /><path className="cross" d={`M${e.m[0] - 5} ${e.m[1] - 5}l10 10m0 -10l-10 10`} /></> : <circle className="dot" cx={e.m[0]} cy={e.m[1]} r={4} />}
          <text x={e.l[0]} y={e.l[1]} textAnchor={e.at ?? 'middle'}>{(tall && e.short) || f.label}</text>
          {stop && e.n && <text className="note" x={e.n[0]} y={e.n[1]} textAnchor={e.at ?? 'middle'}>{stop}</text>}</g> })}
      {Object.entries(N).map(([id, n]) => { const lines = n.text.split('\n'), h = n.kind === 'person' || !tall || lines.length < 2 ? 44 : 48, x = n.x - n.w / 2, y = n.y - h / 2
        return <g key={id} className={`lp-node k-${n.kind} ${nodeTone(id)} ${id === who || id === order ? 'asked' : ''}`}>
          {n.kind === 'order' ? <path d={`M${x + 6} ${y}H${x + n.w - 6}Q${x + n.w} ${y} ${x + n.w} ${y + 6}V${n.y - 7}A7 7 0 0 0 ${x + n.w} ${n.y + 7}V${y + h - 6}Q${x + n.w} ${y + h} ${x + n.w - 6} ${y + h}H${x + 6}Q${x} ${y + h} ${x} ${y + h - 6}V${n.y + 7}A7 7 0 0 0 ${x} ${n.y - 7}V${y + 6}Q${x} ${y} ${x + 6} ${y}Z`} />
            : <rect x={x} y={y} width={n.w} height={h} rx={n.kind === 'person' ? 22 : n.kind === 'show' ? 12 : 4} />}
          {lines.map((l, i) => <text key={l} x={n.x} y={n.y + 5 + (i - (lines.length - 1) / 2) * 16} textAnchor="middle">{l}</text>)}</g> })}
    </svg></div>
    <div className="lp-below"><Toggle label="Roles only" checked={roles} onChange={setRoles} /><Button disabled={!gone.size} onClick={() => setGone(new Set())}>{gone.size ? `Restore ${gone.size} fact${gone.size > 1 ? 's' : ''}` : 'No facts removed'}</Button></div>
    <dl className="lp-rules">{RULES.map(x => <div key={x.a} className={x.a === action ? 'on' : ''}><dt>May {x.a}</dt><dd>{x.who}</dd></div>)}</dl>
  </Figure>
}
