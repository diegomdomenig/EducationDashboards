import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { Figure, Segmented, Tex } from '@/ui'
import './rip.css'

/** `raw` is what a program sees. `careful` is written by hand: what a small model that re-reads the reply would say. */
const REPLIES = [
  { raw: '960', careful: true }, { raw: '\\boxed{960}', careful: true }, { raw: 'n = 960.', careful: true }, { raw: '960 (= 2^6 * 3 * 5)', tex: '960\\;(= 2^6 \\cdot 3 \\cdot 5)', careful: true },
  { raw: '2^6 * 3 * 5', tex: '2^6 \\cdot 3 \\cdot 5', careful: true }, { raw: 'nine hundred and sixty', careful: true }, { raw: '1728', careful: false }, { raw: '720', careful: false },
]
const CHECKS = {
  exact: { label: 'Same string', run: (r: typeof REPLIES[number]) => r.raw.trim() === '960' },
  last: { label: 'Last number', run: (r: typeof REPLIES[number]) => r.raw.replace(/,/g, '').match(/\d+/g)?.at(-1) === '960' },
  model: { label: 'Re-read by a model', run: (r: typeof REPLIES[number]) => r.careful },
}
export function AnswerKey() {
  const [k, setK] = useState<keyof typeof CHECKS>('exact'), ok = REPLIES.map(CHECKS[k].run), mean = ok.filter(Boolean).length / 8, bad = REPLIES.filter((r, i) => r.careful && !ok[i]).length
  return <Figure title="Six right answers, as three checkers see them" illustrative="Replies written by hand"
    caption="Each bar is the push a reply receives: its reward minus the group's average. Switch the checker and watch the shaded rows, where a right answer gets the push meant for wrong ones."
    controls={<Segmented label="How the checker compares with 960" options={Object.entries(CHECKS).map(([value, c]) => ({ value: value as keyof typeof CHECKS, label: c.label }))} value={k} onChange={setK} />}>
    <div className="rip-key">
      <div className="head"><span>Reply ends with</span><span>Verdict</span><span className="ax"><i>Pushed down</i><i>Pushed up</i></span></div>
      {REPLIES.map((r, i) => { const adv = +ok[i] - mean, lost = r.careful && !ok[i]
        return <div key={r.raw} className={lost ? 'lost' : ''}>
          <span className="ans">{r.tex ? <Tex>{r.tex}</Tex> : <code>{r.raw}</code>}</span>
          <span className="ver">{ok[i] ? <Check size={18} color="var(--good)" /> : <X size={18} color="var(--bad)" />}<span>{ok[i] ? 'Accepted' : lost ? 'Right, but rejected' : 'Rejected'}</span></span>
          <span className="push"><b style={{ left: adv < 0 ? `${50 + 40 * adv}%` : '50%', width: `${40 * Math.abs(adv)}%`, background: adv < 0 ? 'var(--bad)' : 'var(--good)', borderRadius: adv < 0 ? '4px 0 0 4px' : '0 4px 4px 0' }} /><em style={adv < 0 ? { right: `${50 - 40 * adv}%` } : { left: `${50 + 40 * adv}%` }}>{adv < 0 ? '−' : '+'}{+Math.abs(adv).toFixed(3)}</em></span>
        </div> })}
      <p>The checker sees a group with <strong>{ok.filter(Boolean).length} of 8</strong> right. {bad ? <><strong>{bad}</strong> right {bad > 1 ? 'answers are' : 'answer is'} pushed down.</> : 'No right answer is pushed down.'}</p>
    </div>
  </Figure>
}
