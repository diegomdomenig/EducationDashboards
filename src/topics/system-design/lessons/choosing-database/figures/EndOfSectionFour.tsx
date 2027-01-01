import { useState } from 'react'
import { Button, Figure, Segmented, Toggle, useWidth } from '@/ui'
import { BalconyMap, BuyersPage, MapReadout, RecapPanel, type BuyersPageProps, type Recap } from '../../../shared/map/map'

type MapProps = React.ComponentProps<typeof BalconyMap>
type State = 'works' | 'slow' | 'old' | 'stops'
const page = (buy: State, live: State, seats: State = 'works', notes: [string?, string?, string?] = []): BuyersPageProps['actions'] => [{ label: 'Can buyers see the seats?', state: seats, note: notes[0] ?? (seats === 'works' ? 'yes' : undefined) }, { label: 'Can customers buy?', state: buy, note: notes[1] ?? (buy === 'works' ? 'yes' : 'no') }, { label: 'Can organizers see live demand?', state: live, note: notes[2] ?? (live === 'works' ? 'yes' : 'no') }]
const fine: BuyersPageProps = { actions: page('works', 'works') }

const recaps: Record<string, Recap> = {
  db: { title: 'Three machines for orders', broke: 'If the one database died, every sale stopped, and orders could be lost with it.', added: 'A leader and two followers. Each order is on two of the three before it is confirmed, and two of the three must agree on who leads.', problem: 'Followers can answer late. A decision needs a round trip, and a machine left alone must stop.' },
  collector: { broke: 'Browsers send 87,000 small records a second at peak. The main servers have other work.', added: 'A small separate service that takes the records in batches.', problem: 'One more program to run and to watch.' },
  activity: { broke: '270 TB a year. Compressed, one leader might hold it, with little room to grow.', added: 'A wide-column store in 100 shards, by event and day. Each shard has a leader and two followers.', problem: 'A question that does not name the event asks every shard. One famous event can overload one.' },
  files: { title: 'Object storage, unchanged', broke: 'A poster uploaded to one server was missing on the others.', added: 'It has been here since Section 3, and is the right shape for large whole files.', problem: 'It holds originals, so it must not lose them.' },
  servers: { title: '56 servers', broke: 'At national scale the peak is 11,500 requests a second.', added: 'More of the same machines. They keep nothing for later, so adding them changes nothing else.', problem: 'More servers ask more of the database behind them.' },
}
const before: Record<string, Recap> = { db: { broke: 'One machine holds every order.', added: 'The one database, now with 200,000 orders a day.', problem: 'If it stops, nobody can buy. If its disks are lost, so are the newest orders.' } }
const outside: Record<string, string> = { browsers: 'Buyers, and now a stream of records about what they look at.', payment: 'A company outside Balcony that charges cards.', email: 'A service outside Balcony that sends confirmations.', cdn: 'Unchanged in this section.', balancer: 'Unchanged in this section.', cache: 'Unchanged in this section.' }

type Fault = 'orders' | 'one' | 'n1' | 'n2' | 'n3' | 'two' | 'shard' | 'store' | 'files'
const N = (role1: string, role2: string, role3: string): MapProps['copies'] => ({ db: [['1', role1, 'A'], ['2', role2, 'B'], ['3', role3, 'C']].map(([id, role, building]) => ({ id, name: `N${id}`, role, building })) })
const FAULTS: Record<Fault, { label: string; says: string; page: BuyersPageProps; states: MapProps['states']; copies?: MapProps['copies'] }> = {
  orders: { label: 'Lose the orders database', says: 'All three machines are gone, and with them every sale. Live demand still arrives.', page: { seats: 'old', buy: 'stops', message: 'Buying is not possible right now.', actions: page('stops', 'works', 'old') }, states: { 'db/1': 'broken', 'db/2': 'broken', 'db/3': 'broken' } },
  one: { label: 'Lose the database', says: 'The only database is down, and with it every sale.', page: { seats: 'old', buy: 'stops', message: 'Buying is not possible right now.', actions: page('stops', 'stops', 'old') }, states: { db: 'broken' } },
  n1: { label: 'Lose N1', says: 'After a short pause N2 or N3 leads, whichever has the longest log. No confirmed order is lost.', page: { buy: 'slow', message: 'One moment, please.', actions: page('slow', 'works', 'works', [, 'after a pause']) }, states: { 'db/1': 'broken' }, copies: N('was leader', 'leader', 'follower') },
  n2: { label: 'Lose N2', says: 'N1 waits for whichever follower answers, and N3 still does.', page: fine, states: { 'db/2': 'broken' } },
  n3: { label: 'Lose N3', says: 'N2 still stores each order and stays free to take over. Reads that used N3 go to the leader, and reports wait.', page: fine, states: { 'db/3': 'broken' } },
  two: { label: 'Lose two', says: 'One machine is not enough to confirm an order, so it stops selling. It can still show an old seat map.', page: { seats: 'old', buy: 'stops', message: 'Buying is not possible right now.', actions: page('stops', 'works', 'old') }, states: { 'db/1': 'broken', 'db/2': 'broken', 'db/3': { state: 'affected', tag: 'cannot sell' } } },
  shard: { label: 'Lose one machine', says: 'A follower of the affected shard takes over, perhaps without the last few records. The other 99 shards still have their leaders, and orders notice nothing.', page: { actions: page('works', 'slow', 'works', [, , 'short gap']) }, states: { activity: { state: 'affected', tag: '1 of 100' } } },
  store: { label: 'Lose the activity store', says: 'More than 99% of the bytes are gone. Every seat can still be sold.', page: { actions: page('works', 'stops') }, states: { activity: 'broken' } },
  files: { label: 'Stop the storage', says: 'Posters disappear as the CDN’s copies expire. Sales go on.', page: { posters: false, actions: page('works', 'works') }, states: { files: 'broken' } },
}
const OPTIONS: Record<string, Fault[]> = { db: ['n1', 'n2', 'n3', 'two'], activity: ['shard'], files: ['files'] }

const HOME: Partial<Record<Fault, string>> = { orders: 'db', one: 'db', store: 'activity' }

export function EndOfSectionFour() {
  const [when, setWhen] = useState<'before' | 'after'>('after'), [bytes, setBytes] = useState(false), [id, setId] = useState<string | null>('activity'), [fault, setFault] = useState<Fault | null>(null)
  const [box, width] = useWidth(), small = width < 700
  const after = when === 'after', f = fault && FAULTS[fault], part = id?.split('/')[0] ?? '', options = after ? OPTIONS[part] ?? [] : [], main: Fault[] = after ? ['orders', 'store'] : ['one']
  const pick = (k: string) => { setId(k); setFault(null) }
  const breakIt = (k: Fault) => { setFault(fault === k ? null : k); if (HOME[k]) setId(HOME[k]!) }
  const button = (k: Fault) => <Button key={k} aria-pressed={fault === k} onClick={() => breakIt(k)}>{fault === k ? 'Restore' : FAULTS[k].label}</Button>
  return <Figure title="Balcony before and after Section 4" illustrative
    controls={<><Segmented label="Show" value={when} onChange={w => { setWhen(w); setFault(null); setId(w === 'after' ? 'activity' : 'db') }} options={[{ value: 'before', label: 'Before Section 4' }, { value: 'after', label: 'After Section 4' }]} />{after && <Toggle label="Draw the databases by bytes kept in a year" checked={bytes} onChange={setBytes} />}</>}
    caption="Draw the databases by bytes: two squares on one scale, with all copies counted. Then lose each database and compare what buyers and organizers can still do. Select any other part to see what changed.">
    <div className="e4" ref={box}>{after ? <BalconyMap stage={4} label="Balcony after Section 4: 56 servers, a cache, orders on a leader and two followers, and a separate activity store with 100 shards" selected={id} onSelect={pick} states={{ ...f?.states, ...(small && bytes && f?.states?.['db/1'] ? { 'db/1': { state: 'broken' as const, tag: '' } } : {}) }} copies={f?.copies}
      areas={bytes ? { db: { value: 1.2, label: small ? '3 × 0.4 TB' : 'Orders: 3 × 0.4 TB' }, activity: { value: 810, label: '\u00a0\u00a03 × 270 TB' } } : undefined} areaSide={112} />
      : <BalconyMap stage={3} added={[]} names={{ servers: '56 servers' }} counts={{ servers: 56 }} label="Balcony before Section 4: 56 servers, a cache and one database" selected={id} onSelect={pick} states={f?.states ?? {}} />}
    <div className="e4-break">{main.map(button)}<p className="e4-says" aria-live="polite">{f?.says ?? 'Everything is running.'}</p></div>
    <MapReadout>
      <BuyersPage {...(f?.page ?? (after ? fine : { actions: page('works', 'stops', 'works') }))} title="What a buyer sees" />
      <RecapPanel stage={after ? 4 : 3} recaps={after ? recaps : before} selected={id} empty={outside[part] ?? 'This section did not change it.'} labels={after ? undefined : { broke: 'What it risks', added: 'What it is', problem: 'What follows' }} order={after ? undefined : ['added', 'broke', 'problem']}>
        {options.map(button)}
      </RecapPanel>
    </MapReadout></div>
  </Figure>
}
