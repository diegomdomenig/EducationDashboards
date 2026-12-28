import { Fragment, useEffect, useRef, useState } from 'react'
import { Button, Figure, Toggle, prefersReducedMotion } from '@/ui'
import { large } from './data'
import { Step, pct, show, sum, sumTo } from './shared'

const N = large.length, bytes = (n: number) => new TextEncoder().encode(large.slice(0, n).map(r => r[0]).join('')).length
/** Places where the reader guesses. Labels complete the word where the token is only its beginning. */
const STOPS: { at: number; ask: string; options: string[]; truth: string }[] = [
  { at: 16, ask: 'What did he do?', options: ['replied', 'factored', 'said', 'answered'], truth: 'factored' },
  { at: 42, ask: 'One to each what?', options: ['factor', 'exponent', 'of', 'power'], truth: 'exponent' },
  { at: 48, ask: 'Which digit starts the product?', options: ['2', '3', '4', '5'], truth: '4' },
  { at: 54, ask: 'Which digit comes next?', options: ['1', '2', '5', '6'], truth: '2' },
  { at: 57, ask: 'What is the first digit of the result?', options: ['1', '2', '4'], truth: '2' },
  { at: 60, ask: 'How does the next sentence start?', options: ['How', 'She', 'Ingrid', 'What'], truth: 'Ingrid' },
  { at: 86, ask: 'What is the result?', options: ['2', '3', '6', '9'], truth: '9' },
]
const context = (i: number) => { const s = large.slice(0, i).map(r => r[0]).join('').trimEnd(); return s.length > 26 ? `… ${s.slice(-26).replace(/^\S*\s/, '')}` : s }

const TOP = 25, DEAREST = new Set(large.map((_, i) => i).sort((a, b) => large[b][1] - large[a][1]).slice(0, TOP))
const SHARE = sum([...DEAREST].map(i => large[i][1])) / sumTo(large, N)
/** Tokens grouped into unbreakable words, so a line never ends inside one. */
const WORDS = large.reduce<number[][]>((a, [t], i) => { if (!i || t.startsWith(' ') || large[i - 1][0] === ' ') a.push([i]); else a.at(-1)!.push(i); return a }, [])

/** The model's prediction at position i. */
function Prediction({ i, pick }: { i: number; pick?: string }) {
  const [tok, bits, , , top] = large[i], p = 2 ** -bits
  const list = top.map(([t, q]) => ({ t: show(t), q: t === tok ? p : q, y: t === tok, o: false }))
  if (!top.some(t => t[0] === tok)) list.push({ t: show(tok), q: p, y: true, o: false })
  list.push({ t: 'all others', q: Math.max(0, 1 - list.reduce((a, b) => a + b.q, 0)), y: false, o: true })
  const at = STOPS.find(s => s.at === i), yours = (r: typeof list[number]) => !!pick && !r.o && (r.y ? pick === at?.truth : pick === r.t)
  return <div className="ntp-dist">{list.map((r, k) => <Fragment key={k}>
    <span className={`l ${r.y ? 'y' : ''}`}>{r.t}{yours(r) && ' (you)'}</span>
    <span className="track"><i className={r.y ? 'y' : r.o ? 'o' : ''} style={{ width: `${100 * r.q}%`, minWidth: r.y ? 2 : 0 }} /></span>
    <em className={r.y ? 'y' : ''}>{pct(r.q)}</em></Fragment>)}</div>
}

export function PassageCost() {
  const [shown, setShown] = useState(15), [target, setTarget] = useState(15), [sel, setSel] = useState(7)
  const [stop, setStop] = useState(0), [picks, setPicks] = useState<Record<number, string>>({}), [answered, setAnswered] = useState(false), [few, setFew] = useState(false)
  const next = useRef<HTMLButtonElement>(null)
  const done = shown === N && target === N
  // Between stops the text fills in token by token.
  useEffect(() => {
    if (shown >= target) return
    if (prefersReducedMotion()) { setShown(target); return }
    const id = setTimeout(() => setShown(shown + 1), 55); return () => clearTimeout(id)
  }, [shown, target])
  useEffect(() => { if (answered) next.current?.focus({ preventScroll: true }) }, [answered])
  useEffect(() => { if (target === N && shown === N) setSel(54) }, [target, shown])
  const s = STOPS[stop], ready = !!s && shown === s.at && !answered, cur = Math.min(sel, shown - 1)
  const pick = (o: string) => { setPicks({ ...picks, [stop]: o }); setShown(s.at + 1); setTarget(s.at + 1); setSel(s.at); setAnswered(true) }
  const go = () => { setAnswered(false); setStop(stop + 1); setTarget(STOPS[stop + 1]?.at ?? N) }
  const all = () => { setAnswered(false); setSel(54); setStop(STOPS.length); setShown(N); setTarget(N) }
  const move = (e: React.KeyboardEvent, i: number) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(i) }
    if (!d) return
    e.preventDefault(); const j = Math.max(0, Math.min(shown - 1, i + d)); setSel(j)
    ;(e.currentTarget.closest('.ntp-sky')!.querySelector(`[data-i="${j}"]`) as HTMLElement)?.focus()
  }
  const [tok, bits, , rank] = large[cur], guess = picks[STOPS.findIndex(x => x.at === cur)], right = STOPS.filter((x, k) => picks[k] === x.truth).length
  const token = (i: number) => {
    const [t, b] = large[i], lead = t.length > 1 && t.startsWith(' '), text = lead ? t.slice(1) : t, read = i < shown, stop = !read && STOPS.some(x => x.at === i), on = read && i === cur
    const col = stop ? <span className={`q ${ready && i === shown ? 'now' : ''}`}>?</span> : <span className="col" style={{ ['--b' as string]: Math.max(.35, b), background: !read ? undefined : on ? 'var(--accent)' : `color-mix(in oklab, var(--seq-hi) ${Math.min(100, 30 + b / 12 * 70)}%, var(--seq-lo))` }}>{read && (on || b >= 7) && <small>{on ? b.toFixed(1) : b.toFixed(0)}</small>}</span>
    return <Fragment key={i}>{read
      ? <span data-i={i} role="button" tabIndex={i === cur ? 0 : -1} aria-pressed={on} aria-label={`${show(t)}, ${b.toFixed(1)} bits`} className={`t ${on ? 'on' : ''} ${done && few && !DEAREST.has(i) ? 'dim' : ''}`} onClick={() => setSel(i)} onKeyDown={e => move(e, i)}>{text}{col}</span>
      : <span className={`t hid ${stop ? 'stop' : ''}`} aria-hidden>{text}{col}</span>}</Fragment>
  }
  return <Figure title="What one passage costs, token by token" source={{ label: 'our measurement of Qwen2.5 1.5B', url: 'https://huggingface.co/Qwen/Qwen2.5-1.5B' }}
    caption="Guess at the seven question marks, then select any token to see what the model expected there. Notice the 2 after 4 × 3 ×: the page has already settled it, and the model still pays.">
    <div className="ntp-row ntp-top"><span>{done && few ? <><b>{TOP} of {N} tokens</b> carry <b>{pct(SHARE)}</b> of the bits</> : <>Read so far: <b>{sumTo(large, shown).toFixed(0)} bits</b>, against {(8 * bytes(shown)).toLocaleString('en-US')} for the raw text</>}</span>
      {done ? <Toggle label={`Only the ${TOP} most expensive`} checked={few} onChange={setFew} /> : <span>Column height: bits the model pays for the token</span>}</div>
    <p className="ntp-sky">{WORDS.map(w => <Fragment key={w[0]}>{large[w[0]][0].length > 1 && large[w[0]][0].startsWith(' ') && ' '}<span className="w">{w.map(token)}</span></Fragment>)}</p>
    <div className="ntp-two">
      {ready ? <>
        <div aria-live="polite"><p className="ntp-h">{s.ask}<small>Question {stop + 1} of {STOPS.length}, after “{context(s.at)}”</small></p><button type="button" className="ntp-link" onClick={all}>Reveal all</button></div>
        <div className="ntp-opts">{s.options.map(o => <Button key={o} onClick={() => pick(o)}>{o}</Button>)}</div>
      </> : <>
        <div aria-live={answered ? 'polite' : undefined}>
          <div className="ntp-hrow"><p className="ntp-h">“{show(tok)}” cost {bits.toFixed(bits < .1 ? 2 : 1)} bits<small>{cur ? <>after “{context(cur)}”</> : 'at the start, given nothing'}</small></p><Step what="token" i={cur} max={shown - 1} onChange={setSel} /></div>
          <p className="ntp-cost">{guess && <>You chose {guess}. </>}It was {rank === 1 ? 'the model’s first choice' : `number ${rank.toLocaleString('en-US')} on the model’s list`}.{done && Object.keys(picks).length === STOPS.length && <> Over the seven questions you had {right} right, and the model’s first choice {STOPS.filter(x => large[x.at][3] === 1).length}.</>}</p>
          {!done && <div className="ntp-act"><button type="button" ref={next} className="btn primary" disabled={shown < target} onClick={answered ? go : () => setTarget(STOPS[0].at)}>{answered ? 'Continue reading' : 'Read on, and guess'}</button><button type="button" className="ntp-link" onClick={all}>Reveal all</button></div>}
        </div>
        <Prediction i={cur} pick={guess} />
      </>}
    </div>
  </Figure>
}
