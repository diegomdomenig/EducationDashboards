import { useState } from 'react'
import { Button, Figure, rng } from '@/ui'
import './lc.css'

/** Qwen2.5 1.5B base, three solved cases then "360". Products of the first- and second-digit probabilities measured in tokens-and-sampling. */
const P: Record<number, number> = { 18: .3908 * .9071, 24: .3671 * .8283, 32: .2092 * .5305, 36: .2092 * .3534, 20: .3671 * .0659, 30: .2092 * .0674, 16: .3908 * .0380, 12: .3908 * .0174 }
const SHOWN = [18, 24, 32, 36]
const OTHER = 1 - SHOWN.reduce((a, k) => a + P[k], 0)
const WRONG = [18, 32, 36, 20, 30, 12]
const pct = (v: number) => `${Math.round(100 * v)}%`
type Rule = 'top' | 'sample' | 'prob' | 'choice'

export function FourRules() {
  const [rule, setRule] = useState<Rule>('choice'), [offered, setOffered] = useState<number[]>([18, 32, 36])
  const [draws, setDraws] = useState<number[]>([]), [seed] = useState(() => rng(360))
  const draw = () => { let u = seed(), a = 0; for (const k of SHOWN) { u -= P[k]; if (u <= 0) { a = k; break } } setDraws(d => [...d, a].slice(-5)); setRule('sample') }
  const toggle = (k: number) => { setRule('choice'); setOffered(o => o.includes(k) ? o.filter(x => x !== k) : [...o, k]) }
  const choices = [24, ...offered], pick = choices.reduce((a, b) => P[b] > P[a] ? b : a)
  const last = draws.at(-1)
  const rules: { id: Rule; name: string; asks: string; score: string; good: boolean | null }[] = [
    { id: 'top', name: 'Most likely answer', asks: 'Is its favourite answer 24?', score: '0%', good: false },
    { id: 'sample', name: 'One sampled answer', asks: 'Draw one answer and mark it.', score: last === undefined ? '?' : last === 24 ? '100%' : '0%', good: last === undefined ? null : last === 24 },
    { id: 'prob', name: 'Probability of the right answer', asks: 'How much probability is on 24?', score: pct(P[24]), good: null },
    { id: 'choice', name: 'Likelihood among offered choices', asks: 'Is 24 the most probable one offered?', score: pick === 24 ? '100%' : '0%', good: pick === 24 },
  ]
  const lit = (k: number) => rule === 'top' ? k === 18 : rule === 'prob' ? k === 24 : rule === 'choice' ? k === pick : k === last
  return <Figure title="One question, four ways to score it" source={{ label: 'measured for this course from Qwen2.5 1.5B base; the offered choices are ours', url: 'https://huggingface.co/Qwen/Qwen2.5-1.5B' }}
    caption="Remove 18 from the offered choices. The last score goes from 0% to 100%, and the model has not changed. Then draw a few answers under the second rule.">
    <div className="lc-four">
      <div>
        <p className="lc-prompt">12 has 6 divisors. 100 has 9. 84 has 12. <b>360 has&nbsp;<span className="lc-blank">__</span></b></p>
        <div className="lc-ans" role="list" aria-label="Probability the model gives each answer">
          {[...SHOWN, 0].map(k => { const p = k ? P[k] : OTHER, on = k ? lit(k) : rule === 'sample' && last === 0, out = rule === 'choice' && !choices.includes(k)
            return <div role="listitem" key={k} className={`${on ? 'on' : ''} ${k === 24 ? 'right' : ''} ${out ? 'out' : ''}`}>
              <span className="k">{k || 'other'}</span><span className="bar"><i style={{ width: `${100 * p / P[18]}%` }} /></span><em>{pct(p)}</em></div> })}
        </div>
        <p className="lc-sub">24 is right. "Other" sums every remaining answer. Faded answers are not offered under the last rule.</p>
      </div>
      <div className="lc-rules" role="group" aria-label="Scoring rule">
        {rules.map(r => <div key={r.id} className={rule === r.id ? 'on' : ''}>
          <button type="button" aria-pressed={rule === r.id} onClick={() => setRule(r.id)}><span><b>{r.name}</b><small>{r.asks}</small></span>
            <strong className={r.good === true ? 'g' : r.good === false ? 'b' : ''}>{r.score}</strong></button>
          {r.id === 'sample' && <div className="lc-extra"><Button onClick={draw}>{draws.length ? 'Draw again' : 'Draw'}</Button>
            <span className="lc-draws" aria-label="Answers drawn so far">{draws.map((d, i) => <i key={i} className={d === 24 ? 'g' : ''}>{d || '?'}</i>)}</span></div>}
          {r.id === 'choice' && <div className="lc-extra" role="group" aria-label="Wrong answers offered beside 24">{WRONG.map(k => <button type="button" key={k} className="lc-chip" aria-pressed={offered.includes(k)} onClick={() => toggle(k)}>{k}</button>)}</div>}
        </div>)}
      </div>
    </div>
  </Figure>
}
