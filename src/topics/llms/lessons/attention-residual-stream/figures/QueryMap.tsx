import { useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import { animate } from 'motion/react'
import { Button, Figure, Segmented, prefersReducedMotion } from '@/ui'
import { JOHN, MARY, attend } from './shared'
import './ars.css'

type Note = 'none' | 'john'
const KEY = { Mary: [1, -1], John: [1, 1] } as Record<string, number[]>, VALUE = { Mary: [1, 0], John: [0, 1] } as Record<string, number[]>
const NOTE = { none: [0, 0], john: [0, -2] }
const toks = ['Mary', 'and', 'John', 'John', 'gave', 'to'], K = toks.map(t => KEY[t] ?? [0, 0]), V = toks.map(t => VALUE[t] ?? [0, 0])
const tone = (t: string) => t === 'Mary' ? MARY : t === 'John' ? JOHN : 'var(--ink-3)'
const R = 4, S = 400, N = 81, px = (v: number) => (v + R) / (2 * R) * S, py = (v: number) => (R - v) / (2 * R) * S
const LEVELS = d3.range(-.9, .91, .15), clamp = (v: number) => Math.max(-R + .2, Math.min(R - .2, v))
/** Colour of a band where the head writes more Mary (v > 0) or more John (v < 0). */
const band = (v: number) => `color-mix(in oklab, ${v > 0 ? MARY : JOHN} ${Math.round(4 + 74 * Math.abs(v))}%, var(--surface))`

export function QueryMap() {
  const [note, setNote] = useState<Note>('none'), [q, setQ] = useState([3, 0]), [free, setFree] = useState(false)
  const svg = useRef<SVGSVGElement>(null), handle = useRef<SVGGElement>(null), run = useRef<{ stop: () => void } | null>(null), drag = useRef(false), tap = useRef<number[] | null>(null), [touched, setTouched] = useState(false)
  const { w, out } = attend(q, K, V)
  // The same calculation for every possible query, drawn as contour bands.
  const bands = useMemo(() => {
    const at = (i: number) => i / (N - 1) * 2 * R - R
    const f = Array.from({ length: N * N }, (_, i) => { const o = attend([at(i % N), -at(Math.floor(i / N))], K, V).out; return o[0] - o[1] })
    const path = d3.geoPath(d3.geoTransform({ point(x, y) { this.stream.point((x - .5) / (N - 1) * S, (y - .5) / (N - 1) * S) } }))
    return d3.contours().size([N, N]).thresholds(LEVELS)(f).map(c => ({ v: c.value + .075, d: path(c) ?? '' }))
  }, [])
  useEffect(() => () => run.current?.stop(), [])
  // touch-action alone does not hold the page still for a part of an SVG.
  useEffect(() => { const el = handle.current!, hold = (e: TouchEvent) => e.preventDefault(); el.addEventListener('touchstart', hold, { passive: false }); return () => el.removeEventListener('touchstart', hold) }, [])
  const choose = (n: Note) => {
    setNote(n); setFree(false); run.current?.stop()
    const from = q, to = [3, NOTE[n][1]]
    if (prefersReducedMotion()) setQ(to); else run.current = animate(0, 1, { duration: .8, ease: 'easeInOut', onUpdate: t => setQ(from.map((v, i) => v + t * (to[i] - v))) })
  }
  const move = (a: number, b: number) => { run.current?.stop(); setFree(true); setTouched(true); setQ([clamp(a), clamp(b)]) }
  const point = (e: React.PointerEvent) => { const r = svg.current!.getBoundingClientRect(); move((e.clientX - r.left) / r.width * 2 * R - R, R - (e.clientY - r.top) / r.height * 2 * R) }
  // A mouse can press anywhere. A finger drags only the handle, or taps, so that the page still scrolls under it.
  const down = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType !== 'mouse' && !(e.target as Element).closest('.handle')) { tap.current = [e.clientX, e.clientY]; return }
    drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); point(e)
  }
  const up = (e: React.PointerEvent) => { if (tap.current && Math.hypot(e.clientX - tap.current[0], e.clientY - tap.current[1]) < 10) point(e); drag.current = false; tap.current = null }
  const len = Math.hypot(...q) || 1, tip = [q[0] - q[0] / len * .2, q[1] - q[1] / len * .2]
  const tx = (i: number) => 32 + i * 71, by = 172, order = toks.map((_, i) => i).slice(0, 5).sort((a, b) => w[a] - w[b])
  return <Figure title="Turning the query changes which name is copied" illustrative="Hand-set vectors, real attention arithmetic"
    controls={<Segmented label="An earlier layer has added to the stream at “to”" value={note} onChange={choose} options={[{ value: 'none', label: 'Nothing' }, { value: 'john', label: '“John is repeated”' }]} />}
    caption="Every point on the map is a possible query, coloured by the name the head would copy most. Add the note and watch the query cross the border while the keys stay put. Then drag the query anywhere.">
    <div className="ars-q">
      <div>
        <div className="ars-edge">prefers John ↑</div>
        <svg ref={svg} viewBox={`0 0 ${S} ${S}`} className="ars-map ars-svg" role="group" aria-label="Map of queries, coloured by which name is copied" onPointerDown={down} onPointerMove={e => drag.current && point(e)} onPointerUp={up} onPointerCancel={() => { drag.current = false; tap.current = null }}>
          <defs><clipPath id="ars-map-clip"><rect width={S} height={S} rx={14} /></clipPath></defs>
          <g clipPath="url(#ars-map-clip)"><rect width={S} height={S} fill={band(-.95)} />{bands.map(b => <path key={b.v} d={b.d} fill={band(b.v)} stroke="var(--surface)" strokeWidth={.8} strokeOpacity={.55} />)}</g>
          <g stroke="var(--ink)" strokeOpacity={.22}><line x1={0} x2={S} y1={S / 2} y2={S / 2} /><line x1={S / 2} x2={S / 2} y1={0} y2={S} /></g>
          <text x={S - 16} y={30} textAnchor="end" fontSize={19} fontWeight={650} fill="var(--ink)">copies John</text>
          <text x={S - 16} y={S - 18} textAnchor="end" fontSize={19} fontWeight={650} fill="var(--ink)">copies Mary</text>
          <text x={S - 8} y={176} textAnchor="end" fontSize={14} fill="var(--ink)">wants a name →</text>
          {!free && note !== 'none' && <path d={`M${px(0)},${py(0)}L${px(3)},${py(0)}L${px(3)},${py(q[1])}`} fill="none" stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="4 4" />}
          <line x1={px(0)} y1={py(0)} x2={px(tip[0])} y2={py(tip[1])} stroke="var(--ink)" strokeWidth={3.5} strokeLinecap="round" />
          {[['John', 1, 2], ['Mary', -1, 1]].map(([n, y, c]) => <g key={n as string} transform={`translate(${px(1)},${py(y as number)})`}><circle r={8} fill={tone(n as string)} stroke="var(--surface)" strokeWidth={2.5} />
            <text x={0} y={y === 1 ? -15 : 26} textAnchor="middle" fontSize={14} fontWeight={600} fill="var(--ink)">{n} key{(c as number) > 1 ? ' ×2' : ''}</text></g>)}
          <circle cx={px(0)} cy={py(0)} r={6} fill="var(--surface)" stroke="var(--ink-2)" strokeWidth={2} /><text x={px(0) - 12} y={py(0) + 20} textAnchor="end" fontSize={13.5} fill="var(--ink)">other keys</text>
          <g ref={handle} className="handle" tabIndex={0} role="slider" aria-label="Query, move with arrow keys" aria-valuenow={+q[1].toFixed(1)} aria-valuemin={-R} aria-valuemax={R} aria-valuetext={`name ${q[0].toFixed(1)}, John ${q[1].toFixed(1)}`} transform={`translate(${px(q[0])},${py(q[1])})`}
            onKeyDown={e => { const d = { ArrowLeft: [-.2, 0], ArrowRight: [.2, 0], ArrowUp: [0, .2], ArrowDown: [0, -.2] }[e.key]; if (d) { e.preventDefault(); move(q[0] + d[0], q[1] + d[1]) } }}>
            <circle r={24} fill="transparent" /><circle className="ring" r={12} fill="var(--surface)" stroke="var(--ink)" strokeWidth={3.5} /><circle r={4} fill="var(--ink)" />{!touched && <text y={32} textAnchor="middle" fontSize={14} fontWeight={600} fill="var(--ink)" pointerEvents="none">drag me</text>}</g>
        </svg>
        <div className="ars-edge">prefers Mary ↓</div>
      </div>
      <div>
        <svg viewBox="0 0 420 224" className="ars-svg" role="img" aria-label={`Attention weights from to: ${toks.map((t, i) => `${t} ${w[i].toFixed(2)}`).join(', ')}`}>
          {order.map(i => { const a = tx(i), b = tx(5), h = 34 + (b - a) * .36; return <path key={i} d={`M${a},${by - 20}C${a},${by - 20 - h} ${b},${by - 20 - h} ${b},${by - 20}`} fill="none" stroke={tone(toks[i])} strokeOpacity={VALUE[toks[i]] ? .85 : .4} strokeWidth={1 + 34 * w[i]} /> })}
          {toks.map((t, i) => <g key={i} transform={`translate(${tx(i)},${by})`}><rect x={-31} y={-20} width={62} height={34} rx={8} fill={`color-mix(in oklab, ${VALUE[t] ? tone(t) : 'var(--neutral)'} ${VALUE[t] ? 26 : 45}%, var(--surface))`} stroke={i === 5 ? 'var(--ink)' : 'none'} strokeWidth={2} />
            <text textAnchor="middle" y={3} fontSize={16} fontWeight={600} fill="var(--ink)">{t}</text><text textAnchor="middle" y={36} fontSize={15} fontWeight={VALUE[t] ? 650 : 400} fill={VALUE[t] ? 'var(--ink)' : 'var(--ink-2)'} style={{ fontVariantNumeric: 'tabular-nums' }}>{w[i].toFixed(2)}</text></g>)}
        </svg>
        <p className="ars-sub" style={{ marginTop: 10 }}>{free ? 'The query is where you put it' : 'The query is computed from'}</p>
        <div className="ars-sum">{free ? <><span className="ars-chip">({q[0].toFixed(1)}, {q[1].toFixed(1)})</span><Button onClick={() => choose(note)}>Back to the computed query</Button></> : <><span className="ars-chip">to</span>{note !== 'none' && <>+<span className="ars-chip" style={{ background: `color-mix(in oklab, ${JOHN} 22%, var(--surface))` }}>John is repeated</span></>}</>}</div>
        <p className="ars-sub">The head writes into the stream at “to”</p>
        <div className="ars-out">{['Mary', 'John'].map((n, d) => [<b key={n}>{n}</b>, <div key={`${n}b`}>{toks.map((t, i) => t === n && <i key={i} style={{ width: `${100 * w[i]}%`, background: tone(n) }} />)}</div>, <span key={`${n}v`}>{out[d].toFixed(2)}</span>])}</div>
      </div>
    </div>
  </Figure>
}
