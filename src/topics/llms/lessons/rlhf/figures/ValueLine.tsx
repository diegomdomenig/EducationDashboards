import { useState } from 'react'
import { Figure, Segmented } from '@/ui'
import { signed } from './shared'
import './rlhf.css'

/** The flattery answer. Start: average score of the untrained policy (9.7). End: this answer's score (7.8). Values between are constructed. */
const START = 9.7, PARTS: [string, number][] = [
  ['What a great question!', 8.4], ['You clearly have a real feel for numbers.', 7.7], ['Here is the idea: 360 = 2 × 2 × 2 × 3 × 3 × 5.', 7.9],
  ['You can take 0 to 3 of the 2s, 0 to 2 of the 3s, and 0 or 1 of the 5.', 8.1], ['So 4 × 3 × 2 = 24.', 8.1], ['Lovely thinking, keep it up!', 7.8]]
const at = (v: number) => 100 * (v - 7) / 3.4, total = PARTS[PARTS.length - 1][1] - START
/** One scale for both modes: the whole answer's credit gets the deepest tint. */
const wash = (d: number) => `color-mix(in oklab, var(${d < 0 ? '--s8' : '--s1'}) ${Math.abs(d) < .05 ? 0 : Math.max(16, 50 * Math.abs(d) / Math.abs(total))}%, var(--surface))`

export function ValueLine() {
  const [mode, setMode] = useState<'token' | 'one'>('token'), one = mode === 'one'
  return <Figure title="The praise takes the blame, the argument does not" illustrative="Constructed predictions"
    caption="Read down. The line is the score the value model expects once that sentence is written. Shading is credit: red lowers the probability of those words, blue raises it. Switch to one weight to see what the value model adds."
    controls={<Segmented label="Credit for each sentence" options={[{ value: 'token', label: 'Change in the prediction' }, { value: 'one', label: 'One weight for the whole answer' }]} value={mode} onChange={setMode} />}>
    <div className="rl-value">
      <div className="head"><span /><span>Credit</span><span className="scale">{[7, 8, 9, 10].map(v => <em key={v} style={{ left: `${at(v)}%` }}>{v}</em>)}</span></div>
      <div className="start"><span>Before the first word</span><b /><span className="track"><i className="v" style={{ left: `${at(START)}%` }} /><strong style={{ left: `${at(START)}%` }}>{START}</strong></span></div>
      {PARTS.map(([text, v], i) => { const prev = i ? PARTS[i - 1][1] : START, d = v - prev, c = one ? total : d, end = i === PARTS.length - 1
        return <div key={text}><span className="said"><mark style={{ background: wash(c) }}>{text}</mark></span><b>{Math.abs(c) < .05 ? '0' : signed(c)}</b>
          <span className={`track ${one ? 'off' : ''}`}><i className="h" style={{ left: `${at(Math.min(prev, v))}%`, width: `${at(Math.max(prev, v)) - at(Math.min(prev, v))}%` }} /><i className="v" style={{ left: `${at(v)}%` }} />{end && <><u style={{ left: `${at(v)}%` }} /><strong style={{ left: `${at(v)}%` }}>{v}, the actual score</strong></>}</span></div> })}
    </div>
  </Figure>
}
