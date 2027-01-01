import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { Figure, Toggle } from '@/ui'
import './comparing.css'

const QUALITIES = ['Search quality', 'Little running effort', 'Low monthly cost', 'Easy to leave']
const OPTIONS = [
  { name: 'Database query', color: 'var(--co-query)', points: [2, 4, 5, 5] },
  { name: 'Own search engine', color: 'var(--co-engine)', points: [5, 2, 4, 4] },
  { name: 'Hosted service', color: 'var(--co-hosted)', points: [5, 4, 1, 4] },
]
/** qualities on which the two survivors are equal */
const EQUAL = [0, 3]
export function PointsTable() {
  const [weights, setWeights] = useState([1, 1, 1, 1]), [strict, setStrict] = useState(false)
  const set = (i: number, d: number) => setWeights(w => w.map((v, j) => j === i ? Math.max(0, Math.min(3, v + d)) : v))
  const totals = OPTIONS.map((o, r) => strict && r === 0 ? -1 : o.points.reduce((a, p, q) => a + (strict && EQUAL.includes(q) ? 0 : p * weights[q]), 0)), top = Math.max(...totals), leaders = OPTIONS.filter((_, i) => totals[i] === top)
  return <Figure title="A total that puts the wrong option first" illustrative="Points are illustrative"
    controls={<><Toggle label="Remove options that fail a requirement" checked={strict} onChange={setStrict} /></>}
    caption="Turn on the switch. Then raise the weight of running effort from 1 to 2 and watch the two survivors change places.">
    <div className="co-points" role="table" aria-label="Points for three search options">
      <div className="line head" role="row"><span role="columnheader" className="opt">Weight of each quality</span>
        {QUALITIES.map((q, i) => { const gone = strict && EQUAL.includes(i)
          return <span role="columnheader" key={q} className={`q ${gone ? 'gone' : ''}`}><em>{q}</em>{gone ? <small>equal for both</small> : <span className="step"><button type="button" aria-label={`Less weight on ${q.toLowerCase()}`} disabled={weights[i] === 0} onClick={() => set(i, -1)}><Minus size={14} /></button><b>×{weights[i]}</b><button type="button" aria-label={`More weight on ${q.toLowerCase()}`} disabled={weights[i] === 3} onClick={() => set(i, 1)}><Plus size={14} /></button></span>}</span> })}
        <span role="columnheader" className="tot">Total</span></div>
      {OPTIONS.map((o, r) => { const out = strict && r === 0, lead = totals[r] === top
        return <div key={o.name} role="row" className={`line ${out ? 'out' : ''} ${lead ? 'lead' : ''}`} style={{ ['--c' as string]: o.color }}>
          <span role="rowheader" className="opt"><b>{o.name}</b></span>
          {o.points.map((p, q) => <span role="cell" key={q} className={`cell ${strict && EQUAL.includes(q) ? 'gone' : ''} ${r === 0 && q === 0 ? 'fail' : ''}`}><em>{QUALITIES[q]}</em><span className="dots" aria-hidden>{[1, 2, 3, 4, 5].map(k => <i key={k} className={k <= p ? 'on' : ''} />)}</span><b>{p}</b></span>)}
          {out && <span role="cell" className="why">Removed: does not find misspelled names</span>}
          <span role="cell" className="tot">{out ? '–' : totals[r]}</span>
        </div> })}
    </div>
    <p className="co-verdict" aria-live="polite">{leaders.length > 1 ? <><b>A tie at {top} points:</b> {leaders.map(l => l.name.toLowerCase()).join(' and ')}.</> : <><b>{leaders[0].name} leads with {top} points.</b>{leaders[0] === OPTIONS[0] && ' It scores 2 out of 5 on search quality, the one thing people complained about.'}</>}</p>
  </Figure>
}
