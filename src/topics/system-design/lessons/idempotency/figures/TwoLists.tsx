import { useState } from 'react'
import { Figure } from '@/ui'
import './idempotency.css'

const ROWS: { id: string; ours: number | null; theirs: number[] }[] = [
  { id: 'P-7728', ours: 45, theirs: [45] }, { id: 'P-7729', ours: 90, theirs: [90] }, { id: 'P-7731', ours: null, theirs: [60] }, { id: 'P-7733', ours: 30, theirs: [30] },
  { id: 'P-7734', ours: 60, theirs: [] }, { id: 'P-7735', ours: 45, theirs: [45] }, { id: 'P-7736', ours: 60, theirs: [60, 60] }, { id: 'P-7738', ours: 120, theirs: [120] },
]
const KINDS: Record<string, { title: string; how: string; repair: string }> = {
  charged: { title: 'Charged, not recorded', how: 'The reply was lost and no retry got through. Here it is Ana’s payment for 14C: the money left her card, and her order still says “charging”.', repair: 'Mark the order as paid and issue the ticket. If the seat has gone to somebody else by now, refund her.' },
  recorded: { title: 'Recorded, not charged', how: 'Balcony was told “already done” about a charge that never happened, or a fault in its own program marked the order as paid.', repair: 'The buyer holds a ticket and has paid nothing. Once it is certain that no charge exists, that is a definite no: raise the counter and ask for the money with the new key.' },
  twice: { title: 'Charged twice', how: 'Two requests went out with different keys, for instance because a worker made its own.', repair: 'Refund one of the two before the buyer has to ask. Then find the program that made the second key.' },
}
/** The comparison itself: one line of each list, one verdict. */
const compare = (r: (typeof ROWS)[number]) => r.theirs.length > 1 ? 'twice' : r.ours === null ? 'charged' : !r.theirs.length ? 'recorded' : r.ours === r.theirs[0] ? null : 'amount'
const sum = (a: (number | null)[]) => a.reduce<number>((x, y) => x + (y ?? 0), 0)

export function TwoLists() {
  const [sel, setSel] = useState('P-7731'), kind = KINDS[compare(ROWS.find(r => r.id === sel)!)!]
  const ours = sum(ROWS.map(r => r.ours)), theirs = sum(ROWS.flatMap(r => r.theirs))
  return <Figure title="Last night’s payments, on two lists" illustrative="Invented payments"
    caption="Choose a line that differs to see how it can arise and what repairs it. Then compare the two totals.">
    <div className="tl">
      <div className="tl-book">
        <div className="tl-row tl-head"><b>Balcony recorded</b><i /><b>Provider charged</b></div>
        {ROWS.map(r => { const k = compare(r), inner = <>
          <span className="tl-side"><code>{r.id}</code><b data-none={r.ours === null || undefined}>{r.ours === null ? 'charging' : `£${r.ours}`}</b></span>
          <i className="tl-tie" data-k={k ?? 'same'}>{k ? '≠' : '='}</i>
          <span className="tl-side"><code>{r.theirs.length ? r.id : ''}</code><b data-none={!r.theirs.length || undefined}>{r.theirs.length ? r.theirs.map(x => `£${x}`).join(' + ') : 'nothing'}</b></span></>
          return k ? <button type="button" key={r.id} className="tl-row diff" aria-pressed={sel === r.id} onClick={() => setSel(r.id)}>{inner}</button> : <div key={r.id} className="tl-row">{inner}</div> })}
        <div className="tl-row tl-sum"><span className="tl-side"><span>Total</span><b>£{ours}</b></span><i /><span className="tl-side"><span>Total</span><b>£{theirs}</b></span></div>
      </div>
      <div className="tl-note" aria-live="polite"><h5>{kind.title}</h5><b>How it can happen</b><p>{kind.how}</p><b>What repairs it</b><p>{kind.repair}</p></div>
    </div>
  </Figure>
}
