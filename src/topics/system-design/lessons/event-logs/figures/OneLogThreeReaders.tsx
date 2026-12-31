import { memo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Button, Figure, Player, Toggle, useFrameLoop, useWidth } from '@/ui'
import { byTown, clock, LOG, owed, search, SHOWS, TOTAL, TOWNS, UNLUCKY } from './history'
import './events.css'

const NOW = 205, ARRIVE = 3, READ = 30
type Id = 'search' | 'email' | 'money' | 'town'
type S = { end: number; pos: Record<Id, number>; on: Record<Id, boolean>; sent: Set<number>; twice: number; added: boolean; /** the index was deleted and is being read back; `same` if it was up to date before */ rebuild: null | { same: boolean; done: boolean } }
const fresh = (): S => ({ end: NOW, pos: { search: UNLUCKY, email: NOW, money: NOW - 11, town: 0 }, on: { search: false, email: true, money: true, town: true }, sent: new Set(LOG.slice(0, NOW).filter(e => e.kind === 'sale').map(e => e.id)), twice: 0, added: false, rebuild: null })
const pc = (n: number) => `${n / TOTAL * 100}%`, pounds = (n: number) => `£${Math.round(n).toLocaleString('en-GB')}`

/** Sales stand on the line and refunds hang from it; the length is the number of places. S-58 is drawn in full colour. */
const Strip = memo(function Strip({ end }: { end: number }) {
  return <svg className="ev-strip" viewBox={`0 0 ${TOTAL} 84`} preserveAspectRatio="none" aria-hidden>
    {LOG.map((e, i) => { if (i >= end) return null; const h = Math.abs(e.pounds) / SHOWS[e.show].price * 10
      return <rect key={i} className={`${e.kind} ${e.show ? 'other' : ''}`} x={i + .12} width={.76} y={e.kind === 'open' ? 4 : e.kind === 'sale' ? 43 - h : 43} height={e.kind === 'open' ? 78 : Math.max(h, 1)} /> })}
  </svg>
})
const says = (p: number) => { if (!p) return 'has read nothing yet'; const e = LOG[p - 1]; return `last read: event ${e.id}, ${SHOWS[e.show].id} ${e.kind === 'open' ? 'on sale' : e.kind === 'sale' ? 'sale' : 'refund'}, ${e.left} left` }

export function OneLogThreeReaders() {
  const [s, setS] = useState(fresh), [playing, setPlaying] = useState(false), [skip, setSkip] = useState(false), carry = useRef<Record<string, number>>({}), [strip, width] = useWidth()
  const ids: Id[] = s.added ? ['search', 'email', 'money', 'town'] : ['search', 'email', 'money']
  const whole = (k: string, x: number) => { const v = (carry.current[k] ?? 0) + x, n = Math.floor(v); carry.current[k] = v - n; return n }
  const loop = useFrameLoop<HTMLDivElement>(dt => {
    // Sales wait while a deleted index is read back, so that its numbers can be compared.
    const hold = s.rebuild && !s.rebuild.done && s.on.search, grow = hold ? 0 : whole('end', dt * ARRIVE), step = whole('read', dt * READ)
    if (!grow && !step) return
    const end = Math.min(TOTAL, s.end + grow), pos = { ...s.pos }, sent = new Set(s.sent); let twice = s.twice
    for (const id of ids) if (s.on[id]) {
      const to = Math.min(end, pos[id] + step)
      if (id === 'email') for (let i = pos.email; i < to; i++) if (LOG[i].kind === 'sale') { if (!sent.has(LOG[i].id)) sent.add(LOG[i].id); else if (!skip) twice++ }
      pos[id] = to
    }
    const back = hold && pos.search === end
    setS({ ...s, end, pos, sent, twice, rebuild: back ? { ...s.rebuild!, done: true } : hold ? s.rebuild : null })
    if (back) setPlaying(false)
    if (end === TOTAL && ids.every(id => !s.on[id] || pos[id] === TOTAL)) setPlaying(false)
  }, playing)
  const move = (id: Id, to: number) => setS(o => ({ ...o, pos: { ...o.pos, [id]: Math.min(to, o.end) }, rebuild: id === 'search' ? null : o.rebuild }))
  const run = (id: Id, on: boolean) => { setS(o => ({ ...o, on: { ...o.on, [id]: on } })); if (on) setPlaying(true) }
  const again = (id: Id, extra: Partial<S> = {}) => { setS(o => ({ ...o, ...extra, pos: { ...o.pos, [id]: 0 }, on: { ...o.on, [id]: true } })); setPlaying(true) }
  const truth = search(s.end), found = search(s.pos.search), last = LOG[s.end - 1].minute
  const NAMES: Record<Id, string> = { search: 'Search', email: 'Email', money: 'Accounting', town: 'By town' }
  // One label for lines that stand too close together to have their own, in the order of the lines.
  const flags = [...ids].sort((a, b) => s.pos[a] - s.pos[b]).reduce<{ ids: Id[]; left: number; w: number }[]>((out, id) => {
    const place = (g: Id[]) => { const w = g.map(i => NAMES[i]).join(', ').length * 7.1 + 4, mid = g.reduce((a, i) => a + s.pos[i], 0) / g.length / TOTAL * width; return { ids: g, w, left: Math.max(0, Math.min(width - w, mid - w / 2)) } }
    let next = place([id])
    while (out.length && out[out.length - 1].left + out[out.length - 1].w + 8 > next.left) next = place([...out.pop()!.ids, ...next.ids])
    return [...out, next]
  }, [])
  const reader = (id: Id, name: string, does: string, result: ReactNode, action?: ReactNode) => { const p = s.pos[id], behind = s.end - p, wait = behind ? last - LOG[p].minute : 0
    return <section className="ev-reader" data-off={!s.on[id] || undefined} key={id}>
      <header><h5>{name}<span>{does}</span></h5>
        <p className={behind > 5 && !s.on[id] ? 'late' : ''}>{!s.on[id] && 'stopped, '}{behind > 5 ? <><b>{behind} behind</b>, {wait >= 60 ? `${Math.floor(wait / 60)} h ` : ''}{wait % 60} min</> : <b>up to date</b>}</p></header>
      <div className="ev-track" style={{ '--p': pc(p), '--e': pc(s.end) } as CSSProperties}><i className="rest" /><i className="read" /><i className="grip" />
        <input type="range" min={0} max={TOTAL} value={p} onChange={e => move(id, +e.target.value)} aria-label={`Position of ${name}`} aria-valuetext={`${p} of ${s.end} events read`} /></div>
      <p className="ev-last">{says(p)}</p>
      <div className="ev-out">{result}<div className="ev-acts"><Button onClick={() => run(id, !s.on[id])}>{s.on[id] ? 'Stop' : 'Resume'}</Button>{action}</div></div>
    </section> }
  return <Figure title="One log, three readers, three positions" illustrative="One invented day, simulated in your browser"
    caption="Resume search and watch S-58. Once it is up to date, delete the index: sales pause, and the same numbers come back. Then send email back to the start and look at “sent twice”."
    controls={<><Player playing={playing} onPlaying={v => { if (v && s.end === TOTAL && ids.every(id => !s.on[id] || s.pos[id] === TOTAL)) setS(fresh()); setPlaying(v) }} onReset={() => { setPlaying(false); setS(fresh()); setSkip(false) }} /><Toggle label="Email skips ids it has handled" checked={skip} onChange={setSkip} /></>}>
    <div className="ev-log" ref={loop}>
      <div className="ev-top"><span><b>The log</b>, {s.end} events</span><ul><li><i className="open" />show put on sale</li><li><i className="sale" />sale, S-58</li><li><i className="refund" />refund, S-58</li><li><i className="sale other" /><i className="refund other" />other shows</li></ul></div>
      <div className="ev-flags" ref={strip}>{flags.map(f => <span key={f.ids.join()} style={{ left: f.left }}>{f.ids.map(i => NAMES[i]).join(', ')}</span>)}</div>
      <div className="ev-stripbox"><Strip end={s.end} />{ids.map(id => <i key={id} style={{ left: pc(s.pos[id]) }} />)}</div>
      <div className="ev-ends"><span>oldest, 09:00</span><span style={{ right: `calc(100% - ${pc(s.end)})` }}>newest, {clock(last)}</span></div>
      {reader('search', 'Search', 'places left for each show', <dl className="ev-shows places">{SHOWS.map((w, i) => { const v = found[i], off = v !== truth[i], lies = i === 0 && !s.on.search && !!v && truth[0] === 0
        return <div key={w.id} data-bad={lies || undefined} data-busy={(off && s.on.search) || undefined}><dt>{w.id}</dt><dd>{v ?? '–'}</dd><small>{s.rebuild?.same ? `before: ${truth[i]}` : off ? `really ${truth[i]}` : 'correct'}</small></div> })}</dl>, <Button onClick={() => again('search', { rebuild: { same: s.pos.search === s.end, done: false } })}>Delete the index</Button>)}
      {reader('email', 'Email', 'a notice to the venue for each sale', <dl className="ev-shows"><div><dt>notices sent</dt><dd>{s.sent.size + s.twice}</dd></div><div data-bad={s.twice > 0 || undefined}><dt>sent twice</dt><dd>{s.twice}</dd></div></dl>, <Button onClick={() => again('email')}>Back to the start</Button>)}
      {reader('money', 'Accounting', 'owed to the venues', <dl className="ev-shows"><div><dt>total</dt><dd>{pounds(owed(s.pos.money))}</dd></div></dl>)}
      {s.added ? reader('town', 'New: sales by town', 'nobody planned this one', <dl className="ev-shows">{byTown(s.pos.town).map((v, i) => <div key={i}><dt>{TOWNS[i]}</dt><dd>{pounds(v)}</dd></div>)}</dl>)
        : <Button className="ev-add" onClick={() => { setS(o => ({ ...o, added: true })); setPlaying(true) }}>Add a reader: sales by town</Button>}
      <p className="ev-note">You can drag a bar’s end back to an older entry. That also takes the reader’s result back to that point, except for notices already sent.</p>
    </div>
  </Figure>
}
