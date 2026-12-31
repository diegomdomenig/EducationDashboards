import { useState, type CSSProperties } from 'react'
import { Figure } from '@/ui'
import './replication.css'

const FIRST = 505, LAST = 514, ANA = 512
const SEATS = ['3A', '9F', '22D', '7B', '16E', '11A', '5C', '14C', '8D', '21B'], N = SEATS.length

export function OneLog() {
  const [n2, set2] = useState(513), [n3, set3] = useState(508)
  const rows = [{ name: 'N1', role: 'leader', at: LAST }, { name: 'N2', role: 'follower', at: n2, set: set2 }, { name: 'N3', role: 'follower', at: n3, set: set3 }]
  return <Figure title="Three machines, three positions in one log" illustrative="Illustrative; one entry per order"
    caption="Drag the end of a follower’s bar past entry 512. Its answer about 14C changes at that entry and nowhere else. Everything to the left of its position it knows exactly as N1 does.">
    <div className="ol" style={{ '--n': N } as CSSProperties}>
      <div className="ol-name top">Log<span>seat sold</span></div>
      <div className="ol-cells">{SEATS.map((s, i) => <div key={s} className={FIRST + i === ANA ? 'ana' : ''}><span>{FIRST + i}</span><b>{s}</b></div>)}</div>
      <div className="ol-says top">Is 14C free?</div>
      {rows.map(r => { const k = r.at - FIRST + 1, sold = r.at >= ANA, behind = LAST - r.at
        return <div className="ol-row" key={r.name}>
          <div className="ol-name">{r.name}<span>{r.role}</span></div>
          <div className="ol-track" style={{ '--k': k } as CSSProperties}>
            <i className="line" /><i className="known" />{sold && <i className="sold" style={{ '--from': ANA - FIRST } as CSSProperties} />}
            <i className={`grip ${r.set ? '' : 'fixed'}`} />
            {r.set && <input type="range" min={FIRST} max={LAST} step={1} value={r.at} onChange={e => r.set(+e.target.value)} aria-label={`Position of ${r.name}`} aria-valuetext={`entry ${r.at}, says 14C is ${sold ? 'sold' : 'free'}`} />}
          </div>
          <div className={`ol-says ${sold ? 'sold' : ''}`}><b>{sold ? 'Sold to Ana' : 'Free'}</b><span>{r.set ? behind ? `at ${r.at}, ${behind} behind` : `at ${r.at}, up to date` : `at ${r.at}`}</span></div>
        </div> })}
    </div>
  </Figure>
}
