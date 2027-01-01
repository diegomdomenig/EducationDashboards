import { useState } from 'react'
import { Button, Figure } from '@/ui'
import './request-path.css'

type End = { id: string; status?: string; words?: string; body?: string; allows: number[]; why: string }
const ENDS: End[] = [
  { id: '201', status: '201', words: 'Created', body: '{"order": 9041}', allows: [0], why: 'The program that sells the seat reports what it did. The matter is settled.' },
  { id: '409', status: '409', words: 'Conflict', body: '{"error": "seat already taken"}', allows: [1], why: 'A refusal is also a report. The program looked, and this request did not buy the seat. If Ana had pressed before, the buyer who has it may be Ana.' },
  { id: '500', status: '500', words: 'Internal Server Error', body: '{"error": "something went wrong"}', allows: [0, 1], why: 'An answer arrived, but it reports only that the server ran into trouble. The sale may have been stored before that.' },
  { id: 'none', allows: [0, 1], why: 'Silence fits a request that never arrived, a server that stopped halfway, and a reply that was lost.' },
]
const Y = [12.5, 37.5, 62.5, 87.5], T = [25, 75], TONE = ['var(--s1)', 'var(--ink-3)']

export function FourEndings() {
  const [sel, setSel] = useState<string | null>('none'), end = ENDS.find(e => e.id === sel)
  return <Figure title="Four endings to one request, and what each allows" illustrative="Illustrative; real message format"
    caption="Select an ending. The first two leave one possible truth and the last two leave both, so an error reply can say as little as silence."
    controls={<Button aria-pressed={!sel} disabled={!sel} onClick={() => setSel(null)}>Show all</Button>}>
    <div className="rp-sent"><span>Sent once</span><code>POST /events/812/orders</code><code>{'{"seat": "14C"}'}</code></div>
    <div className="rp-ends">
      <div className="heads"><span>What may come back</span><span /><span>What may be true</span></div>
      <div className="list">{ENDS.map(e => <button type="button" key={e.id} aria-pressed={sel === e.id} onClick={() => setSel(e.id)} className={e.status ? '' : 'empty'}>
        {e.status ? <><span><b>{e.status}</b> {e.words}</span><code>{e.body}</code></> : <span>nothing arrives</span>}
        <span className="marks">{['bought', 'did not'].map((t, i) => <i key={t} className={`${i ? '' : 'sold'} ${e.allows.includes(i) ? '' : 'out'}`}>{t}</i>)}</span></button>)}</div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>{ENDS.flatMap((e, i) => e.allows.map(t => {
        const on = !sel || sel === e.id
        return <path key={`${e.id}${t}`} d={`M0 ${Y[i]}C55 ${Y[i]} 45 ${T[t]} 100 ${T[t]}`} vectorEffect="non-scaling-stroke" fill="none" stroke={on ? TONE[t] : 'var(--line-2)'} strokeWidth={on ? 3 : 1.5} opacity={on ? 1 : .55} />
      }))}</svg>
      <div className="truths">{['This request bought 14C', 'It did not'].map((t, i) => <div key={t} className={`${i ? '' : 'sold'} ${end && !end.allows.includes(i) ? 'out' : ''}`}><b>{t}</b></div>)}</div>
    </div>
    <p className="rp-why" aria-live="polite">{end?.why ?? 'Two endings report what the program did. Two do not.'}</p>
  </Figure>
}
