import { Fragment, useState } from 'react'
import { Check } from 'lucide-react'
import { Figure, Toggle, useWidth } from '@/ui'
import { ending, endings, LABEL, steps, tally, type Ending, type Mode, type Step } from './purchase'
import './transactions.css'

const HEAD: Record<Mode, string> = { separate: 'Five separate writes', together: 'One transaction' }

/** The facts a purchase leaves behind: money, order, two tickets, two seats. Facts that agree are joined. */
function Facts({ e, card, big }: { e: Ending; card: boolean; big?: boolean }) {
  const s = e.state, top = card ? 34 : 0, on = (x: boolean) => x ? 'tx-on' : 'tx-off'
  const join = { pay: [60, 24, 60, top + 4], orderC: [31, top + 24, 31, top + 42], orderD: [89, top + 24, 89, top + 42], seatC: [31, top + 64, 31, top + 84], seatD: [89, top + 64, 89, top + 84] } as const
  const seat = (x: number, sold: boolean, name: string) => <g className={`tx-seat ${sold ? 'tx-on' : 'tx-off'}`}>
    <path d={`M${x - 17} ${top + 91}a6 6 0 0 1 6 -6h22a6 6 0 0 1 6 6v17h-34z`} /><path d={`M${x - 22} ${top + 98}h5v13h34v-13h5v16a5 5 0 0 1 -5 5h-34a5 5 0 0 1 -5 -5z`} />
    {big && <text x={x} y={top + 102}>{name}</text>}</g>
  const ticket = (x: number, has: boolean, name: string) => <g className={`tx-ticket ${on(has)}`}><path d={`M${x - 22} ${top + 43}h44v6a4 4 0 0 0 0 8v6h-44v-6a4 4 0 0 0 0 -8z`} />{big && has && <text x={x} y={top + 57}>{name}</text>}</g>
  // Beside each broken join of the large picture, what is wrong there. One label for a level, since both sides can break alike.
  const snapped = (k: string) => e.joins.some(j => j.key === k && !j.ok), which = (c: string, d: string) => [snapped(c) && '14C', snapped(d) && '14D'].filter(Boolean).join(' and ')
  const noTicket = which('orderC', 'orderD'), onSale = which('seatC', 'seatD')
  const notes: [number, string, string][] = [...snapped('pay') ? [[31, s.paid ? 'paid,' : 'order,', s.paid ? 'but no order' : 'but not paid'] as [number, string, string]] : [], ...noTicket ? [[top + 33, 'no ticket for', noTicket] as [number, string, string]] : [], ...onSale ? [[top + 74, onSale, 'still on sale'] as [number, string, string]] : []]
  return <svg className="tx-facts" viewBox={`0 0 ${big ? 172 : 120} ${top + 122}`} aria-hidden>
    {big && notes.map(([y, a, b]) => <text key={y} className="tx-fault" x={118} y={y - 1}><tspan x={118}>{a}</tspan><tspan x={118} dy={9}>{b}</tspan></text>)}
    {e.joins.filter(j => j.shown).map(j => { const [x, y0, , y1] = join[j.key], m = (y0 + y1) / 2
      return j.ok ? <path key={j.key} className="tx-join" d={`M${x} ${y0}V${y1}`} /> : <path key={j.key} className="tx-snap" d={`M${x} ${y0}V${m - 3}M${x} ${m + 3}V${y1}M${x - 7} ${m - 1}l14 -5M${x - 7} ${m + 6}l14 -5`} /> })}
    {card && <g className={`tx-money ${on(s.paid)}`}><rect x={34} y={2} width={52} height={21} rx={10.5} />{s.paid && (big ? <text x={60} y={17}>£120</text> : <text x={60} y={19} style={{ fontSize: 19 }}>£</text>)}</g>}
    <g className={`tx-order ${on(s.order)}`}><rect x={9} y={top + 3} width={102} height={20} rx={4} />{big && s.order && <text x={60} y={top + 17}>Ana’s order</text>}</g>
    {ticket(31, s.ticketC, '14C')}{ticket(89, s.ticketD, '14D')}{seat(31, s.seatC, '14C')}{seat(89, s.seatD, '14D')}
  </svg>
}
/** A record in the log. In the upper row each change carries its own commit mark. */
const Cell = ({ step, mode, faded }: { step: Step; mode: Mode; faded?: boolean }) =>
  <span className={`tx-cell ${step === 'commit' ? 'commit' : step === 'charge' ? 'charge' : ''} ${faded ? 'faded' : ''}`}><span>{LABEL[step]}</span>{mode === 'separate' && step !== 'charge' && <i><Check size={12} strokeWidth={3} aria-hidden /></i>}</span>

function why(e: Ending, mode: Mode, card: boolean) {
  const has = e.kept.includes('commit')
  if (!e.kept.length && !e.lost.length) return 'The log is empty, so there is nothing to apply.'
  if (mode === 'separate') return e.broken ? 'Every record here has its own commit mark, so the database has finished everything it was asked to finish.' : 'All the records are here, each with its own commit mark.'
  if (has) return 'The commit record is here, so every change before it counts.'
  return e.state.paid ? 'No commit record, so the changes to the database do not count. The charge was made elsewhere, and it does.' : 'No commit record, so none of these changes counts.'
}

export function WaysToEnd() {
  const [card, setCard] = useState(false), [at, setAt] = useState<{ mode: Mode; stop: number }>({ mode: 'separate', stop: 4 })
  const [ref, width] = useWidth(790), narrow = width < 620, cols = card ? 8 : 7
  // Switching the charge on opens the one broken ending it adds to the transaction; switching it off returns to the first view.
  const flip = (v: boolean) => { setCard(v); setAt(v ? { mode: 'together', stop: steps('together', true).indexOf('charge') + 1 } : { mode: 'separate', stop: 4 }) }
  const e = ending(at.mode, card, at.stop), records = steps(at.mode, card).slice(0, at.stop)
  const pick = (mode: Mode, stop: number) => <button type="button" className={`tx-end ${endings(mode, card)[stop].broken ? 'bad' : ''}`} aria-pressed={at.mode === mode && at.stop === stop} onClick={() => setAt({ mode, stop })}
    aria-label={`${HEAD[mode]}, stopped after ${stop} of ${steps(mode, card).length} steps: ${endings(mode, card)[stop].title}`}><Facts e={endings(mode, card)[stop]} card={card} /><span>{endings(mode, card)[stop].title}</span></button>
  const count = (mode: Mode) => { const t = tally(endings(mode, card)); return <span className="tx-count">{t.kinds} different endings, <b className={t.broken ? 'bad' : ''}>{t.broken} broken</b></span> }

  const say = <div className="tx-say"><p className="tx-where">{HEAD[at.mode]}, {at.stop ? `stopped after “${LABEL[records.at(-1)!]}”` : 'stopped before the first step'}</p>
    <h5>{e.words}</h5>
    <div className="tx-log"><span>In the log</span><div>{records.filter(s => s !== 'charge').map(s => <Cell key={s} step={s} mode={at.mode} faded={e.lost.includes(s)} />)}{!records.length && <em>empty</em>}</div></div>
    <p>{why(e, at.mode, card)}</p></div>
  return <Figure title="Every way the purchase can end" illustrative="Computed; the purchase is invented"
    caption="Each picture is what remains if the server stops at that point. Compare the two sets, then add the card charge, which happens at the payment provider: the transaction gets a broken ending again."
    controls={<Toggle label="Charge the card as well" checked={card} onChange={flip} />}>
    <div ref={ref} className="tx-ways" style={{ ['--n' as string]: cols }}>
      {narrow ? <div className="tx-tall">
        <div className="tx-tall-head"><span>Stop after</span>{(['separate', 'together'] as const).map(m => <div key={m}><b>{HEAD[m]}</b>{count(m)}</div>)}</div>
        {Array.from({ length: cols }, (_, i) => { const step = i ? steps('together', card)[i - 1] : null, sep = i < endings('separate', card).length
          return <Fragment key={i}><div className="tx-tall-row"><div>{step ? <Cell step={step} mode="together" /> : <em>no step</em>}</div>{sep ? pick('separate', i) : <span className="tx-none">no such step</span>}{pick('together', i)}</div>{i === at.stop && <div className={`tx-under ${at.mode}`} aria-live="polite">{say}</div>}</Fragment> })}
      </div> : (['separate', 'together'] as const).map(m => <div className="tx-band" key={m}>
        <div className="tx-band-head"><b>{HEAD[m]}</b>{count(m)}</div>
        <div className="tx-strip">{steps(m, card).map(s => <Cell key={s} step={s} mode={m} />)}</div>
        <div className="tx-fan">{endings(m, card).map((_, i) => <div key={i}>{pick(m, i)}</div>)}</div>
      </div>)}
      {!narrow && <div className={`tx-close ${card ? 'with-card' : ''}`} aria-live="polite"><Facts e={e} card={card} big />{say}</div>}
    </div>
  </Figure>
}
