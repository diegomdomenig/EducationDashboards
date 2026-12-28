import { useRef, useState } from 'react'
import { Figure, Toggle, useWidth } from '@/ui'
import './superposition.css'

type V = [number, number]
const X = 2.6, Y = 1.55, THRESHOLD = .5
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1]
const GRID: V[] = Array.from({ length: 13 * 11 }, (_, i) => [(i % 13 - 6) * .42, (Math.floor(i / 13) - 5) * .42])
const HANDLES = [
  { key: 'r', name: 'r, reads', color: 'var(--accent)' }, { key: 'w', name: 'w, writes', color: 'var(--s2)' }, { key: 'x', name: 'x', color: 'var(--ink)' },
] as const
type Key = (typeof HANDLES)[number]['key']

/** Every point of the plane, moved by one hidden unit. */
export function OneUnit() {
  const [ref, width] = useWidth(), svg = useRef<SVGSVGElement>(null), [held, setHeld] = useState<Key | null>(null)
  const [v, setV] = useState<Record<Key, V>>({ r: [.82, .57], w: [-.24, .58], x: [1.5, -.5] }), [test, setTest] = useState(true)
  const fy = width < 560 ? 1.9 : Y, fx = width < 560 ? 1.75 : X, k = width / (2 * fx), height = 2 * fy * k
  const px = (p: V) => [width / 2 + p[0] * k, height / 2 - p[1] * k] as V, at = (p: V) => px(p).map(c => c.toFixed(1)).join(',')
  const amount = (p: V) => { const s = dot(v.r, p); return test ? Math.max(0, s - THRESHOLD) : s }
  const land = (p: V): V => { const a = amount(p); return [p[0] + a * v.w[0], p[1] + a * v.w[1]] }
  const put = (key: Key, p: V) => {
    const cap = key === 'x' ? 9 : 1, l = Math.hypot(...p), s = l > cap ? cap / l : key === 'r' ? 1 / (l || 1) : 1
    setV({ ...v, [key]: [Math.max(-fx + .15, Math.min(fx - .15, p[0] * s)), Math.max(-fy + .15, Math.min(fy - .15, p[1] * s))] })
  }
  const move = (e: React.PointerEvent) => { if (!held) return; const b = svg.current!.getBoundingClientRect(); put(held, [(e.clientX - b.left - width / 2) / k, (height / 2 - e.clientY + b.top) / k]) }
  const key = (h: Key) => (e: React.KeyboardEvent) => { const d = ({ ArrowLeft: [-.08, 0], ArrowRight: [.08, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] } as Record<string, V>)[e.key]; if (d) { e.preventDefault(); put(h, [v[h][0] + d[0], v[h][1] + d[1]]) } }
  // Edge of the region where the test passes: r·x = threshold, a line perpendicular to r.
  const l2 = dot(v.r, v.r) || 1, foot: V = [v.r[0] * THRESHOLD / l2, v.r[1] * THRESHOLD / l2], n = Math.sqrt(l2), u: V = [v.r[0] / n, v.r[1] / n], side: V = [-u[1], u[0]]
  const far = (a: number, b: number): V => [foot[0] + side[0] * a + u[0] * b, foot[1] + side[1] * a + u[1] * b]
  const a = amount(v.x), end = land(v.x), on = Math.abs(a) > 1e-6
  const arrow = (from: V, to: V, color: string, w: number) => { const [p, q] = [px(from), px(to)], len = Math.hypot(q[0] - p[0], q[1] - p[1]); if (len < 3) return null
    const d: V = [(q[0] - p[0]) / len, (q[1] - p[1]) / len], s = Math.min(w * 3.6, len * .6), b: V = [q[0] - d[0] * s, q[1] - d[1] * s]
    return <g style={{ color }}><line x1={p[0]} y1={p[1]} x2={b[0]} y2={b[1]} stroke="currentColor" strokeWidth={w} /><path d={`M${q}L${b[0] - d[1] * s * .5},${b[1] + d[0] * s * .5}L${b[0] + d[1] * s * .5},${b[1] - d[0] * s * .5}z`} fill="currentColor" /></g> }
  return <Figure title="One unit leaves most vectors alone and pushes the rest in one direction" illustrative="Hand-set directions, real arithmetic"
    caption="Each streak is a possible vector $x$, moved by what the unit adds. Drag $x$ across the edge, or move the tips of the two arrows. The write grows with distance past the edge and never changes direction. Without the nonlinearity, every vector moves."
    controls={<><Toggle label="Nonlinearity" checked={test} onChange={setTest} />
      <p className="sp-read"><span>r · x = <b>{dot(v.r, v.x).toFixed(2)}</b>{on ? <>, so the unit adds <b>{a.toFixed(2)}</b> × w</> : <>, below the threshold of {THRESHOLD}: nothing is added</>}</span></p></>}>
    <div ref={ref} className="sp-plane"><svg ref={svg} width={width} height={height} role="group" aria-label="A plane of vectors, each displaced by one hidden unit" onPointerMove={move} onPointerUp={() => setHeld(null)} onPointerLeave={() => setHeld(null)}>
      {test && <><path d={`M${at(far(-9, 0))}L${at(far(9, 0))}L${at(far(9, 9))}L${at(far(-9, 9))}z`} fill="var(--accent)" opacity={.09} /><line {...{ x1: px(far(-9, 0))[0], y1: px(far(-9, 0))[1], x2: px(far(9, 0))[0], y2: px(far(9, 0))[1] }} stroke="var(--accent)" strokeWidth={1.5} opacity={.6} /></>}
      {GRID.map((p, i) => { const s = Math.abs(amount(p)), [q, e] = [px(p), px(land(p))]
        return s < 1e-6 ? <circle key={i} cx={q[0]} cy={q[1]} r={1.8} fill="var(--line-2)" /> : <g key={i} opacity={.3 + Math.min(.55, s * .4)}><line x1={q[0]} y1={q[1]} x2={e[0]} y2={e[1]} stroke="var(--s2)" strokeWidth={2.2} strokeLinecap="round" /><circle cx={e[0]} cy={e[1]} r={2.6} fill="var(--s2)" /></g> })}
      {arrow([0, 0], v.r, 'var(--accent)', 4)}{arrow([0, 0], v.w, 'var(--s2)', 4)}
      {on && arrow(v.x, end, 'var(--s2)', 5)}
      {on && <><circle cx={px(end)[0]} cy={px(end)[1]} r={6} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2.5} /><text className="sp-lab" x={px(end)[0] + (px(end)[0] > width - 110 ? 0 : 13)} y={px(end)[1] + (px(end)[0] > width - 110 ? -14 : 1)} textAnchor={px(end)[0] > width - 110 ? 'end' : 'start'}>{width < 560 ? 'after' : 'after the unit'}</text></>}
      {HANDLES.map(h => { const q = px(v[h.key]), below = h.key === 'x' || v[h.key][1] < 0
        return <g key={h.key} className="sp-handle" tabIndex={0} role="button" aria-label={`Move ${h.name}. Use the arrow keys.`} onKeyDown={key(h.key)} onPointerDown={e => { e.preventDefault(); (e.currentTarget as SVGGElement).focus({ preventScroll: true }); setHeld(h.key) }}>
          <circle cx={q[0]} cy={q[1]} r={20} fill="transparent" /><circle cx={q[0]} cy={q[1]} r={h.key === 'x' ? 8 : 7} fill={h.key === 'x' ? h.color : 'var(--surface)'} stroke={h.key === 'x' ? 'var(--surface)' : h.color} strokeWidth={h.key === 'x' ? 2 : 3} />
          <text className="sp-lab" x={q[0]} y={q[1] + (below ? 26 : -15)} textAnchor="middle">{h.name}</text></g> })}
    </svg></div>
  </Figure>
}
