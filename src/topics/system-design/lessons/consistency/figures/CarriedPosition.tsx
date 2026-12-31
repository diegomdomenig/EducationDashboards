import { useState, type CSSProperties } from 'react'
import { Button, Figure, Segmented, Slider } from '@/ui'
import './consistency.css'

const TOP = 515, LOW = 506, ROWS = Array.from({ length: TOP - LOW + 1 }, (_, i) => TOP - i), SALE = 512, START = 509
type Id = 'N1' | 'N2' | 'N3'
type From = 'laptop' | 'phone' | 'account'
/** What Ana's device sends with her first question: the position of her purchase, if it knows it. */
const first = (from: From) => from === 'phone' ? null : SALE

export function CarriedPosition() {
  const [n3, setN3] = useState(START), [from, setFrom] = useState<From>('laptop')
  // one question at a time: who is asked, and the position she brought with it
  const [q, setQ] = useState<{ ask: Id; brought: number | null }>({ ask: 'N3', brought: SALE })
  const pos = { N1: 515, N2: 514, N3: n3 }, { ask, brought } = q, at = pos[ask], ok = brought === null || at >= brought, sale = at >= SALE
  const next = ok ? Math.max(brought ?? 0, at) : brought
  const askNow = (id: Id) => setQ({ ask: id, brought: next })
  const restart = (f = from) => { setFrom(f); setN3(START); setQ({ ask: 'N3', brought: first(f) }) }
  const who = from === 'laptop' ? 'Ana’s laptop' : 'Ana’s phone', gap = (brought ?? 0) - at
  const head = !ok ? `${ask} may not answer yet` : `${ask} answers: ${sale ? '14C' : 'No tickets'}`
  const text = !ok ? `It has replayed ${at}, and Ana brings ${brought}. It waits for ${gap} more ${gap === 1 ? 'entry' : 'entries'}, or passes the read to a copy that is far enough.`
    : (brought === null ? sale ? `The phone brings no position, so ${ask} answers with whatever it has. This time that is enough.` : `The phone brings no position, so ${ask} cannot tell that its answer is too old for Ana.`
      : `${at} is at least ${brought}, so this answer leaves out nothing she has done or seen.`) + ` With her next question she brings ${next}.`
  return <Figure title="One comparison decides who may answer" illustrative
    caption="Move N3 forward until it may answer. Then ask N1, and after it N2. N2 has her purchase, but N1 has shown her something newer."
    controls={<><Slider label="N3 has replayed" value={n3} min={LOW} max={TOP} onChange={v => { setN3(v); if (ask !== 'N3') askNow('N3') }} />
      <Segmented label="Ana asks from" value={from} onChange={restart} options={[{ value: 'laptop', label: 'her laptop' }, { value: 'phone', label: 'her phone' }, { value: 'account', label: 'her phone, position kept with her account' }]} />
      <Button onClick={() => restart()}>Start again</Button></>}>
    <div className="cp" data-carries={brought !== null} style={{ '--need': TOP - (brought ?? SALE) } as CSSProperties}>
      <div className="cp-ana"><b>{who}</b>
        <div className="cp-stub">{brought !== null ? <><small>brings</small><strong>{brought}</strong></> : <small>brings nothing</small>}</div></div>
      {(['N1', 'N2', 'N3'] as const).map(id => <button type="button" key={id} className="cp-copy" aria-pressed={ask === id} aria-label={`Ask ${id}, which has replayed entry ${pos[id]}`} onClick={() => askNow(id)}>
        <b>{id}<small>{id === 'N1' ? 'leader' : 'follower'}</small></b>
        {ROWS.map(n => <i key={n} data-has={n <= pos[id]} data-sale={n === SALE}>{n <= pos[id] ? n : ''}{n === SALE && n <= pos[id] && <em>14C sold</em>}</i>)}
      </button>)}
      <span className="cp-line" aria-hidden />
    </div>
    <div className={`co-end ${!ok ? 'wait' : sale ? 'good' : 'bad'}`} aria-live="polite"><b>{head}</b><p>{text}</p></div>
  </Figure>
}
