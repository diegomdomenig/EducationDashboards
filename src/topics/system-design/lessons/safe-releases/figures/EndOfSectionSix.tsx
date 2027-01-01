import { useState } from 'react'
import { Figure, Segmented, useWidth } from '@/ui'
import { BalconyMap, BuyersPage, MapReadout, RecapPanel, type BuyersPageProps, type Recap } from '../../../shared/map/map'
import './releases.css'

type MapProps = React.ComponentProps<typeof BalconyMap>
type Row = NonNullable<BuyersPageProps['actions']>[number]
const building: Recap = { title: 'Three buildings', broke: 'A lost building would have taken a third of the 56 servers with it and left the rest 97% busy.', added: '28 servers in each of the three buildings that already hold a copy of the orders.', problem: 'Half as many servers again, idle on most days.' }
const recaps: Record<string, Recap> = {
  release: { broke: 'A new version failed one organizer’s buyers, and nobody compared it with the old one.', added: 'Stages, a comparison, a watching time and a way back.', problem: 'Repairs wait too, and two versions run at once.' },
  'time-limits': { broke: 'A slow payment provider held so many workers that the listing page stopped.', added: 'An end to every wait, and a limit on the workers one provider can hold.', problem: 'After a limit, nobody knows whether the work was done.' },
  'waiting-room': { broke: '500,000 people came within a minute, and serving everyone would have served no one.', added: 'A place to wait in front of the site.', problem: 'People are refused, and there is one more part on the busiest day.' },
  'building/A': building, 'building/B': building, 'building/C': building,
  backups: { broke: 'A deletion was copied faithfully to all three databases.', added: 'Copies from earlier moments, under a separate account.', problem: 'They must be tried out, and deleted data lives on in them.' },
  target: { broke: 'Every server was healthy, and some buyers could not buy.', added: 'An agreed amount of failure, measured on purchases.', problem: 'When it is used up, releases have to pause.' },
}
const others: Record<string, string> = { servers: '84 servers now, 28 in each building. Any two buildings can carry the daily peak.', db: 'One copy of the orders in each building. Each order is stored in at least two before it is confirmed.', payment: 'Still outside Balcony. Purchases depend on it, and nothing else has to.' }

const acts = (browse: Row['state'], buy: Row['state'], past: Row['state'] = 'works', buyNote?: string, pastNote = 'safe'): Row[] => [{ label: 'Opening a show', state: browse }, { label: 'Buying a seat', state: buy, note: buyNote }, { label: 'Earlier purchases', state: past, note: pastNote }]
type Case = { says: string; page: BuyersPageProps; map: Partial<MapProps> }
type Key = 'none' | 'version' | 'provider' | 'crowd' | 'building' | 'deletion'
const fine: BuyersPageProps = { actions: acts('works', 'works') }, silent: BuyersPageProps = { view: 'nothing', message: 'The page does not load.', actions: acts('stops', 'stops') }
/** Each fault with the protection that Section 6 added, and without it. */
const FAULTS: Record<Key, { label: string; part: string | null; with: Case; without: Case }> = {
  none: { label: 'none', part: null, with: { says: 'Everything works. Choose a fault, or select a part of the map.', page: fine, map: {} }, without: { says: 'Without a fault, a missing protection goes unnoticed.', page: fine, map: {} } },
  version: { label: 'bad version', part: 'release',
    with: { says: 'One visit in 100 gets the bad version. The comparison stops the release there, and the other 99 never meet it.', page: { actions: acts('works', 'works', 'works', 'for 99 in 100') }, map: { states: { release: { state: 'slow', tag: 'stopped' } }, mark: { count: 1, state: 'broken', label: '1 of 84' } } },
    without: { says: 'Every server has the bad version at once. The spare building is no help, because it has the fault too.', page: { view: 'error', message: 'Please try again later.', actions: acts('stops', 'stops') }, map: { states: { release: { state: 'doubt', tag: 'skipped' }, servers: 'broken' } } } },
  provider: { label: 'slow provider', part: 'time-limits',
    with: { says: 'After one second a purchase moves to the “confirming” page and is finished in the background. The workers stay free for everything else.', page: { seat: 'held', buy: 'slow', message: 'We are confirming your payment.', actions: acts('works', 'waits', 'works', 'being confirmed') }, map: { states: { payment: 'slow' } } },
    without: { says: 'Every worker ends up waiting for the provider. Pages that need no payment stop as well.', page: silent, map: { states: { payment: 'slow', 'time-limits': { state: 'broken', tag: 'none' }, servers: { state: 'affected', tag: 'all waiting' } } } } },
  crowd: { label: 'on-sale crowd', part: 'waiting-room',
    with: { says: 'The crowd waits in front of the site, which lets in as many people as it can serve.', page: { view: 'waiting', actions: acts('works', 'waits', 'works', 'in turn') }, map: {} },
    without: { says: 'The whole crowd reaches the servers, and the site slows to a halt for everyone.', page: silent, map: { states: { 'waiting-room': { state: 'broken', tag: 'none' }, balancer: 'affected', servers: { state: 'affected', tag: 'overloaded' } } } } },
  building: { label: 'lost building', part: 'building/A',
    with: { says: 'The other 56 servers carry the load. Buying pauses until a follower takes over the orders.', page: { buy: 'slow', message: 'Buying is paused for a moment.', actions: acts('works', 'waits', 'works', 'until failover') }, map: { states: { 'building/A': 'broken' } } },
    without: { says: 'If all three groups stood in one building, they would stop together, with every copy of the orders.', page: { ...silent, actions: acts('stops', 'stops', 'stops', undefined, 'out of reach') }, map: { states: { 'building/A': 'broken', 'building/B': 'broken', 'building/C': 'broken' } } } },
  deletion: { label: 'deleted orders', part: 'backups',
    with: { says: 'The deletion reaches all three copies. The orders come back from a moment before it, while new purchases go on.', page: { actions: acts('works', 'works', 'waits', undefined, 'being restored') }, map: { states: { db: { state: 'affected', tag: 'orders deleted' } } } },
    without: { says: 'The deletion reaches all three copies, and no older one exists. The orders are gone for good.', page: { actions: acts('works', 'works', 'stops', undefined, 'lost') }, map: { states: { db: { state: 'broken', tag: 'orders deleted' }, backups: { state: 'broken', tag: 'none' } } } } },
}
const KEYS = Object.keys(FAULTS) as Key[], SAYINGS = KEYS.flatMap(k => [FAULTS[k].with.says, FAULTS[k].without.says])

export function EndOfSectionSix() {
  const [fault, setFault] = useState<Key>('version'), [kept, setKept] = useState<'with' | 'without'>('with'), [id, setId] = useState<string | null>('release'), [box, W] = useWidth(), small = W < 600
  const now = FAULTS[fault][kept], part = id?.split(/[./]/)[0] ?? ''
  return <Figure title="Balcony after Section 6: how far does a fault get?" illustrative
    controls={<><Segmented label="Fault" value={fault} onChange={k => { setFault(k); setId(FAULTS[k].part) }} options={KEYS.map(k => ({ value: k, label: FAULTS[k].label }))} />
      <Segmented label="What Section 6 added against it" value={kept} onChange={setKept} options={[{ value: 'with', label: 'in place' }, { value: 'without', label: 'missing' }]} /></>}
    caption="Take the protection away from each fault in turn, and compare how much of the map it reaches. Select any part to read why it was added.">
    <div className="sr-says" aria-live="polite">{SAYINGS.map(s => <p key={s} className={s === now.says ? '' : 'ghost'} aria-hidden={s !== now.says}>{s}</p>)}</div>
    <div ref={box}><div className={!small && W < 700 ? 'sr-bleed' : undefined}><BalconyMap stage={6} size={small ? 'compact' : 'wide'} label="Balcony after Section 6: three buildings with 28 servers each, a waiting room, time limits, backups, a target and staged releases" selected={id} onSelect={setId} alsoSelectable={['building/A', 'building/B', 'building/C']}
      flows={small ? { 'release>servers': { state: 'off' } } : {}} {...now.map} /></div></div>
    <MapReadout>
      <BuyersPage {...now.page} title="What a buyer sees" />
      <RecapPanel stage={6} recaps={recaps} selected={id} empty={!id ? 'Select a part of the map.' : others[part] ?? 'This section did not change it.'} />
    </MapReadout>
  </Figure>
}
