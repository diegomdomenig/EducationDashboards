import { linksAt, partsAt, rank, stageInfo, type Copy, type MapLink, type MapPart, type Rect, type Stage } from './stages'

export type Placed = { part: MapPart; r: Rect; copies: { copy: Copy; r: Rect }[]; name: { x: number; y: number; a: 'start' | 'middle' | 'end'; lines: string[] }; note: { x: number; y: number; a: 'start' | 'middle' | 'end' }; hit: Rect }
export type PlacedLink = MapLink & { d: string; tip: { x: number; y: number; dx: number; dy: number }; mid: [number, number]; quiet?: boolean }
export type Band = { id: string; name: string; r: Rect; x: number; y: number; turn?: boolean }
export type Layout = { view: Rect; wall: Rect; parts: Placed[]; links: PlacedLink[]; bands: Band[]; doors: [number, number, 'h' | 'v'][] }

const STRIP = ['balancer', 'servers', 'cache', 'db', 'orders-db']
const wrap = (s: string, w: number) => { if (s.length * 6.7 <= w || !s.includes(' ')) return [s]; const words = s.split(' '), k = words.length === 2 ? 1 : Math.ceil(words.length / 2); return [words.slice(0, k).join(' '), words.slice(k).join(' ')] }
const cells = (r: Rect, n: number, i: number, dir: 'x' | 'y', g: number): Rect => dir === 'y' ? { ...r, y: r.y + i * (r.h + g) / n, h: (r.h + g) / n - g } : { ...r, x: r.x + i * (r.w + g) / n, w: (r.w + g) / n - g }
export const round = (p: [number, number][], rad = 9) => p.map(([x, y], i) => {
  if (!i || i === p.length - 1) return `${i ? 'L' : 'M'}${x} ${y}`
  const cut = ([a, b]: [number, number]) => { const L = Math.hypot(a - x, b - y) || 1, k = Math.min(rad, L / 2) / L; return `${x + (a - x) * k} ${y + (b - y) * k}` }
  return `L${cut(p[i - 1])}Q${x} ${y} ${cut(p[i + 1])}`
}).join('')
const tipOf = (a: [number, number], b: [number, number]) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x: b[0], y: b[1], dx: (b[0] - a[0]) / L, dy: (b[1] - a[1]) / L } }
const unite = (...r: Rect[]) => { const x = Math.min(...r.map(q => q.x)), y = Math.min(...r.map(q => q.y)); return { x, y, w: Math.max(...r.map(q => q.x + q.w)) - x, h: Math.max(...r.map(q => q.y + q.h)) - y } }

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
    const note = side === 'head' ? { x: r.x, y: r.y + r.h + 4 + 12 * f, a: 'start' as const } : side === 'below' ? { x: cx, y: name.y + lines.length * L, a: 'middle' as const } : side === 'above' ? { x: cx, y: r.y + r.h + 3 + 12 * f, a: 'middle' as const } : { x: name.x, y: name.y + L, a: name.a }
    const tw = Math.max(...lines.map(s => s.length)) * 6.6 * f, tx = name.a === 'middle' ? cx - tw / 2 : name.a === 'start' ? name.x : name.x - tw
    return { part: p, r, copies: splitUp(p, r), name: { ...name, lines }, note, hit: unite(r, { x: tx, y: name.y - 11 * f, w: tw, h: lines.length * L }) }
  }

  if (!compact) {
    const info = stageInfo(stage)
    const parts = list.map(p => finish(p, p.box, p.id === 'log' ? 'above' : p.label, p.box.x < 90 && p.outside ? 86 : 112)).map(q => q.part.id === 'log' ? { ...q, name: { ...q.name, x: q.r.x, a: 'start' as const } } : q)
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
      for (const x of [wall.x, wall.x + wall.w]) if (b === v && (a - x) * (u - x) < 0 && b > wall.y && b < wall.y + wall.h) doors.push([x, b, 'v'])
      for (const y of [wall.y, wall.y + wall.h]) if (a === u && (b - y) * (v - y) < 0 && a > wall.x && a < wall.x + wall.w) doors.push([a, y, 'h'])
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
  const order = [0, -1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 17, -2, 15, 18], out: Placed[] = [], col = [60, 170, 280]
  const tall: Record<string, number> = { balancer: 22, servers: early ? 236 : 104, cache: 24, db: early ? 150 : list.some(p => p.id === 'db' && p.copies.length) ? 84 : 118, 'orders-db': 84 }
  let y = 4, top = 0, bottom = 0
  for (const row of order) {
    if (row === -1) { top = y + 4; y = top + (early ? 30 : 20); continue }
    if (row === -2) { bottom = y + 2; y = bottom + 20; continue }
    const cellsHere = list.filter(p => p.small[0] === row); if (!cellsHere.length) continue
    const strip = STRIP.includes(cellsHere[0].id), rowH = Math.max(...cellsHere.map(p => strip ? tall[p.id] : p.box.h)), head = strip ? (early ? 32 : 20) * f : 6
    const placed = cellsHere.map(p => {
      const w = strip ? (p.id === 'cache' && !p.copies.length ? 184 : 288) : Math.min(p.box.w, p.small[2] > 1 ? 200 : 88), h = strip ? tall[p.id] : p.box.h, cx = strip ? 26 + w / 2 : p.small[2] > 1 ? (col[p.small[1]] + col[p.small[1] + 1]) / 2 : col[p.small[1]]
      return finish(p, { x: cx - w / 2, y: y + head + (rowH - h) / 2, w, h }, strip ? 'head' : 'below', p.small[2] > 1 ? 200 : 106)
    })
    out.push(...placed); y = Math.max(...placed.map(p => Math.max(p.r.y + p.r.h, p.hit.y + p.hit.h))) + (strip ? early ? 30 : 14 : 16)
  }
  const wall = { x: 5, y: top, w: 330, h: bottom - top }, by = new Map(out.map(p => [p.part.id, p])), spine: Record<string, number> = { 'balancer>servers': 170, 'servers>cache': 170, 'cache>db': 170, 'files>cdn': 60, 'servers>db': rank(stage) <= 2 ? 170 : 219, 'browsers>balancer': 170, 'browsers>servers': 170 }
  const links = linksAt(stage, new Set(list.map(p => p.id))).map((k): PlacedLink => {
    const a = by.get(k.from)!.r, b = by.get(k.to)!.r, x = spine[k.id]
    if (x) { const p: [number, number][] = k.id === 'files>cdn' ? [[x, a.y - 6], [x, by.get(k.to)!.hit.y + by.get(k.to)!.hit.h + 3]] : [[x, k.from === 'browsers' ? by.get(k.from)!.hit.y + by.get(k.from)!.hit.h + 3 : a.y + a.h], [x, b.y - (k.to !== 'servers' ? 6 : early ? 13 : 6)]]; return { ...k, path: p, d: round(p), tip: tipOf(p[0], p[1]), mid: middle(p) } }
    const bent: [number, number][] | undefined = k.id === 'servers>orders-db' ? [[a.x + a.w + 5, a.y + a.h - 14], [325, a.y + a.h - 14], [325, b.y + 14], [b.x + b.w + 1, b.y + 14]] : k.id === 'cdn>browsers' ? [[60, a.y - 5], [60, b.y + b.h / 2], [b.x - 3, b.y + b.h / 2]] : undefined
    if (bent) return { ...k, path: bent, d: round(bent), tip: tipOf(bent.at(-2)!, bent.at(-1)!), mid: k.id === 'cdn>browsers' ? [16, b.y + b.h / 2 - 16] : [250, a.y + a.h + 6] }
    const same = Math.abs(a.y + a.h / 2 - b.y - b.h / 2) < 12 && Math.abs(a.x - b.x) < 150, s = Math.sign(b.x - a.x) || 1
    if (same) { const m = a.y + a.h / 2, p: [number, number][] = [[s > 0 ? a.x + a.w : a.x, m], [s > 0 ? b.x - 2 : b.x + b.w + 2, m]]; return { ...k, path: p, d: round(p), tip: tipOf(p[0], p[1]), mid: middle(p) } }
    // Everything else runs in the margins between columns and shows only when it matters.
    const down = b.y > a.y, p: [number, number] = [a.x + a.w / 2, down ? a.y + a.h : a.y], q: [number, number] = [b.x + b.w / 2, down ? b.y - 2 : b.y + b.h + 2], bend = Math.max(30, Math.abs(q[1] - p[1]) * .45) * (down ? 1 : -1)
    return { ...k, path: [p, q], d: `M${p[0]} ${p[1]}C${p[0]} ${p[1] + bend} ${q[0]} ${q[1] - bend} ${q[0]} ${q[1]}`, tip: { x: q[0], y: q[1], dx: 0, dy: down ? 1 : -1 }, mid: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], quiet: true }
  })
  const housed = out.filter(p => STRIP.includes(p.part.id) && p.copies.some(k => k.copy.building !== undefined))
  let bands: Band[] = []
  if (wantBands && housed.length && buildings.length) {
    const all = unite(...housed.map(p => p.r)); bands = buildings.map((b, i) => { const r = cells({ x: 22, w: 296, y: all.y - 22, h: all.h + 30 }, buildings.length, i, 'x', 4); return { id: `building/${b}`, name: b!, r, x: r.x + r.w - 5 - b!.length * 3, y: r.y + 14 } })
  }
  return { view: { x: 0, y: 0, w: 340, h: y }, wall, parts: out, links, bands, doors: links.filter(k => k.id.startsWith('browsers>') && spine[k.id] || k.id === 'cdn>browsers').map(k => [k.path[0][0], top, 'h']) }
}
function middle(p: [number, number][]): [number, number] {
  let best = 0, m: [number, number] = p[0]
  for (let i = 1; i < p.length; i++) { const L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (L > best) { best = L; m = [(p[i][0] + p[i - 1][0]) / 2, (p[i][1] + p[i - 1][1]) / 2] } }
  return m
}
