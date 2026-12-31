import { Fragment, useState } from 'react'
import { Button, Figure } from '@/ui'
import { purchase, type Fault } from './scene'
import { Screen } from './Screen'
import './request-path.css'

/** cut: 0 between browser and server, 1 the server itself, 2 between server and database. back: on the way back. */
const CASES: { id: Fault; what: string; cut: 0 | 1 | 2; back: boolean }[] = [
  { id: 'request', what: 'The request was lost', cut: 0, back: false },
  { id: 'write', what: 'The server’s message to the database was lost', cut: 2, back: false },
  { id: 'saved', what: 'The database’s “saved” was lost', cut: 2, back: true },
  { id: 'crash', what: 'The server crashed after the save', cut: 1, back: true },
  { id: 'reply', what: 'The reply was lost', cut: 0, back: true },
]
const AT = [22, 66, 114], X = [44, 66, 90]
/** Browser, server and database, the way out above and the way back below, broken in one place. */
function Path({ cut, back }: { cut: 0 | 1 | 2; back: boolean }) {
  const line = 'var(--ink-2)', y0 = 12, y1 = 32, x = X[cut], stop = back ? x + 7 : x - 7
  return <svg width={142} height={62} viewBox="0 0 142 62" aria-hidden>
    {AT.map((c, i) => <g key={c}><rect x={c - 8} y={2} width={16} height={40} rx={4} fill="var(--neutral)" opacity={.55} /><text x={c} y={57} textAnchor="middle">{['browser', 'server', 'database'][i]}</text></g>)}
    <path d={`M${AT[0]} ${y0}H${back ? AT[2] : stop}`} stroke={line} strokeWidth={2.2} fill="none" />
    {back && <path d={`M${AT[2]} ${y0}V${y1}H${stop}`} stroke={line} strokeWidth={2.2} fill="none" />}
    <circle cx={AT[0]} cy={y0} r={3.6} fill={line} />
    {back && <rect x={AT[2] - 5.5} y={16.5} width={11} height={11} rx={2} fill="var(--s1)" />}
    <path d={`M${x - 5} ${(back ? y1 : y0) - 5}l10 10m0 -10l-10 10`} stroke="var(--bad)" strokeWidth={2.8} strokeLinecap="round" />
  </svg>
}

export function FiveScreens() {
  const [open, setOpen] = useState<Fault[]>(['request', 'reply']), all = open.length === CASES.length
  const toggle = (id: Fault) => setOpen(o => o.includes(id) ? o.filter(k => k !== id) : [...o, id])
  return <Figure title="Five failures, one screen" illustrative="Illustrative"
    caption="Ana’s screen is the same five times. For each break, decide who owns the seat, then uncover the answer."
    controls={<Button onClick={() => setOpen(all ? [] : CASES.map(c => c.id))}>{all ? 'Cover all' : 'Uncover all five'}</Button>}>
    <ol className="rp-five">{CASES.map((c, i) => {
      const on = open.includes(c.id), { sold } = purchase(c.id)
      return <Fragment key={c.id}>
        {i === 2 && <li className={`rp-save ${all ? '' : 'off'}`}><span>above: never saved, seat free</span><i /><span>below: saved, seat sold</span></li>}
        <li><Screen kind="failed" />
          <div className="rp-card"><Path {...c} /><span className="what">{c.what}</span>
            <button type="button" aria-expanded={on} aria-label={on ? `${c.what}: seat 14C is ${sold ? 'sold' : 'free'}. Cover again` : `${c.what}: who owns seat 14C?`} onClick={() => toggle(c.id)}>
              {on ? <b className={sold ? 'sold' : ''}><small>14C</small>{sold ? 'sold' : 'free'}</b> : 'Who owns it?'}</button></div></li>
      </Fragment>
    })}</ol>
    <div className="rp-sides">{all ? <><span>never saved: free</span><span>saved: sold</span></> : <p>Balcony’s page shows these words whenever it gets no confirmation, after silence or after a server error.</p>}</div>
    <p className="rp-key"><span><i className="sq" />the database has saved</span><span><svg viewBox="0 0 12 12" width="11" aria-hidden><path d="M2 2l8 8m0-8l-8 8" stroke="var(--bad)" strokeWidth="2.6" strokeLinecap="round" /></svg>broken here</span></p>
  </Figure>
}
