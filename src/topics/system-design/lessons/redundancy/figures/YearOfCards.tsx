import { useState } from 'react'
import { Figure, Segmented, Toggle, useWidth } from '@/ui'
import { BalconyMap, type StateValue } from '../../../shared/map/map'
import { CARDS, PROMISED, minutes, stops, struck, total, valueOf, type Card, type Setup, type Share } from './year'
import './redundancy.css'

const HIDE = ['email', 'files', 'cdn', 'collector', 'activity', 'coordinator', 'workers', 'relay', 'log', 'search', 'reports', 'waiting-room', 'target', 'time-limits', 'backups', 'release']
const B = ['A', 'B', 'C']
const SHARES: { id: Share; label: string; chips: string }[] = [
  { id: 'release', label: 'New versions', chips: 'New version arrives' }, { id: 'settings', label: 'Settings', chips: 'New settings arrive' },
  { id: 'date', label: 'Certificate dates', chips: 'Certificate ends' }, { id: 'provider', label: 'Payment providers', chips: 'Account at provider' }]
const fmt = (m: number) => `${+m.toFixed(1)}`
const why = (c: Card, s: Setup): string => {
  const all = stops(c, s), both = s.copies === 3 ? 'all three' : 'both', Both = s.copies === 3 ? 'All three' : 'Both'
  switch (c.id) {
    case 'disk': return 'The database machine in building B is lost. The leader in A carries on with the one in C, and the copy in B is built again.'
    case 'server': return 'The balancers stop sending it requests. The others take its share.'
    case 'building': return 'Everything in A stops. The other buildings have a copy of each part, and sales pause for a minute until N2 or N3 leads the database.'
    case 'release': return all ? `${Both} groups of servers received the new version on the same day, and it cannot sell tickets.` : 'The group in A received it first. The purchases that reach this group fail for five minutes, then it is taken out of service.'
    case 'settings': return all ? `One change of settings reached ${both} groups within seconds.` : 'The setting reached the group in A first. Purchases there fail for five minutes, then the group is taken out of service.'
    case 'date': return all ? `Browsers refuse ${both} balancers on the same day. The machines are in perfect order.` : 'Browsers refuse one balancer. It looks healthy to its partner, so it stays in use for five minutes, until a check that tests the certificate removes it.'
    case 'provider': return all ? `${Both} accounts are at provider P.` : 'Calls to P run into their time limit. After two minutes new payments go to another provider.'
    default: return 'No server can be started or moved. Those that are running go on selling tickets.'
  }
}

export function YearOfCards() {
  const [id, setId] = useState('date'), [copies, setCopies] = useState(2), [differ, setDiffer] = useState<Record<Share, boolean>>({ release: false, settings: false, date: false, provider: false }), [ref, w] = useWidth(790), wide = w >= 600
  const s: Setup = { copies, differ }, card = CARDS.find(c => c.id === id)!, hit = struck(card, s), all = total(s), lost = minutes(card, s), stop = stops(card, s), { share, part } = card
  const three = Array.from({ length: copies }, (_, i) => i), isHit = (i: number) => !!part && !!hit[part]?.includes(i)
  const states: Record<string, StateValue> = {}
  // The shared property is written on each copy. 'gone' leaves the shape of a copy as it is, so it can carry a plain label (restyled in the CSS).
  if (share && part) for (const i of three) states[`${part}/${i + 1}`] = { state: isHit(i) ? 'broken' : 'gone', tag: valueOf(s, share, i) }
  else if (id === 'building') { states['building/A'] = { state: 'broken', tag: '' }; states['servers/1'] = { state: 'broken', tag: 'no power' } }
  else if (id === 'disk') states['db/2'] = { state: 'broken', tag: card.tag }
  else if (id === 'server') states['servers/1'] = { state: 'slow', tag: 'one lost' }
  else if (id === 'control') states.control = 'broken'
  const count = copies === 2 ? 56 : 28, cp = (extra: object = {}) => three.map(i => ({ id: `${i + 1}`, building: B[i], ...extra }))
  return <Figure title="One year of failures at Balcony" illustrative
    caption="Choose an event to see what it strikes. Add a third copy and watch the year. Then go back to two, and make the copies differ.">
    <div ref={ref}><div className={wide ? 'rd-map wide' : 'rd-map'}>
      <BalconyMap stage={6} size={wide ? 'wide' : 'compact'} label={`Balcony with ${copies} copies of each part and three database machines. ${card.name}.`} added={[]} hide={wide ? HIDE : [...HIDE, 'browsers']} extras={['control']} counts={{ servers: count }}
        names={{ servers: 'Servers', control: 'Control\u00a0system', db: 'Orders database', payment: 'Payment\u00a0accounts' }}
        copies={{ balancer: cp(), servers: cp({ count }), cache: cp(), db: B.map((b, i) => ({ id: `${i + 1}`, building: b, name: `N${i + 1}`, role: i ? 'follower' : 'leader' })), payment: three.map(i => ({ id: `${i + 1}` })) }} contents={{ db: [] }} states={states} legend={false} flows={copies === 2 ? { 'servers>db:reads': { state: 'off' } } : {}} />
    </div></div>
    <div className={`rd-event ${stop ? 'stop' : ''}`} aria-live="polite"><div><b>{stop ? `Sales stop for ${fmt(lost)} minutes` : lost ? lost === 1 ? 'One minute of sales lost' : `${fmt(lost)} minutes of sales lost` : 'No sales lost'}</b><p>{why(card, s)}</p></div>
      {share && <div className="chips"><span>{SHARES.find(q => q.id === share)!.chips}</span><div>{three.map(i => <i key={i} className={isHit(i) ? 'hit' : ''}><small>{share === 'provider' ? i + 1 : B[i]}</small>{valueOf(s, share, i)}</i>)}</div></div>}</div>
    <div className="rd-setup">
      <Segmented label="Copies of each part" value={copies} onChange={setCopies} options={[{ value: 2, label: 'Two' }, { value: 3, label: 'Three' }]} />
      <div className="differ" role="group" aria-label="Make the copies differ in"><span>Make the copies differ in</span>{SHARES.map(q => <Toggle key={q.id} label={q.label} checked={differ[q.id]} onChange={v => { setDiffer({ ...differ, [q.id]: v }); setId(q.id) }} />)}</div>
      <div className="totals"><div><b>{fmt(all)} min</b><span>of lost sales in the year, {(100 * (1 - all / 525600)).toFixed(all > 60 ? 2 : 3)}% available</span></div><div className="promised"><b>{PROMISED.toFixed(1)} min</b><span>promised for independent pairs</span></div></div>
    </div>
    <div className="rd-year" role="group" aria-label="Events of the year, with minutes of lost sales">{CARDS.map(c => { const m = minutes(c, s); return <button type="button" key={c.id} aria-pressed={c.id === id} onClick={() => setId(c.id)}>
      <span className="col"><em>{fmt(m)}</em><i className={stops(c, s) ? 'stop' : ''} style={{ ['--v' as string]: m / 90 }} /></span><small>{c.month}</small><b>{c.name}</b></button> })}</div>
  </Figure>
}
