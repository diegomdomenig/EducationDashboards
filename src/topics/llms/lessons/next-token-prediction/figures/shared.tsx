import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/ui'
import type { Row } from './data'
import './ntp.css'

/** Light to dark over 0 to `max` bits. The ramp steps over the middle tones, where neither ink reaches 4.5:1 contrast in both themes. */
export const shade = (bits: number, max = 12) => {
  const k = Math.min(1, bits / max), high = k > .5
  return { background: `color-mix(in oklab, var(--seq-hi) ${(high ? 66 + (k - .5) * 68 : k * 95).toFixed(1)}%, var(--seq-lo))`, color: high ? 'var(--surface)' : 'var(--ink)' }
}

/** Previous / next buttons, so that narrow tokens can be reached by touch. */
export function Step({ what, i, max, onChange }: { what: string; i: number; max: number; onChange: (i: number) => void }) {
  return <span className="ntp-step"><Button aria-label={`Previous ${what}`} disabled={i <= 0} onClick={() => onChange(i - 1)}><ChevronLeft size={17} /></Button><Button aria-label={`Next ${what}`} disabled={i >= max} onClick={() => onChange(i + 1)}><ChevronRight size={17} /></Button></span>
}

/** Pointer handlers for a transparent rect over n equal columns: press or drag to select. */
export const dragPick = (n: number, pick: (i: number) => void) => {
  const go = (e: React.PointerEvent<SVGRectElement>) => { const r = e.currentTarget.getBoundingClientRect(); pick(Math.max(0, Math.min(n - 1, Math.floor((e.clientX - r.left) / r.width * n)))) }
  return { onPointerDown: (e: React.PointerEvent<SVGRectElement>) => { e.currentTarget.setPointerCapture(e.pointerId); go(e) }, onPointerMove: (e: React.PointerEvent<SVGRectElement>) => { if (e.buttons) go(e) }, style: { cursor: 'pointer', touchAction: 'pan-y' as const } }
}

export const pct = (p: number) => p >= .9995 ? '>99.9%' : p >= .995 ? `${(100 * p).toFixed(1)}%` : p >= .1 ? `${(100 * p).toFixed(0)}%` : p >= .001 ? `${(100 * p).toFixed(1)}%` : '<0.1%'
export const show = (t: string) => t === ' ' ? 'a space' : t.includes('�') ? '(partial symbol)' : t.replace('\n', '↵').trim()
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
export const sumTo = (rows: Row[], n: number) => sum(rows.slice(0, n).map(r => r[1]))
