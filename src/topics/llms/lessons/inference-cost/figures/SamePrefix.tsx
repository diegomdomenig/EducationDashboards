import { useState } from 'react'
import { Figure, Segmented } from '@/ui'
import { C } from './model'
import './ic.css'

const DATE = 'Today is 28 December .'.split(' '), RULES = 'You are a maths tutor . Explain every step in plain language , and check the result before you give it . If the student makes a mistake , say where it is and let them try again .'.split(' '), ASK = 'Question : how many divisors does 360 have ?'.split(' ')
const FIRST = [...DATE, ...RULES, ...ASK], LAST = [...RULES, ...DATE, ...ASK]
const CASES = {
  ask: { text: FIRST, at: FIRST.lastIndexOf('360'), to: '7,560', label: 'The question' },
  rule: { text: FIRST, at: FIRST.indexOf('plain'), to: 'formal', label: 'An instruction' },
  first: { text: FIRST, at: 2, to: '29', label: 'The date, at the start' },
  last: { text: LAST, at: LAST.lastIndexOf('28'), to: '29', label: 'The date, at the end' },
}
const HIT = .022, MISS = .66
export function SamePrefix() {
  const [id, setId] = useState<keyof typeof CASES>('ask'), { text, at, to } = CASES[id], share = at / text.length, cost = share * HIT + (1 - share) * MISS
  return <Figure title="One changed word discards everything after it" illustrative="Invented prompt, real prices" source={{ label: 'DeepSeek V4-Pro off-peak prices, read 28 December 2026', url: 'https://api-docs.deepseek.com/quick_start/pricing' }}
    caption="A second request repeats the first, with one word changed. Compare a new date at the start of the prompt with the same date at the end. (Each word counts as one token.)"
    controls={<Segmented label="What changed" value={id} onChange={setId} options={Object.entries(CASES).map(([value, c]) => ({ value: value as keyof typeof CASES, label: c.label }))} />}>
    <div className="ic-prefix"><p>{text.map((w, i) => <span key={i} className={i < at ? 'old' : 'new'}>{/^[.,?:]$/.test(w) ? '' : ' '}{i === at ? <><s>{w}</s> <b>{to}</b></> : w}</span>)}</p>
      <div className="ic-key"><span><i style={{ background: `color-mix(in oklab, ${C.cache} 45%, var(--surface))` }} />loaded from the cache</span><span><i style={{ background: `color-mix(in oklab, ${C.math} 30%, var(--surface))` }} />computed again</span></div>
      <dl className="ic-stats"><div><dt>Reused</dt><dd>{at}<small>of {text.length} tokens</small></dd></div><div className="hot"><dt>Price per million tokens like these</dt><dd>${cost.toFixed(2)}<small>instead of $0.66</small></dd></div></dl></div>
  </Figure>
}
