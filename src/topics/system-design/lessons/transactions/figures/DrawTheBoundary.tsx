import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { GripHorizontal } from 'lucide-react'
import { Figure } from '@/ui'
import './transactions.css'

/** ms: illustrative durations. `rule`: one of the writes that keep Balcony's rule. `row`: takes a row others may want. */
const STEPS = [
  { name: 'Check the card details', ms: 300, away: true, inside: 'Makes the transaction wait', outside: 'Nothing to undo if it fails' },
  { name: 'Create the order', ms: 2, rule: true },
  { name: 'Add two tickets', ms: 4, rule: true },
  { name: 'Mark two seats sold', ms: 4, rule: true, locks: true },
  { name: 'Charge the card', ms: 2000, away: true, inside: 'A rollback does not return the money', outside: 'A stop can still leave a gap' },
  { name: 'Send the email', ms: 400, away: true, inside: 'A rollback cannot recall it', outside: 'Can go later, but a stop can lose it' },
  { name: 'Count the sale for a report', ms: 2, inside: 'If this fails, the sale is undone', outside: 'If this fails, the sale stands' },
] as { name: string; ms: number; away?: boolean; rule?: boolean; locks?: boolean; inside?: string; outside?: string }[]
const LONGEST = Math.max(...STEPS.map(s => s.ms))
const time = (ms: number) => ms >= 1000 ? `${+(ms / 1000).toFixed(1)} s` : `${ms} ms`

export function DrawTheBoundary() {
  const [[a, b], set] = useState<[number, number]>([0, STEPS.length - 1]), list = useRef<HTMLOListElement>(null), [drag, setDrag] = useState<'a' | 'b' | null>(null)
  const within = (i: number) => i >= a && i <= b, inside = STEPS.filter((_, i) => within(i)), safe = STEPS.every((s, i) => !s.rule || within(i)), locksAt = STEPS.findIndex(s => s.locks)
  const held = within(locksAt) ? STEPS.slice(locksAt, b + 1).reduce((t, s) => t + s.ms, 0) : 0, open = inside.reduce((t, s) => t + s.ms, 0), away = inside.filter(s => s.away && s.name !== STEPS[0].name)
  const put = (end: 'a' | 'b', v: number) => set(end === 'a' ? [Math.max(0, Math.min(b, v)), b] : [a, Math.min(STEPS.length - 1, Math.max(a, v))])
  const move = (e: PointerEvent, end: 'a' | 'b') => {
    if (drag !== end) return
    const r = list.current!.getBoundingClientRect(), y = (e.clientY - r.top) / r.height * STEPS.length
    put(end, end === 'a' ? Math.round(y) : Math.round(y) - 1)
  }
  const key = (e: KeyboardEvent, end: 'a' | 'b') => { const d = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : 0; if (d) { e.preventDefault(); put(end, (end === 'a' ? a : b) + d) } }
  const handle = (end: 'a' | 'b') => <button type="button" className={`tb-handle ${end}`} role="slider" aria-orientation="vertical" aria-label={end === 'a' ? 'Transaction begins at' : 'Transaction commits after'} aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={(end === 'a' ? a : b) + 1} aria-valuetext={STEPS[end === 'a' ? a : b].name}
    onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); setDrag(end) }} onPointerMove={e => move(e, end)} onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)} onKeyDown={e => key(e, end)}><GripHorizontal size={15} aria-hidden />{end === 'a' ? 'begin' : 'commit'}</button>
  return <Figure title="Draw the smallest safe transaction" illustrative="Invented durations"
    caption="Drag “begin” and “commit”, or focus one and use the arrow keys. Keep the rule protected while the time that the seats are held gets as short as possible.">
    <div className="tb">
      <div className="tb-field">
        <ol ref={list}>{STEPS.map((s, i) => { const note = s.rule ? !safe && !within(i) ? 'Left out: a stop can break the rule' : 'Needed for the rule' : within(i) ? s.inside : s.outside
          return <li key={s.name} className={`${within(i) ? 'in' : ''} ${s.rule ? 'rule' : ''} ${s.rule ? within(i) ? '' : 'warn' : within(i) ? 'warn' : ''}`}><div><b>{s.name}</b><em>{note}</em></div><i className={held && i >= locksAt && i <= b ? 'held' : ''} aria-hidden><u style={{ width: `${s.ms / LONGEST * 100}%` }} /></i><span>{time(s.ms)}</span></li> })}</ol>
        <div className="tb-box" data-drag={drag || undefined} style={{ top: `calc(${a} * var(--rh))`, height: `calc(${b - a + 1} * var(--rh))` }}>{handle('a')}{handle('b')}</div>
      </div>
      <ul className="tb-key" aria-hidden><li><i className="held" />time the seats are held</li><li><i />time they are not</li></ul>
      <dl className="tb-out" aria-live="polite">
        <div className={safe ? 'good' : 'bad'}><dt>Rule holds after any stop</dt><dd>{safe ? 'yes' : 'no'}</dd></div>
        <div className={held > 100 ? 'bad' : ''}><dt>Both seats held, so others wait</dt><dd>{held ? time(held) : 'not held'}</dd></div>
        <div><dt>Transaction open</dt><dd>{time(open)}</dd></div>
        <div className={away.length ? 'bad' : ''}><dt>Inside, but a rollback cannot undo it</dt><dd>{away.length ? away.map(s => s.name === 'Charge the card' ? 'charge' : 'email').join(', ') : 'nothing'}</dd></div>
      </dl>
    </div>
  </Figure>
}
