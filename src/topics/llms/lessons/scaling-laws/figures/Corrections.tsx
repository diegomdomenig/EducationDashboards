import { Figure, Legend } from '@/ui'
import './scaling.css'

const ROWS = [
  { name: 'Kaplan’s setup, reproduced', note: 'Before the batch-size correction', a: .835 },
  { step: true, name: '+ Count the output layer’s compute', note: 'A large share in tiny models', a: .706 },
  { step: true, name: '+ Shorten the warmup of short runs', note: 'It used up much of their training', a: .602 },
  { step: true, name: '+ Tune the optimizer for each size', note: 'One setting does not suit all', a: .497 },
  { name: 'Chinchilla, for comparison', note: 'Hoffmann et al.', a: .5, ref: true },
]
export function Corrections() {
  return <Figure title="What to do with ten times the compute" source={{ label: 'Porian et al., Table 1', url: 'https://arxiv.org/abs/2406.19146' }}
    caption="Read down the rows: the advice moves from a much larger model to an even split, and no repair involves anything about language. Values are for the RefinedWeb data.">
    <Legend items={[{ label: 'Growth in parameters', color: 'var(--s2)' }, { label: 'Growth in training tokens', color: 'var(--s1)' }]} />
    <div className="sl-split"><div className="axis"><span /><span>Bar: exponents of the fit, which add up to 1</span></div>{ROWS.map(r => <div key={r.name} className={r.ref ? 'ref' : r.step ? 'step' : ''}>
      <div className="who">{r.name}<small>{r.note}</small></div>
      <div className="sl-bar"><span><i style={{ width: `${100 * r.a}%`, background: 'var(--s2)' }} /><i style={{ width: `${100 * (1 - r.a)}%`, background: 'var(--s1)' }} /></span>
        <div className="nums"><span><b>{(10 ** r.a).toFixed(1)}×</b> the parameters</span><span><b>{(10 ** (1 - r.a)).toFixed(1)}×</b> the tokens</span></div></div>
    </div>)}</div>
  </Figure>
}
