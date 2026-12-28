import { useState } from 'react'
import { Figure, Segmented } from '@/ui'
import './rlvr.css'

/** The part between underscores is where the reasoning goes wrong. */
const METHOD = '28 = 7·2·2 gives the exponents 6, 1 and 1, so 2⁶·3·5. No other split of 28 gives less.'
const REPLIES = [
  { text: [METHOD, '2⁶ is 64, and _64·15 is 940._'], answer: '940', note: 'Sound method, one slip' },
  { text: ['60 has 12 divisors, 120 has 16, 240 has 20. Doubling adds 4.', 'So 480 has 24 and 960 has 28. _That is the one we want._'], answer: '960', note: 'Never asks if a smaller number would do' },
  { text: [METHOD, '2⁶ is 64, and 64·15 is 960.'], answer: '960', note: 'Sound method, right answer' },
]
/** The checker itself: the last number in the reply, compared with the key. */
const check = (reply: string) => +(reply.match(/\d[\d,]*(?!.*\d)/s)?.[0].replace(/,/g, '') === '960')
const Words = ({ text, flaw }: { text: string; flaw?: boolean }) => <>{text.trim().split(' ').map((w, j) => <span key={j}><span className={`w ${flaw ? 'flaw' : ''}`}>{w}</span> </span>)}</>

export function CheckerView() {
  const [view, setView] = useState<'checker' | 'reader'>('reader'), blind = view === 'checker'
  return <Figure title="What the checker sees" illustrative="Replies written by hand"
    caption="Compare each reply with its reward, then switch to the checker to see why. A sound method can earn nothing, and an unfinished argument can earn full marks."
    controls={<Segmented label="Read the replies as" options={[{ value: 'reader', label: 'A reader' }, { value: 'checker', label: 'The checker' }]} value={view} onChange={setView} />}>
    <div className="rv-code">reward = 1 if last_number(reply) == 960 else 0</div>
    <p className="rv-key" aria-live="polite">{blind ? 'The checker reads only the highlighted number.' : <>The reasoning goes wrong at the <span className="flaw">underlined words</span>.</>}</p>
    <div className="rv-pages">{REPLIES.map((r, i) => { const ok = check(`${r.text.join(' ')} Answer: ${r.answer}`)
      return <div className="rv-page" key={i}>
        <div className={`rv-sheet ${blind ? 'blind' : ''}`} aria-label={blind ? `Reply ${i + 1}: only the final answer, ${r.answer}, is visible` : undefined}>
          {r.text.map((p, k) => { const [a, b] = p.split('_'); return <p key={k} aria-hidden={blind}><Words text={a} />{b && <Words text={b} flaw />}</p> })}
          <span className="w" aria-hidden={blind}>Answer:</span> <mark>{r.answer}</mark>
        </div>
        <div className="rv-reward"><b>{ok}</b><div><span>reward</span><div className="rv-verdict"><strong aria-hidden={blind} style={{ visibility: blind ? 'hidden' : 'visible' }}>{r.note}</strong><strong aria-hidden={!blind} style={{ visibility: blind ? 'visible' : 'hidden' }}>{ok ? 'Matches 960' : 'Does not match 960'}</strong></div></div></div>
      </div> })}</div>
  </Figure>
}
