import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { Figure, Segmented } from '@/ui'
import './requirements.css'

type Event = { who: string; seat: string; does: 'buys' | 'returns'; fault?: boolean }
const buy = (who: string, seat: string, fault?: boolean): Event => ({ who, seat, does: 'buys', fault })
const SEATS = ['14C', '14D', '14E']
const HISTORIES: Record<string, { label: string; log: Event[] }> = {
  fault: { label: 'A refund, then a fault', log: [buy('Ana', '14C'), { who: 'Ana', seat: '14C', does: 'returns' }, buy('Ben', '14C'), buy('Chloe', '14C', true)] },
  fine: { label: 'A refund, no fault', log: [buy('Ana', '14C'), { who: 'Ana', seat: '14C', does: 'returns' }, buy('Ben', '14D'), buy('Chloe', '14E')] },
  full: { label: 'A fault in a full hall', log: [buy('Ana', '14C'), buy('Ben', '14D'), buy('Dan', '14E'), buy('Chloe', '14C', true)] },
}
const RULES: { words: string; short: string; holds: (past: Event[], valid: Event[]) => boolean }[] = [
  { words: 'A seat is never sold twice', short: 'Never sold twice', holds: past => SEATS.every(s => past.filter(e => e.does === 'buys' && e.seat === s).length < 2) },
  { words: 'Valid tickets never exceed seats', short: 'No more tickets than seats', holds: (_, valid) => valid.length <= SEATS.length },
  { words: 'At any moment, each seat has at most one valid ticket', short: 'One valid ticket per seat', holds: (_, valid) => SEATS.every(s => valid.filter(e => e.seat === s).length < 2) },
]

export function ThreeWordings() {
  const [id, setId] = useState('fault'), log = HISTORIES[id].log
  const rows = log.map((e, i) => {
    const past = log.slice(0, i + 1), valid = past.filter((b, k) => b.does === 'buys' && !past.slice(k).some(r => r.does === 'returns' && r.who === b.who && r.seat === b.seat))
    const wrong = SEATS.some(s => valid.filter(v => v.seat === s).length > 1)
    return { e, valid, wrong, says: RULES.map(r => { const ok = r.holds(past, valid); return ok ? (wrong ? 'miss' : 'quiet') : wrong ? 'right' : 'false' }) }
  })
  const SAY: Record<string, string> = { quiet: 'no objection', right: 'objects', false: 'false alarm', miss: 'misses it' }
  return <Figure title="Only one wording is right about every sale" illustrative="Invented sales; the rules are computed"
    caption="Each rule judges the seats after every sale. In the first history, find the wording that stops an honest buyer and the one that lets a double sale through. A full hall hides the difference between them."
    controls={<Segmented label="What happened" options={Object.entries(HISTORIES).map(([value, h]) => ({ value, label: h.label }))} value={id} onChange={setId} />}>
    <div className="rq-cq"><div className="rq-log" role="table" aria-label="Three rules judging each sale">
      <div className="rq-row head" role="row"><span role="columnheader">Sale</span><span role="columnheader">Valid tickets after it</span>{RULES.map(r => <span role="columnheader" key={r.words} className="rq-rule">{r.words}</span>)}</div>
      {rows.map(({ e, valid, wrong, says }, i) => <div className="rq-row" role="row" key={id + i} data-wrong={wrong || undefined} data-quiet={says.every(v => v === 'quiet') || undefined}>
        <span role="cell" className="rq-event"><b>{e.who}</b> {e.does} {e.seat}{e.fault && <small>through a fault</small>}</span>
        <span role="cell" className="rq-seats">{SEATS.map(s => { const t = valid.filter(v => v.seat === s); return <span key={s} data-n={t.length} data-who={t[0]?.who}><b>{s}</b><em>{t.map(v => v.who).join(' + ') || 'free'}</em></span> })}</span>
        {says.map((v, k) => <span role="cell" key={k} className={`rq-say ${v}`}><span className="rq-short">{RULES[k].short}</span>{v === 'quiet' ? <i /> : v === 'right' ? <Check size={16} strokeWidth={3} aria-hidden /> : <X size={16} strokeWidth={3} aria-hidden />}<em>{SAY[v]}</em></span>)}
        {says.every(v => v === 'quiet') && <span className="rq-none" aria-hidden><i />no rule objects</span>}
      </div>)}
    </div></div>
  </Figure>
}
