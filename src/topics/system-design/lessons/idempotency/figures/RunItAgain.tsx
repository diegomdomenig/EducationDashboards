import { useState } from 'react'
import { ArrowRight, Mail } from 'lucide-react'
import { Figure, Segmented } from '@/ui'
import './idempotency.css'

type S = { order: string; balance: number[]; payments: { id: string; amount: number }[]; seat: string; mails: number }
type Op = { name: string; note?: string; shows: 'order' | 'balance' | 'payments' | 'seat' | 'mails'; run: (s: S) => S; then: string; meanwhile: (s: S) => S; harm: string }
const START: S = { order: 'charging', balance: [], payments: [], seat: 'held for Ana', mails: 0 }
const insert = (id: string, amount: number) => (s: S): S => s.payments.some(p => p.id === id) ? s : { ...s, payments: [...s.payments, { id, amount }] }

const OPS: Op[] = [
  { name: 'Add £60 to what the venue is owed', shows: 'balance', run: s => ({ ...s, balance: [...s.balance, 60] }), then: 'Ben pays £45', meanwhile: s => ({ ...s, balance: [...s.balance, 45] }), harm: '£60 too much' },
  { name: 'Insert payment P-7731 of £60', note: 'the number must be unique', shows: 'payments', run: insert('P-7731', 60), then: 'Ben pays £45', meanwhile: insert('P-7732', 45), harm: '' },
  { name: 'Mark order P-7731 as paid', shows: 'order', run: s => ({ ...s, order: 'paid' }), then: 'Ana is refunded', meanwhile: s => ({ ...s, order: 'refunded' }), harm: 'refund lost' },
  { name: 'Set seat 14C to free', shows: 'seat', run: s => ({ ...s, seat: 'free' }), then: 'Ben buys 14C', meanwhile: s => ({ ...s, seat: 'sold to Ben' }), harm: 'Ben loses 14C' },
  { name: 'Set seat 14C to free', note: 'if it is held for Ana', shows: 'seat', run: s => s.seat === 'held for Ana' ? { ...s, seat: 'free' } : s, then: 'Ben buys 14C', meanwhile: s => ({ ...s, seat: 'sold to Ben' }), harm: 'Ben loses 14C' },
  { name: 'Send the confirmation email', shows: 'mails', run: s => ({ ...s, mails: s.mails + 1 }), then: 'Ana reads it', meanwhile: s => s, harm: 'second email' },
]

function State({ op, s, bad }: { op: Op; s: S; bad?: boolean }) {
  if (op.shows === 'mails') return <span className="ra-state mails" data-bad={bad}>{Array.from({ length: s.mails }, (_, i) => <Mail key={i} size={24} strokeWidth={1.7} className={bad && i ? 'extra' : ''} />)}<b>{s.mails}</b></span>
  if (op.shows === 'order' || op.shows === 'seat') return <span className="ra-state" data-bad={bad}><b className="chip">{op.shows === 'order' ? s.order : s.seat}</b></span>
  const parts = op.shows === 'balance' ? s.balance : s.payments.map(p => p.amount)
  return <span className="ra-state" data-bad={bad}><span className="ra-bar">{parts.map((p, i) => <i key={i} data-ben={p === 45 || undefined} data-extra={(bad && i === parts.length - 1) || undefined} style={{ width: p * .56 }} />)}</span><b>£{parts.reduce((a, b) => a + b, 0)}</b></span>
}

export function RunItAgain() {
  const [late, setLate] = useState<'now' | 'late'>('now'), isLate = late === 'late'
  return <Figure title="What a second run does" illustrative
    caption="Switch to “after something else”. Two rows that were safe turn harmful, because they overwrite what happened in between. The row with a condition stays safe."
    controls={<Segmented label="The second run comes" value={late} onChange={setLate} options={[{ value: 'now', label: 'at once' }, { value: 'late', label: 'after something else' }]} />}>
    <div className="ra" data-late={isLate}>
      <div className="ra-row ra-head"><span>Operation</span><span>Run once</span><span>{isLate ? 'Meanwhile' : ''}</span><span>Run again</span><span>The second run</span></div>
      {OPS.map((op, i) => {
        const once = op.run(START), between = isLate ? op.meanwhile(once) : once, twice = op.run(between), bad = JSON.stringify(twice) !== JSON.stringify(between)
        return <div className="ra-row" key={i} data-bad={bad}>
          <span className="ra-op">{op.name}{op.note && <small>{op.note}</small>}</span>
          <State op={op} s={once} />
          <span className="ra-mid">{isLate ? <em>{op.then}</em> : <ArrowRight size={18} aria-hidden />}</span>
          <State op={op} s={twice} bad={bad} />
          <span className="ra-end"><span>{bad ? op.harm : 'changes nothing'}</span></span>
        </div>
      })}
    </div>
  </Figure>
}
