import { Figure } from '@/ui'
import './cot.css'

const ROWS = [
  { gain: 14.2, name: 'Symbolic', q: 'Join the last letters of “Ada Lovelace”.' }, { gain: 12.3, name: 'Mathematical', q: 'A shirt costs $24 after 20% off. What was it before?' },
  { gain: 6.9, name: 'Logical', q: 'All A are B. No B is C. Can an A be C?' }, { gain: .7, name: 'Everything else', q: 'What is the capital of Australia?', rest: true },
]
export function WhereItHelps() {
  return <Figure title="Written steps lift three kinds of task and barely move the rest" source={{ label: 'Sprague et al., 2024, section 3', url: 'https://arxiv.org/abs/2409.12183' }}
    caption="Averages over results reported in more than 100 papers. The first three kinds together went from 45.5 to 56.9, everything else from 56.1 to 56.8. The groups contain different benchmarks, so compare gains, not levels. Example questions are illustrative.">
    <p className="cot-unit">Average gain from written steps, in points out of 100</p>
    <div className="cot-gains" role="list">{ROWS.map(r => <div role="listitem" key={r.name} className={r.rest ? 'rest' : ''}>
      <span><b>{r.name}</b><q>{r.q}</q></span><span className="cot-bar"><i style={{ width: `${r.gain / 14.2 * 100}%` }} /><strong>+{r.gain}</strong></span></div>)}</div>
  </Figure>
}
