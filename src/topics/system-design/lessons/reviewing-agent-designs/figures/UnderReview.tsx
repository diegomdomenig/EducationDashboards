import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, RotateCcw, StepForward } from 'lucide-react'
import { Button, Figure, LessonLink, prefersReducedMotion, Segmented, useWidth } from '@/ui'
import { LINES, STEPS, WALK, type Line, type Mark, type Step } from './design'
import { SCENES } from './scenes'
import './review.css'

const lineOf = (n: number) => LINES[n - 1]
const COUNTS: { mark: Mark; one: string; label: string }[] = [{ mark: 'bad', one: 'fault', label: 'faults' }, { mark: 'extra', one: 'part not needed', label: 'parts not needed' }, { mark: 'sound', one: 'odd but sound', label: 'odd but sound' }]

function Scenario({ line, alt, setAlt, k, setK, playing, replay }: { line: Line; alt: boolean; setAlt: (a: boolean) => void; k: number; setK: (k: number) => void; playing: boolean; replay: () => void }) {
  const told = alt ? line.other : line.written, Scene = SCENES[line.n]
  return <section className="rv-scene" aria-label={`Scenario for line ${line.n}`}>
    <h5>{line.ask}</h5>
    <Segmented label="Version" value={alt ? 'alt' : 'written'} onChange={v => setAlt(v === 'alt')} options={[{ value: 'written', label: 'as written' }, { value: 'alt', label: line.alt }]} />
    <svg viewBox="0 0 400 236" role="img" aria-label={told.slice(0, k).join(' ')}><Scene k={k} alt={alt} /></svg>
    <ol className="rv-told">{told.map((s, i) => <li key={i} className={i >= k ? 'later' : i === k - 1 ? 'now' : ''}>{s}</li>)}</ol>
    <div className="rv-play"><Button onClick={replay}><RotateCcw size={15} />Replay</Button><Button disabled={k >= told.length || playing} onClick={() => setK(k + 1)}><StepForward size={15} />Step</Button><Button disabled={k <= 1 || playing} onClick={() => setK(1)}>To the start</Button></div>
    <p className={`rv-verdict ${alt ? 'sound' : line.mark} ${k >= told.length ? '' : 'later'}`} aria-hidden={k < told.length}><b>{line.mark === 'sound' ? 'Why the line is sound' : !alt ? line.says : line.mark === 'bad' ? 'The repair' : 'Without the part'}</b> {alt ? line.verdict : line.why ?? line.verdict} <span>More in {line.lessons.map((l, i) => <span key={l}>{i > 0 && ' and '}<LessonLink id={l} /></span>)}.</span></p>
  </section>
}

export function UnderReview() {
  const [step, setStep] = useState<Step>('promises'), [open, setOpen] = useState(4), [alt, setAltOnly] = useState(false)
  const [seen, setSeen] = useState<number[]>([4]), [k, setK] = useState(4), [playing, setPlaying] = useState(false), [box, W] = useWidth(868), narrow = W < 600
  const line = lineOf(open), last = (alt ? line.other : line.written).length, moved = useRef(false), held = useRef<number | null>(null), list = useRef<HTMLOListElement>(null)
  useEffect(() => { if (!playing) return; if (k >= last) { setPlaying(false); return } const t = setTimeout(() => setK(k + 1), 1150); return () => clearTimeout(t) }, [playing, k, last])
  const play = (n: number, a: boolean) => { const end = (a ? lineOf(n).other : lineOf(n).written).length, still = prefersReducedMotion(); setK(still ? end : 1); setPlaying(!still) }
  const rowTop = (n: number) => list.current?.querySelector(`[data-n="${n}"]`)?.getBoundingClientRect().top ?? null
  const pick = (n: number) => { held.current = rowTop(n); setOpen(n); setAltOnly(false); setStep(lineOf(n).step); setSeen(s => s.includes(n) ? s : [...s, n]); play(n, false) }
  const next = WALK.find(n => !seen.includes(n)) ?? WALK[(WALK.indexOf(open) + 1) % WALK.length]
  // On a phone the scenario above closes as the next one opens. Keep the chosen line where it was.
  useLayoutEffect(() => { const before = held.current, now = rowTop(open); held.current = null; if (narrow && !moved.current && before !== null && now !== null) scrollBy({ top: now - before, behavior: 'instant' }) }, [open, narrow])
  // On a phone the scenario opens under its line, so bring that line into view when the review moves on.
  useEffect(() => { if (moved.current && narrow) list.current?.querySelector(`[data-n="${open}"]`)?.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' }); moved.current = false }, [open, narrow])
  const scene = <Scenario line={line} alt={alt} setAlt={a => { setAltOnly(a); play(open, a) }} k={Math.min(k, last)} setK={setK} playing={playing} replay={() => play(open, alt)} />
  const shown = LINES.filter(l => l.n < 12 || step === 'absences' || seen.includes(12))
  return <Figure title="Twelve lines that read equally well" illustrative="Constructed design, not the output of an agent"
    caption="Choose a line to see what happens to it, then switch to the other version. Compare the wording of a faulty line with that of a sound one."
    controls={<Segmented label="Step of the review" value={step} options={STEPS} onChange={s => { moved.current = true; pick(WALK.find(n => lineOf(n).step === s)!) }} />}>
    <div ref={box} className={`rv ${narrow ? 'narrow' : ''}`}>
      <div className="rv-doc"><header><b>{STEPS.find(s => s.value === step)!.about}</b></header>
        <ol ref={list}>{shown.map(l => <li key={l.n} data-n={l.n} className={`${l.step === step ? 'lit' : 'dim'} ${l.n === open ? 'open' : ''} ${l.n === 12 ? 'blank' : ''}`}>
          <button type="button" aria-pressed={l.n === open} onClick={() => pick(l.n)}><i>{l.n}</i><span>{l.text}</span>{seen.includes(l.n) && <em className={l.mark}>{l.says}</em>}</button>{narrow && l.n === open && scene}</li>)}</ol>
      </div>
      {!narrow && scene}
    </div>
    <div className="rv-foot"><p aria-live="polite"><b>{seen.length} of 12 examined:</b> {COUNTS.map(c => { const n = seen.filter(x => lineOf(x).mark === c.mark).length; return n ? <span key={c.mark} className={c.mark}>{n} {n === 1 ? c.one : c.label}</span> : null })}</p>
      <Button primary onClick={() => { moved.current = true; pick(next) }}>Next in the review: line {next}<ArrowRight size={15} /></Button></div>
  </Figure>
}
