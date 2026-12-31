import { useState } from 'react'
import { Button, Figure } from '@/ui'
import { BalconyMap, BuyersPage, MapReadout, type BalconyMapProps, type BuyersPageProps } from '../../../shared/map/map'
import './request-path.css'

type Fault = Pick<BalconyMapProps, 'states' | 'flows'> & { on: string; button: string; page: BuyersPageProps; gone: string[]; kept: string[] }
const LOGINS = 'Logged-in sessions', NOW = 'Requests in progress', POSTERS = 'Uploaded posters', DATA = 'Events, seats, orders, accounts'
const WAITING = 'Answers to requests in progress (outcome unknown)'
const noData = 'No page that needs data can be shown.'
const FAULTS: Record<string, Fault> = {
  restart: { on: 'servers', button: 'Restart it', states: { servers: { state: 'affected', tag: 'restarted' }, 'servers.sessions': 'gone', 'servers.requests': 'gone' }, page: { signedIn: false, message: 'Please sign in again.' }, gone: [LOGINS, NOW], kept: [POSTERS, DATA] },
  lost: { on: 'servers', button: 'Lose the machine and its disk', states: { servers: { state: 'broken', tag: 'replaced' }, 'servers.sessions': 'gone', 'servers.requests': 'gone', 'servers.posters': 'gone' }, page: { signedIn: false, posters: false, message: 'On a new machine: please sign in again.' }, gone: [LOGINS, NOW, POSTERS], kept: [DATA] },
  dbRestart: { on: 'db', button: 'Restart it', states: { db: { state: 'affected', tag: 'restarting' } }, page: { view: 'error', message: `${noData} They return with the database.` }, gone: [WAITING, 'Anything the database had not yet saved'], kept: [LOGINS, POSTERS, DATA] },
  dbLost: { on: 'db', button: 'Lose the machine and its disk', states: { db: { state: 'broken', tag: 'machine lost' }, 'db.events': 'gone', 'db.seats': 'gone', 'db.orders': 'gone', 'db.accounts': 'gone' }, page: { view: 'error', message: `${noData} There is no other copy.` }, gone: [DATA, WAITING], kept: [LOGINS, POSTERS] },
  cut: { on: 'servers>db', button: 'Cut it', states: { db: 'unreachable' }, flows: { 'servers>db': { state: 'cut' } }, page: { view: 'error', message: `${noData} They return with the link.` }, gone: [WAITING], kept: [LOGINS, POSTERS, DATA] },
}
const PART: Record<string, [string, string]> = {
  browsers: ['Browsers', 'These belong to the buyers. Balcony cannot restart them, and cannot see into them.'],
  servers: ['Balcony server', 'Runs Balcony’s program. It keeps logins in its memory and posters on its own disk.'],
  db: ['Database', 'Keeps on its disk every fact that Balcony must not lose.'],
  'servers>db': ['The link between them', 'Carries every question the server asks the database.'],
}

export function WhatSurvives() {
  const [id, setId] = useState('servers'), [key, setKey] = useState<string | null>(null), f = key ? FAULTS[key] : null
  const list = (title: string, items: string[], c: string) => <div className={c}><dt>{title}</dt>{items.map(t => <dd key={t}>{t}</dd>)}</div>
  return <Figure title="Balcony’s first map: what a restart erases and what it leaves" illustrative="Illustrative"
    caption="Restart the server, then lose its machine. The posters survive the first and not the second. Then select the database, or the line between the two, and break those."
    controls={<div className="rp-pick"><span className="seg-label">Part</span><div className="seg" role="group" aria-label="Part">{['servers', 'db', 'servers>db'].map(k => <button type="button" key={k} aria-pressed={id === k} onClick={() => { setId(k); setKey(null) }}>{{ servers: 'Server', db: 'Database', 'servers>db': 'Link' }[k]}</button>)}</div></div>}>
    <BalconyMap stage={1} label="Browsers outside Balcony, and inside it one server connected to one database" added={[]} selected={id} onSelect={k => { setId(k); setKey(null) }} alsoSelectable={['servers>db']} states={f?.states ?? {}} flows={f?.flows} />
    <MapReadout>
      <BuyersPage {...(f?.page ?? {})} />
      <section className="rc rp-left"><h5>{PART[id][0]}</h5><p>{PART[id][1]}</p>
        <div className="rp-break">{Object.entries(FAULTS).filter(([, v]) => v.on === id).map(([k, v]) => <Button key={k} aria-pressed={key === k} onClick={() => setKey(key === k ? null : k)}>{key === k ? 'Undo' : v.button}</Button>)}</div>
        <dl>{list('Gone', f?.gone ?? ['Nothing'], 'gone')}{list('Still there', f?.kept ?? [LOGINS, NOW, POSTERS, DATA], 'kept')}</dl></section>
    </MapReadout>
  </Figure>
}
