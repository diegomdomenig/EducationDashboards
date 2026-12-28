import { useState } from 'react'
import { Button, Figure } from '@/ui'
import './fr.css'

const KINDS = ['Measured comparison', 'Calculation', 'Evidence elsewhere', 'Claim', 'Admitted gap'] as const
const Q: { q: string; at: string; kind: number; has: string; needs: string }[] = [
  { q: '… DeepSeek-V4-Pro requires only 27% of single-token inference FLOPs and 10% of KV cache compared with DeepSeek-V3.2.', at: 'Abstract', kind: 1, has: 'The numbers follow from the design, and the report calls them estimates.', needs: 'Measured speed and cost on real hardware.' },
  { q: '… architectural improvements, refined data quality, and training optimizations in DeepSeek-V4-Flash-Base yield superior performance even with a more compact parameter budget\u00a0…', at: 'Section 4.3.2', kind: 3, has: 'The better scores are measured. The three causes are named without a test that separates them.', needs: 'Runs that change one of the three at a time.' },
  { q: '… a comprehensive theoretical understanding of their underlying mechanisms remains an open question for now\u00a0…', at: 'Section 4.2.3, on the two fixes for loss spikes', kind: 4, has: 'The team says that its fixes work and that it does not know why. It gains nothing by admitting this, so it is easy to believe.', needs: 'Runs in which only one of the two fixes changes, with the extreme values recorded.' },
  { q: 'To strengthen modeling capability, we incorporate Manifold-Constrained Hyper-Connections (mHC) (Xie et al., 2026) that upgrade conventional residual connections.', at: 'Section 1', kind: 2, has: 'The cited paper compares the new connections with ordinary ones in models of up to 27 billion parameters. This report adds no comparison of its own.', needs: 'V4’s recipe with and without the new connections, at more than one size.' },
  { q: 'On most reasoning and code benchmarks, DeepSeek-V4-Pro-Base also exceeds both previous models.', at: 'Section 4.3.2', kind: 0, has: 'Table 1 gives scores for three models under the same settings. They support the sentence, and also show what “most” leaves out.', needs: 'Nothing for this sentence. It names no cause.' },
]
export function FiveSentences() {
  const [on, setOn] = useState(0), [said, setSaid] = useState<Record<number, number>>({}), cur = Q[on], mine = said[on]
  return <Figure title="What stands behind the sentence?" source={{ label: 'DeepSeek-V4 report, 2026', url: 'https://arxiv.org/abs/2606.19348' }}
    caption="Choose the kind of evidence behind each sentence. All five are quoted from the report, three of them cut from longer sentences. The labels are our judgement.">
    <div className="fr-steps">{Q.map((s, i) => <button type="button" key={i} aria-pressed={on === i} aria-label={`Sentence ${i + 1}`} className={said[i] !== undefined ? 'done' : ''} onClick={() => setOn(i)}><i>{i + 1}</i><span>{said[i] !== undefined ? KINDS[s.kind] : ''}</span></button>)}</div>
    <div className="fr-paper"><blockquote key={on}><mark>{cur.q}</mark></blockquote><small>{cur.at}</small></div>
    <div className="fr-labels" role="group" aria-label="Kind of evidence for this sentence">{KINDS.map((k, i) => <Button key={k} primary={mine !== undefined && i === cur.kind} onClick={() => setSaid({ ...said, [on]: i })}>{k}</Button>)}</div>
    <div className="fr-reveal" aria-live="polite">{mine === undefined ? <p>What would let an outsider believe it?</p> : <>
      <div><p>{mine === cur.kind ? 'Agreed: ' : `You said ${KINDS[mine].toLowerCase()}. We would say `}<b>{KINDS[cur.kind].toLowerCase()}</b>. {cur.has}</p><p><b>What would still help:</b> {cur.needs}</p></div>
      {on < 4 && <Button onClick={() => setOn(on + 1)}>Next sentence</Button>}</>}</div>
  </Figure>
}
