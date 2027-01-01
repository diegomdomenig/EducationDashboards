import { useState } from 'react'
import { Button, Figure, useWidth } from '@/ui'
import { BalconyMap, BuyersPage, MapReadout, RecapPanel, stageInfo, type BuyersPageProps, type Recap } from '../../../shared/map/map'

type MapProps = React.ComponentProps<typeof BalconyMap>
type Row = NonNullable<BuyersPageProps['actions']>[number]
const recaps: Record<string, Recap> = {
  coordinator: { title: 'The purchase coordinator', broke: 'Ana had paid, and there was no ticket.', added: 'Code that knows the steps, records each one and can turn back.', problem: 'Halfway states that somebody has to watch.' },
  db: { title: 'A jobs table and an outbox', broke: 'Buyers waited for the email. Search and orders came to disagree.', added: 'Owed work and news, saved in the same transaction as the order.', problem: 'Jobs may run twice, and the copies are a little behind.' },
  workers: { broke: 'A slow email company kept every buyer waiting.', added: 'Programs that work after the reply.', problem: 'A backlog is out of sight unless its age is watched.' },
  relay: { broke: 'A server could crash between saving an order and telling the others.', added: 'A program that forwards the outbox until each event is accepted.', problem: 'It can send the same event twice.' },
  log: { broke: 'Several systems each need every order, in the same sequence.', added: 'A list of events that keeps its entries after they are read.', problem: 'What is written there is hard to take back.' },
  search: { broke: 'A message lost or overtaken on its way could leave it wrong for good.', added: 'The engine is older than this section. Now it reads its changes from the event log.', problem: 'It is slightly old and must be possible to rebuild.' },
  reports: { broke: 'Large sums read the same database that sells the tickets.', added: 'Totals kept in tables of their own.', problem: 'Totals change as late events arrive.' },
}
/** The search engine was there before; only its supply is new, so it is not coloured as added. */
const ADDED = stageInfo(5).added.filter(k => k !== 'search')
const others: Record<string, string> = { payment: 'A company outside Balcony. Every buyer waits for its answer.', email: 'A service outside Balcony. No buyer waits for it any more.', servers: '56 servers, unchanged in this section.' }
const row = (label: string, state: Row['state'] = 'works', note?: string): Row => ({ label, state, note })
const acts = (sell: Row = row('Buying a seat'), ticket: Row = row('Ticket and email'), search: Row = row('Search')): BuyersPageProps['actions'] => [sell, ticket, search]
const FAULTS: Record<string, { page: BuyersPageProps; states: MapProps['states']; says: string }> = {
  coordinator: { page: { buy: 'stops', message: 'We cannot take payments right now.', actions: acts(row('Buying a seat', 'stops')) }, states: { coordinator: 'broken' }, says: 'Suppose every server has a faulty version of this code. No new purchase gets past its hold. The recorded ones wait and continue when the code is repaired.' },
  workers: { page: { seat: 'yours', buy: 'slow', message: 'Your card was accepted and seat 14C is yours. Your ticket will follow.', actions: acts(undefined, row('Ticket and email', 'waits')) }, states: { workers: 'broken' }, says: 'Seats are sold and the money is reserved. Taking it waits, and so do tickets and emails.' },
  relay: { page: { actions: acts(undefined, undefined, row('Search', 'old')) }, states: { relay: 'broken', log: 'affected' }, says: 'Selling goes on and the outbox grows. Search and reports stay as they were until the relay returns.' },
  log: { page: { actions: acts(undefined, undefined, row('Search', 'old')) }, states: { log: 'broken' }, says: 'Selling goes on and the outbox grows. Nothing is lost, because the relay sends the rest later.' },
  search: { page: { message: 'Search is not available. Shows can be opened by link.', actions: acts(undefined, undefined, row('Search', 'stops')) }, states: { search: 'broken' }, says: 'A purchase by direct link works. The index can be built again from the log and the orders database.' },
  reports: { page: { actions: acts() }, states: { reports: 'broken' }, says: 'Buyers notice nothing. Organizers wait for their totals.' },
  email: { page: { seat: 'yours', message: 'You have your ticket. The email will follow.', actions: acts(undefined, row('Ticket and email', 'waits', 'email waits')) }, states: { email: 'unreachable' }, says: 'Tickets appear on the buyer’s page. The emails wait in the jobs table.' },
  payment: { page: { buy: 'stops', message: 'We cannot reach the payment service.', actions: acts(row('Buying a seat', 'stops')) }, states: { payment: 'unreachable' }, says: 'Seats are held and the holds run out. No purchase is completed.' },
  db: { page: { seats: 'old', buy: 'stops', message: 'Buying is paused for a moment.', actions: acts(row('Buying a seat', 'stops', 'until failover'), row('Ticket and email', 'waits')) }, states: { 'db/1': 'broken' }, says: 'Selling stops until a follower takes over. The jobs and the outbox are on it too.' },
}

/** Links that carry nothing while a part is broken. On a phone only the buyer’s path is drawn at rest, so only its cuts are shown there. */
const CUTS: Record<string, string[]> = { coordinator: ['servers>coordinator', 'coordinator>payment'], payment: ['coordinator>payment'], db: ['servers>db'], workers: ['db>workers', 'workers>email'], email: ['workers>email'], relay: ['db>relay', 'relay>log'], log: ['relay>log', 'log>search', 'log>reports'], search: ['servers>search', 'log>search'], reports: ['log>reports'] }
const PATH = ['browsers>balancer', 'balancer>servers', 'servers>db', 'servers>coordinator', 'coordinator>payment']

export function EndOfSectionFive() {
  const [ref, width] = useWidth(860), small = width < 700
  const [id, setId] = useState<string | null>('coordinator'), [broken, setBroken] = useState(false), part = id?.split(/[./]/)[0] ?? '', f = broken ? FAULTS[part] : undefined, cuts = broken ? CUTS[part] ?? [] : []
  const flows: MapProps['flows'] = { 'servers>payment': { state: 'off' }, ...Object.fromEntries(PATH.map(l => [l, { state: 'strong' as const, label: l === 'coordinator>payment' && !small ? 'reserve' : undefined }])), ...Object.fromEntries(cuts.filter(l => !small || PATH.includes(l)).map(l => [l, { state: 'cut' as const }])) }
  return <Figure title="Balcony after Section 5: what the buyer waits for, and what comes later" illustrative
    caption="Select a coloured part to see why it was added, or the search index to see what changed, then break it. Compare the workers with the payment provider.">
    <div ref={ref}><BalconyMap stage={5} added={ADDED} label="Balcony after Section 5, with a coordinator, workers, a relay, an event log, a search index and reporting tables" selected={id} onSelect={k => { setId(k); setBroken(false) }} states={f?.states ?? {}} flows={flows} /></div>
    <MapReadout>
      <BuyersPage {...(f?.page ?? { actions: acts() })} title="What a buyer sees" />
      <RecapPanel stage={5} recaps={recaps} selected={part || null} labels={part === 'search' ? { added: 'What changed' } : undefined} empty={others[part] ?? 'This section did not change it.'}>
        {FAULTS[part] && <Button aria-pressed={broken} onClick={() => setBroken(!broken)}>{broken ? 'Restore' : part === 'db' ? 'Lose the leader' : 'Break this'}</Button>}
        <p className="wf-says" aria-live="polite">{f?.says ?? ' '}</p>
      </RecapPanel>
    </MapReadout>
  </Figure>
}
