import { useState } from 'react'
import { Figure, Legend, Toggle } from '@/ui'
import { C } from './model'
import './ic.css'

const PROMPT = ['How', 'many', 'divisors', 'does', '360', 'have', '?'], ANSWER = ['It', 'has', '24', ',', 'because', '360', '=', '2³', '×', '3²', '×', '5', '.']
const ALL = [...PROMPT, ...ANSWER], P = PROMPT.length, N = ALL.length - 1
export function WorkPerToken() {
  const [keep, setKeep] = useState(false)
  const small = keep ? N : ANSWER.reduce((s, _, r) => s + P + r, 0)
  return <Figure title="Without a cache, every new token repeats all the old work" illustrative="Schematic"
    caption="Each row is one pass and ends with the token it writes. Switch the cache on: the triangle of repeated work is replaced by stored results, and each pass after the first computes one token."
    controls={<Toggle label="Keep keys and values" checked={keep} onChange={setKeep} />}>
    <div className="ic-work">
      <div className="ic-tri" role="img" aria-label={`${ANSWER.length} passes. Tokens computed in total: ${small}.`} style={{ gridTemplateColumns: `repeat(${N}, minmax(0, 1fr)) 74px` }}>
        {ANSWER.map((a, r) => [...Array.from({ length: N }, (_, c) => { const on = c < P + r, fresh = !keep || r === 0 || c === P + r - 1
          return <i key={`${r}-${c}`} style={{ background: !on ? 'transparent' : fresh ? C.math : C.cached }} /> }), <span key={r}>{a}</span>])}
        <em style={{ gridColumn: `1 / ${P + 1}` }}>Prompt</em><em style={{ gridColumn: `${P + 1} / ${N + 1}` }}>Answer so far</em>
      </div>
      <div className="ic-stats col">
        <div><dt>Tokens computed for this answer</dt><dd>{small}</dd></div>
        <div><dt>For 1,000 read and 1,000 written</dt><dd>{keep ? '1,999' : '1.5 million'}</dd></div>
        <Legend items={[{ label: 'computed in this pass', color: C.math }, { label: 'loaded from the cache', color: C.cached }]} />
      </div>
    </div>
  </Figure>
}
