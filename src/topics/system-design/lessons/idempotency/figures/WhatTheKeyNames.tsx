import { useState } from 'react'
import { Figure, Segmented } from '@/ui'
import './idempotency.css'

type Req = { time: string; what: string; card: 1 | 2; purchase: string; payment: number; random: string }
const REQS: Req[] = [
  { time: '20:01', what: 'Ana pays with card 1', card: 1, purchase: 'P-7740', payment: 1, random: '7c1e' },
  { time: '20:03', what: 'She tries card 2', card: 2, purchase: 'P-7740', payment: 2, random: 'a94b' },
  { time: '20:03', what: 'She presses “Pay” again', card: 2, purchase: 'P-7740', payment: 2, random: '02d8' },
  { time: '20:05', what: 'A worker retries', card: 2, purchase: 'P-7740', payment: 2, random: 'e65f' },
  { time: '20:15', what: 'A place for her friend', card: 2, purchase: 'P-7741', payment: 1, random: '3b70' },
]
const RULES = {
  request: { label: 'each request', key: (r: Req) => r.random, says: 'Card 2 is charged three times for one place.' },
  contents: { label: 'the contents', key: (r: Req) => `card ${r.card}, £60`, says: 'The friend’s place is taken for a repeat and never paid for.' },
  purchase: { label: 'each purchase', key: (r: Req) => r.purchase, says: 'The stored “declined” comes back, and card 2 is never tried for the first place.' },
  payment: { label: 'each approved payment', key: (r: Req) => `${r.purchase}-charge-${r.payment}`, says: 'One charge for each place that Ana wanted.' },
}
type Rule = keyof typeof RULES

/** The provider: a known key gets the stored answer, a new one is tried. Card 1 is always declined. */
function provider(rule: Rule) {
  const memory = new Map<string, 'declined' | 'paid'>(), charged = new Set<string>()
  return REQS.map(r => {
    const key = RULES[rule].key(r), known = memory.get(key), answer = known ?? (r.card === 1 ? 'declined' : 'paid')
    const wish = `${r.purchase}/${r.payment}`, takes = !known && answer === 'paid', before = charged.has(wish)
    memory.set(key, answer)
    if (takes) charged.add(wish)
    // again: money taken twice for one wish. missed: a new wish that got an old answer, so it was never charged
    return { ...r, key, repeat: !!known, answer, charged: takes, again: takes && before, missed: !!known && !before }
  })
}

export function WhatTheKeyNames() {
  const [rule, setRule] = useState<Rule>('request'), out = provider(rule), taken = 60 * out.filter(r => r.charged).length
  const groups = out.reduce<{ key: string; from: number; n: number }[]>((g, r, i) => { if (g.at(-1)?.key === r.key) g.at(-1)!.n++; else g.push({ key: r.key, from: i, n: 1 }); return g }, [])
  return <Figure title="Five requests, two places wanted" illustrative
    caption="Each band is one key: the provider treats everything inside it as one wish. Change what the key stands for. One rule charges too often, and two refuse something Ana wanted."
    controls={<Segmented label="One key for" value={rule} onChange={setRule} options={(Object.keys(RULES) as Rule[]).map(value => ({ value, label: RULES[value].label }))} />}>
    <div className="wk">
      <div className="wk-grid">
        {groups.map(g => <div key={`${rule}${g.key}`} className="wk-band" style={{ ['--from' as string]: g.from + 1, ['--n' as string]: g.n }}><code>{g.key}</code></div>)}
        {out.map((r, i) => <div className="wk-req" key={i} data-first={r.key !== out[i - 1]?.key || undefined} style={{ ['--from' as string]: i + 1 }}>
          <time>{r.time}</time><b>{r.what}</b>
          <span className="wk-out" data-out={r.charged ? 'charged' : r.repeat ? 'repeat' : 'declined'} data-wrong={r.again || r.missed || undefined}>{r.charged ? <><strong>£60</strong>{r.again ? 'charged again' : 'charged'}</> : r.missed ? <><strong>never charged</strong>“{r.answer}” again</> : r.repeat ? <><strong>known key</strong>“{r.answer}” again</> : <><strong>declined</strong>by the bank</>}</span>
        </div>)}
      </div>
      <div className="wk-sum" aria-live="polite">
        <span className="wk-coins" aria-hidden>{out.filter(r => r.charged).map((r, i) => <i key={i} data-extra={r.again || undefined} />)}{Array.from({ length: Math.max(0, 2 - taken / 60) }, (_, i) => <i key={`m${i}`} data-missing />)}</span>
        <b className={taken === 120 ? '' : 'bad'}>£{taken} taken</b><span>£120 wanted. {RULES[rule].says}</span>
      </div>
    </div>
  </Figure>
}
