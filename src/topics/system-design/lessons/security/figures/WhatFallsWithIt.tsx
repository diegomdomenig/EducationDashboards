import { useState } from 'react'
import { Figure, Segmented, Toggle, useWidth } from '@/ui'
import { BalconyMap, nameOf } from '../../../shared/map/map'
import { STORES, chain, harms, reach, type Guards, type Reached } from './reach'
import { DRAWN, markAt, routeOf } from './routes'
import './security.css'

const EXTRAS = ['control', 'laptop', 'support', 'library']
const HIDE = ['reports', 'rights', 'target', 'waiting-room', 'time-limits', 'coordinator', 'workers', 'relay', 'partners', 'public-api', 'cdn'], HIDE_SMALL = [...HIDE, 'browsers', 'balancer']
const STARTS = [{ value: 'laptop', label: 'Engineer’s laptop' }, { value: 'library', label: 'Outside library' }, { value: 'search-service', label: 'Search service' }, { value: 'support', label: 'Support login' }]
const NAMES = { release: 'Releases', control: 'Hosting\u00a0account' }
const name = (id: string) => NAMES[id as 'release'] ?? nameOf(id, 7, EXTRAS)
const CAN = { read: 'can be read', change: 'can be changed, or overwritten', destroy: 'can be destroyed', captured: 'is captured' }
const USE: Record<string, string> = { payment: 'can be used to send refunds', email: 'can be used to write to every customer' }

/** What happens at each step, in the order of the numbers on the map. */
function stepsOf(start: string, g: Guards): string[] {
  if (start === 'laptop') return g.narrow ? [] : ['The saved hosting key opens the hosting account.', g.backups ? 'That account owns the storage and the machines. The backups belong to another account.' : 'That account owns the storage, the backups and the machines.', 'The main program on those machines holds the keys to payments and email.']
  if (start === 'library') return ['It runs inside the main program, and on the machine that builds new versions.', ...g.narrow ? ['The program’s own login and keys still change orders, payouts, refunds and email. Orders can no longer be deleted, but they can be overwritten.'] : ['The program holds the shared password, the keys to payments and email, and a hosting key.', g.backups ? 'The hosting account adds nothing. The backups belong to another account.' : 'The hosting account adds the backups.']]
  if (start === 'support') return [g.narrow ? 'The support pages show buyers and orders, and no longer change them.' : 'The support pages show buyers, and let staff change orders.']
  if (g.narrow && !g.leftover) return ['Its own rights cover the index and the event log, and nothing else.']
  return [g.networks ? `The ${g.narrow ? 'old' : 'shared'} password is there, with nothing to try it on. Only the index and the event log are connected.` : `The ${g.narrow ? 'old' : 'shared'} database password opens both databases.`]
}
const levels = (got: Reached) => Object.keys(got).sort().map(k => k + got[k].level).join()
const IDLE = { networks: 'Separated networks changes nothing here. What this attacker reaches does not depend on the connections it closes.', backups: 'Backups out of reach changes nothing here. This attacker cannot get to them anyway.' }

/** The tags of the upper row stand on the lower edge of their parts, so an arrow that leaves there starts under the tag. */
const belowTag = (p: [number, number][]) => p.map((q, i): [number, number] => !i && q[1] > 185 && q[1] < 195 ? [q[0], 199] : q)
type Hop = { from: string; to: string; step: number }
function Routes({ hops }: { hops: Hop[] }) {
  const marks = new Map(hops.map(h => [h.from, h.step]))
  return <svg className="se-routes" viewBox="-2 0 904 725" aria-hidden>
    {hops.map(({ from, to, step }) => {
      const p = belowTag(routeOf(from, to)), [x, y] = p.at(-1)!, [a, b] = p.at(-2)!, dx = Math.sign(x - a), dy = Math.sign(y - b), line = [...p.slice(0, -1), [x - dx * 6, y - dy * 6]].map((q, i) => `${i ? 'L' : 'M'}${q[0]} ${q[1]}`).join(''), at = `${(step - 1) * .45}s`
      return <g key={from + to}><path d={line} className="under" style={{ animationDelay: at }} /><path d={line} pathLength={1} className="run" style={{ animationDelay: at }} /><path d={`M${x} ${y}l${-dx * 10 - dy * 6} ${-dy * 10 + dx * 6}l${dy * 12} ${-dx * 12}z`} className="tip" style={{ animationDelay: `${(step - 1) * .45 + .4}s` }} /></g>
    })}
    {[...marks].map(([id, step]) => { const [x, at] = markAt(id, hops.filter(h => h.from === id).map(h => h.to)), y = at > 170 && at < 190 ? at - 38 : at /* above a short arrow of the upper row, clear of the tags */; return <g key={id} className="mark"><circle cx={x} cy={y} r={10.5} /><text x={x} y={y + 4.8} textAnchor="middle">{step}</text></g> })}
  </svg>
}

export function WhatFallsWithIt() {
  const [start, setStart] = useState('laptop'), [g, setG] = useState<Guards>({ narrow: false, networks: false, backups: false, leftover: false }), [pick, setPick] = useState<string | null>(null)
  const [box, width] = useWidth(), small = width < 700
  const got = reach(start, g), ids = Object.keys(got), stores = STORES.filter(s => got[s]), list = harms(got), n = list.filter(h => h.on).length, destroyed = stores.filter(s => got[s].level === 'destroy').length
  const shown = pick && got[pick] ? pick : null, path = shown ? chain(got, shown) : [], steps = stepsOf(start, g)
  const idle = (['networks', 'backups'] as const).filter(k => g[k] && levels(reach(start, { ...g, [k]: false })) === levels(got))
  // At rest: the way from one captured part to the next, and to the payment, email and backup parts at the far ends. If only stores are reached, all of them.
  const used = ids.filter(id => got[id].via), far = used.filter(id => DRAWN(id, got[id].level) && !(start === 'laptop' && id === 'release')), rest = far.some(id => got[id].level === 'captured') ? far : used
  const hops: Hop[] = shown ? path.map((r, i) => ({ from: r.from, to: r.to, step: i + 1 })) : rest.map(id => ({ from: got[id].via!.from, to: id, step: chain(got, id).length }))
  const set = (k: keyof Guards) => (v: boolean) => setG(o => ({ ...o, [k]: v, ...(k === 'narrow' && !v ? { leftover: false } : {}) }))
  const trail = shown && <p><b>{name(start)}</b>{path.map(r => <span key={r.to}> <i>{r.by}</i> <b>{name(r.to)}</b></span>)}<em>{USE[shown] ?? CAN[got[shown].level]}</em></p>
  return <Figure title="One part is captured. What falls with it?" illustrative="Illustrative rights"
    caption="Select a colored part to see the chain of rights that leads there. Add narrow rights and compare the laptop with the library. For the search service, add the old password as well, then separate the networks."
    controls={<div className="se-controls"><Segmented label="Captured" value={start} onChange={v => { setStart(v); setPick(null); setG(o => ({ ...o, leftover: false })) }} options={STARTS} />
      <div className="se-guards" role="group" aria-label="Protections"><Toggle label="Narrow rights" checked={g.narrow} onChange={set('narrow')} /><Toggle label="Separated networks" checked={g.networks} onChange={set('networks')} /><Toggle label="Backups out of reach" checked={g.backups} onChange={set('backups')} />
        {start === 'search-service' && <fieldset disabled={!g.narrow}><Toggle label="Old password left in" checked={g.leftover} onChange={set('leftover')} /></fieldset>}</div></div>}>
    <div ref={box}>
      <div className="se-top">
        <div className="se-score"><b>{stores.length}</b><span>of 10 stores and services in reach, {destroyed || 'none'} can be destroyed</span></div>
        <div><ul className="se-harms" aria-label={`${n} of 6 harms possible`}>{list.map(h => <li key={h.name} data-on={h.on || undefined}><i aria-hidden /><span>{h.name}<span className="se-sr">{h.on ? ': possible' : ': not from here'}</span></span></li>)}</ul>
          <p className="se-harmkey" aria-hidden><i data-on />possible<i />not from here</p></div>
      </div>
      <div className="se-chain" aria-live="polite">{trail && !small ? trail : <>
        {steps.length ? <ol>{steps.map(t => <li key={t}>{t}</li>)}</ol> : <p>Nothing stored on it opens anything. It can still be used to propose new code, which a second person has to approve.</p>}
        {idle.map(k => <p key={k} className="se-idle">{IDLE[k]}</p>)}</>}</div>
      <div className="se-map">
        <BalconyMap stage={7} size={small ? 'compact' : 'wide'} label={`Balcony's map. Captured: ${name(start)}. ${stores.length} of 10 stores and services can be reached.`} extras={EXTRAS} hide={small ? HIDE_SMALL : HIDE} names={NAMES} added={[]} hideLinks buildings={false} legend={false}
          selected={shown} onSelect={id => setPick(id === shown || id === start ? null : id)} onlySelectable={ids} focus={shown ? [start, ...path.map(r => r.to)] : ids}
          states={Object.fromEntries(ids.map(id => [id, USE[id] ? { state: got[id].level, tag: 'can use' } : got[id].level]))} />
        {!small && <Routes key={start + levels(got) + shown} hops={hops} />}
      </div>
      {small && ids.length > 1 && <div className="se-bar" aria-live="polite">{trail ?? <p>Select a colored part to see how it was reached.</p>}</div>}
    </div>
  </Figure>
}
