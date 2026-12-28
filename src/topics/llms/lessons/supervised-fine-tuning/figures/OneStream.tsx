import { useState } from 'react'
import { Figure, Segmented } from '@/ui'
import './sft.css'

type Mode = 'all' | 'assistant' | 'final'
/** One line per turn: role, then its tokens as a chat tokenizer might split them. */
const TURNS: { role: string; tokens: string[] }[] = [
  { role: 'user', tokens: ['How', ' many', ' positive', ' divisors', ' does', ' 360', ' have', '?'] },
  { role: 'assistant', tokens: ['360', ' =', ' 2', '³', ' ·', ' 3', '²', ' ·', ' 5', ',', ' so', ' 4', ' ·', ' 3', ' ·', ' 2', ' =', ' 24', '.'] },
  { role: 'user', tokens: ['And', ' 100', '?'] },
  { role: 'assistant', tokens: ['100', ' =', ' 2', '²', ' ·', ' 5', '²', ',', ' so', ' 3', ' ·', ' 3', ' =', ' 9', '.'] },
]
// Each turn is <|im_start|> role newline … <|im_end|>. The header is written by the template, never by the model, so it is trained only when nothing is masked.
const inLoss = (mode: Mode, turn: number) => mode === 'all' || (TURNS[turn].role === 'assistant' && (mode === 'assistant' || turn === TURNS.length - 1))
const TOTAL = TURNS.reduce((a, t) => a + t.tokens.length + 4, 0)

export function OneStream() {
  const [mode, setMode] = useState<Mode>('assistant')
  const trained = TURNS.reduce((a, t, i) => a + (inLoss(mode, i) ? t.tokens.length + 1 + (mode === 'all' ? 3 : 0) : 0), 0)
  return <Figure title="One conversation, as the model sees it" illustrative="Constructed conversation"
    controls={<Segmented label="Tokens in the loss" value={mode} onChange={setMode} options={[{ value: 'all', label: 'All' }, { value: 'assistant', label: 'Assistant turns' }, { value: 'final', label: 'Final reply only' }]} />}
    caption="Switch the mask and watch which tokens turn blue. The end marker is trained along with the reply before it.">
    <div className="sf-masks"><span><i className="on" />Trained on</span><span><i />Read only</span></div>
    <div className="sf-stream">
      {TURNS.map((t, i) => { const on = inLoss(mode, i), head = mode === 'all'; return <div key={i} className="sf-turn">
        <span className={`sf-sp ${head ? 'on' : ''}`}>&lt;|im_start|&gt;</span><span className={`sf-tk ${head ? 'on' : ''}`}>{t.role}</span><span className={`sf-tk nl ${head ? 'on' : ''}`} aria-label="line break">↵</span>
        {t.tokens.map((s, k) => <span key={k} className={`sf-tk ${on ? 'on' : ''}`}>{s.trim()}</span>)}
        <span className={`sf-sp ${on ? 'on' : ''}`}>&lt;|im_end|&gt;</span></div> })}
    </div>
    <p className="sf-count"><b>{trained}</b> of {TOTAL} tokens count in the loss. All {TOTAL} are read.</p>
  </Figure>
}
