import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { Check, TriangleAlert, X } from 'lucide-react'
import { Figure, Segmented } from '@/ui'
import { Lanes, latest, PlayBar, usePlay } from '../../../shared/lanes'
import { scene, TEXT, type Line, type Mishap, type Order, type Rules, type Verdict } from './chat'
import './chat.css'

const MISHAPS: { id: Mishap; label: string }[] = [
  { id: 'overtake', label: 'The second push overtakes the first' },
  { id: 'tick', label: 'The tick to Ana is lost' },
  { id: 'push', label: 'The first push to Ben is lost' },
  { id: 'offline', label: 'Ben is offline for both' },
  { id: 'crash', label: 'The service crashes midway' },
  { id: 'last', label: 'The last push is lost, nothing follows' },
]
const RULES = ['No rules', '+ numbers', '+ sender’s id', '+ catch-up', '+ heartbeat']
const WORD: Record<Verdict, string> = { right: 'both phones and the store agree', noticed: 'something is missing, and the phone knows', silent: 'wrong, and nothing notices' }
const Mark = ({ v }: { v: Verdict }) => <i className={`dc-mark ${v}`} aria-hidden>{v === 'right' ? <Check size={14} strokeWidth={3} /> : v === 'noticed' ? <TriangleAlert size={13} strokeWidth={2.5} /> : <X size={14} strokeWidth={3} />}</i>

const none = <li className="none">nothing after 41</li>, same = <li className="same">same number, different message</li>
const Row = ({ l, numbers, side, clash }: { l: Line; numbers: boolean; side?: string; clash?: boolean }) => <li className={`k${l.k} ${clash ? 'clash' : ''}`}>{numbers && <b>{l.n}</b>}<span>{TEXT[l.k]}</span>{side && <small>{side}</small>}</li>

export function LostAndFound() {
  const [order, setOrder] = useState<Order>('store'), [at, setAt] = useState<{ m: Mishap; r: Rules }>({ m: 'last', r: 3 })
  const all = useMemo(() => Object.fromEntries(MISHAPS.map(m => [m.id, ([0, 1, 2, 3, 4] as Rules[]).map(r => scene(m.id, r, order))])) as Record<Mishap, ReturnType<typeof scene>[]>, [order])
  const s = all[at.m][at.r], play = usePlay(s.run), box = useRef<HTMLDivElement>(null), numbers = at.r >= 1
  const ana = latest(s.ana, play.now)?.list ?? [], store = latest(s.store, play.now)?.list ?? [], ben = latest(s.ben, play.now) ?? s.ben[0]
  const clash = (l: Line, other: Line[]) => numbers && other.some(o => o.n === l.n && o.k !== l.k), clashes = ben.list.some((l: Line) => clash(l, store)), news = (l: Line) => l.k > 0
  // rows of Ben's screen after message 41, with a place for what his phone knows to be missing
  const rows: (Line | number)[] = []
  ben.list.forEach((l: Line, i: number) => { if (numbers) for (let n = (ben.list[i - 1]?.n ?? 40) + 1; n < l.n; n++) rows.push(n); if (news(l)) rows.push(l) })
  if (ben.aware && !rows.some(r => typeof r === 'number')) rows.push(Math.max(...ben.list.map((l: Line) => l.n)) + 1)
  // Neighbouring cells differ at the end of the run, so a finished run is shown from there where the drawing is wider than the screen.
  const from = useRef(play.atEnd); from.current = play.atEnd
  useEffect(() => {
    let live = true
    document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => { const v = box.current?.querySelector('.ln-scroll'); if (live && v) v.scrollLeft = from.current ? v.scrollWidth : 0 })))
    return () => { live = false }
  }, [s])
  return <Figure title="Six mishaps, and the rule that cures each" illustrative="Illustrative; outcomes are computed"
    controls={<Segmented label="The service" value={order} onChange={setOrder} options={[{ value: 'store', label: 'Stores, then delivers' }, { value: 'deliver', label: 'Delivers, then stores' }]} />}
    caption="Shown first is what happened to Ben. Choose the cell to its right for the cure, or any other cell, and step through its run. Then let the service deliver first and look at the row with the crash.">
    <div className="dc-grid" role="group" aria-label="Mishap and rules in use">
      <span className="corner" />{RULES.map(r => <span key={r} className="rule">{r}</span>)}
      {MISHAPS.map(m => <Fragment key={m.id}><span className={`mis ${at.m === m.id ? 'on' : ''}`}>{m.label}</span>
        {all[m.id].map((c, r) => <button type="button" key={r} aria-pressed={at.m === m.id && at.r === r} aria-label={`${m.label}, ${RULES[r]}: ${WORD[c.verdict]}`} onClick={() => { setAt({ m: m.id, r: r as Rules }); play.end() }}><Mark v={c.verdict} /></button>)}</Fragment>)}
    </div>
    <p className={`dc-result ${s.verdict}`} aria-live="polite"><Mark v={s.verdict} /><span>{s.result}</span></p>
    <ul className="dc-key">{(['right', 'noticed', 'silent'] as const).map(v => <li key={v}><Mark v={v} />{WORD[v]}</li>)}</ul>
    <div ref={box} className="dc-run"><Lanes run={s.run} play={play} /></div>
    <PlayBar play={play} idle="All devices have everything up to message 41." />
    <div className="dc-three">
      <div className="ana"><h5>Ana’s phone</h5><ul>{!ana.length && none}{ana.map(o => <Row key={o.k} l={{ n: 0, k: o.k }} numbers={false} side={o.ticked ? '✓ sent' : 'not sent yet'} />)}</ul></div>
      <div className="home"><h5>Stored conversation</h5><ul>{!store.some(news) && none}{store.filter(news).map((l: Line, i: number) => <Row key={i} l={l} numbers={numbers} clash={clash(l, ben.list)} />)}{clashes && same}</ul></div>
      <div><h5>Ben’s phone</h5><ul>{!rows.length && none}{rows.map((l, i) => typeof l === 'number' ? <li key={`g${l}`} className="gap"><b>{l}</b><span>missing</span></li> : <Row key={`${l.k}-${i}`} l={l} numbers={numbers} clash={clash(l, store)} />)}{clashes && same}</ul></div>
    </div>
  </Figure>
}
