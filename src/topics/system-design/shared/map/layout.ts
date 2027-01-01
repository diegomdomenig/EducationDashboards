import { linksAt, partsAt, rank, stageInfo, type Copy, type MapLink, type MapPart, type Rect, type Stage } from './stages'

export type Placed = { part: MapPart; r: Rect; copies: { copy: Copy; r: Rect }[]; name: { x: number; y: number; a: 'start' | 'middle' | 'end'; lines: string[] }; note: { x: number; y: number; a: 'start' | 'middle' | 'end' }; hit: Rect }
export type PlacedLink = MapLink & { d: string; tip: { x: number; y: number; dx: number; dy: number }; /** on the line, where a cut is marked */ mid: [number, number]; /** where a label stands in the compact drawing */ lab?: [number, number]; /** shown only when it matters */ quiet?: boolean }
export type Band = { id: string; name: string; r: Rect; x: number; y: number; turn?: boolean }
export type Layout = { view: Rect; wall: Rect; parts: Placed[]; links: PlacedLink[]; bands: Band[]; /** gaps in the wall, each with the link that passes through */ doors: [number, number, 'h' | 'v', string][] }

type P = [number, number]
const STRIP = ['balancer', 'servers', 'cache', 'db', 'orders-db']
const wrap = (s: string, w: number) => { if (s.length * 6.7 <= w || !s.includes(' ')) return [s]; const words = s.split(' '), k = words.length === 2 ? 1 : Math.ceil(words.length / 2); return [words.slice(0, k).join(' '), words.slice(k).join(' ')] }
const cells = (r: Rect, n: number, i: number, dir: 'x' | 'y', g: number): Rect => dir === 'y' ? { ...r, y: r.y + i * (r.h + g) / n, h: (r.h + g) / n - g } : { ...r, x: r.x + i * (r.w + g) / n, w: (r.w + g) / n - g }
export const round = (p: [number, number][], rad = 9) => p.map(([x, y], i) => {
  if (!i || i === p.length - 1) return `${i ? 'L' : 'M'}${x} ${y}`
  const cut = ([a, b]: [number, number]) => { const L = Math.hypot(a - x, b - y) || 1, k = Math.min(rad, L / 2) / L; return `${x + (a - x) * k} ${y + (b - y) * k}` }
  return `L${cut(p[i - 1])}Q${x} ${y} ${cut(p[i + 1])}`
}).join('')
const tipOf = (a: [number, number], b: [number, number]) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x: b[0], y: b[1], dx: (b[0] - a[0]) / L, dy: (b[1] - a[1]) / L } }
export const unite = (...r: Rect[]) => { const x = Math.min(...r.map(q => q.x)), y = Math.min(...r.map(q => q.y)); return { x, y, w: Math.max(...r.map(q => q.x + q.w)) - x, h: Math.max(...r.map(q => q.y + q.h)) - y } }

/** In the compact drawing notes and tags stand at the right end of the line with the name, left of a building's letter. */
export const slotEnd = (p: MapPart, r: Rect) => p.copies.length ? r.x + r.w - 14 : r.x + r.w
export type LayoutInput = { stage: Stage; extras?: string[]; hide?: string[]; names?: Record<string, string>; copies?: Record<string, Copy[]>; compact: boolean; bands: boolean; f: number }
export function layoutOf({ stage, extras, hide = [], names = {}, copies = {}, compact, bands: wantBands, f }: LayoutInput): Layout {
  const list = partsAt(stage, extras).filter(p => !hide.includes(p.id)).map(p => ({ ...p, name: names[p.id] ?? p.name, copies: copies[p.id] ?? p.copies }))
  const buildings = [...new Set(list.filter(p => STRIP.includes(p.id)).flatMap(p => p.copies.map(k => k.building)).filter(b => b !== undefined))]
  const early = rank(stage) <= 2, dir = compact ? 'x' : 'y'
  const stripBoxes = list.filter(p => STRIP.includes(p.id)).map(p => p.box)
  const splitUp = (p: MapPart, r: Rect) => {
    const strip = STRIP.includes(p.id), n = strip && buildings.length ? buildings.length : p.copies.length, seen: Record<number, number> = {}
    return p.copies.map((copy, i) => {
      const slot = strip && copy.building !== undefined && buildings.length ? buildings.indexOf(copy.building) : i, share = strip && buildings.length ? p.copies.filter(k => k.building === copy.building).length : 1
      const cell = cells(strip && !compact && buildings.length ? { ...r, y: Math.min(...stripBoxes.map(q => q.y)), h: Math.max(...stripBoxes.map(q => q.h)) } : r, n, slot, strip ? dir : 'x', strip ? (compact ? 8 : 6) : 7), k = seen[slot] = (seen[slot] ?? -1) + 1
      // Keep every machine, with its drawn depth, inside the band of its building. The cache leaves lanes for the links that pass it.
      const housed = strip && buildings.length, flat = p.kind === 'database', [t, b] = flat ? [5, 5] : p.kind === 'cache' ? [18, 13] : [9, 4]
      const inner = !housed ? cell : compact ? { ...cell, w: cell.w - (flat ? 4 : 7) } : { ...cell, y: cell.y + t, h: cell.h - t - b }
      return { copy, r: share > 1 ? cells(inner, share, k, dir === 'y' ? 'x' : 'y', 4) : inner }
    })
  }
  const finish = (p: MapPart, r: Rect, side: MapPart['label'], slot: number): Placed => {
    const lines = side === 'head' || side === 'right' || side === 'left' ? [p.name] : wrap(p.name, slot / f), L = 14 * f, cx = r.x + r.w / 2
    const name = side === 'head' ? !compact && p.id === 'balancer' ? { x: r.x + r.w + 3, y: r.y - 10, a: 'end' as const } : !compact && p.id === 'cache' ? { x: r.x, y: r.y - 32, a: 'start' as const } : { x: r.x + (!compact && !early && p.id === 'servers' ? 17 : 0), y: r.y - (early ? 20 : 10), a: 'start' as const } : side === 'above' ? { x: cx, y: r.y - 11 - (lines.length - 1) * L, a: 'middle' as const } : side === 'below' ? { x: cx, y: r.y + r.h + 3 + 12 * f, a: 'middle' as const } : side === 'right' ? { x: r.x + r.w + 6, y: r.y + r.h / 2 + 4 * f, a: 'start' as const } : { x: r.x - 6, y: r.y + r.h / 2 + 4 * f, a: 'end' as const }
    const note = side === 'head' && compact && !early ? p.id === 'cache' && !p.copies.length ? { x: r.x + p.name.length * 6.8 * f + 10, y: r.y - 10, a: 'start' as const } : { x: slotEnd(p, r), y: r.y - 10, a: 'end' as const } : side === 'head' ? { x: r.x, y: r.y + r.h + 4 + 12 * f, a: 'start' as const } : side === 'below' ? { x: cx, y: name.y + lines.length * L, a: 'middle' as const } : side === 'above' ? { x: cx, y: r.y + r.h + 3 + 12 * f, a: 'middle' as const } : { x: name.x, y: name.y + L, a: name.a }
    const tw = Math.max(...lines.map(s => s.length)) * 6.6 * f, tx = name.a === 'middle' ? cx - tw / 2 : name.a === 'start' ? name.x : name.x - tw
    return { part: p, r, copies: splitUp(p, r), name: { ...name, lines }, note, hit: unite(r, { x: tx, y: name.y - 11 * f, w: tw, h: lines.length * L }) }
  }

  if (!compact) {
    const info = stageInfo(stage)
    const parts = list.map(p => finish(p, p.box, p.id === 'log' ? 'above' : p.label, p.box.x < 90 && p.outside ? 86 : p.id === 'payment' ? 130 : 112)).map(q => q.part.id === 'log' ? { ...q, name: { ...q.name, x: q.r.x, a: 'start' as const } } : q)
    const ids = new Set(list.map(p => p.id))
    // With two buildings the middle of the strip is a gap, so the links there move into the first building.
    const strip = unite(...stripBoxes), midRow = buildings.length % 2 ? 0 : buildings.length ? cells(strip, buildings.length, buildings.length / 2 - 1, 'y', 6).y + (strip.h + 6) / buildings.length / 2 - 3 - (strip.y + strip.h / 2) : 0
    const row = (k: MapLink): MapLink => midRow && ['balancer>servers', 'servers>cache', 'cache>db'].includes(k.id) ? { ...k, path: k.path.map(([x, y]) => [x, y + midRow]), labelAt: k.labelAt && [k.labelAt[0], k.labelAt[1] + midRow, k.labelAt[2]] } : k
    const links = linksAt(stage, ids).map(row).map(k => ({ ...k, d: round(k.path), tip: tipOf(k.path.at(-2)!, k.path.at(-1)!), mid: middle(k.path) }))
    // The wall always runs round everything inside; extras may need more room.
    const inside = unite(...parts.filter(p => !p.part.outside).map(p => p.hit)), wall = { ...info.wall }
    if (inside.x + inside.w > wall.x + wall.w - 8) wall.w = inside.x + inside.w + 12 - wall.x
    const view = { ...info.view }; view.w = Math.max(view.w, wall.x + wall.w + 6 - view.x)
    if (!parts.some(p => p.part.outside && p.r.y < 90)) { if (!early) { view.y = wall.y - 14; view.h -= wall.y - 14 - info.view.y } }
    if (hide.length) { const b = inside.y + inside.h + 18; wall.h = b - wall.y; view.h = Math.max(b, ...parts.map(p => p.hit.y + p.hit.h)) + 6 - view.y }
    const doors: Layout['doors'] = []
    for (const k of links) for (let i = 1; i < k.path.length; i++) {
      const [[a, b], [u, v]] = [k.path[i - 1], k.path[i]]
      for (const x of [wall.x, wall.x + wall.w]) if (b === v && (a - x) * (u - x) < 0 && b > wall.y && b < wall.y + wall.h) doors.push([x, b, 'v', k.id])
      for (const y of [wall.y, wall.y + wall.h]) if (a === u && (b - y) * (v - y) < 0 && a > wall.x && a < wall.x + wall.w) doors.push([a, y, 'h', k.id])
    }
    const housed = parts.filter(p => STRIP.includes(p.part.id) && p.copies.some(k => k.copy.building !== undefined))
    let bands: Band[] = []
    if (wantBands && housed.length && buildings.length) {
      const all = unite(...housed.map(p => p.r)), solo = housed.length === 1, x = all.x - (solo ? 8 : 17), w = all.x + all.w + (solo ? 14 : 7) - x
      bands = buildings.map((b, i) => { const r = cells({ ...all, x, w }, buildings.length, i, 'y', 6), turn = b!.length > 1; return { id: `building/${b}`, name: b!, r, x: solo ? x + w - 6 : x + 8, y: r.y + (turn ? r.h / 2 : 14), turn } })
    }
    return { view, wall, parts, links, bands, doors }
  }

  // Compact: the same order, top to bottom. Rows that are empty at this stage take no room.
  const order = [0, 1, -1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 17, -2, 15, 18], out: Placed[] = [], col = [64, 170, 276]
  const tall: Record<string, number> = { balancer: 22, servers: early ? 236 : 104, cache: 24, db: early ? 150 : list.some(p => p.id === 'db' && p.copies.length) ? 84 : 118, 'orders-db': 84 }
  let y = 4, top = 0, bottom = 0
  for (const row of order) {
    if (row === -1) { top = y + 4; y = top + (early ? 30 : 20); continue }
    if (row === -2) { bottom = y + 2; y = bottom + 20; continue }
    const cellsHere = list.filter(p => p.small[0] === row); if (!cellsHere.length) continue
    const strip = STRIP.includes(cellsHere[0].id), rowH = Math.max(...cellsHere.map(p => strip ? tall[p.id] : p.box.h)), head = strip ? (early ? 32 : 20) * f : 6
    const placed = cellsHere.map(p => {
      const w = strip ? (p.id === 'cache' && !p.copies.length ? 184 : 288) : Math.min(p.box.w, p.small[2] > 1 ? 192 : 84), h = strip ? tall[p.id] : p.box.h, cx = strip ? 26 + w / 2 : p.small[2] > 1 ? (col[p.small[1]] + col[p.small[1] + 1]) / 2 : col[p.small[1]]
      return finish(p, { x: cx - w / 2, y: y + head + (rowH - h) / 2, w, h }, strip ? 'head' : 'below', p.small[2] > 1 ? 200 : 106)
    })
    out.push(...placed); y = Math.max(...placed.map(p => Math.max(p.r.y + p.r.h, p.hit.y + p.hit.h))) + (strip ? early ? 30 : 14 : 16)
  }
  const wall = { x: 5, y: top, w: 330, h: bottom - top }, by = new Map(out.map(p => [p.part.id, p])), rects = out.filter(p => STRIP.includes(p.part.id)).map(p => p.r), under = Math.max(...rects.map(r => r.y + r.h))
  const spine: Record<string, number> = { 'balancer>servers': 170, 'servers>cache': 170, 'cache>db': by.get('db')?.copies.length ? 141 : 170, 'files>cdn': 64, 'browsers>balancer': 170, 'browsers>servers': 170, ...(by.get('db')?.copies.length ? {} : { 'servers>db': early ? 170 : 219 }) }
  // Links that are not on the spine keep to four lanes: the two margins and the spaces between the columns.
  const LEFT = 13, AB = 117, BC = 226, RIGHT = 329
  const lanes = (k: MapLink, a: Rect, b: Rect): { p: P[]; mid?: P; lab?: P; rest?: boolean } => {
    const my = (r: Rect) => r.y + r.h / 2, cx = (r: Rect) => r.x + r.w / 2, first = (id: string) => by.get(id)?.copies[0]?.r ?? by.get(id)?.r ?? a
    /** out to the left of the machines, and into a part from above */
    const out: P[] = [[a.x - 1, a.y + a.h * .7], [LEFT, a.y + a.h * .7]], over = (lane: number): P[] => [[lane, b.y - 16], [cx(b), b.y - 16], [cx(b), b.y - 7]], through = (lane: number): P[] => [[lane, bottom - 9], [cx(b), bottom - 9], [cx(b), b.y - 7]]
    const vault = (p: P[]): P[] => p.map(([x, y], i) => i === p.length - 1 ? [x, y - 2] : [x, y - 3])
    switch (k.id) {
      case 'cdn>browsers': return { p: [[64, a.y - 5], [64, my(b)], [b.x - 3, my(b)]], lab: [16, my(b) - 16], rest: true }
      case 'balancer>cdn': { const x = by.has('waiting-room') ? 115 : 138, m = a.y - 29; return { p: [...(x === 115 ? [[134, a.y - 6], [134, m], [x, m]] : [[x, a.y - 6]]) as P[], [x, my(b) + 6], [b.x + b.w + 9, my(b) + 6]], rest: true } }
      case 'servers>db': { const n = first('db'); return { p: [...out, [LEFT, n.y + 20], [n.x - 3, n.y + 20]], lab: [226, b.y - 8], rest: true } }
      case 'servers>orders-db': { const n = first('orders-db'); return { p: [...out, [LEFT, n.y + 20], [n.x - 3, n.y + 20]], mid: [LEFT, n.y - 16], lab: [140, b.y - 10], rest: true } }
      case 'servers>db:reads': return { p: [[b.x + b.w + 1, my(b)], [RIGHT, my(b)], [RIGHT, a.y + a.h * .7], [a.x + a.w + 7, a.y + a.h * .7]] }
      case 'servers>files': return { p: [[a.x - 1, a.y + a.h * .3], [LEFT, a.y + a.h * .3], [LEFT, my(b)], [b.x - 2, my(b)]] }
      case 'servers>payment': case 'servers>email': return { p: [...out, ...through(LEFT)], mid: [LEFT, (under + bottom) / 2] }
      case 'servers>coordinator': return { p: [...out, ...over(LEFT)], mid: [LEFT, (under + b.y) / 2] }
      case 'coordinator>payment': return { p: [[a.x - 1, my(a)], [LEFT, my(a)], ...through(LEFT)] }
      case 'workers>email': return { p: [[a.x + a.w + 5, my(a)], [BC, my(a)], ...through(BC)] }
      case 'db>workers': case 'orders-db>workers': return { p: [[AB, a.y + a.h], ...over(AB)] }
      case 'db>relay': case 'orders-db>relay': return { p: [[cx(b), a.y + a.h], [cx(b), b.y - 2]] }
      case 'relay>log': return { p: [[a.x + a.w + 1, my(a)], [AB, my(a)], [AB, b.y - 2]] }
      case 'log>search': return { p: [[a.x + a.w, my(a)], [b.x - 2, my(a)]] }
      case 'log>search-service': case 'log>reports': return { p: [[a.x + a.w, my(a)], [BC, my(a)], [BC, my(b)], [b.x - 2, my(b)]] }
      case 'servers>search': case 'servers>search-service': return { p: [[a.x + a.w + 5, my(a)], [RIGHT, my(a)], ...over(RIGHT)] }
      case 'search-service>search': return { p: [[cx(a), by.get(k.from)!.hit.y + by.get(k.from)!.hit.h + 1], [cx(a), b.y - 7]] }
      case 'db>backups': case 'orders-db>backups': return { p: [[a.x - 1, a.y + a.h - 14], [LEFT, a.y + a.h - 14], ...vault(over(LEFT))] }
      case 'release>servers': return { p: [[a.x + a.w + 5, my(a)], [BC, my(a)], [BC, under + 12], [RIGHT, under + 12], [RIGHT, b.y + b.h * .5], [b.x + b.w + 7, b.y + b.h * .5]] }
      // First to the left above the arrow from the CDN, then down.
      case 'browsers>collector': return { p: [[a.x - 1, a.y + a.h * .28], [20, a.y + a.h * .28], [20, top + 12], [8.5, top + 12], [8.5, under + 12], [cx(b), under + 12], [cx(b), b.y - 7]] }
      case 'partners>public-api': return { p: [[a.x - 1, my(a)], [BC, my(a)], [BC, my(b)], [b.x - 2, my(b)]] }
      case 'public-api>balancer': return { p: [[a.x + a.w, my(a)], [RIGHT, my(a)], [RIGHT, my(b)], [b.x + b.w + 7, my(b)]] }
      case 'gateway>orders-db': return { p: [[a.x + a.w + 5, my(a)], [RIGHT, my(a)], [RIGHT, my(b)], [b.x + b.w + 2, my(b)]] }
      case 'loop>gateway': return { p: [[cx(a), a.y], [cx(a), a.y - 16], [BC, a.y - 16], [BC, my(b)], [b.x - 2, my(b)]] }
      case 'orders-db>loop': return { p: [[a.x - 1, a.y + a.h - 14], [LEFT, a.y + a.h - 14], ...over(LEFT)] }
      default: { const s = Math.sign(b.x - a.x) || 1, m = my(a); return Math.abs(m - my(b)) < 12 ? { p: [[s > 0 ? a.x + a.w : a.x, m], [s > 0 ? b.x - 2 : b.x + b.w + 2, m]], rest: true } : { p: [[cx(a), a.y + a.h], [cx(b), b.y - 2]] } }
    }
  }
  const links = linksAt(stage, new Set(list.map(p => p.id))).map((k): PlacedLink => {
    const from = by.get(k.from)!, to = by.get(k.to)!, a = from.r, b = to.r, x = spine[k.id]
    if (x) { const up = k.id === 'files>cdn', p: P[] = up ? [[x, a.y - 6], [x, to.hit.y + to.hit.h + 3]] : [[x, k.from === 'browsers' ? from.hit.y + from.hit.h + 3 : a.y + a.h], [x, b.y - (k.to !== 'servers' ? 6 : early ? 13 : 6)]]; return { ...k, path: p, d: round(p), tip: tipOf(p[0], p[1]), mid: middle(p), lab: up ? [x + 8, top + 19] : undefined } }
    const { p, mid, lab, rest } = lanes(k, a, b)
    return { ...k, path: p, d: round(p), tip: tipOf(p.at(-2)!, p.at(-1)!), mid: mid ?? middle(p), lab, quiet: !rest }
  })
  const doors: Layout['doors'] = []
  for (const k of links) for (let i = 1; i < k.path.length; i++) { const [[u, v], [q, w]] = [k.path[i - 1], k.path[i]]; if (u === q) for (const y of [top, bottom]) if ((v - y) * (w - y) < 0) doors.push([u, y, 'h', k.id]) }
  const housed = out.filter(p => STRIP.includes(p.part.id) && p.copies.some(k => k.copy.building !== undefined))
  let bands: Band[] = []
  if (wantBands && housed.length && buildings.length) {
    const all = unite(...housed.map(p => p.r)); bands = buildings.map((b, i) => { const r = cells({ x: 22, w: 296, y: all.y - 22, h: all.h + 30 }, buildings.length, i, 'x', 4); return { id: `building/${b}`, name: b!, r, x: r.x + r.w - 5 - b!.length * 3, y: r.y + 14 } })
  }
  return { view: { x: 0, y: 0, w: 340, h: y }, wall, parts: out, links, bands, doors }
}
function middle(p: [number, number][]): [number, number] {
  let best = 0, m: [number, number] = p[0]
  for (let i = 1; i < p.length; i++) { const L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (L > best) { best = L; m = [(p[i][0] + p[i - 1][0]) / 2, (p[i][1] + p[i - 1][1]) / 2] } }
  return m
}
