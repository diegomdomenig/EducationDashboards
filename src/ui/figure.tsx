import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useTheme } from '../app/store'
import { Rich } from './text'

type FigureProps = {
  /** states what to see, sentence case, no "Figure 1" */
  title: string
  /** what to notice and why it matters; supports $math$, *emphasis*, `code` */
  caption?: string
  /** required when numbers are schematic or simulated */
  illustrative?: boolean | string
  source?: { label: string; url: string }
  /** controls sit in a row above the drawing */
  controls?: ReactNode
  /** limit to the text column instead of the wider figure column */
  narrow?: boolean
  children: ReactNode
}
export function Figure({ title, caption, illustrative, source, controls, narrow, children }: FigureProps) {
  return <figure className={`figure ${narrow ? 'narrow' : ''}`} data-figure={title}>
    <div className="fig-head"><h4>{title}</h4>{illustrative && <span className="tag">{typeof illustrative === 'string' ? illustrative : 'Illustrative numbers'}</span>}</div>
    {controls && <div className="fig-controls">{controls}</div>}
    <div className="fig-body">{children}</div>
    {(caption || source) && <figcaption>{caption && <Rich text={caption} />}{source && <> <a href={source.url} target="_blank" rel="noreferrer">Source: {source.label}</a></>}</figcaption>}
  </figure>
}

export function Legend({ items }: { items: { label: string; color: string; shape?: 'dot' | 'line' | 'dash' }[] }) {
  return <ul className="legend">{items.map(i => <li key={i.label}><i className={i.shape ?? 'dot'} style={{ ['--c' as string]: i.color }} />{i.label}</li>)}</ul>
}

/** Measured width of a container: const [ref, width] = useWidth() */
export function useWidth<T extends HTMLElement = HTMLDivElement>(initial = 800) {
  const [w, setW] = useState(initial), ro = useRef<ResizeObserver | null>(null)
  const ref = useCallback((el: T | null) => {
    ro.current?.disconnect(); if (!el) return
    setW(el.clientWidth); ro.current = new ResizeObserver(() => setW(el.clientWidth)); ro.current.observe(el)
  }, [])
  return [ref, w] as const
}

const NAMES = ['page', 'surface', 'sunken', 'raised', 'ink', 'ink-2', 'ink-3', 'line', 'line-2', 'accent', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 'good', 'warn', 'bad', 'neutral', 'mid', 'seq-lo', 'seq-hi'] as const
/** Resolved theme colors for canvas / WebGL / d3.interpolate. In SVG and CSS use var(--s1) directly. */
export function useColors(): Record<(typeof NAMES)[number], string> {
  const theme = useTheme()
  return useMemo(() => {
    const css = getComputedStyle(document.querySelector('.shell') ?? document.documentElement), root = getComputedStyle(document.documentElement)
    return Object.fromEntries(NAMES.map(n => [n, (n === 'accent' ? css : root).getPropertyValue(`--${n}`).trim()])) as Record<(typeof NAMES)[number], string>
  }, [theme])
}

export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Calls step(dt, t) in seconds each frame while `running` and the element is on screen. Attach the returned ref. */
export function useFrameLoop<T extends Element = HTMLDivElement>(step: (dt: number, t: number) => void, running = true) {
  const fn = useRef(step); fn.current = step
  const ref = useRef<T>(null)
  useEffect(() => {
    if (!running || !ref.current) return
    let raf = 0, last = 0, t = 0
    const tick = (now: number) => { const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; t += dt; fn.current(dt, t); raf = requestAnimationFrame(tick) }
    const io = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); last = 0; if (e.isIntersecting) raf = requestAnimationFrame(tick) })
    io.observe(ref.current)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [running])
  return ref
}

/** Deterministic random numbers so simulations look the same on every visit. */
export function rng(seed = 1) {
  let a = seed >>> 0
  const next = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  return Object.assign(next, { normal: () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next()) })
}
