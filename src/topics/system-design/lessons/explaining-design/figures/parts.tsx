import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { LessonLink } from '@/ui'
import { claim, KINDS, type Kind } from './document'

/** Sets the colour of a claim from what the claim rests on. */
export const tone = (k: Kind) => ({ ['--c' as string]: KINDS[k].color })
/** The reason behind one claim. */
export function Reason({ id }: { id: string }) {
  const c = claim(id)
  return <div className="ed-note" style={tone(c.kind)}><b>{KINDS[c.kind].name}</b><p>{c.note}</p>{c.sum && <p className="sum">{c.sum}</p>}{c.lesson && <p className="link"><LessonLink id={c.lesson} /></p>}</div>
}
/** The legend: what each colour means. */
export const Key = ({ only = [], children }: { only?: Kind[]; children?: ReactNode }) => <ul className="ed-key">{(Object.keys(KINDS) as Kind[]).map(k => <li key={k} style={tone(k)} data-dim={only.length > 0 && !only.includes(k)}><i />{KINDS[k].name}</li>)}{children}</ul>

/** Puts the reason in a column at the right, level with the chosen line. */
export function Beside({ pick, children }: { pick: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), side = useRef<HTMLDivElement>(null), [y, setY] = useState(0)
  useLayoutEffect(() => {
    const put = () => { const b = box.current, s = side.current, at = b?.querySelector(`[data-claim="${pick}"]`); if (!b || !s || !at) return
      setY(Math.max(0, Math.min(at.getBoundingClientRect().top - b.getBoundingClientRect().top - 4, b.offsetHeight - s.offsetHeight))) }
    put(); const ro = new ResizeObserver(put); ro.observe(box.current!); return () => ro.disconnect()
  }, [pick])
  return <div className="ed-beside" ref={box}>{children}<div className="ed-side"><div ref={side} style={{ transform: `translateY(${y}px)` }} aria-live="polite"><Reason id={pick} /></div></div></div>
}

/** Choosing a line opens its reason and closes another, so the page would jump. This keeps the chosen line where it was clicked. */
export function useSteadyPick(first: string) {
  const [pick, set] = useState(first), held = useRef<{ el: Element; top: number } | null>(null)
  useLayoutEffect(() => { const h = held.current; held.current = null
    if (h) window.scrollBy({ top: h.el.getBoundingClientRect().top - h.top, behavior: 'instant' }) }, [pick])
  const choose = (id: string, el?: Element) => { held.current = el && id !== pick ? { el, top: el.getBoundingClientRect().top } : null; set(id) }
  return [pick, choose] as const
}
