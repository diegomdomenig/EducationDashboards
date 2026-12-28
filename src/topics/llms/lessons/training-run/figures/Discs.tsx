import { useEffect, useRef, useState } from 'react'
import { Figure, prefersReducedMotion, Segmented } from '@/ui'
import './training.css'

/** [[a, b], [c, d]] stored as [a, b, c, d] */
type M2 = [number, number, number, number]
const PRESETS: Record<string, { label: string; g: M2 }> = { shared: { label: 'One shared direction', g: [3, 2, 2, 1] }, axis: { label: 'Aligned with the entries', g: [4, 0, 0, .4] }, flip: { label: 'One sign flipped', g: [3, -2, 2, 1] } }
/** Singular values (largest first), right singular vector of the largest, and the nearest rotation or reflection U Vᵀ. */
function svd([a, b, c, d]: M2) {
  const s = a * a + b * b + c * c + d * d, det = a * d - b * c, q = Math.sqrt(Math.max(0, s * s - 4 * det * det)), hi = Math.sqrt((s + q) / 2), lo = hi ? Math.abs(det) / hi : 0
  const t = Math.atan2(2 * (a * b + c * d), a * a + c * c - b * b - d * d) / 2, e = det < 0 ? -1 : 1
  // For 2x2, U Vᵀ is proportional to M + sign(det) cof(M).
  const p: M2 = [a + e * d, b - e * c, c - e * b, d + e * a], n = Math.hypot(p[0], p[2]) || 1
  return { hi, lo, t, polar: p.map(v => v / n) as M2 }
}
const N = 72, RINGS = [0, .36, .68, 1], R = 116
const hue = (w: number) => w < .5 ? `color-mix(in oklab, var(--s5) ${(200 * w).toFixed(0)}%, var(--s7))` : `color-mix(in oklab, var(--s4) ${(200 * w - 100).toFixed(0)}%, var(--s5))`

function Disc({ m, t, unit, handles, plain }: { m: M2; t: number; unit: number; plain?: boolean; handles?: { g: M2; set: (g: M2) => void; hold: (on: boolean) => void } }) {
  const svg = useRef<SVGSVGElement>(null), [held, setHeld] = useState<number | null>(null), k = R / unit, thin = Math.max(.6, 3 - k * svd(m).lo / 4)
  const at = (r: number, a: number) => { const x = r * Math.cos(a), y = r * Math.sin(a); return `${(k * (m[0] * x + m[1] * y)).toFixed(2)},${(-k * (m[2] * x + m[3] * y)).toFixed(2)}` }
  const drop = () => { if (held !== null) { setHeld(null); handles?.hold(false) } }
  const put = (j: number, x: number, y: number) => { const lim = Math.min(1, 4.4 / (Math.hypot(x, y) || 1)), g = [...handles!.g] as M2; g[j] = Math.round(x * lim * 10) / 10; g[j + 2] = Math.round(y * lim * 10) / 10; handles!.set(g) }
  const move = (e: React.PointerEvent) => { if (held === null) return; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse()); put(held, p.x / k, -p.y / k) }
  return <svg ref={svg} viewBox="-130 -130 260 260" role="img" aria-label="Where a disc of inputs lands" onPointerMove={move} onPointerUp={drop} onPointerLeave={drop}>
    {!plain && <circle r={R} fill="var(--sunken)" stroke="var(--ink-3)" strokeDasharray="4 5" />}
    {RINGS.slice(1).map((r1, j) => Array.from({ length: N }, (_, i) => { const a = 2 * Math.PI * i / N, b = 2 * Math.PI * (i + 1) / N, w = Math.sin((a + b) / 2 - t) ** 2, c = `color-mix(in oklab, ${hue(w)} ${[62, 80, 100][j]}%, var(--surface))`
      return <path key={`${j}-${i}`} d={`M${at(RINGS[j], a)}L${at(r1, a)}L${at(r1, b)}L${at(RINGS[j], b)}Z`} fill={c} stroke={c} strokeWidth={thin} strokeLinejoin="round" /> }))}
    {RINGS.slice(1, 3).map(r => <polygon key={r} points={Array.from({ length: N }, (_, i) => at(r, 2 * Math.PI * i / N)).join(' ')} fill="none" stroke="var(--surface)" strokeWidth={1} opacity={.75} />)}
    {handles && [0, 1].map(j => { const x = k * handles.g[j], y = -k * handles.g[j + 2], col = `Column ${j + 1} of the gradient: ${handles.g[j]}, ${handles.g[j + 2]}`
      return <g key={j}><line x2={x} y2={y} stroke="var(--ink)" strokeWidth={1} opacity={.3} /><g className="tr-handle" transform={`translate(${x},${y})`} tabIndex={0} role="button" aria-label={`${col}. Use the arrow keys to move it.`} onPointerDown={e => { (e.target as Element).releasePointerCapture?.(e.pointerId); setHeld(j); handles.hold(true) }}
        onKeyDown={e => { const d = ({ ArrowLeft: [-.2, 0], ArrowRight: [.2, 0], ArrowUp: [0, .2], ArrowDown: [0, -.2] } as Record<string, number[]>)[e.key]; if (d) { e.preventDefault(); put(j, handles.g[j] + d[0], handles.g[j + 2] + d[1]) } }}>
        <circle r={18} fill="transparent" /><circle r={7} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2.5} /></g></g> })}
  </svg>
}

export function Discs() {
  // `grow` runs from the disc of inputs (0) to its image (1). `fixed` holds the scale still while a handle is dragged.
  const [g, setG] = useState<M2>(PRESETS.shared.g), [grow, setGrow] = useState(1), [fixed, setFixed] = useState<number | null>(null), raf = useRef(0)
  const stop = () => cancelAnimationFrame(raf.current)
  useEffect(() => stop, [])
  const run = (ms: number, f: (e: number) => void) => { stop(); if (prefersReducedMotion()) return f(1); const t0 = performance.now(), tick = (now: number) => { const u = Math.max(0, Math.min(1, (now - t0) / ms)); f(u * u * (3 - 2 * u)); if (u < 1) raf.current = requestAnimationFrame(tick) }; raf.current = requestAnimationFrame(tick) }
  const go = (to: M2) => { setFixed(null); setG(to); run(1100, setGrow) }
  const hold = (on: boolean) => { stop(); setGrow(1); const now = svd(g).hi, from = fixed ?? now; if (on) setFixed(now); else run(250, e => setFixed(e < 1 ? from + (now - from) * e : null)) }
  const sign = g.map(v => Math.abs(v) < .03 ? 0 : Math.sign(v)) as M2, raw = svd(g), adam = svd(sign), none = raw.lo < 1e-6
  /** Scale the longest axis to 1, then mix with the identity while the picture grows out of the input disc. */
  const view = (m: M2, hi: number) => m.map((v, i) => (1 - grow) * [1, 0, 0, 1][i] + grow * v / (hi || 1)) as M2
  const now = Object.keys(PRESETS).find(k => PRESETS[k].g.every((v, i) => v === g[i])) ?? ''
  const pct = (s: { hi: number; lo: number }) => s.hi ? `${Math.round(100 * s.lo / s.hi)}%` : '0%'
  const cols = [
    { name: 'Raw gradient', share: pct(raw), el: grow < 1 ? <Disc m={view(g, raw.hi)} t={raw.t} unit={1} /> : <Disc m={g} t={raw.t} unit={fixed ?? (raw.hi || 1)} handles={{ g, set: setG, hold }} /> },
    { name: 'AdamW, first step', share: pct(adam), el: <Disc m={view(sign, adam.hi)} t={raw.t} unit={1} /> },
    { name: 'Muon, exact', share: none ? '0%' : '100%', el: <Disc m={none ? [0, 0, 0, 0] : view(raw.polar, 1)} t={raw.t} unit={1} /> },
  ]
  return <Figure title="What one update does to a disc of inputs" illustrative="Computed live from a made-up gradient"
    caption="Drag the two round handles, which are the columns of the gradient. Each result is scaled so that its strongest direction reaches the dashed circle: only the shape matters. Find gradients for which AdamW also keeps the disc round."
    controls={<Segmented label="Gradient" value={now} onChange={k => go(PRESETS[k].g)} options={Object.entries(PRESETS).map(([value, p]) => ({ value, label: p.label }))} />}>
    <div className="tr-in"><Disc m={[1, 0, 0, 1]} t={raw.t} unit={1} plain /><div><b>The inputs</b>Coloured by how strongly the raw gradient responds<div className="tr-ramp"><i /><span>Most</span><span>Least</span></div></div></div>
    <div className="tr-discs">{cols.map(c => <div className="tr-disc" key={c.name}><h5>{c.name}</h5>{c.el}<p className="share">{c.share}</p><p className="say">weakest ÷ strongest</p></div>)}</div>
  </Figure>
}
