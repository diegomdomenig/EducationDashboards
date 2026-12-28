import { Figure, Legend } from '@/ui'
import './limits.css'

const MODELS = [
  { name: 'Original answers', note: 'Every unknown fact kept its true answer', right: 38.8, wrong: 61.2, idk: 0 },
  { name: 'Unknown facts relabelled', note: 'Their answer became “I don’t know”', right: 34.4, wrong: 21.2, idk: 44.4 },
]
const fill = { right: 'var(--good)', wrong: 'var(--bad)', idk: 'var(--li-idk)' }
export function Relabelled() {
  return <Figure title="What happens to 100 new questions" source={{ label: 'computed from Gekhman et al. (2024), Table 3', url: 'https://arxiv.org/abs/2405.05904' }}
    caption="Both models were trained on the same questions, half of them unknown, for 50 passes. Squares are rounded to whole questions. Relabelling removes two thirds of the wrong answers and costs about four right ones.">
    <Legend items={[{ label: 'Right', color: fill.right }, { label: 'Wrong', color: fill.wrong }, { label: '“I don’t know”', color: fill.idk }]} />
    <div className="li-two">{MODELS.map(m => { const r = Math.round(m.right), w = Math.round(m.wrong); return <div key={m.name}>
      <h5>{m.name}</h5><p>{m.note}</p>
      <div className="li-cells" role="img" aria-label={`${m.right}% right, ${m.wrong}% wrong, ${m.idk}% abstained`}>{Array.from({ length: 100 }, (_, i) => <i key={i} style={{ background: i < r ? fill.right : i < r + w ? fill.wrong : fill.idk }} />)}</div>
      <div className="li-nums"><span><b>{m.right}</b> right</span><span><b>{m.wrong}</b> wrong</span><span><b>{m.idk}</b> declined</span></div>
    </div> })}</div>
  </Figure>
}
