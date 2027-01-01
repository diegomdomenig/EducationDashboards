import { useState } from 'react'
import { Button, Figure, Segmented } from '@/ui'
import { BalconyMap, BuyersPage, MapReadout, RecapPanel, type BuyersPageProps, type Recap } from '../../../shared/map/map'

const recaps: Record<string, Recap> = {
  cdn: { broke: 'Distance: half a second before anything reached Sydney. And 930 Mbit/s of images at peak.', added: 'Copies in many cities, run by another company.', problem: 'That company’s failures become Balcony’s, and a wrong cache key shows one visitor’s page to another.' },
  servers: { broke: 'A bigger machine carried the new peak of 58 cores, but could not be updated or fail without stopping the site.', added: 'Six machines of 16 cores that keep nothing for later.', problem: 'What they used to remember had to move out, and all six open connections to one database.' },
  balancer: { broke: 'Six servers, and nobody to choose one for each request.', added: 'A machine that spreads requests and skips servers that fail its health check.', problem: 'Everything passes through it, and a wrong health check can remove healthy servers.' },
  cache: { broke: 'The same event lookups reached the database 1,150 times a second.', added: 'A shared store in memory. With 99% of lookups answered there, 12 a second are left.', problem: 'Answers can be old, and the database comes to depend on it.' },
  files: { broke: 'A poster uploaded to one server was missing on the others.', added: 'One store for files that all servers and the CDN can reach.', problem: 'A second place that holds originals and must not lose them.' },
  db: { broke: 'It was already here, and answered every lookup itself.', added: 'The one record of events, seats, orders and accounts. Fewer reads reach it now.', problem: 'Every order and every read that must be fresh still depends on this one machine.' },
}
const early: Record<string, Recap> = {
  servers: { added: 'One small server. Sessions and posters live inside it.', broke: 'The new peak brings 58 cores of work, and 930 Mbit/s of images as well.', problem: 'It cannot keep up, and every page is slow.' },
  db: { added: 'One database, asked for everything.', broke: 'Every request brings an event lookup: 1,150 a second.', problem: 'It spends its capacity on giving the same answers again and again.' },
}
const LABELS = { before: { added: 'What it is', broke: 'At the new peak', problem: 'What follows' }, after: { broke: 'Added because', added: 'What it is' }, db: { broke: 'Before Section 3', added: 'What it is', problem: 'Problem that remains' } }
const outside: Record<string, string> = { browsers: 'Visitors, near and far.', payment: 'A company outside Balcony that charges cards.', email: 'A service outside Balcony that sends confirmations.' }
type Fault = 'cdn' | 'direct' | 'balancer' | 'cache' | 'files' | 'db' | 's1' | 's2' | 's3'
type MapProps = React.ComponentProps<typeof BalconyMap>
const act = (posters: 'works' | 'slow' | 'stops', listings: 'works' | 'slow' | 'old' | 'stops', buy: 'works' | 'slow' | 'stops', notes: string[] = []): BuyersPageProps['actions'] => [{ label: 'See posters', state: posters, note: notes[0] }, { label: 'Read listings', state: listings, note: notes[1] }, { label: 'Log in and buy', state: buy, note: notes[2] }]
const fine: BuyersPageProps = { actions: act('works', 'works', 'works') }
/** Links that carry nothing once no request reaches the balancer's servers. */
const IDLE: NonNullable<MapProps['flows']> = Object.fromEntries(['balancer>servers', 'balancer>cdn', 'servers>cache', 'cache>db', 'servers>db'].map(k => [k, { state: 'off' as const }]))
const FAULTS: Record<Fault, { label: string; says: string; page: BuyersPageProps; states?: MapProps['states']; flows?: MapProps['flows'] }> = {
  s1: { label: 'Stop 1', says: '5 servers are left, 72% busy at peak. Nobody notices.', page: fine },
  s2: { label: 'Stop 2', says: '4 servers are left, 90% busy at peak. There is no room for another loss.', page: fine },
  s3: { label: 'Stop 3', says: '48 cores are left for 58 cores of work. The queue grows for as long as the peak lasts.', states: { servers: { state: 'slow', tag: 'overfull' } }, page: { buy: 'slow', message: 'This is taking longer than usual.', actions: act('works', 'slow', 'slow') } },
  balancer: { label: 'Break this', says: 'Six healthy servers, and no request reaches them.', states: { balancer: 'broken', servers: 'unreachable' }, flows: { 'browsers>balancer': { state: 'cut' }, ...IDLE }, page: { seats: 'none', buy: 'stops', message: 'Only stored parts can be shown.', actions: act('works', 'old', 'stops') } },
  cache: { label: 'Break this', says: 'Event lookups at the database go from 12 to 1,150 a second. It has room for about 300.', states: { cache: 'broken', db: { state: 'slow', tag: 'overfull' } }, flows: { 'servers>cache': { state: 'cut' }, 'cache>db': { state: 'off' }, 'servers>db': { label: '1,150/s', amount: .5, state: 'slow' } }, page: { buy: 'slow', message: 'This is taking longer than usual.', actions: act('works', 'slow', 'slow') } },
  files: { label: 'Break this', says: 'Posters already at the edge still appear. New ones are missing. Sales go on.', states: { files: 'broken' }, flows: { 'files>cdn': { state: 'cut' } }, page: { actions: act('works', 'works', 'works', ['stored ones only']) } },
  cdn: { label: 'Break this', says: 'Visitors are sent to the edge first, so the healthy site behind it cannot be reached.', states: { cdn: 'broken' }, flows: { 'cdn>browsers': { state: 'cut' }, 'files>cdn': { state: 'off' }, 'browsers>balancer': { state: 'cut' }, ...IDLE }, page: { view: 'nothing', message: 'The edge does not respond.', actions: act('stops', 'stops', 'stops') } },
  direct: { label: 'Break it, send visitors direct', says: 'The site is back, without copies nearby. The 930 Mbit/s of images now go straight from object storage to visitors, a path the map does not draw.', states: { cdn: 'broken', files: { state: 'slow', tag: '930 Mbit/s' } }, flows: { 'cdn>browsers': { state: 'cut' }, 'files>cdn': { state: 'off' }, 'balancer>cdn': { state: 'off' } }, page: { posters: false, message: 'Pictures are still loading.', actions: act('slow', 'slow', 'works', [undefined as never, 'slow if far away']) } },
  db: { label: 'Break this', says: 'Whatever is stored can still be read. Nothing can be sold.', states: { db: 'broken' }, flows: { 'servers>db': { state: 'cut' }, 'cache>db': { state: 'cut' } }, page: { seats: 'none', buy: 'stops', message: 'Tickets cannot be sold right now.', actions: act('works', 'old', 'stops') } },
}
const BEFORE: BuyersPageProps = { buy: 'slow', message: 'This is taking longer than usual.', actions: act('slow', 'slow', 'slow') }
const OPTIONS: Record<string, Fault[]> = { servers: ['s1', 's2', 's3'], balancer: ['balancer'], cache: ['cache'], files: ['files'], cdn: ['cdn', 'direct'], db: ['db'] }
const TRAFFIC: NonNullable<MapProps['flows']> = {
  'cdn>browsers': { label: '930 Mbit/s', amount: 1 }, 'files>cdn': { label: '46 Mbit/s', amount: .05 }, 'browsers>balancer': { label: '1,150/s', amount: .5 }, 'balancer>servers': { amount: .5 },
  'servers>cache': { label: '1,150/s', amount: .5 }, 'cache>db': { label: '12/s', amount: .005 }, 'servers>db': { label: '1.2 orders/s', amount: .001 },
}
const merge = (f?: MapProps['flows']) => { const out = { ...TRAFFIC }; for (const [k, v] of Object.entries(f ?? {})) out[k] = v.state === 'cut' || v.state === 'off' ? { ...v } : { ...out[k], ...v }; return out }

export function EndOfSectionThree() {
  const [when, setWhen] = useState<'before' | 'after'>('after'), [id, setId] = useState<string | null>('servers'), [fault, setFault] = useState<Fault | null>(null)
  const after = when === 'after', f = after && fault ? FAULTS[fault] : null, options = after ? OPTIONS[id ?? ''] ?? [] : []
  return <Figure title="What Section 3 added, and where the traffic goes at peak" illustrative
    controls={<Segmented label="Show" value={when} onChange={w => { setWhen(w); setFault(null); setId('servers') }} options={[{ value: 'before', label: 'Before Section 3' }, { value: 'after', label: 'After Section 3' }]} />}
    caption="Compare the same peak before and after, then select a part and break it. Line widths compare requests with requests and megabits with megabits. Request counts are upper figures: they ignore the pages that the edge answers.">
    {after ? <BalconyMap stage={3} label="Balcony after Section 3: a CDN, a balancer, six servers, a cache, object storage and one database" selected={id} onSelect={k => { setId(k); setFault(null) }} states={f?.states ?? {}} flows={merge(f?.flows)} lost={fault === 's1' ? 1 : fault === 's2' ? 2 : fault === 's3' ? 3 : 0} />
      : <BalconyMap stage={2} label="Balcony before Section 3: one server and one database" selected={id} onSelect={setId} added={[]} states={{ servers: { state: 'slow', tag: 'overfull' } }} flows={{ 'browsers>servers': { label: '1,150/s', amount: .5 }, 'servers>db': { label: '1,150/s', amount: .5 } }} />}
    <MapReadout>
      <BuyersPage {...(after ? f?.page ?? fine : BEFORE)} title="What a visitor can do" />
      <RecapPanel stage={after ? 3 : 2} recaps={after ? recaps : early} selected={id} empty={outside[id ?? ''] ?? 'Select a part of the map.'} labels={after ? id === 'db' ? LABELS.db : LABELS.after : LABELS.before} order={after ? undefined : ['added', 'broke', 'problem']}>
        {options.map(k => <Button key={k} aria-pressed={fault === k} onClick={() => setFault(fault === k ? null : k)}>{fault === k ? 'Restore' : FAULTS[k].label}</Button>)}
        {after && <p className="es-says" aria-live="polite">{f?.says ?? ' '}</p>}
      </RecapPanel>
    </MapReadout>
  </Figure>
}
