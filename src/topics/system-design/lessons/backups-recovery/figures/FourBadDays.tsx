import { Fragment, useState, type ReactNode } from 'react'
import { Camera, Hourglass, ScrollText, Server, Vault } from 'lucide-react'
import { Figure } from '@/ui'
import { COPY, DELETED, OPEN, orders, REPLAY, span } from './model'
import './backups.css'

const PARTS = [
  { id: 'f', name: 'Followers', icon: Server, note: 'live copies' }, { id: 's', name: 'Nightly snapshot', icon: Camera, note: 'same account' }, { id: 'l', name: 'Saved log', icon: ScrollText, note: 'every minute' },
  { id: 'a', name: 'Second account', icon: Vault, note: 'copy of both' }, { id: 'd', name: 'Delayed deletion', icon: Hourglass, note: 'disks, 48 h' }] as const
type Id = (typeof PARTS)[number]['id']
type Mark = 'off' | 'used' | 'idle' | 'hit' | 'back'
type Result = { level: 'minutes' | 'hours' | 'partly' | 'never'; lost?: string; big: string; small: string; marks: Record<Id, Mark> }
const two = (n: number) => (+n.toPrecision(2)).toLocaleString('en'), since = two(orders(OPEN, DELETED)), minute = `up to ${two(orders(DELETED - 60, DELETED))}`, full = COPY + (DELETED - OPEN) / REPLAY

function outcomes(on: Record<Id, boolean>): { name: string; what: string; r: Result }[] {
  const mark = (m: Partial<Record<Id, Mark>>) => Object.fromEntries(PARTS.map(p => [p.id, on[p.id] ? m[p.id] ?? 'idle' : 'off'])) as Record<Id, Mark>
  const never = (small: string, m: Partial<Record<Id, Mark>>): Result => ({ level: 'never', big: 'Never', small, marks: mark(m) })
  /** from a snapshot, with the log if there is one */
  const copy = (lost: string, small: string, m: Partial<Record<Id, Mark>>): Result => on.l ? { level: 'hours', lost, big: span(full), small, marks: mark({ ...m, l: m.l ?? 'used' }) } : { level: 'hours', lost: since, big: span(COPY), small: 'everything since 03:00 is missing', marks: mark(m) }
  const tail = 'the last minute of log was not saved yet'
  return [
    { name: 'The leader’s disk dies', what: 'The machine is gone at 14:07.', r: on.f ? { level: 'minutes', lost: '0', big: 'Minutes', small: 'a follower takes over', marks: mark({ f: 'used' }) } : on.s ? copy(minute, tail, { s: 'used' }) : never('there is no other copy', {}) },
    { name: 'A script deletes every order', what: 'Rows vanish, the disks stay.', r: on.s ? copy('0', 'plus the time to move the rows back', { f: 'hit', s: 'used' }) : never(`${on.f ? 'the followers deleted them too; ' : ''}only fragments remain in the event log and the charges`, { f: 'hit' }) },
    { name: 'Wrong prices for six hours', what: 'Good and bad rows are mixed.', r: on.s ? { level: 'partly', big: 'Partly, by hand', small: `compare with a copy from ${on.l ? '07:59' : '03:00'}`, marks: mark({ f: 'hit', s: 'used', l: 'used' }) } : never('there is no older copy to compare with', { f: 'hit' }) },
    { name: 'A stolen login deletes the disks', what: 'Backups and followers too.', r: on.d ? { level: 'minutes', lost: '0', big: 'Minutes', small: 'if noticed within 48 h', marks: mark({ f: 'back', s: 'back', l: 'back', d: 'used' }) } : on.a && on.s ? copy(minute, tail, { f: 'hit', s: 'hit', l: 'hit', a: 'used' }) : never('everything was within reach', { f: 'hit', s: 'hit', l: 'hit' }) },
  ]
}
const SAY: Record<Mark, string> = { off: 'not in place', used: 'used to bring the data back', idle: 'intact, not needed or no help', hit: 'damaged as well', back: 'deleted, can be brought back for 48 h' }
const Tile = ({ mark, children, label }: { mark: Mark; children: ReactNode; label?: string }) => <span className={`bd-tile ${mark}`} role={label ? 'img' : undefined} aria-label={label}>{children}</span>

export function FourBadDays() {
  const [on, setOn] = useState<Record<Id, boolean>>({ f: true, s: false, l: false, a: false, d: false }), [last, setLast] = useState<Id>('f'), need = (id: Id) => (id === 'l' || id === 'a') && !on.s
  const flip = (id: Id) => { setLast(id); setOn(o => { const n = { ...o, [id]: !o[id] }; if (id === 's' && !n.s) n.l = n.a = false; return n }) }
  const told = PARTS.find(p => p.id === last)!
  return <Figure title="What brings the data back on each of four bad days" illustrative="Calculated from Balcony’s invented numbers"
    caption="Switch on one protection at a time and see which answers change. The stolen login is assumed unable to shorten the 48 hours. If it changed rows instead of deleting disks, the delay would not help, and the second account would.">
    <div className="bd">
      <div className="bd-head"><p className="bd-ask">Switch on a protection</p><div className="bd-pick">{PARTS.map(p => <button type="button" key={p.id} role="switch" aria-checked={on[p.id]} disabled={need(p.id)} onClick={() => flip(p.id)}><p.icon size={19} /><b>{p.name}</b><small>{need(p.id) ? 'needs a snapshot' : p.note}</small><i /></button>)}</div><p className="bd-told"><b>{told.name}:</b> {told.note}</p><div className="bd-cols"><span>Orders lost</span><span>Back after</span></div></div>
      {outcomes(on).map(({ name, what, r }) => <div className="bd-row" key={name}>
        <div className="bd-day"><b>{name}</b><span>{what}</span></div>
        <div className="bd-tiles">{PARTS.map(p => <Tile key={p.id} mark={r.marks[p.id]} label={`${p.name}: ${SAY[r.marks[p.id]]}`}><p.icon size={18} /></Tile>)}</div>
        <div className={`bd-out ${r.level}`} aria-live="polite">{r.lost ? <Fragment><b className={`lost ${r.lost === since ? 'bad' : ''}`}><i>lost </i>{r.lost}</b><b><i>back after </i>{r.big}</b></Fragment> : <b className="wide">{r.big}</b>}<span>{r.small}</span></div>
      </div>)}
      <ul className="bd-key">{(['used', 'idle', 'hit', 'back'] as const).map(m => <li key={m}><Tile mark={m}><Server size={12} /></Tile>{SAY[m]}</li>)}</ul>
    </div>
  </Figure>
}
