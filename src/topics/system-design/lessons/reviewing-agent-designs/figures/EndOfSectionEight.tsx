import { useState } from 'react'
import { Button, Figure, Toggle } from '@/ui'
import { BalconyMap, BuyersPage, MapReadout, RecapPanel, type BuyersPageProps, type Recap } from '../../../shared/map/map'
import './review.css'

type MapProps = React.ComponentProps<typeof BalconyMap>
type Row = NonNullable<BuyersPageProps['actions']>[number]
const r = (broke: string, added: string, problem: string, title?: string): Recap => ({ broke, added, problem, title })
const recaps: Record<string, Recap> = {
  'orders-db': r('Another team’s restore or heavy query could reach ticket sales.', 'A database of its own for the purchase, with a leader, two followers and a constraint on each seat.', 'Orders and events can no longer be read in one query.'),
  servers: r('One machine could not carry the load, and then one building could not be trusted to stay.', '84 equal servers in three buildings, running one program with five modules.', 'Every one of them depends on the same databases.', 'Main program on 84 servers'),
  balancer: r('With several servers, somebody has to choose one.', 'A machine in front that spreads requests and leaves out servers that do not answer.', 'A wrong health check can remove good servers.'),
  cache: r('The same lookups reached the database more than a thousand times a second.', 'Copies of answers, kept in memory.', 'Answers can be old, so it must never decide a sale.'),
  db: r('Events, venues and accounts have to survive a crash and a lost disk.', 'A leader with two followers.', 'Followers answer a little late.'),
  cdn: r('Images crossed the world for every visitor.', 'Copies near the visitors.', 'A wrong copy stays until it expires or is removed.'),
  files: r('A poster uploaded to one server was missing on the others.', 'One shared store for whole files.', 'Files and the rows that name them can disagree.'),
  'waiting-room': r('500,000 people came within a minute, and serving all of them would have served no one.', 'A place to wait, and a door that admits 100 people a second.', 'Most people are told to wait, and then that it is sold out.'),
  payment: r('Balcony cannot charge cards itself.', 'An outside company, called with a key and a time limit.', 'It can be slow, and silence says nothing about the money.'),
  email: r('A buyer needs proof of the purchase.', 'An outside company that sends it, after the reply to the buyer.', 'An email can go out twice.'),
  coordinator: r('Ana had paid, and there was no ticket.', 'Code that records each step of a purchase and can turn back.', 'Halfway states that somebody has to watch.', 'The purchase coordinator'),
  workers: r('A slow email company kept every buyer waiting.', 'Programs that take jobs after the reply.', 'A backlog is out of sight unless its age is watched.'),
  relay: r('A crash between saving an order and telling the others left them wrong for good.', 'A program that forwards the outbox until each event is accepted.', 'It can send an event twice.'),
  log: r('Several systems each need every order, in the same sequence.', 'A list of events that keeps its entries after they are read.', 'What is written there is hard to take back.'),
  'search-service': r('Misspelled names found nothing, and a heavy search slowed the sale.', 'A separate service with its own copy, made for searching.', 'The copy is slightly old, and a call to it can fail.'),
  search: r('Misspelled names found nothing.', 'A copy of the events made for searching.', 'It is slightly old and must be possible to rebuild.'),
  reports: r('Large sums read the same database that sells the tickets.', 'Totals kept in tables of their own.', 'Totals change when late events arrive.'),
  collector: r('Browsers send up to 87,000 small records a second.', 'A small service that takes them in batches.', 'One more program to run and to watch.'),
  activity: r('A year of records is 270 TB, and organizers want quick answers about all of it.', 'A store split by event and time. Nothing else at Balcony is split.', 'Questions that do not name an event have to ask every shard.'),
  backups: r('A deletion was copied faithfully to every follower.', 'Older copies under a separate account.', 'They prove nothing until one has been restored.'),
  'time-limits': r('One slow provider held so many workers that the listing page stopped.', 'An end to every wait.', 'After a limit, nobody knows whether the work was done.'),
  release: r('A bad version would have reached every buyer at once.', 'Stages, a comparison and a way back.', 'Repairs wait too, and two versions run side by side.'),
  target: r('Every server was healthy, and some buyers could not buy.', 'An agreed amount of failure, measured on purchases.', 'When it is used up, releases have to pause.'),
  'public-api': r('Partner venues wanted to connect programs that Balcony cannot change.', 'A contract about what may be asked and answered.', 'Whatever is promised is hard to take back.'),
  rights: r('One key could delete everything.', 'Few, separate, short-lived rights for each part.', 'More identities to manage.'),
  'order-shards': r('No answer. The 33,000 writes a second were requests, and the door had already removed them.', 'Eight databases for orders, split by buyer.', 'No database sees both buyers of one seat.', 'The agent’s order shards'),
  broker: r('No answer. The two modules could already call each other.', 'A broker between checkout and ticketing.', 'If it stops, no tickets are made.', 'The agent’s broker'),
}
const act = (buy: Row['state'], browse: Row['state'] = 'works', after: Row['state'] = 'works', note?: string): Row[] => [{ label: 'Browsing', state: browse }, { label: 'Buying a seat', state: buy, note }, { label: 'Ticket and email', state: after }]
type Fault = { says: string; buy?: BuyersPageProps['buy']; view?: BuyersPageProps['view']; acts: Row[]; also?: MapProps['states'] }
const on = act('works')
const FAULTS: Record<string, Fault> = {
  'orders-db': { says: 'With all three copies gone, nothing can be sold. Everything else still opens.', buy: 'stops', acts: act('stops', 'works', 'waits') },
  servers: { says: 'With every server gone, the site is gone.', view: 'nothing', acts: act('stops', 'stops', 'waits') },
  balancer: { says: 'No request reaches a server.', view: 'nothing', acts: act('stops', 'stops') },
  cache: { says: 'At a busy hour, the database gets far more lookups than it can answer. Most pages and sign-ins fail until the cache has been refilled slowly. In a quiet hour, pages are only slower.', buy: 'stops', also: { db: { state: 'slow', tag: 'overfull' } }, acts: [{ label: 'Browsing', state: 'stops', note: 'most pages fail' }, { label: 'Buying a seat', state: 'stops', note: 'most attempts fail' }, { label: 'Ticket and email', state: 'works' }] },
  db: { says: 'Event pages open only from copies. Nobody can sign in.', buy: 'stops', acts: act('stops', 'old') },
  cdn: { says: 'Posters and stored pages are missing. During a big sale, so is the waiting page.', acts: on },
  files: { says: 'Posters disappear as their copies expire. Selling goes on.', acts: on },
  'waiting-room': { says: 'On an ordinary day nobody notices. On the day of the big sale, the crowd reaches the servers.', acts: on },
  payment: { says: 'No purchase can be completed. Holds run out and the seats return.', buy: 'stops', acts: act('stops') },
  email: { says: 'Tickets appear on the buyer’s page. The emails wait.', acts: act('works', 'works', 'waits') },
  coordinator: { says: 'New purchases get no further than the hold. Recorded ones continue after the repair.', buy: 'stops', acts: act('stops', 'works', 'waits') },
  workers: { says: 'Seats are sold and tickets exist, but the money is not taken, and ticket files and emails wait. P3 is for this case: somebody has to be told.', acts: act('works', 'works', 'waits') },
  relay: { says: 'Selling goes on. Search and reports stay as they were.', acts: on },
  log: { says: 'Selling goes on. The outbox keeps the news until the log returns.', acts: on },
  'search-service': { says: 'Search stops. Shows can still be opened and bought.', acts: on },
  search: { says: 'Search stops. Shows can still be opened and bought.', acts: on },
  reports: { says: 'Organizers wait for their totals. Buyers notice nothing.', acts: on },
  collector: { says: 'Activity records are lost. Buyers notice nothing.', acts: on },
  activity: { says: 'Live demand is not shown. Every seat can still be sold.', acts: on },
  backups: { says: 'Nothing changes today. The next deletion is permanent.', acts: on },
  'time-limits': { says: 'Nothing changes until a provider is slow. Then every worker waits for it.', acts: on },
  release: { says: 'Nothing changes until the next bad version. Then everybody has it.', acts: on },
  target: { says: 'The site works, and nobody can say how well.', acts: on },
  'public-api': { says: 'Partner programs stop. Buyers on the site notice nothing.', acts: on },
  rights: { says: 'Nothing changes until a key is stolen or misused. Then it opens everything.', acts: on },
  'order-shards': { says: 'With one of eight shards down, one buyer in eight cannot buy.', buy: 'stops', acts: act('stops', 'works', 'works', '1 in 8 cannot') },
  broker: { says: 'Seats are paid for, and no tickets are made, although both modules are healthy.', acts: act('works', 'works', 'stops') },
}
const NONE = { state: 'unjustified', tag: 'no reason' } as const
const others: Record<string, string> = { browsers: 'The buyers. They are the reason for the rest.', partners: 'Programs of partner venues, outside Balcony.' }

export function EndOfSectionEight() {
  const [id, setId] = useState<string | null>('orders-db'), [agent, setAgent] = useState(false), [broken, setBroken] = useState(false)
  const part = id?.split(/[./]/)[0] ?? '', f = broken ? FAULTS[part] : undefined, extras = ['order-shards', 'broker']
  const states: MapProps['states'] = { ...(agent ? { 'order-shards': NONE, broker: NONE } : {}), ...(f ? { [part]: 'broken' as const, ...f.also } : {}) }
  return <Figure title="Balcony after Section 8: what broke before each part?" illustrative
    controls={<Toggle label="Show the agent’s two additions" checked={agent} onChange={v => { setAgent(v); setBroken(false); setId(v ? 'order-shards' : 'orders-db') }} />}
    caption="This section added no part. Select any part to read its reason, or break it. Then show the agent’s additions and compare the first line.">
    <BalconyMap names={{ release: 'Releases' }} stage={8} added={[]} extras={agent ? extras : []} label="Balcony after Section 8, unchanged since Section 7" selected={id} onSelect={k => { setId(k); setBroken(false) }} states={states} />
    <MapReadout>
      <BuyersPage view={f?.view} buy={f?.buy} message={f?.buy === 'stops' ? 'Buying is not possible right now.' : f?.view ? 'The page does not load.' : ''} actions={f?.acts ?? on} title="What a buyer sees" />
      <RecapPanel stage={8} extras={extras} recaps={recaps} selected={part || null} labels={{ broke: 'What broke before it' }} empty={others[part] ?? 'Select a part of the map.'}>
        {FAULTS[part] && <Button aria-pressed={broken} onClick={() => setBroken(!broken)}>{broken ? 'Restore' : 'Break this'}</Button>}
        <p className="rv-says" aria-live="polite">{f?.says ?? ' '}</p>
      </RecapPanel>
    </MapReadout>
  </Figure>
}
