import { useState } from 'react'
import { Button, Figure } from '@/ui'
import { BalconyMap, BuyersPage, MapReadout, RecapPanel, type BuyersPageProps, type Recap } from '../../../shared/map/map'

const recaps: Record<string, Recap> = {
  db: { title: 'The decision at the write', broke: 'Two complete purchases sold 14C twice.', added: 'Conditional updates, a rule of one valid ticket per seat, and a lock on the buyer’s row for the limit of four.', problem: 'The second buyer waits, is refused, or has to start again.' },
  'db.constraints': { broke: 'Several programs wrote rows that contradicted each other.', added: 'Rules the database checks on every write.', problem: 'A refused write is an error that some program must handle.' },
  'db.indexes': { broke: 'Finding a buyer’s tickets meant reading every ticket ever sold.', added: 'Sorted copies of the columns that are searched.', problem: 'Every write has to update the copies too.' },
  'db.log': { broke: 'A power cut left some pages changed and others not.', added: 'A record of each change, written before the tables are touched.', problem: 'Tidying the tables later competes with live work.' },
  'db.transactions': { broke: '14D had a ticket and was still on sale.', added: 'Several changes under one commit.', problem: 'What a transaction has changed, others must wait for.' },
}
/** Parts that this section left as they were get one plain sentence. */
const others: Record<string, string> = {
  servers: 'One server is still enough at about 30 requests a second. If it stops, the site is down.',
  payment: 'A company outside Balcony that charges cards. A charge cannot be rolled back with a transaction.',
  email: 'A service outside Balcony that sends the confirmations. An email that has been sent cannot be rolled back.',
  browsers: 'Buyers look at the seat map here. What the page shows may be minutes old.',
}
type Fault = 'server' | 'db' | 'disk' | 'payment'
type Fate = NonNullable<BuyersPageProps['actions']>
const kept = (label: string, note = 'kept') => ({ label, state: 'works' as const, note }), gone = (label: string, note = 'gone') => ({ label, state: 'stops' as const, note }), doubt = (label: string, note = 'in doubt') => ({ label, state: 'doubt' as const, note })
const FAULTS: Record<Fault, { page: BuyersPageProps; fate: Fate }> = {
  server: { page: { view: 'nothing', message: 'The site is down until the server restarts.' }, fate: [kept('Committed purchases'), gone('Unfinished purchases'), doubt('Card charge under way')] },
  db: { page: { view: 'error', message: 'Committed purchases return when the database restarts.' }, fate: [kept('Committed purchases'), gone('Unfinished purchases'), doubt('Card charge under way')] },
  disk: { page: { view: 'error', message: 'Only what was copied elsewhere can be restored.' }, fate: [gone('Committed purchases', 'newest lost'), gone('Unfinished purchases'), doubt('Card charge under way')] },
  payment: { page: { buy: 'stops', message: 'Payment is not available. Please try later.' }, fate: [kept('Committed purchases'), { label: 'Unfinished purchases', state: 'waits' }, doubt('Card charge under way')] },
}
const BUTTONS: Record<string, [Fault, string][]> = { servers: [['server', 'Stop the server']], db: [['db', 'Stop the database'], ['disk', 'Destroy its disk']], payment: [['payment', 'Let it fall silent']] }
const states = (f: Fault | null): Parameters<typeof BalconyMap>[0]['states'] => f === 'server' ? { servers: 'broken' } : f === 'db' ? { db: 'broken', servers: 'affected' } : f === 'disk' ? { db: { state: 'broken', tag: 'disk lost' }, servers: 'affected' } : f === 'payment' ? { payment: 'unreachable' } : {}

export function EndOfSectionTwo() {
  const [id, setId] = useState<string | null>('db'), [fault, setFault] = useState<Fault | null>(null)
  const f = fault && FAULTS[fault], options = BUTTONS[id?.split('.')[0] ?? ''] ?? []
  return <Figure title="Balcony after Section 2: one machine carries every promise" illustrative
    caption="Select a part to see what this section changed. Then stop the database, destroy its disk, and compare what happens to purchases already committed.">
    <BalconyMap stage={2} label="Balcony after Section 2: one server and one database, with a payment provider and an email sender outside" selected={id} onSelect={k => { setId(k); setFault(null) }}
      alsoSelectable={['db.constraints', 'db.indexes', 'db.log', 'db.transactions']} states={states(fault)} flows={{ 'browsers>servers': { label: '30/s peak', amount: .3 } }} />
    <MapReadout>
      <BuyersPage {...(f ? f.page : { seat: 'free' })} actions={f ? f.fate : [kept('Committed purchases'), kept('Unfinished purchases', 'under way'), kept('Card charge under way', 'waiting')]} title="What a buyer sees, and what survives" />
      <RecapPanel stage={2} recaps={recaps} selected={id} empty={others[id ?? ''] ?? 'Select a part of the map.'}>{options.map(([k, label]) => <Button key={k} aria-pressed={fault === k} onClick={() => setFault(fault === k ? null : k)}>{fault === k ? 'Restore' : label}</Button>)}</RecapPanel>
    </MapReadout>
  </Figure>
}
