import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react'

export function Button({ primary, className = '', ...p }: React.ComponentProps<'button'> & { primary?: boolean }) {
  return <button type="button" className={`btn ${primary ? 'primary' : ''} ${className}`} {...p} />
}

export function Slider({ label, value, onChange, min, max, step = 1, format = String }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; step?: number; format?: (v: number) => string }) {
  const id = useId()
  return <div className="slider"><label htmlFor={id}>{label}</label><output htmlFor={id}>{format(value)}</output>
    <input id={id} type="range" {...{ min, max, step, value }} aria-valuetext={format(value)} style={{ ['--p' as string]: `${100 * (value - min) / (max - min)}%` }} onChange={e => onChange(+e.target.value)} /></div>
}

/** Choose one of a few options. */
export function Segmented<T extends string | number>({ label, options, value, onChange }: { label: string; options: readonly { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return <div className="seg-wrap"><span className="seg-label">{label}</span><div className="seg" role="group" aria-label={label}>{options.map(o => <button type="button" key={o.value} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>)}</div></div>
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return <label className="toggle"><input type="checkbox" role="switch" checked={checked} onChange={e => onChange(e.target.checked)} /><i />{label}</label>
}

/** Play / pause / reset for simulations. */
export function Player({ playing, onPlaying, onReset }: { playing: boolean; onPlaying: (p: boolean) => void; onReset?: () => void }) {
  return <div className="player"><Button onClick={() => onPlaying(!playing)}>{playing ? <Pause size={15} /> : <Play size={15} />}{playing ? 'Pause' : 'Play'}</Button>{onReset && <Button aria-label="Reset" onClick={onReset}><RotateCcw size={15} />Reset</Button>}</div>
}

/**
 * Walk through a process one step at a time. Put it inside a Figure.
 * <Stepper steps={[{ title, text }]}>{i => <Drawing step={i} />}</Stepper>
 */
export function Stepper({ steps, children }: { steps: { title: string; text: ReactNode }[]; children: (i: number) => ReactNode }) {
  const [i, setI] = useState(0), box = useRef<HTMLDivElement>(null), [h, setH] = useState(0)
  // Reserve the height of the longest step so the page does not jump.
  useEffect(() => {
    const el = box.current!, f = () => setH(Math.max(...[...el.querySelectorAll('.step-ghost')].map(e => (e as HTMLElement).offsetHeight)))
    const ro = new ResizeObserver(f); ro.observe(el); f(); return () => ro.disconnect()
  }, [steps])
  return <div className="stepper" onKeyDown={e => { if ((e.target as HTMLElement).tagName === 'INPUT') return; if (e.key === 'ArrowRight') setI(Math.min(i + 1, steps.length - 1)); if (e.key === 'ArrowLeft') setI(Math.max(i - 1, 0)) }}>
    <div>{children(i)}</div>
    <div className="step-bar"><Button aria-label="Previous step" disabled={i === 0} onClick={() => setI(i - 1)}><ChevronLeft size={16} /></Button>
      <div className="step-dots">{steps.map((s, k) => <button type="button" key={k} aria-label={`Step ${k + 1}: ${s.title}`} aria-current={k === i} onClick={() => setI(k)} />)}</div>
      <Button primary={i < steps.length - 1} disabled={i === steps.length - 1} onClick={() => setI(i + 1)}>Next step<ChevronRight size={16} /></Button></div>
    <div className="step-text" ref={box} style={{ minHeight: h || undefined }}>
      <div aria-live="polite"><b>{i + 1}. {steps[i].title}</b><div>{steps[i].text}</div></div>
      {steps.map((s, k) => <div className="step-ghost" aria-hidden inert key={k}><b>{k + 1}. {s.title}</b><div>{s.text}</div></div>)}
    </div>
  </div>
}
