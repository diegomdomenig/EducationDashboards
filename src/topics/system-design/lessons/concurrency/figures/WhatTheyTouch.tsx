import { useState, type ReactNode } from 'react'
import { Eye, Lock, Pencil } from 'lucide-react'
import { Figure, Segmented } from '@/ui'
import './concurrency.css'

type Mark = 'read' | 'write' | 'lock'
type Row = { table: string; row: string; l?: Mark[]; r?: Mark[]; note?: string; look?: 'quiet' | 'gone' | 'shared' }
type Case = { left: string; right: string; does: [string, string]; tones: [string, string]; top: Row[]; group: string; counts?: [string, string]; shared?: boolean; rows: Row[]; meet: string; end: string; bad: boolean }
const BEN: Pick<Case, 'left' | 'right' | 'tones' | 'group'> = { left: 'Ben, tab 1', right: 'Ben, tab 2', tones: ['var(--s2)', 'var(--s4)'], group: 'Ben’s tickets for this show' }
const added = (sold: boolean): Row[] => [...['20A', '20B', '20C'].map((s): Row => ({ table: 'tickets', row: s, l: ['write'], note: 'new' })),
  ...['21A', '21B', '21C'].map((s): Row => sold ? { table: 'tickets', row: s, r: ['write'], note: 'new' } : { table: 'tickets', row: s, note: 'not added', look: 'gone' })]
/** Every case has seven rows, so that the cases can be compared by switching between them. */
const CASES = {
  lost: { left: 'Ana', right: 'Ben', tones: ['var(--s1)', 'var(--s2)'], does: ['reads “free”', 'reads “free”'], bad: true, group: 'New tickets',
    top: ['14A', '14B', '14C', '14D', '14E'].map((s): Row => ({ table: 'event_seats', row: s, ...(s === '14C' ? { l: ['read', 'write'], r: ['write', 'read'], look: 'shared' } : { look: 'quiet' }) })),
    rows: [{ table: 'tickets', row: '14C, Ana', l: ['write'] }, { table: 'tickets', row: '14C, Ben', r: ['write'] }],
    meet: 'They share a row. Both write 14C, so a lock or a condition on that row settles it.', end: '2 tickets for one seat' },
  skew: { ...BEN, does: ['buys 3 seats', 'buys 3 seats'], counts: ['counts 0', 'counts 0'], shared: true, bad: true, top: [{ table: 'buyers', row: 'Ben', note: 'not used', look: 'quiet' }], rows: added(true),
    meet: 'They share a set. Both count it, then each adds rows the other’s count has missed.', end: '6 tickets, limit 4' },
  fixed: { ...BEN, does: ['locks first', 'waits'], counts: ['counts 0', 'counts 3'], bad: false, top: [{ table: 'buyers', row: 'Ben', l: ['lock'], r: ['lock'], look: 'shared' }], rows: added(false),
    meet: 'They share a row again. Tab 2 waits for it, then counts, finds 3 and stops.', end: '3 tickets, limit 4' },
} satisfies Record<string, Case>

const ICON = { read: Eye, write: Pencil, lock: Lock }, Badge = ({ m }: { m: Mark }) => { const I = ICON[m]; return <span className={`ct-mark ${m}`} role="img" aria-label={m}><I size={14} /></span> }
const Side = ({ side, marks, text }: { side: 'l' | 'r'; marks?: Mark[]; text?: string }) => <div className={`ct-side ${side}`}>{marks && <>{text && <span>{text}</span>}{marks.map(m => <Badge key={m} m={m} />)}<i /></>}</div>
const Line = ({ l, r, look, text, children }: { l?: Mark[]; r?: Mark[]; look?: string; text?: [string, string]; children: ReactNode }) => <li className={look}><Side side="l" marks={l} text={text?.[0]} />{children}<Side side="r" marks={r} text={text?.[1]} /></li>
const line = (r: Row) => <Line key={r.table + r.row} l={r.l} r={r.r} look={r.look}><div className="ct-row"><span>{r.table}</span><b>{r.row}</b>{r.note && <em>{r.note}</em>}</div></Line>

export function WhatTheyTouch() {
  const [id, setId] = useState<keyof typeof CASES>('skew'), c: Case = CASES[id]
  return <Figure title="What do the two purchases have in common?" illustrative="Invented purchases"
    caption="Switch between the first two cases and compare what is highlighted: a row that both write, then a set that both count. The third case makes the two tabs meet at a row again."
    controls={<Segmented label="Case" value={id} onChange={setId} options={[{ value: 'lost', label: 'Two buyers, seat 14C' }, { value: 'skew', label: 'One buyer, two tabs' }, { value: 'fixed', label: 'Two tabs, buyer’s row locked' }]} />}>
    <div className="ct" style={{ ['--l' as string]: c.tones[0], ['--r' as string]: c.tones[1] }}>
      <div className="ct-head"><div><b>{c.left}</b><span>{c.does[0]}</span></div><i /><div><b>{c.right}</b><span>{c.does[1]}</span></div></div>
      <ul>{c.top.map(line)}</ul>
      <ul className={`ct-group ${c.counts ? 'set' : ''} ${c.shared ? 'shared' : ''}`}>
        <Line l={c.counts && ['read']} r={c.counts && ['read']} text={c.counts} look="title"><p>{c.group}</p></Line>
        {c.rows.map(line)}
      </ul>
      <div className={`ct-end ${c.bad ? 'bad' : 'good'}`} aria-live="polite"><b>{c.end}</b><p>{c.meet}</p></div>
      <ul className="ct-key">{([['read', 'reads'], ['write', 'writes'], ['lock', 'locks']] as const).map(([m, t]) => <li key={m}><Badge m={m} />{t}</li>)}</ul>
    </div>
  </Figure>
}
