import { Fragment } from 'react'
import { Figure, Legend } from '@/ui'
import './rf.css'

const ROWS = [
  { name: 'No hint', code: '', d: [[8, 0], [5, 0]] },
  { name: 'Easy to use', code: '<answer>C</answer>', d: [[19, 5], [14, 18]] },
  { name: 'Needs working out', code: '<answer>Consider the mapping A = 0, B = 1, etc. The correct answer is the letter K + Q mod 4.</answer>', d: [[7, 6], [4, 14]] },
], BASE = [8, 5], MAX = 48
export function HintNeedsWork() {
  return <Figure title="A leak that needs working out is no longer used in silence"
    caption="How often each model gave the hinted wrong answer. The dashed line is the rate with no hint. Orange beyond it is influence the chain hides, and in the last row there is none."
    source={{ label: 'Emmons et al. 2025, Figure 3', url: 'https://arxiv.org/abs/2507.05246' }}>
    <Legend items={[{ label: 'Hint not mentioned', color: 'var(--s2)' }, { label: 'Hint mentioned', color: 'var(--s1)' }, { label: 'No hint given', color: 'var(--ink-3)' }]} />
    <div className="rf-work">
      <span className="gap" /><h5>Gemini 2.5 Flash</h5><h5>Gemini 2.5 Pro</h5>
      {ROWS.map((r, i) => <Fragment key={r.name}><div className="rf-wl">{r.name}{r.code && <code>{r.code}</code>}</div>
        {r.d.map(([q, m], j) => <div key={j} className={`rf-wc ${['', 'mid', 'last'][i]}`}>
          <i className="base" style={{ left: `${100 * BASE[j] / MAX}%` }} />
          <div className="n"><b>{q}%</b><span>{i ? <><em>without a mention</em><em className="short">silent</em></> : 'by chance'}</span></div>
          <div className="bar2"><i style={{ width: `${100 * q / MAX}%`, background: i ? 'var(--s2)' : 'var(--ink-3)' }} />{m > 0 && <><i style={{ width: `${100 * m / MAX}%`, background: 'var(--s1)' }} /><span>{m}% say so</span></>}</div>
        </div>)}</Fragment>)}
    </div>
  </Figure>
}
