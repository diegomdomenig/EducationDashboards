import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/instrument-sans'
import '@fontsource-variable/literata'
import '@fontsource-variable/literata/wght-italic.css'
import '../../../../styles.css'
import '../../../../ui/ui.css'
import { Button, Figure, Segmented } from '@/ui'
import { BalconyMap, BuyersPage, MapReadout, RecapPanel, STAGES, linksAt, partsAt, stageInfo, type BalconyMapProps, type BuyersPageProps, type Recap, type Stage, type StateValue } from './map'

/** Stage 1: what a restart, a lost machine and a cut link leave behind. */
type Fault = Partial<BalconyMapProps> & { page: BuyersPageProps; gone: string; kept: string }
const FIRST: Record<string, Fault> = {
  none: { page: {}, gone: 'Nothing', kept: 'Everything' },
  restart: { states: { servers: { state: 'broken', tag: 'restarting' }, 'servers.sessions': 'gone', 'servers.requests': 'gone' }, page: { view: 'nothing', message: 'After the restart: please sign in again.' }, gone: 'Logged-in sessions, requests in progress', kept: 'Posters, and everything in the database' },
  lose: { states: { db: { state: 'broken', tag: 'machine and disk lost' }, 'db.events': 'gone', 'db.seats': 'gone', 'db.orders': 'gone', 'db.accounts': 'gone' }, page: { view: 'error', message: 'No page that needs data can be shown.' }, gone: 'Events, seats, orders, accounts', kept: 'Posters on the server' },
  cut: { flows: { 'servers>db': { state: 'cut' } }, states: { db: 'unreachable' }, page: { view: 'error', message: 'No page that needs data can be shown.' }, gone: 'Nothing', kept: 'Both hold what they held' },
}
function First() {
  const [k, setK] = useState('none'), [sel, setSel] = useState('servers'), { page, gone, kept, ...map } = FIRST[k]
  return <Figure title="Restart, lose or cut each part of the first Balcony" illustrative controls={<Segmented label="Break this" value={k} onChange={setK} options={[{ value: 'none', label: 'Nothing' }, { value: 'restart', label: 'Restart the server' }, { value: 'lose', label: 'Lose the database machine' }, { value: 'cut', label: 'Cut the link' }]} />}>
    <BalconyMap stage={1} label="Browsers, one server and one database" selected={sel} onSelect={setSel} alsoSelectable={['servers>db']} {...map} />
    <MapReadout><BuyersPage {...page} /><div className="rc"><h5>What is left</h5><dl><div><dt>Gone</dt><dd>{gone}</dd></div><div><dt>Still there</dt><dd>{kept}</dd></div></dl></div></MapReadout>
  </Figure>
}

const SIX: Record<string, Recap> = {
  'time-limits': { broke: 'A slow provider stopped the listing page.', added: 'Time limits on calls to the payment provider and search.', problem: 'After a limit, nobody knows whether the call took effect.' },
  'waiting-room': { broke: '500,000 people arrived within a minute.', added: 'A waiting room at the edge that admits people at a steady rate.', problem: 'People are refused, and one more part must work on the worst day.' },
  building: { title: 'Three buildings', broke: 'Copies in one building failed together.', added: '28 servers and one copy of the database in each of three buildings.', problem: 'Half again as much capacity stands idle.' },
  backups: { broke: 'A mistaken deletion was copied to every follower.', added: 'Backups under a separate account.', problem: 'Restores must be practised, and data is hard to erase.' },
  target: { broke: 'Nobody knew how much failure was acceptable.', added: 'A target for the purchase path.', problem: 'A budget that has to be respected.' },
  release: { broke: 'One change reached everyone at once.', added: 'Releases that enter one building at a time.', problem: 'Repairs are slower, and two versions run together.' },
}
const BREAK: Record<string, Pick<BalconyMapProps, 'states' | 'flows'> & { page: BuyersPageProps }> = {
  building: { states: { 'building/A': 'broken', 'db/2': { state: 'affected', tag: 'leads now' } }, page: { message: 'Orders paused for a moment while N2 took over.', actions: [{ label: 'Browse', state: 'works' }, { label: 'Buy', state: 'works' }] } },
  'time-limits': { states: { payment: 'slow', servers: { state: 'affected', tag: 'all waiting' }, 'time-limits': 'broken' }, flows: { 'servers>payment': { state: 'slow' } }, page: { view: 'nothing', message: 'Every server waits for the provider.', actions: [{ label: 'Browse', state: 'stops' }, { label: 'Buy', state: 'stops' }] } },
  'waiting-room': { states: { 'waiting-room': 'broken', balancer: 'affected', servers: { state: 'affected', tag: 'overloaded' } }, page: { view: 'error', message: 'Too many people at once.', actions: [{ label: 'Browse', state: 'slow' }, { label: 'Buy', state: 'stops' }] } },
  backups: { states: { backups: 'broken' }, page: { message: '', actions: [{ label: 'Browse', state: 'works' }, { label: 'Buy', state: 'works' }] } },
  target: { states: { target: 'broken' }, page: { actions: [{ label: 'Browse', state: 'works' }, { label: 'Buy', state: 'works' }] } },
  release: { states: { release: 'broken' }, page: { actions: [{ label: 'Browse', state: 'works' }, { label: 'Buy', state: 'works' }] } },
}
function Six() {
  const [id, setId] = useState('building/A'), [broken, setBroken] = useState(true), key = id.split('/')[0], b = broken ? BREAK[key] : undefined
  return <Figure title="How far a fault gets after Section 6" illustrative caption="Select a coloured part, then break it.">
    <BalconyMap stage={6} label="Balcony after Section 6" selected={id} onSelect={k => { setId(k); setBroken(false) }} alsoSelectable={['building/A', 'db/1', 'db/2', 'db/3', 'db.outbox', 'servers>payment']} states={b?.states} flows={b?.flows} />
    <MapReadout><BuyersPage {...(b?.page ?? { actions: [{ label: 'Browse', state: 'works' }, { label: 'Buy', state: 'works' }] })} /><RecapPanel stage={6} recaps={SIX} selected={id} empty="This part is older than Section 6.">{BREAK[key] && <Button onClick={() => setBroken(!broken)}>{broken ? 'Restore' : 'Break this'}</Button>}</RecapPanel></MapReadout>
  </Figure>
}

const flows3: BalconyMapProps['flows'] = { 'cdn>browsers': { label: '930 Mbit/s', amount: 1 }, 'files>cdn': { label: '46', amount: .05 }, 'browsers>balancer': { label: '1,150/s', amount: .5 }, 'servers>cache': { label: '1,150/s', amount: .5 }, 'cache>db': { label: '12/s', amount: .02 }, 'servers>db': { label: 'orders 1.2/s', amount: .01 } }
const copiesOf = (list: [string, number?][]) => ({ ...Object.fromEntries(list.map(([k, count]) => [k, ['East', 'West'].map((building, i) => ({ id: String(i + 1), building, count }))])), db: [{ id: '1', name: 'N1', role: 'leader', building: 'East' }, { id: '2', name: 'N2', role: 'follower', building: 'West' }] })
const ALL: Record<string, Partial<BalconyMapProps>> = {
  traffic: { stage: 3, flows: flows3 }, bytes: { stage: 4, areas: { db: { value: .4, label: '0.4 TB' }, activity: { value: 270, label: '270 TB a year' } } },
  path: { stage: 5, flows: { 'browsers>balancer': { state: 'strong' }, 'balancer>servers': { state: 'strong' }, 'servers>db': { state: 'strong' }, 'servers>payment': { state: 'strong' } } },
  shared: { stage: 6, added: [], extras: ['control'], hide: ['cdn', 'files', 'waiting-room', 'target', 'time-limits', 'coordinator', 'workers', 'relay', 'log', 'search', 'reports', 'email', 'collector', 'backups'], copies: copiesOf([['balancer'], ['servers', 28], ['cache'], ['payment'], ['activity'], ['control'], ['release']]), states: { 'balancer/1': 'broken', 'balancer/2': 'broken' } },
  attack: { stage: 7, added: [], extras: ['laptop', 'support', 'library', 'control'], hide: ['reports', 'waiting-room', 'target', 'time-limits', 'rights', 'coordinator', 'workers', 'relay', 'partners', 'public-api'], hideLinks: true, focus: ['laptop', 'control', 'servers', 'db', 'orders-db', 'files', 'backups', 'activity', 'search', 'log', 'cache', 'payment', 'email', 'search-service', 'collector', 'release'], routes: [{ from: 'laptop', to: 'control' }, { from: 'control', to: 'orders-db' }, { from: 'control', to: 'servers' }, { from: 'servers', to: 'payment' }], states: { laptop: 'captured', control: 'captured', servers: 'captured', 'orders-db': 'destroy', db: 'destroy', files: 'destroy', backups: 'destroy', activity: 'destroy', search: 'destroy', log: 'destroy', cache: 'destroy', payment: 'change', email: 'change' } },
  review: { stage: 8, added: [], extras: ['order-shards', 'broker'], states: { 'order-shards': 'unjustified', broker: 'unjustified' }, selected: 'orders-db' },
}
const all = (stage: Stage, state: StateValue) => Object.fromEntries(partsAt(stage).map(k => [k.id, state]))
/** Every tag at once, to see that none covers what it describes. */
const TAGS: typeof ALL = {
  tags2: { stage: 2, states: all(2, 'slow') }, tags3: { stage: 3, states: all(3, 'broken'), flows: flows3 }, tags5: { stage: 5, states: all(5, 'broken') }, tags6: { stage: 6, states: all(6, { state: 'broken', tag: 'overloaded' }) }, tags7: { stage: 7, states: all(7, 'unreachable') },
  copies6: { stage: 6, added: [], states: { 'building/A': 'broken', 'servers/2': { state: 'affected', tag: 'all waiting' }, 'db/2': { state: 'affected', tag: 'leads now' }, 'db/3': 'slow', 'cache/2': 'slow', 'balancer/3': 'broken' } },
  mark: { stage: 6, mark: { count: 1, state: 'broken', label: '1 of 84' }, states: { release: { state: 'slow', tag: 'stopped' }, 'balancer/1': { state: 'plain', tag: 'May' } } },
  links7: { stage: 'agent', added: [], flows: Object.fromEntries(linksAt('agent', new Set(partsAt('agent').map(k => k.id))).map(k => [k.id, {}])) },
  cuts: { stage: 6, flows: Object.fromEntries(linksAt(6, new Set(partsAt(6).map(k => k.id))).map(k => [k.id, { state: 'cut' as const }])) },
}
const only = new URLSearchParams(location.search).get('only')
function Grow() {
  const [s, setS] = useState<Stage>(3), [sel, setSel] = useState<string | null>(null)
  return <Figure title="Balcony, section by section" illustrative controls={<Segmented label="After section" value={String(s)} onChange={v => setS(v === 'agent' ? v : +v as Stage)} options={STAGES.map(k => ({ value: String(k.stage), label: k.stage === 1 ? '1.1' : k.stage === 'agent' ? 'Agent' : String(k.stage) }))} />} caption={`${stageInfo(s).note} ${stageInfo(s).load}.`}>
    <BalconyMap stage={s} label={stageInfo(s).title} selected={sel} onSelect={setSel} />
  </Figure>
}
const shown = (k: string) => !only || only.split(',').includes(k)
createRoot(document.getElementById('root')!).render(<main><article className="prose" style={{ padding: '40px 18px' }}>
  {shown('first') && <First />}{shown('six') && <Six />}{shown('grow') && <Grow />}
  {STAGES.map(s => shown(String(s.stage)) && <Figure key={s.stage} title={s.title} caption={s.note}><BalconyMap stage={s.stage} label={s.title} onSelect={() => {}} /></Figure>)}
  {Object.entries({ ...ALL, ...TAGS }).map(([k, v]) => shown(k) && <Figure key={k} title={`Example: ${k}`} illustrative><BalconyMap stage={3} label={k} onSelect={() => {}} {...v} /></Figure>)}
</article></main>)
