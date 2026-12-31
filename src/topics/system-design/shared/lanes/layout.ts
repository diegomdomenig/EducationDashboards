// Finds a place for everything: how far apart the moments and lanes stand, and where each label goes.
// Labels are tried at many positions and accepted only where they touch no line, mark or other label;
// if one does not fit, the moments around it move apart and the search starts again.
import { allTimes, arrival, latest } from './helpers'
import type { Cut, Fill, LaneEvent, Message, Pin, Run, Status, StatusChange, Time, Wait } from './types'

export type Rect = { x: number; y: number; w: number; h: number }
export type Seg = { x1: number; y1: number; x2: number; y2: number }
export type Placed = Rect & { lines: string[]; note?: string; at: Time; /** a hairline to the thing it names, if it had to stand away from it */ lead?: Seg }
export type Row = { y: number; top: number; bot: number; h: number; line: boolean }
export type Piece = { x0: number; x1: number; fill: Fill; status: Status; first: boolean; last: boolean; edge: boolean; opens: boolean }
export type Arc = { d: string; tip: [number, number, number]; at: Time; until: Time; closed: boolean; key: string }
export type Layout = {
  width: number; height: number; plotH: number; rows: Row[]; x: (t: Time) => number; inv: (x: number) => Time; startX: number
  labels: Map<string, Placed>; pieces: Piece[][]; messages: { m: Message; seg: Seg; arrive: Time; lost?: { x: number; y: number; t: Time } }[]
  pins: { p: Pin; x: number; y: number; up: boolean; x0?: number; fill: Fill }[]
  cuts: { c: Cut; y: number; x0: number; x1: number; label: string }[]; arcs: Arc[]
  waits: { w: Wait; x0: number; x1: number; lane: number }[]
  ticks: { x: number; text: string }[]; stretched: boolean; failed: string[]
}

export const BAR = 28, LINE = 4, STRIP = 20
export const FONT = "550 13px 'Instrument Sans Variable', system-ui, sans-serif", SMALL = "12px 'Instrument Sans Variable', system-ui, sans-serif"
const LH = 17, NH = 15, X0 = 19
let ctx: CanvasRenderingContext2D | null = null
export function measure(text: string, font = FONT) {
  ctx ??= document.createElement('canvas').getContext('2d')
  if (!ctx) return text.length * 7
  ctx.font = font
  return Math.ceil(ctx.measureText(text).width) + 1
}
const width = (lines: string[], note?: string) => Math.max(...lines.map(l => measure(l)), note ? measure(note, SMALL) : 0)

/** Split into n lines so that the longest is as short as possible. */
function wrap(text: string, n: number): string[] {
  if (text.includes('\n')) return text.split('\n')
  const words = text.split(' ')
  if (n === 1 || words.length < n) return [text]
  let best = [text], bestW = Infinity
  for (let i = 1; i < words.length; i++) {
    const head = words.slice(0, i).join(' '), rest = wrap(words.slice(i).join(' '), n - 1), w = Math.max(measure(head), ...rest.map(r => measure(r)))
    if (w < bestW) { bestW = w; best = [head, ...rest] }
  }
  return best
}
const variants = (text: string) => { const w = measure(text), out = text.includes('\n') ? [wrap(text, 1)] : w <= 96 ? [[text]] : w <= 190 ? [[text], wrap(text, 2)] : [wrap(text, 2), wrap(text, 3), [text]]; return out }

const overlap = (a: Rect, b: Rect, px: number, py: number) => a.x < b.x + b.w + px && b.x < a.x + a.w + px && a.y < b.y + b.h + py && b.y < a.y + a.h + py
export function segHits(s: Seg, r: Rect, pad: number) {
  const x0 = r.x - pad, x1 = r.x + r.w + pad, y0 = r.y - pad, y1 = r.y + r.h + pad, dx = s.x2 - s.x1, dy = s.y2 - s.y1
  let a = 0, b = 1
  for (const [p, q] of [[-dx, s.x1 - x0], [dx, x1 - s.x1], [-dy, s.y1 - y0], [dy, y1 - s.y1]]) {
    if (p === 0) { if (q < 0) return false } else { const t = q / p; if (p < 0) a = Math.max(a, t); else b = Math.min(b, t); if (a > b) return false }
  }
  return true
}
type Cand = Rect & { lines: string[]; cost: number; lead?: Seg }
type Spec = { key: string; at: Time; until: Time; note?: string; cands: Cand[]; optional?: boolean }

export const NOTE: Partial<Record<string, string>> = { dropped: 'lost', late: 'late', duplicate: 'second copy', refused: 'refused' }
const STATUS: Record<Status, string> = { up: 'back', crashed: 'crashed', paused: 'paused', offline: 'offline' }

export function layoutRun(run: Run, avail: number, headerH: number[]): Layout {
  const tries = new Map<string, number>(); let last: Layout | undefined
  const search = (extra: number, limit: number, rounds: number, far = false) => {
    const bumps = new Map<number, number>()
    for (let i = 0; i < rounds; i++) {
      const L = attempt(run, avail, headerH, extra, bumps, far); last = L.layout
      if (L.layout.width > limit) return
      const again = L.missing.filter(s => { if (!s.optional) return true; const n = tries.get(s.key + extra) ?? 0; tries.set(s.key + extra, n + 1); return n < 4 })
      if (!again.length) return L.layout
      const wider = new Set<number>()
      for (const s of again) { const a = L.index(s.at), b = Math.max(a, L.index(s.until) - 1); for (let k = a; k <= Math.min(b, a + 2); k++) wider.add(k) }
      for (const k of wider) bumps.set(k, (bumps.get(k) ?? 0) + 13)
    }
  }
  for (const extra of [0, 14, 28]) { const L = search(extra, avail + 1, 24); if (L) return L }
  // wider than the page: take the narrowest of a few lane distances, or the one with the fewest misses
  let best: Layout | undefined
  for (const extra of [6, 20, 34]) {
    const L = search(extra, best && !best.failed.length ? best.width - 1 : Infinity, 26) ?? last!
    if (!best || L.failed.length < best.failed.length || (L.failed.length === best.failed.length && L.width < best.width)) best = L
  }
  // last resort for a crowded moment: labels stand further off, joined by a hairline
  const L = best!.failed.length ? search(20, Infinity, 30, true) ?? last! : best!
  if (L.failed.length) console.warn('lanes: no clear place for', L.failed)
  return L
}

function attempt(run: Run, avail: number, headerH: number[], extra: number, bumps: Map<number, number>, far: boolean) {
  const { lanes, items } = run, time = run.scale === 'time', n = lanes.length, idx = new Map(lanes.map((l, i) => [l.id, i]))
  const known = (id: string) => idx.has(id)
  const msgs = items.filter((i): i is Message => i.kind === 'message' && known(i.from) && known(i.to) && i.from !== i.to)
  const events = items.filter((i): i is LaneEvent => i.kind === 'event' && known(i.lane)), pinItems = items.filter((i): i is Pin => i.kind === 'pin' && known(i.lane))
  const waits = items.filter((i): i is Wait => i.kind === 'wait' && known(i.lane)), cutItems = items.filter((i): i is Cut => i.kind === 'cut' && known(i.below))
  const statuses = items.filter((i): i is StatusChange => i.kind === 'status' && known(i.lane))

  // --- moments to x
  const ts = allTimes(run); if (!ts.length) ts.push(0)
  const index = (t: Time) => { let k = 0; while (k < ts.length - 1 && ts[k + 1] <= t) k++; return k }
  const lastT = ts[ts.length - 1], circles = waits.filter(w => w.for && known(w.for))
  const activeAt = (t: Time) => circles.filter(w => w.at <= t && (w.until ?? Infinity) > t)
  const min = ts.slice(0, -1).map((t, k) => (time ? 26 : 32) + (bumps.get(k) ?? 0) + (circles.some(w => w.at === t) ? 40 + 44 * Math.min(2, activeAt(t).length) : 0))
  let tail = 44 + (bumps.get(ts.length - 1) ?? 0) + (circles.some(w => w.at === lastT) ? 90 : 0)
  for (const i of items) if (i.at === lastT) { const text = i.kind === 'fill' || i.kind === 'event' ? i.label : i.kind === 'status' ? i.label ?? STATUS[i.status] : i.kind === 'pin' ? i.label : undefined; if (text) tail = Math.max(tail, Math.min(170, measure(text)) + 30) }
  const need = X0 + min.reduce((a, b) => a + b, 0) + tail, W = Math.max(avail, need), room = W - X0 - tail
  const dt = ts.slice(0, -1).map((t, k) => time ? ts[k + 1] - t : 1)
  let lo = 0, hi = room / Math.min(...dt, 1e9)
  for (let i = 0; i < 40; i++) { const k = (lo + hi) / 2; if (dt.reduce((a, d, j) => a + Math.max(min[j], k * d), 0) > room) hi = k; else lo = k }
  const xs = [X0]; dt.forEach((d, j) => xs.push(xs[j] + Math.max(min[j], lo * d)))
  const stretched = time && dt.some((d, j) => min[j] > lo * d * 1.25)
  const x = (t: Time) => { if (t === Infinity) return W; if (t < ts[0]) return X0 - 12; const k = index(t); return k >= ts.length - 1 ? xs[k] : xs[k] + (xs[k + 1] - xs[k]) * (t - ts[k]) / (ts[k + 1] - ts[k]) }
  const inv = (px: number) => { if (px <= xs[0]) return ts[0]; for (let k = 0; k < xs.length - 1; k++) if (px <= xs[k + 1]) return ts[k] + (ts[k + 1] - ts[k]) * (px - xs[k]) / (xs[k + 1] - xs[k]); return lastT }

  // --- lanes to y
  const base = (n > 5 ? 46 : 54) + extra, rows: Row[] = []
  const busy = (id: string) => events.some(e => e.lane === id && e.label) || pinItems.some(p => p.lane === id)
  const edge = (i: number) => busy(lanes[i].id) ? (pinItems.some(p => p.lane === lanes[i].id) ? 46 : lanes[i].look === 'line' ? 40 : 22) : 10
  lanes.forEach((l, i) => {
    const line = l.look === 'line', h = line ? LINE : l.minor ? 20 : BAR
    if (!i) { const y = Math.max(headerH[0] / 2 + 4, edge(0) + h / 2); rows.push({ y, top: y - h / 2, bot: y + h / 2, h, line }); return }
    const p = rows[i - 1], cut = cutItems.some(c => c.below === lanes[i - 1].id) ? STRIP + 8 : 0
    const gap = (l.minor || lanes[i - 1].minor ? base - 6 : base) + cut
    const y = Math.max(p.bot + gap + h / 2, p.y + (headerH[i - 1] + headerH[i]) / 2 + 12)
    rows.push({ y, top: y - h / 2, bot: y + h / 2, h, line })
  })
  const end = rows[n - 1], plotH = Math.max(end.bot + edge(n - 1), end.y + headerH[n - 1] / 2 + 4)
  const regions = [{ a: 2, b: rows[0].top - 3 }, ...rows.slice(1).map((r, i) => ({ a: rows[i].bot + 3, b: r.top - 3 })), { a: end.bot + 3, b: plotH - 1 }]

  // --- shapes
  const segs: Seg[] = [], rects: Rect[] = [], specs: Spec[] = []
  const cuts = cutItems.map(c => { const k = idx.get(c.below)!, y = k < n - 1 ? (rows[k].bot + rows[k + 1].top) / 2 : rows[k].bot + 16; return { c, y, x0: x(c.at), x1: x(c.until ?? Infinity), label: c.label ?? 'network cut' } })
  const pieces = lanes.map((l, i) => {
    const s = l.start ?? -Infinity, e = l.end ?? Infinity, row = rows[i], X = (t: Time) => t === -Infinity ? 2 : x(t)
    const fills = items.filter(f => f.kind === 'fill' && f.lane === l.id) as Extract<typeof items[number], { kind: 'fill' }>[], sts = statuses.filter(f => f.lane === l.id)
    const at = [...new Set([s, ...fills.map(f => f.at), ...sts.map(f => f.at)].filter(t => t >= s && t < e))].sort((a, b) => a - b)
    return at.map((t, k): Piece => {
      const f = latest(fills, t) ?? l.fill ?? {}, before = k ? latest(fills, at[k - 1]) ?? l.fill ?? {} : undefined
      const status = latest(sts, t)?.status ?? l.status ?? 'up', was = k ? latest(sts, at[k - 1])?.status ?? l.status ?? 'up' : status
      if (k) segs.push({ x1: X(t), x2: X(t), y1: row.top, y2: row.bot })
      return { x0: X(t), x1: k < at.length - 1 ? X(at[k + 1]) : X(e), fill: f, status, first: k === 0, last: k === at.length - 1, edge: !!before && (before.tone !== f.tone) && status !== 'crashed', opens: status !== was }
    })
  })
  const messages = msgs.map(m => {
    const a = rows[idx.get(m.from)!], b = rows[idx.get(m.to)!], down = b.y > a.y, arrive = arrival(m, run.scale)
    const seg = { x1: x(m.at), y1: down ? a.bot : a.top, x2: x(arrive), y2: down ? b.top - 1 : b.bot + 1 }
    let lost: { x: number; y: number; t: Time } | undefined
    if (m.state === 'dropped') {
      const hit = m.lostAt === undefined ? cuts.map(c => ({ ...c, f: (c.y - seg.y1) / (seg.y2 - seg.y1) })).filter(c => c.f > 0 && c.f < 1).filter(c => { const px = seg.x1 + (seg.x2 - seg.x1) * c.f; return px >= c.x0 - 1 && px <= c.x1 + 1 }).sort((p, q) => p.f - q.f)[0] : undefined
      let f = hit ? hit.f - (STRIP / 2) / Math.abs(seg.y2 - seg.y1) : .5
      if (m.lostAt !== undefined) f = seg.x2 === seg.x1 ? .5 : Math.min(.97, Math.max(.08, (x(m.lostAt) - seg.x1) / (seg.x2 - seg.x1)))
      // keep the cross in open space, never on a lane it passes
      else if (!hit) for (const g of [.5, .4, .6, .3, .7, .2, .8]) { const y = seg.y1 + (seg.y2 - seg.y1) * g; if (!rows.some(r => y > r.top - 9 && y < r.bot + 9)) { f = g; break } }
      const px = seg.x1 + (seg.x2 - seg.x1) * f, py = seg.y1 + (seg.y2 - seg.y1) * f
      lost = { x: px, y: py, t: inv(px) }; rects.push({ x: px - 7, y: py - 7, w: 14, h: 14 })
    }
    segs.push(seg)
    return { m, seg, arrive, lost }
  })
  for (const e of events) rects.push({ x: x(e.at) - 7, y: rows[idx.get(e.lane)!].y - 7, w: 14, h: 14 })
  const arcs: Arc[] = []
  for (const t of new Set(circles.map(w => w.at))) {
    const act = activeAt(t), both = act.length > 1, cx = x(t) + (both ? 58 : 26)
    // a wait is part of a circle if following "waits for" from its target leads back to it
    const loops = (w: Wait) => { let cur = w.for!, k = 0; while (k++ < 8) { if (cur === w.lane) return true; const nx = act.find(a => a.lane === cur); if (!nx) return false; cur = nx.for! } return false }
    for (const w of act) {
      const a = rows[idx.get(w.lane)!], b = rows[idx.get(w.for!)!], down = b.y > a.y, s = down ? 1 : -1, y1 = down ? a.bot + 2 : a.top - 2, y2 = down ? b.top - 5 : b.bot + 5, bow = s * 46, x1 = cx + s * 5
      const P = (u: number) => [x1 * (1 - u) ** 3 + 3 * (x1 + bow) * u * (1 - u) ** 2 + 3 * (x1 + bow) * u * u * (1 - u) + x1 * u ** 3, y1 * (1 - u) ** 3 + 3 * (y1 + s * 14) * u * (1 - u) ** 2 + 3 * (y2 - s * 14) * u * u * (1 - u) + y2 * u ** 3]
      for (let i = 0; i < 12; i++) { const p = P(i / 12), q = P((i + 1) / 12); segs.push({ x1: p[0], y1: p[1], x2: q[0], y2: q[1] }) }
      const p = P(.93)
      arcs.push({ d: `M${x1} ${y1}C${x1 + bow} ${y1 + s * 14} ${x1 + bow} ${y2 - s * 14} ${x1} ${y2}`, tip: [x1, y2, Math.atan2(y2 - p[1], x1 - p[0])], at: t, until: ts[index(t) + 1] ?? Infinity, closed: loops(w), key: `${w.lane}-${w.for}-${t}` })
    }
  }
  const pins = pinItems.map(p => {
    const row = rows[idx.get(p.lane)!], px = x(p.at), head = (up: boolean): Rect => ({ x: px - 7, y: up ? row.top - 21 : row.bot + 7, w: 14, h: 14 })
    const hits = (up: boolean) => segs.filter(s => segHits(s, head(up), 2)).length + rects.filter(r => overlap(r, head(up), 2, 2)).length, up = hits(true) <= hits(false), h = head(up), y = h.y + 7
    rects.push(h, { x: px - 2, y: row.top, w: 4, h: row.h }); if (p.asked !== undefined && p.asked < p.at) segs.push({ x1: x(p.asked), x2: px, y1: y, y2: y })
    const piece = pieces[idx.get(p.lane)!].findLast(q => q.x0 <= px + .01)
    return { p, x: px, y, up, x0: p.asked !== undefined && p.asked < p.at ? x(p.asked) : undefined, fill: piece?.fill ?? {} }
  })
  const waitShapes = waits.map(w => ({ w, x0: x(w.at), x1: x(w.until ?? Infinity), lane: idx.get(w.lane)! }))

  // --- labels: every position worth trying, cheapest first
  const strips = cuts.map(c => ({ x: c.x0, y: c.y - STRIP / 2, w: c.x1 - c.x0, h: STRIP }))
  const box = (lines: string[], note?: string) => ({ w: width(lines, note), h: lines.length * LH + (note ? NH : 0) })
  const clear = (c: Cand, band = false) => c.x >= 2 && c.x + c.w <= W - 3 && (band || !strips.some(s => overlap(c, s, 2, 1))) && !segs.some(s => segHits(s, c, 4)) && !rects.some(r => overlap(c, r, 2, 1))
  /** Any free place within reach of (px, py), in gaps a to b. */
  const away = (text: string, note: string | undefined, px: number, py: number, a: number, b: number): Cand[] => {
    if (!far) return []
    const out: Cand[] = []
    for (const lines of variants(text)) { const { w, h } = box(lines, note); for (let k = a; k <= b; k++) for (let y = regions[k].a; y + h <= regions[k].b + .5; y += 7) for (let dx = -200; dx <= 200; dx += 10) {
      const l = px + dx - w / 2, qx = Math.min(l + w, Math.max(l, px)), qy = Math.min(y + h, Math.max(y, py)), d = Math.hypot(qx - px, qy - py)
      out.push({ x: l, y, w, h, lines, cost: 40 + d, lead: { x1: qx + 4 * (px - qx) / (d || 1), y1: qy + 4 * (py - qy) / (d || 1), x2: px, y2: py } })
    } }
    return out
  }
  const add = (key: string, at: Time, until: Time, cands: Cand[], o: { note?: string; optional?: boolean; band?: boolean } = {}) => specs.push({ key, at, until, note: o.note, optional: o.optional, cands: cands.filter(c => clear(c, o.band)).sort((a, b) => a.cost - b.cost) })
  for (const { m, seg, arrive } of messages) {
    if (!m.label) continue
    const note = (m.note ?? NOTE[m.state ?? 'normal']) || undefined, lo = Math.min(idx.get(m.from)!, idx.get(m.to)!), hi2 = Math.max(idx.get(m.from)!, idx.get(m.to)!), cands: Cand[] = []
    const atY = (y: number) => seg.x1 + (seg.x2 - seg.x1) * (y - seg.y1) / (seg.y2 - seg.y1), down = seg.y2 > seg.y1
    const atX = (px: number) => seg.y1 + (seg.y2 - seg.y1) * Math.min(1, Math.max(0, (px - seg.x1) / (seg.x2 - seg.x1 || 1)))
    variants(m.label).forEach((lines, v) => {
      const { w, h } = box(lines, note)
      for (let k = lo + 1; k <= hi2; k++) {
        const g = regions[k], far = 3 * (down ? k - lo - 1 : hi2 - k), cost = v * 3 + far
        if (g.b - g.a < h) continue
        for (const f of [.5, .3, .7, .1, .9, 0, 1]) {
          const y = g.a + (g.b - g.a - h) * f, p = atY(y - 2), q = atY(y + h + 2)
          cands.push({ x: Math.max(p, q) + 6, y, w, h, lines, cost: cost + 4 * Math.abs(f - .5) }, { x: Math.min(p, q) - 6 - w, y, w, h, lines, cost: cost + 1.2 + 4 * Math.abs(f - .5) })
        }
        for (const f of [.5, .35, .65, .2, .8, .08, .92]) {
          const px = seg.x1 + (seg.x2 - seg.x1) * f, l = px - w / 2, p = atX(l), q = atX(l + w)
          cands.push({ x: l, y: Math.min(p, q) - 5 - h, w, h, lines, cost: cost + .5 + 3 * Math.abs(f - .5) }, { x: l, y: Math.max(p, q) + 5, w, h, lines, cost: cost + 1.5 + 3 * Math.abs(f - .5) })
        }
      }
    })
    cands.push(...away(m.label, note, seg.x1 + (seg.x2 - seg.x1) * .35, seg.y1 + (seg.y2 - seg.y1) * .35, lo + 1, hi2))
    add(`m:${m.id}`, m.at, arrive, cands.filter(c => regions.some(g => c.y >= g.a - .5 && c.y + c.h <= g.b + .5)), { note })
  }
  const beside = (i: number, px: number, text: string, note: string | undefined, off: number, inBand = true): Cand[] => {
    const row = rows[i], out: Cand[] = []
    variants(text).forEach((lines, v) => {
      const { w, h } = box(lines, note)
      if (inBand && !row.line && lines.length === 1 && !note) out.push({ x: px + off, y: row.y - 8.5, w, h, lines, cost: 0 }, { x: px - off - w, y: row.y - 8.5, w, h, lines, cost: 1.5 })
      for (const [k, g] of [[0, regions[i]], [1, regions[i + 1]]] as const) for (const tier of [0, 1]) {
        const y = k ? g.a + tier * 16 : g.b - h - tier * 16
        if (y < g.a - .5 || y + h > g.b + .5) continue
        for (const [q, l] of [px - 6, px - w / 2, px + 6 - w, px + off, px - off - w].entries()) out.push({ x: l, y, w, h, lines, cost: 2 + k * .4 + v * 1.5 + tier * 6 + [0, .3, .8, 1.2, 1.6][q] })
      }
    })
    return [...out, ...away(text, note, px, row.y, i, i + 1)]
  }
  events.forEach(e => e.label && add(`e:${e.id}`, e.at, e.at, beside(idx.get(e.lane)!, x(e.at), e.label, e.note, 11), { note: e.note }))
  items.forEach((s, k) => {
    if (s.kind === 'status' && known(s.lane) && s.label !== '') { const i = idx.get(s.lane)!; add(`s:${k}`, s.at, s.at, beside(i, x(s.at), s.label ?? STATUS[s.status], undefined, s.status === 'crashed' ? 14 : 9).filter(c => c.x > x(s.at) - 8)) }
    if (s.kind === 'wait' && s.label && known(s.lane)) add(`w:${k}`, s.at, s.until ?? s.at, beside(idx.get(s.lane)!, x(s.at), s.label, undefined, 9).filter(c => c.x > x(s.at) - 8))
  })
  pins.forEach(({ p, x: px, y, up, x0 }) => {
    if (!p.label) return
    const cands: Cand[] = [], g = regions[idx.get(p.lane)! + (up ? 0 : 1)]
    variants(p.label).forEach((lines, v) => {
      const { w, h } = box(lines, p.note), beside = up ? g.b - h : g.a
      cands.push({ x: px + 11, y: beside, w, h, lines, cost: v }, { x: px - 11 - w, y: beside, w, h, lines, cost: v + 1 })
      const away = up ? y - 10 - h : y + 10
      for (const [q, l] of [px - w / 2, px - 7, px + 7 - w].entries()) cands.push({ x: l, y: away, w, h, lines, cost: v + 1.5 + q * .3 + (x0 === undefined ? 0 : -.5) })
    })
    cands.push(...away(p.label, p.note, px, y, idx.get(p.lane)!, idx.get(p.lane)! + 1))
    add(`p:${p.id}`, p.at, p.at, cands.filter(c => c.y >= g.a - .5 && c.y + c.h <= g.b + .5), { note: p.note })
  })
  cuts.forEach((c, k) => { const w = measure(c.label, SMALL), cands: Cand[] = []; for (let px = c.x0 + 8, i = 0; px + w < c.x1 - 4 && i < 60; px += 14, i++) cands.push({ x: px, y: c.y - NH / 2, w, h: NH, lines: [c.label], cost: i }); add(`c:${k}`, c.c.at, c.c.at, cands, { optional: true, band: true }) })
  pieces.forEach((ps, i) => ps.forEach((p, k) => {
    // a label is written once, where its fill begins
    if (rows[i].line || !p.fill.label || p.status === 'crashed' || (k && ps[k - 1].fill.label === p.fill.label && ps[k - 1].fill.tone === p.fill.tone && ps[k - 1].status !== 'crashed')) return
    let to = p.x1; for (let j = k + 1; j < ps.length && ps[j].fill === p.fill && ps[j].status !== 'crashed'; j++) to = ps[j].x1
    const w = measure(p.fill.label), cands: Cand[] = [], from = p.x0
    for (let px = from + 9, q = 0; px + w <= to - 5 && q < 50; px += 12, q++) cands.push({ x: px, y: rows[i].y - 8.5, w, h: LH, lines: [p.fill.label], cost: q })
    const at = inv(p.x0); add(`f:${i}:${k}`, at, at, cands, { optional: true })
  }))

  // --- choose: scarce ones first; whoever fails goes to the front and all start again
  const front: string[] = []; let labels = new Map<string, Placed>(), missing: Spec[] = specs
  for (let round = 0; round < 7; round++) {
    const rank = (s: Spec) => { const f = front.indexOf(s.key); return f >= 0 ? f - 1000 : s.optional ? 1e6 + s.cands.length : s.cands.length }
    const got = new Map<string, Placed>(), miss: Spec[] = []
    for (const s of [...specs].sort((a, b) => rank(a) - rank(b))) {
      const c = s.cands.find(c => ![...got.values()].some(g => overlap(c, g, 8, 1) || (c.lead && segHits(c.lead, g, 1)) || (g.lead && segHits(g.lead, c, 1))))
      if (c) got.set(s.key, { ...c, note: s.note, at: s.at }); else miss.push(s)
    }
    const score = (m: Spec[]) => m.reduce((a, s) => a + (s.optional ? 1 : 100), 0)
    if (round === 0 || score(miss) < score(missing)) { labels = got; missing = miss }
    const next = miss.find(s => s.cands.length && !front.includes(s.key)); if (!next) break
    front.unshift(next.key)
  }

  // --- axis
  const ticks: { x: number; text: string }[] = [], spans: [number, number][] = []
  if (run.format) for (const t of [...(run.ticks ?? []), ...ts]) {
    const text = run.format(t), w = measure(text, SMALL), px = x(t), a = px - w / 2, b = px + w / 2
    if (!text || spans.some(s => a < s[1] + 10 && b > s[0] - 10) || b > W) continue
    spans.push([a, b]); ticks.push({ x: px, text })
  }
  const layout: Layout = { width: W, height: plotH + (run.format ? 28 : 6), plotH, rows, x, inv, startX: X0 - 12, labels, pieces, messages, pins, cuts, arcs, waits: waitShapes, ticks, stretched, failed: missing.filter(s => !s.optional).map(s => s.key) }
  return { layout, missing, index }
}
