import { useState, type ReactNode } from 'react'
import { Figure, Segmented, Tex } from '@/ui'
import { byId, MEAN_RATING, type ExplanationId } from './explanations'
import { signed } from './shared'
import './policy.css'

type Mode = 'raw' | 'adv' | 'one'
const tint = (w: number) => Math.abs(w) < 1e-9 ? 'transparent' : `color-mix(in oklab, var(${w > 0 ? '--s1' : '--s8'}) ${Math.round(10 + 48 * Math.min(1, Math.abs(w) / 9))}%, var(--surface))`
const CHOICES: ExplanationId[] = ['F', 'B', 'C']
/** The two parts of the flattery answer that the text discusses, by index of their last word. */
const NOTES: Record<number, string> = { 12: 'praise', 59: 'argument' }

function Words({ id, w, shown }: { id: ExplanationId; w: number; shown: string }) {
  return <>{byId[id].text.split(' ').map((t, i) => <span key={i} style={{ background: tint(w) }}>{t}{' '}{id === 'F' && NOTES[i + 1] && <em>{NOTES[i + 1]}: {shown}</em>}</span>)}</>
}

function Side({ title, facts, weight, shown, text, says }: { title: string; facts: [string, string][]; weight: number; shown: string; text: ReactNode; says: string }) {
  return <div>
    <h5>{title}</h5>
    <dl className="pg-facts">{facts.flatMap(([k, v]) => [<dt key={k}>{k}</dt>, <dd key={k + v}>{v}</dd>])}</dl>
    <div className="pg-eq"><strong style={{ background: tint(weight) }}>{shown}</strong><Tex>{'\\times\\ \\nabla \\log \\pi(\\text{each token})'}</Tex></div>
    {text}
    <p className="pg-says">{says}</p>
  </div>
}

export function TwoGradients() {
  const [id, setId] = useState<ExplanationId>('F'), [mode, setMode] = useState<Mode>('raw')
  const e = byId[id], w = mode === 'raw' ? e.rating : mode === 'one' ? 1 : e.rating - MEAN_RATING, shown = mode === 'adv' ? signed(w) : String(w)
  return <Figure title="Two training methods, one expression" illustrative="Illustrative; words stand in for tokens"
    caption="Shading is the weight on each token: blue raises its probability, red lowers it. It changes from answer to answer and never within one, so the praise is pushed as hard as the argument. Then set the weight to *Always 1*."
    controls={<>
      <Segmented label="Answer the model sampled" value={id} onChange={setId} options={CHOICES.map(c => ({ value: c, label: byId[c].name }))} />
      <Segmented label="Weight on it" value={mode} onChange={setMode} options={[{ value: 'raw', label: 'Its rating' }, { value: 'adv', label: 'Rating minus average' }, { value: 'one', label: 'Always 1' }]} /></>}>
    <div className="pg-two">
      <Side title="Supervised fine-tuning" facts={[['Written by', 'Someone else'], ['Weight set by', 'Nobody: always 1']]} weight={1} shown="1"
        text={<div className="pg-text"><Words id="A" w={1} shown="1" /></div>}
        says="On average: moves the model toward the demonstration, here count choices, rated 8." />
      <Side title="Policy gradient" facts={[['Written by', 'The model itself'], ['Weight set by', mode === 'one' ? 'Nobody: always 1' : mode === 'raw' ? `The reader's rating, ${e.rating}` : `The reader's ${e.rating}, less the average, ${MEAN_RATING.toFixed(2)}`]]} weight={w} shown={shown}
        text={<div className="pg-text pg-ghosts" aria-live="polite">{CHOICES.map(c => <div key={c} aria-hidden={c !== id}><Words id={c} w={w} shown={shown} /></div>)}</div>}
        says={mode === 'one' ? 'On average: no change. The pushes from different samples cancel exactly.' : 'On average: moves the model toward its own better-rated answers.'} />
    </div>
  </Figure>
}
