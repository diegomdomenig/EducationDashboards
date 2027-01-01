import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { prefersReducedMotion, useWidth } from '@/ui'
import { Balancer, Cache, DbCopy, Glyph, Modules, Rack, width, type Draw } from './glyphs'
import { layoutOf, round, slotEnd, unite, type Placed, type PlacedLink } from './layout'
import { rank, stageInfo, type Content, type Copy, type Rect, type Stage } from './stages'
import './map.css'

export * from './stages'
export { BuyersPage, RecapPanel, MapReadout, nameOf, type BuyersPageProps, type Recap, type ActionState } from './panels'

/**
 * broken: does not run. slow: answers late. unreachable: runs, but nothing gets to it. doubt: nobody knows what it holds or did.
 * affected: reached by a fault elsewhere. gone: a content that was lost. unjustified: has no reason to be there.
 * plain: nothing is wrong; the part keeps its look and carries the tag as a label.
 * read, change, destroy: what an attacker can do to it. captured: run by the attacker.
 */
export type PartState = 'broken' | 'slow' | 'unreachable' | 'doubt' | 'affected' | 'gone' | 'unjustified' | 'read' | 'change' | 'destroy' | 'captured' | 'plain'
const WORD: Record<PartState, string> = { broken: 'down', slow: 'slow', unreachable: 'cut off', doubt: 'in doubt', affected: '', gone: 'gone', unjustified: 'no reason given', read: 'can read', change: 'can change', destroy: 'can destroy', captured: 'captured', plain: '' }
export type StateValue = PartState | { state: PartState; /** replaces the default word; '' removes it */ tag?: string }
export type Flow = { label?: string; /** 0 to 1, drawn as the width of the line */ amount?: number; state?: 'cut' | 'slow' | 'strong' | 'off' }

export type BalconyMapProps = {
  stage: Stage
  /** accessible description */
  label: string
  selected?: string | null
  onSelect?: (id: string) => void
  /** ids that can be selected besides the parts: links, copies (`db/1`), contents (`db.outbox`), buildings (`building/A`) */
  alsoSelectable?: string[]
  /** restrict selection to these ids */
  onlySelectable?: string[]
  /** 'stage' (default) colours what the stage added; or give ids; [] for none */
  added?: 'stage' | string[]
  /** by id of a part, copy, content or building. A building's state passes to the copies in it, a part's to its copies. */
  states?: Record<string, StateValue>
  /** load labels under a part's name */
  notes?: Record<string, string>
  /** labels, widths and states of links */
  flows?: Record<string, Flow>
  /** ids that stay in full strength while the rest fades */
  focus?: string[]
  /** arrows drawn over the map, hop by hop, in the attacker's colour */
  routes?: { from: string; to: string; label?: string }[]
  /** replaces shapes by squares on one scale; the largest is `areaSide` wide */
  areas?: Record<string, { value: number; label: string; /** where the label stands; by default beside the square, above it in the compact drawing */ at?: 'right' | 'above' | 'left' }>
  /** width of the largest square in the wide drawing, 84 unless given */
  areaSide?: number
  extras?: string[]
  hide?: string[]
  hideLinks?: boolean
  names?: Record<string, string>
  contents?: Record<string, Content[]>
  copies?: Record<string, Copy[]>
  counts?: Record<string, number>
  /** machines of the main program drawn as stopped */
  lost?: number
  /** a few machines of the main program in a state of their own, with a label under them: `{ count: 1, state: 'broken', label: '1 of 84' }` */
  mark?: { count: number; state: PartState; label?: string }
  buildings?: boolean
  legend?: boolean
  size?: 'auto' | 'wide' | 'compact'
}
const norm = (s?: StateValue) => typeof s === 'string' ? { state: s, tag: WORD[s] } : s && { state: s.state, tag: s.tag ?? WORD[s.state] }
const mid = (r: Rect) => [r.x + r.w / 2, r.y + r.h / 2] as const

export function BalconyMap(p: BalconyMapProps) {
  const [ref, w] = useWidth(860), svg = useRef<SVGSVGElement>(null), uid = useId().replace(/[^a-z0-9]/gi, ''), dots = `url(#dots${uid})`
  const compact = p.size === 'compact' || (p.size !== 'wide' && w < 700), px = compact ? Math.min(Math.max(w, 260), 400) : Math.max(w, 700)
  const target = useMemo(() => { let f = 1, l = layoutOf({ ...p, compact, bands: p.buildings !== false, f }); f = l.view.w / px; return layoutOf({ ...p, compact, bands: p.buildings !== false, f }) }, [p.stage, p.extras?.join(), p.hide?.join(), JSON.stringify(p.names), JSON.stringify(p.copies), p.buildings, compact, px])
  const view = useCamera(target.view, compact), f = view.w / px, lay = target
  const [focused, setFocused] = useState<string | null>(null)
  const info = stageInfo(p.stage), added = new Set(p.added === undefined || p.added === 'stage' ? info.added : p.added), has = new Set(lay.parts.map(q => q.part.id))
  const isAdded = (id: string) => added.has(id)
  const canPick = (id: string) => !!p.onSelect && (p.onlySelectable ? p.onlySelectable.includes(id) : has.has(id) || !!p.alsoSelectable?.includes(id))
  const first = p.onlySelectable?.[0] ?? lay.parts[0].part.id
  const pickable = (id: string) => canPick(id)
  const tabStop = [focused, p.selected, first].find(id => id && pickable(id)) ?? first
  const dimmed = (id: string) => !!p.focus && !p.focus.some(k => k === id || k.startsWith(`${id}/`) || k.startsWith(`${id}.`) || id.startsWith(`${k}/`) || id.startsWith(`${k}.`))
  const building = (b?: string) => b === undefined ? undefined : p.states?.[`building/${b}`]
  const interactive = (id: string, name: string) => canPick(id) ? {
    role: 'button', tabIndex: tabStop === id ? 0 : -1, 'data-id': id, 'aria-pressed': p.selected === id, 'aria-label': [name, norm(p.states?.[id])?.tag].filter(Boolean).join(', '),
    onClick: (e: React.MouseEvent) => { e.stopPropagation(); p.onSelect!(id) }, onFocus: (e: React.FocusEvent) => { e.stopPropagation(); setFocused(id) },
    onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); p.onSelect!(id) } },
  } : { 'data-id': id }
  const onKey = (e: KeyboardEvent) => {
    const dir = ({ ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] } as Record<string, [number, number]>)[e.key]
    if (!dir) return
    e.preventDefault(); e.stopPropagation()
    const c = (el: Element) => { const b = el.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2] }, here = (e.target as Element).closest('[data-id]')
    if (!here) return
    const [x, y] = c(here); let best: SVGGElement | null = null, score = Infinity
    for (const el of svg.current!.querySelectorAll<SVGGElement>('[role=button]')) { if (el === here) continue; const [a, b] = c(el), along = (a - x) * dir[0] + (b - y) * dir[1], across = Math.abs((a - x) * dir[1]) + Math.abs((b - y) * dir[0]); if (along > 4 && along + across * 2.2 < score) { score = along + across * 2.2; best = el } }
    best?.focus()
  }

  const content = (part: string) => (c: Content, r: Rect, node: ReactNode) => {
    const id = `${part}.${c.id}`, s = norm(p.states?.[id])
    return <g className={`bm-content ${s ? `st-${s.state}` : ''} ${p.selected === id ? 'is-on' : ''}`} {...interactive(id, c.label)}>{canPick(id) && <title>{c.label}</title>}<rect {...r} width={r.w} height={r.h} fill="transparent" />{node}{s?.state === 'gone' && <line x1={r.x + r.w * .12} x2={r.x + r.w * .88} y1={r.y + r.h / 2} y2={r.y + r.h / 2} className="g-strike" />}{p.selected === id && <Corners r={r} pad={2} />}</g>
  }
  const tagWidth = (t = '') => (width(t, 12.5) + 14) * f
  /** `side`: x is the middle of the tag, its left end or its right end */
  const tag = (s: ReturnType<typeof norm>, x: number, y: number, side: 'mid' | 'from' | 'to' = 'mid') => {
    if (!s?.tag) return null
    const tw = tagWidth(s.tag), h = 20 * f, c = side === 'mid' ? x : side === 'from' ? x + tw / 2 : x - tw / 2
    return <g className={`bm-tag st-${s.state}`}><rect x={c - tw / 2} y={y - h / 2} width={tw} height={h} rx={h / 2} /><text x={c} y={y + 4.3 * f} textAnchor="middle" fontSize={12.5 * f}>{s.tag}</text></g>
  }
  const early = rank(p.stage) <= 2, markTag = p.mark?.label ? { state: p.mark.state, tag: p.mark.label } : undefined
  /** Tags stand on the edge of a part or beside it, so that the part stays visible. */
  const ownTag = (q: Placed, s: ReturnType<typeof norm>) => {
    if (!s?.tag) return null
    const { part, r, copies } = q, [cx, cy] = mid(r), bottom = r.y + r.h
    if (part.kind === 'database' && !copies.length) return tag(s, cx, r.y + Math.min(r.w * .16, r.h * .16, 16) + 1)
    if (part.kind === 'servers' && early) return tag(s, r.x + r.w - 18, r.y + 26, 'to')
    if (part.label === 'head') {
      if (compact) return part.kind === 'cache' && !copies.length ? tag(s, r.x + part.name.length * 6.8 * f + 10, r.y - 10 - 4 * f, 'from') : tag(s, slotEnd(part, r), r.y - 10 - 4 * f, 'to')
      if (part.kind === 'servers') return tag(s, r.x + 2 + (markTag ? tagWidth(markTag.tag) + 6 : 0), bottom + 9, 'from')
      if (copies.length > 1 && part.kind !== 'balancer') { const [a, b] = copies.slice(-2).map(k => k.r), y = (a.y + a.h + b.y) / 2; return part.kind === 'database' ? tag(s, r.x + r.w + 5, y, 'to') : tag(s, cx, y - 2) }
      return tag(s, cx, bottom + (part.kind === 'cache' ? -2 : 10))
    }
    if (r.w < 30 && !compact) return part.id === 'time-limits' ? tag(s, r.x + r.w + 7, cy, 'from') : part.id === 'target' ? tag(s, cx, bottom + 12) : tag(s, cx + 10, bottom + 11, 'to')
    return tag(s, cx, r.w < 30 ? r.y - 9 : part.label === 'above' && !compact ? bottom - 3 : r.y)
  }
  const copyTag = (q: Placed, copy: Copy, r: Rect, i: number) => {
    const s = copyState(q, copy); if (!s?.tag) return null
    const { part } = q, [cx, cy] = mid(r), bottom = r.y + r.h, tw = tagWidth(s.tag), lead = leads(q, copy)
    if (part.kind === 'database') {
      if (compact) return tw < 54 ? tag(s, r.x + Math.min(42, r.w * .36) + 3, cy + 14 + 15 * f, 'from') : tag(s, cx, bottom + 2)
      if (tw < 54 * f) return tag(s, r.x + 42 + 7 + 20 * f, (lead ? r.y + 11 : cy - 2) - 4.3 * f, 'from')
      return tag(s, r.x + r.w + 6, lead ? bottom + 6 : cy + 11, 'to')
    }
    if (part.label !== 'head') return tag(s, cx, part.label === 'above' ? bottom - 3 : r.y)
    return tag(s, cx, compact ? bottom + 3 : part.kind === 'cache' ? i === 2 ? r.y - 8 : bottom + 5 : bottom + 2)
  }
  /** the database machine that also shows the jobs and the outbox */
  const leads = (q: Placed, copy: Copy) => q.part.kind === 'database' && copy.role === 'leader' && (p.contents?.[q.part.id] ?? q.part.contents).some(c => ['jobs', 'outbox'].includes(c.id))
  const copyState = (q: Placed, copy: Copy) => norm(p.states?.[`${q.part.id}/${copy.id}`]) ?? norm(building(copy.building))
  const drawPart = (q: Placed, layer: 'shape' | 'text') => {
    const { part, r } = q, id = part.id, own = norm(p.states?.[id]), cs = (p.contents?.[id] ?? part.contents).map(c => ({ ...c, added: c.added ?? isAdded(`${id}.${c.id}`) }))
    const d: Draw = { r, f, contents: cs, content: content(id), lost: id === 'servers' ? p.lost : undefined, mark: id === 'servers' ? p.mark : undefined, dots, big: early, count: p.counts?.[id] ?? part.count }
    const area = p.areas?.[id], maxArea = p.areas && Math.max(...Object.values(p.areas).map(a => a.value)), side = area ? (compact ? 46 : p.areaSide ?? 84) * Math.sqrt(area.value / maxArea!) : 0, [cx] = mid(r), head = part.label === 'head'
    const mods = id === 'servers' && cs.find(c => c.id === 'modules')
    // A square stands on the foot of its part. Those of the tall parts stand below them, or on the line with the name in the compact drawing.
    const aw = area ? width(area.label, 13.4) * f : 0, ax = !head ? cx - side / 2 : compact ? slotEnd(part, r) + 4 - aw - side - 7 : Math.min(r.x, r.x + r.w + 10 - aw - side - 7), ay = !head ? r.y + r.h : compact ? r.y - 9 : r.y + r.h + 9 + Math.max(side, 15 * f)
    const square = { x: ax, y: ay - side, w: side, h: side }, framed = area && !head ? unite(r, square) : r, at = area?.at ?? (compact && !head ? 'above' : 'right'), marked = p.mark && id === 'servers' ? q.copies.at(-1)?.r ?? r : undefined
    if (layer === 'text') return <g key={id} className={`bm-text ${part.outside ? 'is-out' : ''} ${compact && lay.bands.length && q.copies.some(k => k.copy.building !== undefined) ? 'on-band' : ''} ${dimmed(id) && !q.copies.some(k => !dimmed(`${id}/${k.copy.id}`)) ? 'is-dim' : ''}`}>
      {area && <><rect x={ax} y={ay - side} width={side} height={side} className="bm-area" /><text {...(at === 'above' ? { x: ax + side / 2, y: ay - side - 7, textAnchor: 'middle' as const } : at === 'left' ? { x: (head ? ax : framed.x - 9) - 7, y: ay - side / 2 + 4.5 * f, textAnchor: 'end' as const } : { x: (head ? ax + side : framed.x + framed.w + 9) + 7, y: ay - side / 2 + 4.5 * f })} fontSize={13 * f} fontWeight={600} className="t halo">{area.label.trim()}</text></>}
      <text x={q.name.x} y={q.name.y} textAnchor={q.name.a} fontSize={(head && early ? 15 : 12.8) * f} className="t halo" fontWeight={600}>{q.name.lines.map((s, i) => <tspan key={i} x={q.name.x} dy={i ? 14 * f : 0}>{s}</tspan>)}</text>
      {p.notes?.[id] && <text x={q.note.x + (head && !early ? compact ? own?.tag ? (q.note.a === 'end' ? -1 : 1) * (tagWidth(own.tag) + 6) : 0 : id === 'servers' ? (own?.tag ? tagWidth(own.tag) + 8 : 0) + (markTag ? tagWidth(markTag.tag) + 8 : 0) : 0 : 0)} y={q.note.y} textAnchor={q.note.a} fontSize={12.2 * f} className="t2 halo">{p.notes[id]}</text>}
      {q.copies.map(({ copy, r: cr }, i) => <g key={copy.id}>{copyTag(q, copy, cr, i)}</g>)}
      {ownTag(q, own)}
      {marked && markTag && <><line x1={marked.x + 7} x2={marked.x + 7} y1={marked.y + marked.h - 1} y2={marked.y + marked.h + 5} className="bm-lead" />{tag(markTag, marked.x, compact ? marked.y + marked.h + 4 + 10 * f : marked.y + marked.h + 14, 'from')}</>}
    </g>
    const copies = q.copies.map(({ copy, r: cr }) => {
      const cid = `${id}/${copy.id}`, s = copyState(q, copy) ?? own, dd = { ...d, r: cr, count: copy.count ?? d.count }
      return { cid, node: <g key={cid} className={`bm-copy ${s ? `st-${s.state}` : ''} ${isAdded(cid) ? 'is-added' : ''} ${dimmed(cid) ? 'is-dim' : ''}`} {...interactive(cid, `${part.name}, ${copy.name ?? `copy ${copy.id}`}${copy.role ? `, ${copy.role}` : ''}`)}>
        <rect {...cr} width={cr.w} height={cr.h} fill="transparent" />
        {part.kind === 'servers' ? <Rack r={cr} count={dd.count} d={{ ...dd, lost: undefined, mark: copy === q.copies.at(-1)?.copy ? dd.mark : undefined }} /> : part.kind === 'database' ? <DbCopy r={cr} copy={copy} bare={!compact && !!copyState(q, copy)?.tag && (leads(q, copy) ? tagWidth(copyState(q, copy)!.tag) < 54 * f : tagWidth(copyState(q, copy)!.tag) >= 54 * f)} d={dd} /> : part.kind === 'balancer' ? <Balancer r={cr} /> : part.kind === 'cache' ? <Cache r={cr} d={dd} /> : <Glyph part={part} d={dd} />}
        {p.selected === cid && <Corners r={cr} pad={3} />}</g> }
    })
    return <g key={id} className={`bm-part ${part.outside ? 'is-out' : ''} ${own ? `st-${own.state}` : ''} ${isAdded(id) ? 'is-added' : ''} ${dimmed(id) ? 'is-dim' : ''} ${p.selected === id ? 'is-on' : ''}`} {...interactive(id, part.name)}>
      <rect x={q.hit.x - 3} y={q.hit.y - 3} width={q.hit.w + 6} height={q.hit.h + 6} fill="transparent" />
      <g opacity={area ? .22 : undefined}>{copies.length ? copies.map(k => k.node) : <Glyph part={part} d={d} />}{id === 'time-limits' && !compact && has.has('search') && <Glyph part={part} d={{ ...d, r: { x: 399, y: 472, w: 22, h: 22 } }} />}{mods && (q.copies.length ? q.copies.map(k => k.r) : [r]).map((cr, i) => <Modules key={i} r={cr} c={mods} d={d} />)}</g>
      {p.selected === id && <Corners r={framed} pad={compact && !early ? r.w < 30 ? 3 : 6 : 9} />}
    </g>
  }

  const visible = (k: PlacedLink) => p.flows?.[k.id]?.state !== 'off' && (!k.quiet || !!p.flows?.[k.id] || !!p.focus?.includes(k.id) || !!p.selected && [k.id, k.from, k.to].includes(p.selected))
  /** drawn first, so that a link in the same lane stays whole */
  const isCut = (k: PlacedLink) => p.flows?.[k.id]?.state === 'cut'
  const drawLink = (k: PlacedLink, hit: boolean) => {
    const flow = p.flows?.[k.id], add = isAdded(k.id) || ((p.added === undefined || p.added === 'stage' || !!p.added.length) && (isAdded(k.from) || isAdded(k.to))), on = p.selected === k.id, near = !!p.selected && (k.from === p.selected || k.to === p.selected)
    if (!visible(k)) return null
    if (hit) return canPick(k.id) ? <g key={k.id} className="bm-linkhit" {...interactive(k.id, k.name)}><path d={k.d} className="hit" /></g> : null
    const sw = flow?.amount !== undefined ? 1.4 + 13 * flow.amount : flow?.state === 'strong' ? 3.6 : k.main ? 2.3 : 1.5, head = 4.5 + sw * .9, { x, y, dx, dy } = k.tip, cut = flow?.state === 'cut', [lx, ly, la] = compact ? [(k.lab ?? [k.mid[0] + 8])[0], k.lab ? k.lab[1] : k.mid[1] + 4, 'start'] as const : k.labelAt ? [k.labelAt[0], k.labelAt[1] - Math.max(0, sw / 2 - 2), k.labelAt[2] ?? 'middle'] as const : [k.mid[0] + 8, k.mid[1] + 4, 'start'] as const
    const short = round([...k.path.slice(0, -1), [x - dx * head * .8, y - dy * head * .8]])
    return <g key={k.id} className={`bm-link ${k.after ? 'is-after' : ''} ${k.main ? 'is-main' : ''} ${add ? 'is-added' : ''} ${on || near ? 'is-on' : ''} ${flow?.state ? `lk-${flow.state}` : ''} ${p.focus && !p.focus.includes(k.id) && (dimmed(k.from) || dimmed(k.to)) ? 'is-dim' : ''}`}>
      <path d={short} strokeWidth={sw} className="run" /><path d={`M${x} ${y}l${-dx * head - dy * head * .55} ${-dy * head + dx * head * .55}l${dy * head * 1.1} ${-dx * head * 1.1}z`} className="tip" />
      {cut && <path d={`M${k.mid[0] - 7} ${k.mid[1] - 7}l14 14m0 -14l-14 14`} className="cross" />}
      {flow?.label && <text x={lx} y={ly} textAnchor={la} fontSize={12.2 * f} className="t2 halo" fontWeight={550}>{!compact && k.stack ? flow.label.split(' ').map((t, i) => <tspan key={i} x={lx} dy={i ? 15 * f : 0}>{t}</tspan>) : flow.label}</text>}
    </g>
  }

  const at = (id: string): Rect | undefined => { const q = lay.parts.find(k => k.part.id === id.split(/[/.]/)[0]); return q && (id.includes('/') ? q.copies.find(k => `${q.part.id}/${k.copy.id}` === id)?.r : q.hit) }
  const { wall } = lay, markX = compact ? wall.x + wall.w - 96 * f : wall.x + 21, used = new Set(Object.values(p.states ?? {}).map(s => norm(s)!.state))
  const items = [{ k: 'mem', t: 'Memory: lost on restart' }, { k: 'disk', t: 'Disk: kept on restart' }, ...(added.size ? [{ k: 'add', t: 'Added here' }] : []), ...(lay.bands.length ? [{ k: 'band', t: lay.bands.every(b => b.name.length === 1) ? `Buildings ${lay.bands.map(b => b.name).join(', ')}` : 'One building' }] : []), ...(!p.hideLinks && lay.links.some(k => k.after && (!k.quiet || p.selected)) ? [{ k: 'later', t: 'The buyer does not wait for it' }] : []), ...(used.has('read') || used.has('change') || used.has('destroy') ? [{ k: 'attack', t: 'Within the attacker’s reach' }] : [])]
  return <div className="bm" ref={ref}>
    <svg ref={svg} viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} style={{ width: px, height: view.h / f }} role="group" aria-label={p.label} onKeyDown={onKey}>
      <defs><pattern id={`dots${uid}`} width={5} height={5} patternUnits="userSpaceOnUse"><rect width={5} height={5} className="dot-bg" /><circle cx={2.5} cy={2.5} r={.75} className="dot-fg" /></pattern></defs>
      <g className="bm-wall"><rect {...wall} width={wall.w} height={wall.h} className="floor" />{(p.hideLinks ? [] : lay.doors.filter(([, , , id]) => visible(lay.links.find(k => k.id === id)!))).map(([x, y, a], i) => <path key={i} className="door" d={a === 'v' ? `M${x} ${y - 8}v16` : `M${x - 8} ${y}h16`} />)}
        <path className="door" d={`M${markX - 6} ${wall.y}h${88 * f}`} /><text x={markX} y={wall.y + 6.5 * f} fontSize={21 * f} className="wordmark">Balcony</text></g>
      {lay.bands.map(b => { const s = norm(p.states?.[b.id]); return <g key={b.id} className={`bm-band ${s ? `st-${s.state}` : ''} ${isAdded(b.id) ? 'is-added' : ''}`} {...interactive(b.id, `Building ${b.name}`)}><rect {...b.r} width={b.r.w} height={b.r.h} rx={3} /><text x={b.x} y={b.y} fontSize={14 * f} textAnchor="middle" transform={b.turn ? `rotate(-90 ${b.x} ${b.y}) translate(0 ${4 * f})` : undefined}>{b.name}</text>{p.selected === b.id && <Corners r={b.r} pad={1} />}</g> })}
      <g>{lay.links.filter(() => !p.hideLinks).sort((a, b) => +isCut(b) - +isCut(a)).map(k => drawLink(k, false))}</g>
      {lay.parts.map(q => drawPart(q, 'shape'))}
      <g>{lay.links.filter(() => !p.hideLinks).map(k => drawLink(k, true))}</g>
      {p.routes?.map((r, i) => { const a = at(r.from), b = at(r.to); return a && b && <Route key={`${r.from}${r.to}`} a={a} b={b} i={i} label={r.label} f={f} /> })}
      <g className="bm-labels">{lay.parts.map(q => drawPart(q, 'text'))}</g>
    </svg>
    {p.legend !== false && <ul className="bm-legend">{items.map(i => <li key={i.k}><i className={`k-${i.k}`} />{i.t}</li>)}</ul>}
  </div>
}

function Corners({ r, pad }: { r: Rect; pad: number }) {
  const x = r.x - pad, y = r.y - pad, X = r.x + r.w + pad, Y = r.y + r.h + pad, n = Math.min(12, (X - x) / 3, (Y - y) / 3)
  return <path className="bm-corners" d={`M${x} ${y + n}V${y}H${x + n}M${X - n} ${y}H${X}V${y + n}M${X} ${Y - n}V${Y}H${X - n}M${x + n} ${Y}H${x}V${Y - n}`} />
}
/** From edge to edge of two parts, bowed a little so that two hops between neighbours stay apart. */
function Route({ a, b, i, label, f }: { a: Rect; b: Rect; i: number; label?: string; f: number }) {
  const edge = (r: Rect, x: number, y: number, gap: number) => { const [cx, cy] = mid(r), dx = x - cx, dy = y - cy, k = Math.min((r.w / 2 + gap) / Math.abs(dx || 1e-6), (r.h / 2 + gap) / Math.abs(dy || 1e-6)); return [cx + dx * k, cy + dy * k] }
  const [sx, sy] = edge(a, ...mid(b), 3), [ex, ey] = edge(b, ...mid(a), 5), L = Math.hypot(ex - sx, ey - sy) || 1, bow = Math.min(70, L * .17), mx = (sx + ex) / 2 + (ey - sy) / L * bow, my = (sy + ey) / 2 - (ex - sx) / L * bow, n = Math.hypot(ex - mx, ey - my) || 1, dx = (ex - mx) / n, dy = (ey - my) / n, delay = `${i * .32}s`
  return <g className="bm-route"><path d={`M${sx} ${sy}Q${mx} ${my} ${ex - dx * 7} ${ey - dy * 7}`} pathLength={1} style={{ animationDelay: delay }} className="run" /><path d={`M${ex} ${ey}l${-dx * 11 - dy * 5.5} ${-dy * 11 + dx * 5.5}l${dy * 11} ${-dx * 11}z`} className="tip" style={{ animationDelay: `calc(${delay} + .28s)` }} />{label && <text x={(sx + 2 * mx + ex) / 4} y={(sy + 2 * my + ey) / 4 + 4 * f} textAnchor="middle" fontSize={12.2 * f} fontWeight={600} className="t halo">{label}</text>}</g>
}
/** Pulls the view back (or in) over half a second when the stage changes. */
function useCamera(to: Rect, compact: boolean) {
  const [v, setV] = useState(to), from = useRef(to), mode = useRef(compact), key = `${to.x} ${to.y} ${to.w} ${to.h}`
  useEffect(() => {
    const a = from.current, jump = mode.current !== compact || prefersReducedMotion(); mode.current = compact
    if (jump || (a.x === to.x && a.y === to.y && a.w === to.w && a.h === to.h)) { from.current = to; setV(to); return }
    let raf = 0; const t0 = performance.now(), m = (p: number, q: number, k: number) => p + (q - p) * k
    const tick = (t: number) => { const u = Math.min(1, Math.max(0, (t - t0) / 520)), k = 1 - (1 - u) ** 3, now = { x: m(a.x, to.x, k), y: m(a.y, to.y, k), w: m(a.w, to.w, k), h: m(a.h, to.h, k) }; from.current = now; setV(now); if (u < 1) raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf)
  }, [key, compact])
  return mode.current === compact ? v : to
}
