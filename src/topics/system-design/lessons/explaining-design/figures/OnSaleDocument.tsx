import { useState } from 'react'
import { Figure, Toggle } from '@/ui'
import { BLOCKS, claim, unchecked } from './document'
import { Key, Reason, tone, useSteadyPick } from './parts'
import './explaining.css'

export function OnSaleDocument() {
  const [pick, choose] = useSteadyPick('p1'), [only, setOnly] = useState(false)
  // a claim that is about to fade cannot stay the chosen one
  const turn = (on: boolean) => { if (on && !unchecked(claim(pick).kind)) choose('half'); setOnly(on) }
  const sheet = (from: number, to: number) => BLOCKS.slice(from, to).map(b => <section key={b.title}><h5>{b.title}</h5>{b.parts.map((p, i) => <div key={i}>{p.lead && <h6>{p.lead}</h6>}<ul>{p.claims.map(c => <li key={c.id}>
    <button type="button" data-claim={c.id} data-dim={only && !unchecked(c.kind) && pick !== c.id} aria-pressed={pick === c.id} style={tone(c.kind)} onClick={e => choose(c.id, e.currentTarget)}>{c.tag !== undefined && <i>{c.tag}</i>}<span>{c.text}</span></button>
    {pick === c.id && <Reason id={c.id} />}</li>)}</ul></div>)}</section>)
  return <Figure title="The on-sale, written as a document" illustrative="Illustrative design, computed numbers"
    caption="Choose a claim to see its reason. Then show only what nobody has checked: these lines hold up the rest, and a reviewer’s time is best spent on them."
    controls={<Toggle label="Show only what nobody has checked" checked={only} onChange={turn} />}>
    <Key only={only ? ['assumed', 'open'] : []} />
    <div className="ed-spread"><div className="ed-page"><header><b>20,000 seats, 500,000 people</b><span>Design document, for review</span></header>{sheet(0, 3)}</div><div className="ed-page">{sheet(3, 7)}</div></div>
  </Figure>
}
