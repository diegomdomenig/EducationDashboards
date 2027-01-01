import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Check, Power, RotateCcw, Ticket, X, Zap } from 'lucide-react'
import { Button, Figure, Segmented, Toggle, useWidth } from '@/ui'
import './storage.css'

type Step = 'change' | 'append' | 'half' | 'flush' | 'reply' | 0 | 1 | 2
type Phase = 'run' | 'cut' | 'back'
const LABEL: Record<Step, string> = { change: 'Change pages in memory', append: 'Add records to log', half: 'Flush, half done', flush: 'Flush done', reply: 'Reply “saved”', 0: 'Table page to disk', 1: 'Ticket index to disk', 2: 'Order index to disk' }
const PAGES = [
  { name: 'Tickets table', at: 'Page 444', old: ['17748  7A', '17749  3F'], add: '17750  14C' },
  { name: 'Index on ticket id', at: 'Page 60', old: ['17748 → 444', '17749 → 444'], add: '17750 → 444' },
  { name: 'Index on order_id', at: 'Page 61', old: ['9039 → 444', '9040 → 444'], add: '9041 → 444' },
]
const RECORDS = ['add to table', 'add to ticket index', 'add to order index']

const steps = (log: boolean, early: boolean): Step[] => log
  ? early ? ['change', 'append', 'reply', 'half', 'flush', 0, 1, 2] : ['change', 'append', 'half', 'flush', 'reply', 0, 1, 2]
  : early ? ['change', 'reply', 0, 1, 2] : ['change', 0, 1, 2, 'reply']

/** What is where after step i, while the power is on. */
const world = (s: Step[], i: number) => {
  const done = new Set(s.slice(0, i + 1))
  return { disk: [0, 1, 2].map(p => done.has(p as Step)), logMem: done.has('append'), logDisk: done.has('flush') ? 4 : done.has('half') ? 2 : 0, torn: done.has('half') && !done.has('flush'), told: done.has('reply') }
}
type Tone = 'good' | 'bad' | 'none' | 'safe'
/** The outcome once the machine has started again, worked out from what was on disk. */
const outcome = (s: Step[], i: number): { tone: Tone; head: string; text: string; disk: boolean[]; told: boolean } => {
  const w = world(s, i), disk = w.logDisk === 4 ? [true, true, true] : w.disk, n = disk.filter(Boolean).length, r = { disk, told: w.told }
  if (n && n < 3) return { ...r, tone: 'bad', head: 'Damaged data', text: `The table has the ticket. ${n === 1 ? 'Neither index lists' : 'The order index does not list'} it${w.told ? ', and Ana was told “saved”' : ''}.` }
  if (!n) return w.told ? { ...r, tone: 'bad', head: 'False promise', text: 'Ana was told “saved”, and there is no ticket.' } : { ...r, tone: 'none', head: 'Nothing happened', text: 'There is no ticket, and Ana was told of none. The data is whole.' }
  return w.told ? { ...r, tone: 'good', head: 'Promise kept', text: 'Ana was told “saved”, and the ticket is there.' } : { ...r, tone: 'safe', head: 'Safe but unannounced', text: 'The ticket exists and the data is whole. Ana has not heard.' }
}
const Icon = ({ tone }: { tone: Tone }) => tone === 'good' ? <Check size={15} strokeWidth={2.6} /> : tone === 'bad' ? <X size={15} strokeWidth={2.6} /> : tone === 'safe' ? <Ticket size={15} /> : null

function Page({ k, on, has, lost, lit }: { k: number; on: string; has: boolean; lost?: boolean; lit?: boolean }) {
  const p = PAGES[k]
  return <div className={`cp-page ${lit ? 'lit' : ''}`}>
    <div className="cp-ph"><b>{p.name}</b><span>{on === 'disk' ? p.at : 'In memory'}</span></div>
    {p.old.map(o => <code key={o}>{o}</code>)}<code data-slot={on === 'disk' ? k : undefined} className={has ? 'new' : lost ? 'lost' : 'gap'}>{has ? p.add : lost ? 'missing' : '\u00a0'}</code>
  </div>
}
function Strip({ n, torn, reading, applied }: { n: number; torn?: boolean; reading?: number; applied?: number }) {
  return <div className="cp-log"><span className="cp-lname">Log</span><div className="cp-cells">
    <i className="old" /><i className="old" />
    {RECORDS.map((r, k) => <i key={r} data-rec={k} className={`${k < n ? 'rec' : torn && k === n ? 'torn' : 'none'} ${reading === k ? 'read' : ''}`}><span>{k < n ? r : torn && k === n ? 'cut off' : ''}</span>{applied !== undefined && k < applied && <Check className="cp-applied" size={13} strokeWidth={3} aria-label="applied" />}</i>)}
    <i className={n === 4 ? 'commit' : 'none'}><span>{n === 4 && 'commit'}</span></i>
  </div></div>
}
/** What a search through each index finds after the restart. A broken line is an entry that should lead to the ticket and is not there. */
function Links({ disk, show }: { disk: boolean[]; show: boolean }) {
  const [box, w] = useWidth(), gap = w < 480 ? 6 : 14, c = (k: number) => (w - 2 * gap) / 3 * (k + .5) + gap * k, ticket = disk[0]
  return <div ref={box} className="cp-links" style={{ visibility: show ? 'visible' : 'hidden' }}>
    <svg width={w} height={34} aria-hidden="true">{ticket && [1, 2].map(k => { const y = k === 1 ? 14 : 28, x = c(0) + (k === 1 ? 10 : -10), stop = (c(k) + c(k - 1)) / 2
      return disk[k] ? <g key={k}><path className="ok" d={`M${c(k)} 0V${y}H${x}V5`} /><path className="tip" d={`M${x} 0l5 8h-10z`} /></g>
        : <g key={k}><path className="broken" d={`M${c(k)} 0V${y}H${stop + 9}`} /><path className="cross" d={`M${stop - 5} ${y - 5}l10 10m0 -10l-10 10`} /></g> })}</svg>
    <div><span>Search by index</span>{['Ticket 17750', 'Order 9041'].map((n, k) => <span key={n} className={ticket && !disk[k + 1] ? 'bad' : ''}>{n}: <b>{disk[k + 1] ? 'found' : ticket ? 'not found' : 'none'}</b></span>)}</div>
  </div>
}

export function CutThePower() {
  const [log, setLog] = useState(false), [early, setEarly] = useState(false), [i, setI] = useState(1), [phase, setPhase] = useState<Phase>('back'), [r, setR] = useState(3)
  const [tried, setTried] = useState<Record<string, true>>({ 'false-false-1': true }), scene = useRef<HTMLElement>(null), fly = useRef<HTMLElement>(null)
  const s = steps(log, early), w = world(s, i), end = outcome(s, i), key = (k: number, l = log, e = early) => `${l}-${e}-${k}`
  const replaying = phase === 'back' && w.logDisk === 4 && r < 3, over = phase === 'back' && !replaying
  useEffect(() => { if (!replaying) return; const t = setTimeout(() => setR(r + 1), 950); return () => clearTimeout(t) }, [replaying, r])
  // The record being read travels from the log to its page.
  useLayoutEffect(() => {
    const el = fly.current, box = scene.current; if (!replaying || !el || !box || w.disk[r] || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const o = box.getBoundingClientRect(), a = box.querySelector(`[data-rec="${r}"]`)!.getBoundingClientRect(), b = box.querySelector(`[data-slot="${r}"]`)!.getBoundingClientRect()
    const at = (q: DOMRect) => ({ left: `${q.left - o.left}px`, top: `${q.top - o.top}px`, width: `${q.width}px`, height: `${q.height}px` })
    const run = el.animate([{ ...at(a), opacity: 1 }, { ...at(b), opacity: 1, offset: .85 }, { ...at(b), opacity: 1 }], { duration: 950, easing: 'ease-in-out' })
    return () => run.cancel()
  }, [replaying, r])
  /** After a restart, choosing another step shows the outcome of a cut there. Otherwise it shows the running machine. */
  const go = (k: number) => { setI(k); if (phase === 'back') { setR(3); setTried({ ...tried, [key(k)]: true }) } else { setPhase('run'); setR(0) } }
  const store = (l: boolean) => { setLog(l); setI(steps(l, early).indexOf(l ? 'flush' : 'reply')); setPhase('run'); setR(0) }
  const hasten = (e: boolean) => { const k = steps(log, e).indexOf(e ? 'reply' : s[i]); setEarly(e); setI(k); if (phase === 'back') { setR(3); setTried({ ...tried, [key(k, log, e)]: true }) } else { setPhase('run'); setR(0) } }
  const act = () => { setR(0); if (phase === 'run') setPhase('cut'); else if (phase === 'cut') { setPhase('back'); setTried({ ...tried, [key(i)]: true }) } else setPhase('run') }
  const all = () => { setTried({ ...tried, ...Object.fromEntries(s.map((_, k) => [key(k), true])) }); setPhase('back'); setR(3) }
  const arrow = (e: KeyboardEvent<HTMLOListElement>) => { const k = i + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0); if (k === i || k < 0 || k >= s.length) return; e.preventDefault(); go(k); e.currentTarget.querySelectorAll('button')[k].focus() }
  const disk = w.disk.map((d, k) => d || (phase === 'back' && w.logDisk === 4 && k < r)), told = w.told, edge = s.indexOf('flush'), full = s.every((_, k) => tried[key(k)])
  const line = phase === 'run' ? 'Running. The power is on.' : phase === 'cut' ? 'No power. Whatever was only in memory is gone.'
    : replaying ? (w.disk[r] ? `Reading the log: “${RECORDS[r]}” is on its page already.` : `Reading the log: “${RECORDS[r]}”.`)
    : log ? w.logDisk === 4 ? 'Running again. The commit record was there, so the change is complete.' : w.logDisk ? 'Running again. No commit record was found, so the change does not count.' : 'Running again. The log on disk has no trace of this change.'
    : end.disk.every(Boolean) ? 'Running again. All three pages were written.' : end.disk.some(Boolean) ? 'Running again. The database does not notice the gap. The red marks are for us.' : 'Running again. The pages are as they were before.'
  return <Figure title="Cut the power after any step" illustrative="Computed from the rules; invented ticket"
    caption="Click through the steps and look for a safe place to stop. Then switch the log on, cut the power and restart. Last, let the server reply early and see which kind of harm comes back."
    controls={<><Segmented label="Storage" value={log ? 'log' : 'no'} onChange={v => store(v === 'log')} options={[{ value: 'no', label: 'Pages only' }, { value: 'log', label: 'Log first, then pages' }]} /><Toggle label="Reply early" checked={early} onChange={hasten} /></>}>
    <div className={`cp ${log ? 'with-log' : ''}`}>
      <div className="cp-track">
        {log && <div className={`cp-edge ${full ? 'on' : ''}`} style={{ left: `${100 * edge / s.length}%` }} aria-hidden={!full}><span>no ticket</span><span>ticket exists</span></div>}
        <ol className="cp-steps" onKeyDown={arrow} style={{ gridTemplateColumns: `repeat(${s.length}, minmax(0, 1fr))` }}>{s.map((x, k) => { const o = outcome(s, k), t = tried[key(k)]
          return <li key={x}><button type="button" aria-current={k === i ? 'step' : undefined} aria-label={`Step ${k + 1}: ${LABEL[x]}${t ? `. After a cut here: ${o.head}` : ''}`} className={k <= i ? 'past' : ''} onClick={() => go(k)}><span className={`cp-dot ${t ? o.tone : ''}`}>{t ? <Icon tone={o.tone} /> : k + 1}</span><em>{LABEL[x]}</em></button></li> })}</ol>
        <p className="cp-now">Step {i + 1} of {s.length}: <b>{LABEL[s[i]]}</b></p>
      </div>
      <div className="cp-act"><Button primary className="cp-main" onClick={act}>{phase === 'run' ? <><Zap size={16} />Cut the power here</> : phase === 'cut' ? <><Power size={16} />Start the machine</> : <><RotateCcw size={16} />Undo the cut</>}</Button><Button onClick={all}>Cut after every step</Button><p aria-live="polite">{line}</p></div>
      <div className="cp-scene">
        <div className="cp-side">
          <div className={`cp-ana ${told ? 'told' : ''}`}><span>Ana’s screen</span><b>{told ? 'Saved' : phase === 'run' ? 'Buying…' : 'No answer'}</b><em>{told ? 'Ticket for 14C' : 'Seat 14C'}</em></div>
          <div className={`cp-end ${over ? end.tone : 'wait'}`} aria-live="polite">{over ? <><b>{end.head}</b><p>{end.text}</p></> : <p>{phase === 'run' ? 'The outcome appears after a cut and a restart.' : phase === 'cut' ? 'Start the machine to see what is left.' : 'Recovering…'}</p>}</div>
        </div>
        <div className={`cp-machine ${phase}`}>
          <section className="cp-mem"><h5>Memory <span>{phase === 'run' ? 'needs power' : phase === 'cut' ? 'emptied by the cut' : 'empty after the cut'}</span></h5>
            {phase !== 'back' && <div className="cp-held"><div className="cp-pages">{PAGES.map((_, k) => <Page key={k} k={k} on="memory" has />)}</div>{log && <Strip n={w.logMem ? 4 : 0} />}</div>}
          </section>
          <section className="cp-disk" ref={scene}><h5>Disk <span>keeps its contents</span></h5>
            <div className="cp-pages">{PAGES.map((_, k) => <Page key={k} k={k} on="disk" has={disk[k]} lost={over && end.disk.some(Boolean) && !disk[k]} lit={replaying && r === k || (phase === 'run' && s[i] === k)} />)}</div>
            {phase === 'back' && <Links disk={disk} show={over} />}
            {log && <Strip n={w.logDisk} torn={w.torn} reading={replaying ? r : undefined} applied={phase === 'back' && w.logDisk === 4 ? r : undefined} />}
            <b className="cp-fly" ref={fly} aria-hidden="true">{RECORDS[r]}</b>
          </section>
        </div>
      </div>
    </div>
  </Figure>
}
