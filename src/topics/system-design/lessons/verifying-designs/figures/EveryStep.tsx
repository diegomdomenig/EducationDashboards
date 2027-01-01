import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { Button, Figure, Toggle, useWidth } from '@/ui'
import { Lanes, latest, PlayBar, usePlay } from '../../../shared/lanes'
import { CASES, OUTSIDE, purchase, STEPS, type Case, type Kind, type Outcome } from './purchase'
import './verifying.css'

const KINDS: [Kind, string][] = [['twice', 'Request arrives twice'], ['lost', 'Reply late or lost'], ['before', 'Crash before the effect or commit'], ['after', 'Crash after it, before the record']]
const id = (c: Case) => `${c.step}-${c.kind}`, FIRST: Case = { step: 1, kind: 'after' }
const title = ({ step, kind }: Case) => `${STEPS[step]}: ${{ twice: 'the request arrives twice', lost: 'the reply is lost', before: OUTSIDE[step] ? 'crash before it' : 'crash before the commit', after: 'crash after it, before the record' }[kind]}`
const result = (o: Outcome) => !o.p2 ? 'P2 broken' : !o.p3 ? 'P3 broken' : o.emails > 1 ? 'hold, 2 emails' : o.ticket && !o.emails ? 'hold, no email' : 'hold'

export function EveryStep() {
  const [c, setC] = useState(FIRST), [reuse, setReuse] = useState(false), [resume, setResume] = useState(true), [tried, setTried] = useState<string[]>([id(FIRST)])
  const [ref, width] = useWidth(790), narrow = width < 560, box = useRef<HTMLDivElement>(null)
  const all = useMemo(() => Object.fromEntries(CASES.map(x => [id(x), purchase(x, { reuse, resume }, narrow)])), [reuse, resume, narrow]), { run, facts, out } = all[id(c)]
  const play = usePlay(run), settled = latest(facts, play.now)?.settled
  // The drawing is wider than the page. Bring the fault into view, close to the names where there is little room.
  useEffect(() => {
    let live = true
    document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
      const v = box.current?.querySelector('.ln-scroll'), svg = v?.querySelector('.ln-in > svg'), fault = [...v?.querySelectorAll('.ln-label text') ?? []].find(e => /^(crashed|lost|second copy)$/.test(e.textContent ?? ''))
      if (live && v && svg) v.scrollLeft = fault ? Math.max(0, fault.getBoundingClientRect().left - svg.getBoundingClientRect().left - (narrow ? 34 : 175)) : 0
    })))
    return () => { live = false }
  }, [run, narrow])
  const done = CASES.filter(x => tried.includes(id(x))), bad = done.filter(x => !all[id(x)].out.ok).length
  const promises: [string, string, boolean, string][] = [['P1', 'one ticket per seat', out.p1, 'cannot fail with one buyer'], ['P2', 'no money without a ticket', out.p2, ''], ['P3', 'no unpaid ticket', out.p3, 'not in the document']]
  return <Figure title="Stop the purchase at every step" illustrative="Computed; only the order of events counts"
    caption="Try all 18 cases. Then let worker B reuse the key and see what changes. Last, stop the takeover: three cases break a promise, and only P3 reports the unpaid ticket."
    controls={<><Toggle label="Another worker takes over" checked={resume} onChange={setResume} /><fieldset className="vs-dep" disabled={!resume}><Toggle label="Worker B reuses the saved key" checked={reuse} onChange={setReuse} /></fieldset></>}>
    <div className="vs" ref={ref}>
      <div className="vs-top"><span><b>{done.length} of 18</b> cases tried, {bad} {bad === 1 ? 'breaks' : 'break'} a promise</span><Button disabled={done.length === CASES.length} onClick={() => setTried(CASES.map(id))}>Try all 18</Button></div>
      <div className="vs-table"><span />{KINDS.map(([k, t]) => <span key={k}>{t}</span>)}
        {STEPS.map((s, step) => <Fragment key={s}><span className="step">{s}</span>{KINDS.map(([kind, t]) => {
          if (kind === 'after' && !OUTSIDE[step]) return <span key={kind} className="none">cannot occur</span>
          const x = { step, kind }, k = id(x), o = all[k].out, seen = tried.includes(k)
          return <button type="button" key={kind} aria-label={`${s}: ${t}${seen ? `. ${result(o)}` : ''}`} aria-pressed={k === id(c)} data-r={seen ? o.ok ? 'ok' : 'bad' : 'new'} onClick={() => { setC(x); if (!seen) setTried([...tried, k]); play.end() }}>{seen ? result(o) : 'try'}</button>
        })}</Fragment>)}</div>
      <p className="vs-case">{title(c)}</p>
      <div ref={box} className="vs-lanes"><Lanes run={run} play={play} /></div>
      <PlayBar play={play} idle="Ana has pressed “Pay”. Worker A begins." />
      <dl className="vs-read">{promises.map(([tag, text, ok, note]) => <div key={tag} style={{ ['--c' as string]: !settled ? 'var(--line-2)' : ok ? 'var(--good)' : 'var(--bad)' }}>
        <dt><b>{tag}</b> {text}</dt><dd>{!settled ? 'not settled yet' : ok ? 'holds' : 'broken'}</dd>{note && <small>{note}</small>}</div>)}</dl>
    </div>
  </Figure>
}
