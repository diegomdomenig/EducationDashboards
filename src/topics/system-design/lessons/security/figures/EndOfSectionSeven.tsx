import { useState } from 'react'
import { Figure, LessonLink, Segmented } from '@/ui'
import { BalconyMap, RecapPanel, type Recap } from '../../../shared/map/map'
import './security.css'

const more = (id: string) => <>More in <LessonLink id={id} />.</>
const modules: Recap = { title: 'Five modules and two services', broke: 'One rule about fees lived in three places, and a change missed one of them.', added: 'Lines around decisions, inside one program. Search and activity stay separate services.', problem: 'Lines wear away unless something checks them, and calls to a service can fail.', more: more('boundaries-services') }
const api: Recap = { title: 'A public API', broke: 'Outside venues wanted to connect programs that Balcony cannot change.', added: 'A contract: what may be asked, and what can be relied on in the answer.', problem: 'Whatever has been promised is hard to take back.', more: more('api-design') }
const LINES = [
  { value: 'servers', label: 'Modules', parts: ['servers', 'servers.modules', 'search-service'] }, { value: 'public-api', label: 'Public API', parts: ['public-api', 'partners'] },
  { value: 'orders-db', label: 'Own database', parts: ['orders-db'] }, { value: 'rights', label: 'Narrow rights', parts: ['rights'] },
]
const recaps: Record<string, Recap> = {
  servers: modules, 'public-api': api,
  'orders-db': { title: 'A database for the purchase', broke: 'Another team’s restore, heavy query or upgrade could reach ticket sales.', added: 'A database of its own for everything inside the purchase.', problem: 'Orders and events can no longer be looked up in one query.', more: more('live-migration') },
  rights: { title: 'Narrow rights', broke: 'Any login could read any order, and one key could delete everything.', added: 'A check on each object, and few, separate, short-lived rights for each part.', problem: 'More identities to manage, and work that waits for a right.', more: more('login-permissions') },
}

export function EndOfSectionSeven() {
  const [id, setId] = useState('orders-db'), line = LINES.find(l => l.value === id)!
  return <Figure title="Balcony after Section 7: four lines" illustrative="Illustrative"
    caption="Choose a line to color its parts on the map, and read what broke without it and what it costs.">
    <BalconyMap names={{ release: 'Releases' }} stage={7} label="Balcony after Section 7: a main program with five modules, separate search and activity services, a public API, a database for the purchase, and narrow rights" added={line.parts} selected={id} onlySelectable={LINES.flatMap(l => l.parts.filter(p => !p.includes('.')))} onSelect={k => setId(LINES.find(l => l.parts.includes(k))!.value)} />
    <div className="se-recap"><Segmented label="The four lines" value={id} onChange={setId} options={LINES} /><RecapPanel stage={7} recaps={recaps} selected={id} /></div>
  </Figure>
}
