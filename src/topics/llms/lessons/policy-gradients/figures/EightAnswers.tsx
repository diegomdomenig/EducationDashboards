import { useState } from 'react'
import { Figure } from '@/ui'
import { byId, MEAN_RATING, type ExplanationId } from './explanations'
import { RANKED, tone } from './shared'
import './policy.css'

const Answer = ({ id, lead }: { id: ExplanationId; lead: string }) => <><p className="sub">{lead}</p><h5><i style={{ background: tone(id) }} />{byId[id].name}</h5><p className="txt">{byId[id].text}</p></>

export function EightAnswers() {
  const [pick, setPick] = useState<ExplanationId>('A')
  return <Figure title="Eight correct explanations, and how likely the model is to write each" illustrative="Invented ratings and probabilities"
    caption="Select a row to read that answer beside the best one. Ratings and probabilities do not line up: the best explanation is one of the least likely.">
    <div className="pg-eight">
      <div className="pg-rows">
        <div className="pg-head"><span>Rating</span><span>Answer</span><span>Probability</span></div>
        {RANKED.map(e => {
          const cells = <><b>{e.rating}</b><span>{e.name}</span><span className="pg-bar"><i style={{ width: `${100 * e.p0 / .22}%`, background: tone(e.id) }} />{e.p0.toFixed(2)}</span></>
          return e.id === 'B' ? <div className="pg-row" key={e.id}>{cells}</div> : <button type="button" className="pg-row" key={e.id} aria-pressed={pick === e.id} onClick={() => setPick(e.id)}>{cells}</button>
        })}
        <div className="pg-avg"><b>{MEAN_RATING.toFixed(2)}</b><span>Average rating the model earns now, each answer counted by its probability</span></div>
      </div>
      <div className="pg-read">
        <div className="pg-best"><Answer id="B" lead="The best answer, rated 9" /></div>
        <div className="pg-ghosts" aria-live="polite">{RANKED.filter(e => e.id !== 'B').map(e => <div key={e.id} aria-hidden={e.id !== pick} className={e.id === 'E' ? 'long' : ''} tabIndex={e.id === 'E' && pick === 'E' ? 0 : undefined}><Answer id={e.id} lead={`${e.id === 'A' ? 'The most likely answer' : 'Selected'}, rated ${e.rating}`} /></div>)}</div>
      </div>
    </div>
  </Figure>
}
