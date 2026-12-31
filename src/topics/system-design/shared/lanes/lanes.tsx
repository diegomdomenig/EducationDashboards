import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { prefersReducedMotion, useWidth } from '@/ui'
import { describe, fillAt, stateAt, statusAt } from './helpers'
import { FONT, layoutRun, measure, NOTE, SMALL, type Layout, type Piece, type Placed } from './layout'
import type { Play } from './play'
import type { Cell, Mark, Message, Pin, Run, StateRow, Time } from './types'
import './lanes.css'

export type Picked = { kind: 'message' | 'event' | 'pin' | 'lane'; id: string }
type Props = {
  /** keep it in useMemo: a new object means a new layout */
  run: Run
  /** from usePlay(run); without it the finished run is drawn */
  play?: Play
  /** id of the selected message, event, pin or lane */
  selected?: string | null
  /** called for items and lanes with `pick: true` */
  onSelect?: (p: Picked) => void
  /** called when a pin with `drag` is dropped somewhere else, or moved with the arrow keys */
  onPinMove?: (id: string, to: { at: Time; lane: string }) => void
  /** round a dragged moment, e.g. t => Math.round(t / 10) * 10 */
  snap?: (t: Time) => Time
  /** what is still to come: faint lines (default) or nothing */
  future?: 'faint' | 'hidden'
}

const mix = (tone: string, p: number) => `color-mix(in oklab, ${tone} ${p}%, var(--surface))`
const ground = (tone?: string) => tone ? mix(tone, 34) : mix('var(--neutral)', 50)
const LATE = 'color-mix(in oklab, var(--warn) 78%, var(--ink))'
const toneOf = (m: Message) => m.state === 'dropped' || m.state === 'refused' ? 'var(--bad)' : m.state === 'late' ? LATE : m.tone ?? 'var(--ink-2)'
const NAME = "600 14px 'Instrument Sans Variable', system-ui, sans-serif", MONO = "500 12px 'JetBrains Mono Variable', ui-monospace, monospace", BIG = "650 21px 'Instrument Sans Variable', system-ui, sans-serif"

/** Size of a lane's heading, from the longest state it ever has, so nothing moves while playing. */
function headings(run: Run, limit: number) {
  const states = run.lanes.map(l => [l.state ?? [], ...run.items.flatMap(i => i.kind === 'state' && i.lane === l.id ? [i.rows] : [])])
  const cellW = (c: Cell) => measure(c.text, MONO) + 14
  const rowW = (r: StateRow) => typeof r === 'string' ? measure(r, SMALL) : (r.label ? measure(r.label, SMALL) + 6 : 0) + ('big' in r ? measure(r.big, BIG) : r.cells.reduce((a, c) => a + cellW(c) + 3, 0))
  const nameW = (i: number) => measure(run.lanes[i].name, NAME) + (run.lanes[i].icon ? 22 : 0)
  const w = Math.ceil(Math.min(limit, Math.max(72, ...run.lanes.map((l, i) => Math.max(nameW(i), l.sub ? measure(l.sub, SMALL) : 0, ...states[i].flatMap(s => s.map(rowW))))) + 18)), inner = w - 16
  const rowH = (r: StateRow) => {
    if (typeof r === 'string') return Math.ceil(rowW(r) * (rowW(r) > inner ? 1.12 : 1) / inner) * 16 + 1
    if ('big' in r) return (r.label && rowW(r) > inner ? 16 : 0) + 28
    let lines = 1, x = r.label ? measure(r.label, SMALL) + 6 : 0
    for (const c of r.cells) { const cw = cellW(c); if (x && x + cw > inner) { lines++; x = 0 } x += cw + 3 }
    return lines * 22
  }
  const h = run.lanes.map((l, i) => Math.ceil(nameW(i) / inner) * 18 + (l.sub ? Math.ceil(measure(l.sub, SMALL) / inner) * 16 : 0) + Math.max(0, ...states[i].map(s => s.reduce((a, r) => a + rowH(r) + 2, 0))))
  return { w, h }
}

function State({ rows }: { rows: StateRow[] }) {
  return <>{rows.map((r, i) => typeof r === 'string' ? <div className="ln-row" key={i}>{r}</div>
    : 'big' in r ? <div className="ln-row big" key={i}>{r.label && <span>{r.label}</span>}<b key={r.big} style={{ ['--c' as string]: r.tone ?? 'transparent' }}>{r.big}</b></div>
      : <div className="ln-row cells" key={i}>{r.label && <span>{r.label}</span>}{r.cells.map((c, k) => <i key={k} className={c.look ?? 'solid'} style={{ ['--c' as string]: c.tone ?? 'var(--ink-3)' }}>{c.text}</i>)}</div>)}</>
}

/** Moves the drawing's right edge to its target; jumps when the layout changes. */
function useSweep(target: number, layout: Layout) {
  const [s, set] = useState({ layout, x: target }), cur = s.layout === layout ? s.x : target, from = useRef(cur)
  from.current = cur
  useLayoutEffect(() => {
    const a = from.current
    if (Math.abs(a - target) < .5 || prefersReducedMotion() || s.layout !== layout) { set({ layout, x: target }); return }
    let raf = 0, t0 = 0
    const ms = target < a ? 220 : Math.min(900, 380 + Math.abs(target - a) * .6)
    const tick = (now: number) => { t0 ||= now; const u = Math.min(1, (now - t0) / ms), e = u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2; set({ layout, x: a + (target - a) * e }); if (u < 1) raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, layout])
  return cur
}

function bandPath(p: Piece, y: number, h: number, cutOff: boolean) {
  const a = y - h / 2, b = y + h / 2, l = p.first ? 7 : 0, r = p.last ? 7 : 0, { x0, x1 } = p
  const right = cutOff ? `L${x1 - 5} ${a}l5 ${h * .22}l-6 ${h * .2}l7 ${h * .22}l-6 ${h * .18}l4 ${h * .18}` : r ? `H${x1 - r}Q${x1} ${a} ${x1} ${a + r}V${b - r}Q${x1} ${b} ${x1 - r} ${b}` : `H${x1}V${b}`
  return `M${x0 + l} ${a}${right}H${x0 + l}${l ? `Q${x0} ${b} ${x0} ${b - l}V${a + l}Q${x0} ${a} ${x0 + l} ${a}` : 'Z'}`
}
function MarkShape({ mark = 'dot', x, y, tone }: { mark?: Mark; x: number; y: number; tone: string }) {
  const s = { fill: tone, stroke: 'var(--surface)', strokeWidth: 2 }
  if (mark === 'square') return <rect x={x - 5.5} y={y - 5.5} width={11} height={11} rx={2.5} {...s} />
  if (mark === 'diamond') return <rect x={x - 5} y={y - 5} width={10} height={10} rx={1.5} transform={`rotate(45 ${x} ${y})`} {...s} />
  if (mark === 'ring') return <circle cx={x} cy={y} r={5} fill="var(--surface)" stroke={tone} strokeWidth={2.2} />
  if (mark === 'cross') return <Cross x={x} y={y} tone={tone} />
  if (mark === 'spot') return <><circle cx={x} cy={y} r={6.5} fill="var(--surface)" stroke={tone} strokeWidth={1.6} strokeDasharray="2.6 2.2" /><circle cx={x} cy={y} r={1.8} fill={tone} /></>
  return <circle cx={x} cy={y} r={5.5} {...s} />
}
const Cross = ({ x, y, tone, r = 5 }: { x: number; y: number; tone: string; r?: number }) => <g strokeLinecap="round"><path d={`M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}`} stroke="var(--surface)" strokeWidth={7} /><path d={`M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}`} stroke={tone} strokeWidth={2.4} /></g>

function Label({ p, on, pick, inside }: { p: Placed; on?: boolean; pick?: boolean; /** in the band, where a halo would show */ inside?: boolean }) {
  return <g className={`ln-label ${pick ? 'pick' : ''} ${inside ? 'in' : ''}`}>
    {pick && <rect className="ln-pill" data-on={on || undefined} x={p.x - 5} y={p.y - 2} width={p.w + 10} height={p.h + 4} rx={6} />}
    {p.lead && <line {...p.lead} stroke="var(--ink-3)" strokeWidth={1} />}
    {p.lines.map((l, i) => <text key={i} x={p.x} y={p.y + 13 + i * 17}>{l}</text>)}
    {p.note && <text className="note" x={p.x} y={p.y + p.lines.length * 17 + 11}>{p.note}</text>}
  </g>
}

/** Draws a run: one horizontal lane per participant, time to the right. Put it inside a Figure. */
export function Lanes({ run, play, selected, onSelect, onPinMove, snap = t => t, future = 'faint' }: Props) {
  const [ref, width] = useWidth(860), uid = useId(), scroll = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null), [fonts, setFonts] = useState(0)
  useEffect(() => { let on = true; Promise.all([FONT, SMALL, NAME, MONO].map(f => document.fonts.load(f).catch(() => 0))).then(() => on && setFonts(1)); return () => { on = false } }, [])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const head = useMemo(() => headings(run, width < 560 ? Math.max(104, width * .37) : 216), [run, width < 560 ? width : 0, fonts])
  const L = useMemo(() => layoutRun(run, Math.max(200, width - head.w), head.h), [run, width, head])
  const now = play ? play.now : Infinity, sx = useSweep(now === -Infinity ? L.startX : L.x(now), L), words = useMemo(() => describe(run), [run])
  const seen = (t: Time) => t === -Infinity || L.x(t) <= sx + .6

  // keep the current moment in view, but leave the scroll position alone until the reader moves
  const was = useRef(now), [more, setMore] = useState(false)
  const measureMore = () => { const e = scroll.current; if (e) setMore(e.scrollWidth - e.clientWidth - e.scrollLeft > 6) }
  useEffect(() => {
    const el = scroll.current; if (!el || was.current === now) return
    was.current = now
    const room = el.clientWidth - head.w, x = now === -Infinity ? 0 : L.x(now), left = el.scrollLeft
    if (x > left + room * .72 || x < left + room * .15) el.scrollTo({ left: Math.max(0, x - room * .6), behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }, [now, L, head.w])
  useEffect(measureMore, [L, head.w, width])

  const [drag, setDrag] = useState<{ id: string; x: number; lane: number } | null>(null)
  const lanesFor = (p: Pin) => Array.isArray(p.drag) ? p.drag : [p.lane]
  const where = (p: Pin, e: PointerEvent) => {
    const late = L.x(p.at) - L.x(p.asked ?? p.at) // a pin that waited is held by its answer but moves its question
    const b = svg.current!.getBoundingClientRect(), y = e.clientY - b.top, ok = lanesFor(p).map(id => run.lanes.findIndex(l => l.id === id)).filter(i => i >= 0)
    return { id: p.id, x: Math.min(L.width - 6, Math.max(L.x(L.inv(0)), e.clientX - b.left - late)), lane: ok.reduce((a, i) => Math.abs(L.rows[i].y - y) < Math.abs(L.rows[a].y - y) ? i : a, ok[0]) }
  }
  const pinKeys = (p: Pin) => (e: KeyboardEvent) => {
    if (!p.drag || !onPinMove) return
    const own = lanesFor(p), k = own.indexOf(p.lane), dx = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0, dy = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
    if (!dx && !dy) return
    e.preventDefault(); e.stopPropagation()
    const t = p.asked ?? p.at
    if (dy) { const to = own[k + dy]; if (to) onPinMove(p.id, { at: t, lane: to }); return }
    for (let d = 8; d < L.width; d += 8) { const at = snap(L.inv(L.x(t) + dx * d)); if (at !== t) { onPinMove(p.id, { at, lane: p.lane }); return } }
  }
  const pickProps = (kind: Picked['kind'], id: string, pick: boolean | undefined, text: string) => pick && onSelect ? {
    role: 'button', tabIndex: 0, 'aria-pressed': selected === id, 'aria-label': text, className: 'ln-pick', onClick: () => onSelect({ kind, id }),
    onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect({ kind, id }) } },
  } : {}
  const name = (id: string) => run.lanes.find(l => l.id === id)?.name ?? id
  const extraLabel = (key: string, at: Time) => { const p = L.labels.get(key); return p && seen(at) && <Label p={p} inside={L.rows.some(r => !r.line && Math.abs(p.y + 8.5 - r.y) < 1)} /> }

  return <div className="ln" ref={ref}>
    <div className="ln-scroll" ref={scroll} onScroll={measureMore} role="group" aria-label={run.label} tabIndex={L.width + head.w > width + 1 ? 0 : undefined}>
      <div className="ln-in" style={{ width: head.w + L.width, height: L.height }}>
        <div className="ln-heads" style={{ width: head.w }}>
          {run.lanes.map((l, i) => {
            const t = now, status = statusAt(run, l.id, t), here = (l.start === undefined || t >= l.start) && (l.end === undefined || t < l.end || t === Infinity), fill = fillAt(run, l.id, t)
            const body: ReactNode = <><span className="ln-name">{l.icon}{l.name}</span>{l.sub && <span className="ln-sub">{l.sub}</span>}<span className="ln-state"><State rows={stateAt(run, l.id, t)} /></span></>
            const props = { className: `ln-head ${l.minor ? 'minor' : ''}`, 'data-status': status, 'data-here': here, style: { top: L.rows[i].y } }
            return l.pick && onSelect ? <button type="button" key={l.id} {...props} aria-pressed={selected === l.id} aria-label={`${l.name}${status === 'up' ? '' : `, ${status}`}${fill.label ? `, ${fill.label}` : ''}`} onClick={() => onSelect({ kind: 'lane', id: l.id })}>{body}</button> : <div key={l.id} {...props}>{body}</div>
          })}
          {run.format && <span className="ln-axis-note" style={{ top: L.plotH + 6 }}>{run.scale !== 'time' ? 'Order, not to scale' : L.stretched ? 'Time, stretched' : 'Time'}</span>}
        </div>
        <svg ref={svg} width={L.width} height={L.height} role="group" aria-label={run.label}>
          <defs>
            <clipPath id={`${uid}c`}><rect x={0} y={-20} width={Math.max(0, sx)} height={L.height + 40} /></clipPath>
            <pattern id={`${uid}h`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="7" fill="var(--surface)" opacity=".75" /></pattern>
          </defs>
          {/* what is still to come */}
          {L.pieces.map((ps, i) => ps.length > 0 && <rect key={i} x={ps[0].x0} y={L.rows[i].top} width={Math.max(0, ps[ps.length - 1].x1 - ps[0].x0)} height={L.rows[i].h} rx={Math.min(7, L.rows[i].h / 2)} fill="var(--mid)" opacity={sx < L.width - 1 ? .7 : 0} />)}
          {future === 'faint' && sx < L.width - 1 && L.messages.map(({ m, seg }) => <line key={m.id} {...seg} stroke="var(--line)" strokeWidth={1.5} />)}
          <g clipPath={`url(#${uid}c)`}>
            {L.cuts.map(({ y, x0, x1 }, k) => <g key={k}><rect x={x0} y={y - 10} width={Math.max(0, x1 - x0)} height={20} fill={mix('var(--bad)', 13)} /><path d={`M${x0} ${y - 10}H${x1}M${x0} ${y + 10}H${x1}`} stroke={mix('var(--bad)', 60)} strokeWidth={1} strokeDasharray="4 3" /></g>)}
            {L.pieces.map((ps, i) => ps.map((p, k) => <Band key={`${i}-${k}`} p={p} row={L.rows[i]} cutOff={ps[k + 1]?.status === 'crashed'} hatch={`url(#${uid}h)`} />))}
            {/* plain ground for labels on the hatching of a pause */}
            {L.pieces.map((ps, i) => ps.map((p, k) => p.status === 'paused' && !L.rows[i].line && [...L.labels].map(([key, l]) => Math.abs(l.y + 8.5 - L.rows[i].y) < 1 && l.x >= p.x0 && l.x < p.x1 && <rect key={`${i}-${k}-${key}`} x={l.x - 5} y={L.rows[i].top + 3} width={l.w + 10} height={L.rows[i].h - 6} rx={5} fill={ground(p.fill.tone)} />)))}
            {L.waits.map(({ x0, x1, lane }, k) => { const r = L.rows[lane]; return <path key={k} d={`M${x0 + 2} ${r.line ? r.y : r.bot - 2.5}H${x1 - 2}`} stroke={LATE} strokeWidth={r.line ? 4 : 3} strokeDasharray="1 6" strokeLinecap="round" /> })}
            {L.messages.map(({ m, seg, lost }) => <Line key={m.id} m={m} seg={seg} lost={lost} on={selected === m.id} />)}
          </g>
          {sx < L.width - 1 && <line className="ln-now" x1={sx} x2={sx} y1={2} y2={L.plotH} stroke="var(--accent)" strokeWidth={1.5} opacity={.75} />}
          {/* the head of a message under way */}
          {L.messages.map(({ m, seg, lost }) => { const to = lost?.x ?? seg.x2; if (sx <= seg.x1 + 1 || sx >= to - 1) return null; const u = (sx - seg.x1) / (seg.x2 - seg.x1); return <circle key={m.id} cx={sx} cy={seg.y1 + (seg.y2 - seg.y1) * u} r={4.5} fill={toneOf(m)} stroke="var(--surface)" strokeWidth={2} /> })}
          {L.messages.map(({ m, seg, lost, arrive }) => {
            const tone = toneOf(m), ang = Math.atan2(seg.y2 - seg.y1, seg.x2 - seg.x1) * 180 / Math.PI
            if (lost) return seen(lost.t) && sx >= lost.x - .6 && <Cross key={m.id} x={lost.x} y={lost.y} tone={tone} />
            if (!seen(arrive)) return null
            if (m.state === 'in-flight') return <circle key={m.id} cx={seg.x2} cy={seg.y2} r={4.5} fill="var(--surface)" stroke={tone} strokeWidth={2} />
            if (m.state === 'refused') { const y = seg.y2 + (seg.y2 > seg.y1 ? -5 : 5); return <g key={m.id}><circle cx={seg.x2} cy={y} r={6} fill="var(--surface)" stroke={tone} strokeWidth={2} /><path d={`M${seg.x2 - 4} ${y + 4}l8 -8`} stroke={tone} strokeWidth={2} /></g> }
            return <path key={m.id} d="M0 0L-10 -4.6Q-7.6 0 -10 4.6Z" fill={tone} transform={`translate(${seg.x2} ${seg.y2}) rotate(${ang})`} />
          })}
          {L.arcs.map(a => seen(a.at) && <g key={a.key} className="ln-in-fade" style={{ ['--c' as string]: a.closed ? 'var(--bad)' : LATE }}><path d={a.d} fill="none" stroke="var(--c)" strokeWidth={a.closed ? 3 : 2.2} strokeLinecap="round" /><path d="M2 0L-9 -5Q-6.6 0 -9 5Z" fill="var(--c)" transform={`translate(${a.tip[0]} ${a.tip[1]}) rotate(${a.tip[2] * 180 / Math.PI})`} /></g>)}
          {run.items.map((e, k) => {
            if (e.kind === 'event') { const i = run.lanes.findIndex(l => l.id === e.lane); if (i < 0 || !seen(e.at)) return null; const x = L.x(e.at), y = L.rows[i].y, p = L.labels.get(`e:${e.id}`), tone = e.tone ?? (e.mark === 'cross' ? 'var(--bad)' : e.mark === 'spot' ? 'var(--accent)' : 'var(--ink)')
              return <g key={k} {...pickProps('event', e.id, e.pick, `${name(e.lane)}: ${e.label ?? 'event'}`)}><circle cx={x} cy={y} r={15} fill="transparent" /><MarkShape mark={e.mark} x={x} y={y} tone={tone} />{p && <Label p={p} pick={e.pick && !!onSelect} on={selected === e.id} inside={Math.abs(p.y + 8.5 - y) < 1} />}</g> }
            if (e.kind === 'status') return <g key={k}>{extraLabel(`s:${k}`, e.at)}</g>
            if (e.kind === 'wait') return <g key={k}>{extraLabel(`w:${k}`, e.at)}</g>
            return null
          })}
          {[...L.labels].map(([key, p]) => key[0] === 'f' && seen(p.at) && <g key={key} className="ln-label fill"><text x={p.x} y={p.y + 13}>{p.lines[0]}</text></g>)}
          {L.cuts.map((c, k) => { const p = L.labels.get(`c:${k}`); return p && seen(c.c.at) && <g key={k} className="ln-label"><text className="note plain" x={p.x} y={p.y + 11.5}>{p.lines[0]}</text></g> })}
          {L.messages.map(({ m, seg, lost, arrive }) => {
            const p = L.labels.get(`m:${m.id}`); if (!seen(m.at)) return null
            const state = m.state && m.state !== 'normal' ? `, ${m.note || NOTE[m.state] || 'under way'}` : ''
            return <g key={m.id} {...pickProps('message', m.id, m.pick, `Message from ${name(m.from)} to ${name(m.to)}${m.label ? `: ${m.label}` : ''}${state}`)}>
              {m.pick && onSelect && <line {...seg} x2={sx >= seg.x2 ? seg.x2 : lost ? lost.x : seg.x2} stroke="transparent" strokeWidth={16} />}
              {/* what became of it is told once it has happened */}
              {p && <Label p={seen(lost?.t ?? arrive) || (m.note && m.state === undefined) ? p : { ...p, note: undefined }} pick={m.pick && !!onSelect} on={selected === m.id} />}
            </g>
          })}
          {L.pins.map(({ p, x, y, up, x0, fill }) => {
            if (!seen(p.asked ?? p.at)) return null
            const i = run.lanes.findIndex(l => l.id === p.lane), row = L.rows[i], landed = seen(p.at), dragging = drag?.id === p.id, lab = L.labels.get(`p:${p.id}`), can = !!p.drag && !!onPinMove
            const text = `Read from ${name(p.lane)}${run.format ? ` at ${run.format(p.at)}` : ''}: ${p.label ?? fill.label ?? ''}${p.note ? `, ${p.note}` : ''}`
            const pick = pickProps('pin', p.id, p.pick, text)
            return <g key={p.id} opacity={dragging ? .25 : 1} {...pick} {...(can ? { className: 'ln-pick ln-drag', tabIndex: 0, role: 'button', 'aria-label': `${text}. Arrow keys move it.` } : {})}
              onKeyDown={e => { pinKeys(p)(e); if (!e.defaultPrevented) (pick as { onKeyDown?: (e: KeyboardEvent) => void }).onKeyDown?.(e) }}
              {...(can ? {
                onPointerDown: (e: PointerEvent<SVGGElement>) => { e.currentTarget.setPointerCapture(e.pointerId); setDrag(where(p, e)) },
                onPointerMove: (e: PointerEvent) => { if (dragging) setDrag(where(p, e)) },
                onPointerCancel: () => setDrag(null),
                onPointerUp: (e: PointerEvent) => { if (!dragging) return; const d = where(p, e); setDrag(null); if (Math.abs(d.x - (x0 ?? x)) > 3 || run.lanes[d.lane].id !== p.lane) onPinMove!(p.id, { at: snap(L.inv(d.x)), lane: run.lanes[d.lane].id }) },
              } : {})}>
              {x0 !== undefined && <g clipPath={`url(#${uid}c)`}><path d={`M${x0} ${y}H${x - 9}`} stroke={LATE} strokeWidth={3} strokeDasharray="1 6" strokeLinecap="round" /><circle cx={x0} cy={y} r={3.5} fill="var(--surface)" stroke={LATE} strokeWidth={2} /></g>}
              {landed && <><PinShape x={x} y={y} to={row.y} up={up} tone={fill.tone} verdict={p.verdict} /><rect x={x - 16} y={Math.min(y, row.y) - 12} width={32} height={Math.abs(y - row.y) + 24} fill="transparent" />{lab && <Label p={lab} pick={p.pick || can} on={selected === p.id} />}</>}
            </g>
          })}
          {drag && (() => { const p = run.items.find((i): i is Pin => i.kind === 'pin' && i.id === drag.id); if (!p) return null; const r = L.rows[drag.lane], t = snap(L.inv(drag.x)), f = fillAt(run, run.lanes[drag.lane].id, t), text = [run.format?.(t), f.label].filter(Boolean).join(', '), w = measure(text), left = drag.x + w + 22 > L.width
            return <g pointerEvents="none"><PinShape x={drag.x} y={r.top - 14} to={r.y} up tone={f.tone} /><rect x={left ? drag.x - w - 20 : drag.x + 11} y={r.top - 26} width={w + 10} height={22} rx={6} fill="var(--raised)" stroke="var(--line-2)" /><g className="ln-label fill"><text x={left ? drag.x - w - 15 : drag.x + 16} y={r.top - 10}>{text}</text></g></g> })()}
          {L.ticks.map(t => <g key={t.x}><line x1={t.x} x2={t.x} y1={L.plotH + 1} y2={L.plotH + 7} stroke="var(--line-2)" /><text className="ln-tick" x={t.x} y={L.plotH + 21} textAnchor="middle">{t.text}</text></g>)}
        </svg>
      </div>
    </div>
    <span className="ln-more" data-on={more} aria-hidden />
    <ol className="ln-words">{words.map((w, i) => <li key={i}>{w}</li>)}</ol>
  </div>
}

function PinShape({ x, y, to, up, tone, verdict }: { x: number; y: number; to: number; up: boolean; tone?: string; verdict?: Pin['verdict'] }) {
  return <g><path d={`M${x} ${y + (up ? 6 : -6)}V${to}`} stroke="var(--ink)" strokeWidth={2} /><circle cx={x} cy={to} r={2.6} fill="var(--ink)" />
    {verdict === 'bad' && <circle cx={x} cy={y} r={9.5} fill="none" stroke="var(--bad)" strokeWidth={2} />}
    <circle cx={x} cy={y} r={6.2} fill={tone ?? 'var(--surface)'} stroke="var(--ink)" strokeWidth={2} /></g>
}
function Band({ p, row, cutOff, hatch }: { p: Piece; row: Layout['rows'][number]; cutOff: boolean; hatch: string }) {
  const { tone } = p.fill, y = row.y, w = p.x1 - p.x0
  if (w <= 0) return null
  if (row.line) return <rect x={p.x0} y={row.top} width={w} height={row.h} rx={p.first && p.last ? 2 : 0} fill={tone ?? 'var(--line-2)'} opacity={p.status === 'up' ? 1 : .3} />
  if (p.status === 'crashed' || p.status === 'offline') return <g><rect x={p.x0} y={row.top - 1} width={w} height={row.h + 2} fill="var(--surface)" /><path d={`M${p.x0 + (p.status === 'crashed' ? 9 : 0)} ${row.top + .5}H${p.x1}M${p.x0 + (p.status === 'crashed' ? 9 : 0)} ${row.bot - .5}H${p.x1}`} stroke="var(--line-2)" strokeDasharray="3 4" /></g>
  const d = bandPath(p, y, row.h, cutOff)
  return <g><path d={d} fill={ground(tone)} />
    {p.status === 'paused' && <path d={d} fill={hatch} />}
    {p.edge && <rect x={p.x0} y={row.top} width={3.5} height={row.h} fill={tone ?? 'var(--ink-3)'} />}</g>
}
function Line({ m, seg, lost, on }: { m: Message; seg: Layout['messages'][number]['seg']; lost?: { x: number; y: number }; on: boolean }) {
  const tone = toneOf(m), dx = seg.x2 - seg.x1, dy = seg.y2 - seg.y1, len = Math.hypot(dx, dy) || 1, back = lost ? 0 : m.state === 'refused' ? 9 : m.state === 'in-flight' ? 0 : 7
  const ex = lost ? lost.x : seg.x2 - dx / len * back, ey = lost ? lost.y : seg.y2 - dy / len * back, w = on ? 3.2 : 2
  const dash = m.dashed ? '2 5' : m.state === 'late' ? '8 4' : undefined
  if (m.state === 'duplicate') { const nx = -dy / len * 2.2, ny = dx / len * 2.2; return <g stroke={tone} strokeWidth={on ? 2 : 1.4}><line x1={seg.x1} y1={seg.y1} x2={ex} y2={ey} stroke="var(--surface)" strokeWidth={8} />{[1, -1].map(s => <line key={s} x1={seg.x1 + nx * s} y1={seg.y1 + ny * s} x2={ex + nx * s} y2={ey + ny * s} />)}</g> }
  return <g>
    <line x1={seg.x1} y1={seg.y1} x2={ex} y2={ey} stroke="var(--surface)" strokeWidth={6} />
    {lost && <line x1={lost.x} y1={lost.y} x2={seg.x2} y2={seg.y2} stroke={mix(tone, 45)} strokeWidth={1.6} strokeDasharray="1.5 5" strokeLinecap="round" />}
    <line x1={seg.x1} y1={seg.y1} x2={ex} y2={ey} stroke={tone} strokeWidth={w} strokeDasharray={dash} strokeLinecap="round" />
    <circle cx={seg.x1} cy={seg.y1} r={2.8} fill={tone} />
  </g>
}

/** What the reader can do with the selected thing. The row keeps its height when nothing is selected. */
export function Actions({ title, options, value, onChange, empty }: {
  /** what is selected, e.g. 'Message 3, "Buy seat 14C"'. Leave it out when nothing is */
  title?: string
  options: readonly { value: string; label: string }[]
  value?: string
  onChange: (v: string) => void
  /** shown when nothing is selected, e.g. 'Select a message to drop or delay it.' */
  empty: string
}) {
  return <div className="ln-actions">{title ? <><b>{title}</b><div className="seg" role="group" aria-label={title}>{options.map(o => <button type="button" key={o.value} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>)}</div></> : <span>{empty}</span>}</div>
}

/** A row of facts under the lanes: what each side believes, what is true, totals. */
export function Facts({ items }: { items: { label: string; value: string; note?: string; tone?: string; strong?: boolean }[] }) {
  return <dl className="ln-facts">{items.map(f => <div key={f.label} data-strong={f.strong || undefined} style={{ ['--c' as string]: f.tone ?? 'var(--line-2)' }}><dt>{f.label}</dt><dd>{f.value}{f.note && <small>{f.note}</small>}</dd></div>)}</dl>
}
