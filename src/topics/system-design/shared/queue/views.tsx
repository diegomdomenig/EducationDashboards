// Drawing parts for the queue simulator. A lesson combines them inside a Figure; see README.md and demo.tsx.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import * as d3 from 'd3'
import { Plot, prefersReducedMotion, useColors, useFrameLoop, useWidth, type PlotArea } from '@/ui'
import { loadWhen, many, type Job, type Sim } from './engine'
import './queue.css'

type Palette = ReturnType<typeof useColors>
export type ColorName = keyof Palette
/** class name to token name: { ordinary: 's1', purchase: 's2' }. Classes left out take s1, s2, ... in order. */
export type ClassColors = Partial<Record<string, ColorName>>
const colorOf = (sim: Sim, given?: ClassColors) => (cls: string): ColorName => given?.[cls] ?? (`s${sim.classes.indexOf(cls) % 8 + 1}` as ColorName)

/* ---- playback ---- */
type Loop = { ref: React.RefObject<HTMLDivElement | null>; playing: boolean; setPlaying: (p: boolean) => void; reset: () => void }
export type Playback<T> = Loop & {
  sim: T
  /** changes about ten times a second while playing: reading it keeps numbers and charts current */
  frame: number
  /** call after changing the simulation by hand (sim.set, sim.empty) so that the figure redraws */
  touch: () => void
}
/**
 * Live simulation, one or several in step. `make` runs again, paused, when `deps` change and on reset.
 * `speed` is simulated seconds per second on screen (0.1 is slow motion). Attach `ref` to an element around the drawing.
 */
export function usePlayback<T extends Sim | Sim[]>(make: () => T, deps: unknown[], { speed, until = Infinity, onStep }: { speed: number; until?: number; onStep?: (sim: T) => void }): Playback<T> {
  const [run, setRun] = useState(0), [playing, setPlaying] = useState(false), [frame, setFrame] = useState(0), shown = useRef(0)
  const sim = useMemo(make, [run, ...deps])
  useEffect(() => setPlaying(false), [sim])
  const list = Array.isArray(sim) ? sim : [sim]
  const ref = useFrameLoop(dt => {
    for (const s of list) s.runTo(Math.min(until, s.t + dt * speed))
    onStep?.(sim); shown.current += dt
    if (list[0].t >= until) setPlaying(false)
    if (shown.current > .1 || list[0].t >= until) { shown.current = 0; setFrame(f => f + 1) }
  }, playing)
  return { ref, sim, frame, playing, setPlaying: p => { if (p && list[0].t >= until) setRun(r => r + 1); else setPlaying(p) }, reset: () => setRun(r => r + 1), touch: () => setFrame(f => f + 1) }
}
/** A time cursor over a run that is already computed. `speed` as above; `from` is where it stands at first. */
export function useReplay({ from = 0, start = 0, until, speed }: { from?: number; start?: number; until: number; speed: number }): Loop & { t: number; setT: (t: number) => void } {
  const [t, setT] = useState(from), [playing, setPlaying] = useState(false)
  const ref = useFrameLoop(dt => setT(x => Math.min(until, x + dt * speed)), playing)
  useEffect(() => { if (t >= until) setPlaying(false) }, [t >= until])
  return { ref, t: Math.min(t, until), setT, playing, setPlaying: p => { if (p && t >= until) setT(start); setPlaying(p) }, reset: () => { setPlaying(false); setT(from) } }
}
/** The time scale in words, for the figure. */
export const speedText = (speed: number) => speed === 1 ? 'Real time' : speed < 1 ? `1 second here takes ${+(1 / speed).toPrecision(2)} seconds on screen` : speed >= 60 ? `${+(speed / 60).toPrecision(2)} minutes pass each second` : `${+speed.toPrecision(2)} seconds pass each second`

/* ---- canvas ---- */
type Brush = CanvasRenderingContext2D
type Draw = (g: Brush, w: number, h: number, dt: number) => boolean
const FONT = '"Instrument Sans Variable", system-ui, sans-serif'
/** Draws on each change of `watch`, and every frame while playing or until `draw` returns false (nothing moving). */
function Canvas({ height, label, playing, watch, draw }: { height: number | ((w: number) => number); label: string; playing: boolean; watch: unknown[]; draw: Draw }) {
  const [box, w] = useWidth(), canvas = useRef<HTMLCanvasElement>(null), h = typeof height === 'number' ? height : height(w), [live, setLive] = useState(true), last = useRef(0)
  const paint = (dt: number) => {
    const el = canvas.current; if (!el) return false
    // Drawn by the processor: hundreds of small shapes a frame fall behind on weak graphics hardware.
    const r = Math.min(2, devicePixelRatio || 1), g = el.getContext('2d', { willReadFrequently: true })!
    if (el.width !== Math.round(w * r) || el.height !== Math.round(h * r)) { el.width = Math.round(w * r); el.height = Math.round(h * r) }
    g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h)
    return draw(g, w, h, dt)
  }
  // While the drawing is off screen its own loop rests, so a change then goes straight to its final place.
  useEffect(() => { if (paint(playing && performance.now() - last.current > 250 ? 9 : 0)) setLive(true) }, [w, h, ...watch])
  useEffect(() => { let on = true; document.fonts.ready.then(() => on && paint(0)); return () => { on = false } }, [])
  const loop = useFrameLoop(dt => { last.current = performance.now(); if (!paint(dt) && !playing) setLive(false) }, playing || live)
  return <div ref={box}><div ref={loop}><canvas ref={canvas} className="qs-canvas" style={{ height: h }} role="img" aria-label={label} /></div></div>
}
const text = (g: Brush, s: string, x: number, y: number, color: string, size = 13, weight = 450, align: CanvasTextAlign = 'left') => { g.font = `${weight} ${size}px ${FONT}`; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillStyle = color; g.fillText(s, x, y) }
const box = (g: Brush, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, Math.max(0, w), Math.max(0, h), Math.min(r, w / 2, h / 2)) }
const hatch = (g: Brush, x: number, y: number, w: number, h: number, color: string, gap: number) => { g.strokeStyle = color; g.lineWidth = gap * .36; g.beginPath(); for (let d = -h; d < w; d += gap) { g.moveTo(x + d, y + h); g.lineTo(x + d + h, y) } g.stroke() }

/* ---- one queue and its workers ---- */
/** `along` is the distance from the front of the line once the job has joined it, else NaN */
type Sprite = { j: Job; x: number; y: number; along: number; away: number }
type SceneState = { sim: Sim | null; sprites: Map<number, Sprite>; last: number; at: Map<number, [number, number]> }
export type QueueSceneProps = {
  sim: Sim; play: { playing: boolean; frame: number }
  colors?: ClassColors
  height?: number
  /** share of the width given to the workers, on wide screens */
  workersShare?: number
  /** largest side of a worker tile in pixels */
  tile?: number
  /** pixels across a waiting job */
  dot?: number
  /** drawn length of a job, in dots, when jobs differ in kind: j => j.cls === 'long' ? 4 : 1 */
  length?: (j: Job) => number
  /** words beside the queue and above each pool of workers */
  queueLabel?: string; workersLabel?: string | string[]
}
/**
 * Jobs enter at the left, stand in one line that folds when it is long, are worked on in the tiles, and leave at the right.
 * A tile fills as its job progresses. Hatched: the worker only waits for something else. Pale outline: the caller has left.
 */
export function QueueScene({ sim, play, colors, height = 300, workersShare, tile = 92, dot = 11, length = () => 1, queueLabel = 'waiting', workersLabel }: QueueSceneProps) {
  const c = useColors(), state = useRef<SceneState>({ sim: null, sprites: new Map(), last: 0, at: new Map() })
  const pools = sim.servers[0].pools, count = sim.servers[0].workers, tall = (w: number) => w < 520 && count > 4 && count <= 48
  const draw: Draw = (g, W, H, dt) => {
    const st = state.current, name = colorOf(sim, colors), server = sim.servers[0], now = sim.t, still = st.sim !== sim || dt === 0 && !st.sprites.size
    if (st.sim !== sim) { st.sim = sim; st.sprites.clear(); st.at.clear(); st.last = now }
    const stacked = tall(W), exit = stacked ? 0 : W < 520 ? 22 : 44
    // workers: the largest tiles that fit
    const labels = workersLabel === undefined ? [] : Array.isArray(workersLabel) ? workersLabel : [workersLabel], head = labels.length ? 20 : 0
    const boxW = stacked ? W : W * (workersShare ?? (count === 1 ? .3 : count <= 4 ? .32 : .42)) - exit * .5, boxH = stacked ? H * .56 : H - 8
    let cols = 1, side = 0, gap = 0
    const fits: [cols: number, side: number, ratio: number][] = []
    for (let k = 1; k <= Math.min(count, 32); k++) {
      const rows = d3.sum(pools, p => Math.ceil(p.workers / k)), ratio = count > 48 ? .22 : .14, extra = pools.length * head + (pools.length - 1) * 14
      const s = Math.min(tile, boxW / (k + (k - 1) * ratio), (boxH - extra) / (rows + (rows - 1) * ratio))
      fits.push([k, s, ratio])
    }
    { const best = d3.max(fits, f => f[1])!, whole = fits.filter(([k, s]) => s > best * .7 && pools.every(p => p.workers % k === 0 || p.workers < k)), f = d3.greatest(whole.length ? whole : fits, f => f[1])!; cols = f[0]; side = f[1]; gap = side * f[2] }
    const rowsAll = d3.sum(pools, p => Math.ceil(p.workers / cols)), blockW = cols * side + (cols - 1) * gap, blockH = rowsAll * (side + gap) - gap + pools.length * head + (pools.length - 1) * 14
    const X = stacked ? (W - blockW) / 2 : W - exit - blockW, Y = stacked ? H - blockH - 2 : (H - blockH) / 2, tiles: [number, number][] = []
    { let y = Y; pools.forEach((p, n) => { if (labels[n]) { g.font = `450 13px ${FONT}`; text(g, labels[n], Math.min(X, W - g.measureText(labels[n]).width - 1), y + 12, c['ink-2'], 13) } y += head; for (let i = 0; i < p.workers; i++) tiles.push([X + (i % cols) * (side + gap), y + Math.floor(i / cols) * (side + gap)]); y += Math.ceil(p.workers / cols) * (side + gap) - gap + 14 }) }
    // the line: folded rows, the front beside the workers
    const step = dot * 1.42, rowH = dot * 1.62, lineR = stacked ? W - 8 : X - Math.max(20, dot * 2), perRow = Math.max(1, Math.floor((lineR - 6 - dot) / step) + 1), space = (perRow - 1) * step + dot, lineL = lineR - space, areaH = stacked ? H - blockH - 2 : H - 24
    const numberH = 40, maxRows = Math.max(1, Math.floor((areaH - numberH - 18) / rowH)), waiting = server.waiting, line = sim.queue(0, perRow * maxRows)
    const spots: { j: Job; row: number; along: number; len: number }[] = [], span = perRow * step
    { let row = 0, at = 0; for (const j of line) { const len = dot * Math.max(1, length(j)); if (at && at + len > space + .01) { row++; at = 0 } if (row >= maxRows) break; spots.push({ j, row, len, along: row * span + at + (len - dot) / 2 }); at += len + step - dot } }
    const rows = (spots.at(-1)?.row ?? 0) + 1, hidden = waiting - spots.length, top = Math.max(numberH + 8, (H - rows * rowH) / 2), rowY = (r: number) => stacked ? Y - 14 - (r + .5) * rowH : top + (r + .5) * rowH, front = rowY(0), above = (stacked ? rowY(rows - 1) : front) - rowH / 2 - 10
    /** a point on the folded line: along a row, then round the turn into the next */
    const path = (along: number): [number, number] => { const r = Math.floor(along / span + 1e-9), u = along - r * span, run = Math.min(u, space - dot), turn = (u - run) / step; return [r % 2 ? lineL + dot / 2 + run : lineR - dot / 2 - run, rowY(r) + (rowY(r + 1) - rowY(r)) * turn] }
    // a quiet track for the line, and the way out
    g.fillStyle = c.sunken; for (let r = 0; r < rows; r++) { box(g, lineL - 5, rowY(r) - rowH / 2 + 1, space + 10, rowH - 2, rowH); g.fill() }
    text(g, d3.format(',')(waiting), lineL - 3, above, c.ink, 26, 650); { g.font = `650 26px ${FONT}`; const wide = g.measureText(d3.format(',')(waiting)).width; text(g, queueLabel, lineL + wide + 5, above, c['ink-2'], 14) }
    if (hidden > 0) text(g, `${d3.format(',')(hidden)} not drawn`, stacked ? lineR + 3 : lineL - 3, stacked ? above : rowY(rows - 1) + rowH / 2 + 17, c['ink-2'], 13, 450, stacked ? 'right' : 'left')
    // tiles
    tiles.forEach(([x, y], i) => {
      const j = server.slots[i], r = Math.max(2, side * .16)
      g.fillStyle = c.sunken; box(g, x, y, side, side, r); g.fill()
      if (j) {
        const col = c[name(j.cls)], gone = j.left < Infinity, waits = now >= j.computed
        g.save(); box(g, x, y, side, side, r); g.clip()
        if (waits) { g.globalAlpha = .13; g.fillStyle = col; g.fillRect(x, y, side, side); g.globalAlpha = gone ? .35 : .85; hatch(g, x, y, side, side, col, Math.max(4, side * .13)) }
        else { const p = j.computed > j.start ? Math.min(1, (now - j.start) / (j.computed - j.start)) : 1; g.fillStyle = col; g.globalAlpha = gone ? .08 : .2; g.fillRect(x, y, side, side); g.globalAlpha = gone ? .3 : 1; g.fillRect(x, y + side * (1 - p), side, side * p) }
        g.restore()
        g.globalAlpha = gone ? .4 : .9; g.strokeStyle = col; g.lineWidth = side > 24 ? 1.5 : 1; box(g, x + .5, y + .5, side - 1, side - 1, r); g.stroke(); g.globalAlpha = 1
      } else { g.strokeStyle = c['line-2']; g.lineWidth = 1; box(g, x + .5, y + .5, side - 1, side - 1, r); g.stroke() }
    })
    // jobs in motion
    const target = new Map<number, { j: Job; x: number; y: number; along: number; len: number }>()
    for (const s of spots) { const [x, y] = path(s.along); target.set(s.j.id, { j: s.j, x, y, along: s.along, len: s.len }) }
    server.slots.forEach((j, i) => { if (j && tiles[i]) target.set(j.id, { j, x: tiles[i][0] + side / 2, y: tiles[i][1] + side / 2, along: NaN, len: dot }) })
    const quiet = still || prefersReducedMotion(), ease = quiet ? 1 : 1 - Math.exp(-dt * 15), entry = { x: -dot, y: rows > 1 || waiting ? rowY(rows - 1) : front }
    // Jobs that are over in a blink on screen do not fly in and out; only the tile shows them.
    const pace = dt ? (now - st.last) / dt : 0, brief = (j: Job) => pace > 0 && (j.end - j.start) / pace < .22
    let fresh = 0, moving = false
    const paintJob = (j: Job, x: number, y: number, len: number, alpha: number, color = c[name(j.cls)]) => { g.fillStyle = g.strokeStyle = color; const gone = j.left < Infinity && j.state !== 'done'; box(g, x - len / 2, y - dot / 2, len, dot, dot); g.globalAlpha = alpha * (gone ? .14 : 1); g.fill(); if (gone) { g.globalAlpha = alpha * .5; g.lineWidth = 1.2; box(g, x - len / 2 + .6, y - dot / 2 + .6, len - 1.2, dot - 1.2, dot); g.stroke() } g.globalAlpha = 1 }
    // Jobs standing in line are gathered into one shape per colour, which is far cheaper than hundreds of small ones.
    const inLine = new Map<string, { path: Path2D; color: string; gone: boolean }>()
    for (const [id, to] of target) {
      let s = st.sprites.get(id)
      if (!s) { const jump = quiet || fresh++ > 40 || brief(to.j) || hidden > 0 && to.j.state === 'waiting'; st.sprites.set(id, s = { j: to.j, x: jump ? to.x : entry.x, y: jump ? to.y : entry.y, along: jump ? to.along : NaN, away: 0 }) }
      const off = Math.abs(s.x - to.x) + Math.abs(s.y - to.y)
      if (to.j.state === 'waiting') {
        // the flight to the end of the line takes at most .4 s, however fast the line moves on
        if (Number.isNaN(s.along) && (off < step * .3 || (s.away += dt / .4) >= 1)) { s.along = to.along; s.away = 0 }
        if (Number.isNaN(s.along)) { const k = Math.min(1, ease + s.away ** 3); s.x += (to.x - s.x) * k; s.y += (to.y - s.y) * k; moving = true }
        else { const gap = to.along - s.along; if (Math.abs(gap) > .4) moving = true; s.along += gap * (quiet ? 1 : 1 - Math.exp(-dt * (12 + 8 * Math.abs(gap) / step))); [s.x, s.y] = path(s.along) }
        const gone = to.j.left < Infinity, key = to.j.cls + gone; let b = inLine.get(key)
        if (!b) inLine.set(key, b = { path: new Path2D(), color: c[name(to.j.cls)], gone })
        const inset = gone ? .6 : 0; b.path.roundRect(s.x - to.len / 2 + inset, s.y - dot / 2 + inset, to.len - 2 * inset, dot - 2 * inset, dot / 2)
      } else {
        s.along = NaN; s.away = 0; if (brief(to.j)) { s.x = to.x; s.y = to.y } else { s.x += (to.x - s.x) * ease; s.y += (to.y - s.y) * ease }
        if (off > .6) moving = true
        if (off > side * .4 && !brief(to.j)) paintJob(to.j, s.x, s.y, dot, 1)
      }
    }
    for (const b of inLine.values()) { g.fillStyle = g.strokeStyle = b.color; g.globalAlpha = b.gone ? .14 : 1; g.fill(b.path); if (b.gone) { g.globalAlpha = .5; g.lineWidth = 1.2; g.stroke(b.path) } g.globalAlpha = 1 }
    // refusals turn away at the entrance
    if (!quiet) for (let i = sim.finished.length - 1, n = 0; i >= 0 && sim.finished[i].end > st.last && n < 12; i--) { const j = sim.finished[i]; if (j.state === 'refused') { st.sprites.set(j.id, { j, x: entry.x + 6 + 9 * (j.id % 5), y: entry.y, along: NaN, away: .001 }); n++ } }
    st.last = now
    for (const [id, s] of st.sprites) {
      if (target.has(id)) continue
      const { state: end } = s.j
      if (quiet || end === 'waiting' || end === 'running' || end !== 'refused' && end !== 'dropped' && brief(s.j)) { st.sprites.delete(id); continue } // behind the visible part of the line
      s.away += dt / .45; if (s.away >= 1) { st.sprites.delete(id); continue }
      moving = true; const k = 1 - s.away
      if (end === 'refused' || end === 'dropped') paintJob(s.j, s.x + 26 * s.away, s.y + 56 * s.away * s.away + 8 * s.away, dot, k, c.bad)
      else if (stacked) paintJob(s.j, s.x, s.y + side * .7 * s.away, dot, k)
      else paintJob(s.j, s.x + (W + dot - s.x) * s.away * s.away, s.y, dot, Math.min(1, 2 * k) * (s.j.left < Infinity ? .3 : 1))
    }
    return moving
  }
  const busy = sim.running, wait = busy - sim.computing
  return <Canvas height={w => tall(w) ? Math.max(height, 380) : innerWidth < 600 && count <= 4 && pools.length === 1 ? Math.min(height, 200) : height} playing={play.playing} watch={[sim, play.frame, c, colors, height]} draw={draw}
    label={`${sim.waiting} jobs waiting, ${busy} of ${sim.workers} workers taken${wait ? `, ${wait} of them only waiting for something else` : ''}`} />
}

/* ---- several servers ---- */
/** One bar per server: a frame that fills with busy workers, and the queue growing out of it. */
export function ServerBars({ sim, play, scale, marked, busy = 's1', queued = 's2', rowHeight = 26, names }: {
  sim: Sim; play: { playing: boolean; frame: number }
  /** waiting jobs that fill the full width. Pass the same value to lanes that are compared (see queueScale) */
  scale: number
  /** a server to point out, with a short note */
  marked?: { server: number; note: string }
  busy?: ColorName; queued?: ColorName; rowHeight?: number; names?: string[]
}) {
  const c = useColors(), eased = useRef<{ sim: Sim | null; v: number[]; scale: number }>({ sim: null, v: [], scale })
  const draw: Draw = (g, W, H, dt) => {
    const st = eased.current, k = st.sim !== sim || !dt && !st.v.length || prefersReducedMotion() ? 1 : 1 - Math.exp(-dt * 12), small = W < 520
    if (st.sim !== sim) { st.sim = sim; st.v = []; st.scale = scale }
    let moving = Math.abs(st.scale - scale) > .5; st.scale += (scale - st.scale) * k
    const left = 22, frame = small ? 104 : Math.min(210, W * .27), start = left + frame + 5, room = W - start - 58, bar = Math.min(18, rowHeight - 8)
    sim.servers.forEach((s, i) => {
      const y = i * rowHeight + (rowHeight - bar) / 2, on = marked?.server === i, mid = y + bar / 2 + 4.5
      for (const [n, v] of [[2 * i, s.running], [2 * i + 1, s.waiting]]) { const from = st.v[n] ?? v; st.v[n] = Math.abs(v - from) < .05 ? v : from + (v - from) * k; if (st.v[n] !== v) moving = true }
      text(g, names?.[i] ?? String(i + 1), 12, mid, on ? c.ink : c['ink-2'], 13, on ? 700 : 450, 'right')
      g.fillStyle = c.sunken; box(g, left, y, frame, bar, 4); g.fill()
      g.save(); box(g, left, y, frame, bar, 4); g.clip(); g.fillStyle = c[busy]; g.fillRect(left, y, frame * st.v[2 * i] / Math.max(1, s.workers), bar)
      g.fillStyle = c.surface; g.globalAlpha = .55; if (s.workers <= 32 && frame / s.workers > 5) for (let n = 1; n < s.workers; n++) g.fillRect(left + frame * n / s.workers - .5, y, 1, bar)
      g.restore(); g.strokeStyle = on ? c.ink : c['line-2']; g.lineWidth = on ? 1.6 : 1; box(g, left + .5, y + .5, frame - 1, bar - 1, 4); g.stroke()
      const len = Math.min(room, room * st.v[2 * i + 1] / Math.max(1, st.scale)), noteAt = start + len + 7
      if (len > .5) { g.fillStyle = c[queued]; box(g, start, y + 2, Math.max(3, len), bar - 4, 4); g.fill() }
      const n = s.waiting ? d3.format(',')(s.waiting) : ''; if (n) text(g, n, noteAt, mid, c.ink, 13, 620)
      if (on) { g.font = `620 13px ${FONT}`; const x = noteAt + (n ? g.measureText(n).width + 8 : 0); g.font = `450 13px ${FONT}`; if (x + g.measureText(marked!.note).width < W) text(g, marked!.note, x, mid, c['ink-2'], 13) }
    })
    return moving
  }
  return <Canvas height={sim.servers.length * rowHeight} playing={play.playing} watch={[sim, play.frame, c, scale, marked?.note, marked?.server]} draw={draw} label={sim.servers.map((s, i) => `Server ${i + 1}: ${s.running} of ${s.workers} workers busy, ${s.waiting} waiting`).join('. ')} />
}
/** A common scale for lanes: the longest queue, rounded up to 1, 2 or 5 times a power of ten. */
export const queueScale = (sims: Sim[], least = 50) => { const m = Math.max(least, ...sims.flatMap(s => s.servers.map(x => x.waiting))) * 1.02, p = 10 ** Math.floor(Math.log10(m)); return p * [1, 2, 5, 10].find(k => k * p >= m)! }

/* ---- against time ---- */
export type Track = { name: string; data: [number, number][]; color?: string; area?: boolean; dash?: boolean; width?: number }
const thin = (d: [number, number][], n: number) => { const k = Math.ceil(d.length / n); return k < 2 ? d : d.filter((_, i) => i % k === 0 || i === d.length - 1) }
/** Lines and areas on a time axis, with shaded periods, level lines and an optional draggable cursor. Values are clipped to `y`. */
export function TimeStrip({ x, y, tracks, bands = [], lines = [], marks = [], cursor, onCursor, height = 200, label, yLabel, xLabel, xFormat, yFormat, xTicks, yTicks, children }: {
  x: [number, number]; y: [number, number]; tracks: Track[]
  /** shaded periods, for example a spike */
  bands?: { from: number; to: number; label?: string; color?: string }[]
  /** level lines, for example capacity */
  lines?: { y: number; label: string }[]
  /** moments worth naming */
  marks?: { x: number; label: string }[]
  cursor?: number; onCursor?: (t: number) => void
  height?: number; label: string; yLabel?: string; xLabel?: string; xFormat?: (v: number) => string; yFormat?: (v: number) => string; xTicks?: number | number[]; yTicks?: number | number[]
  /** more SVG in plot coordinates */
  children?: (a: PlotArea) => ReactNode
}) {
  return <Plot {...{ x, y, height, label, yLabel, xLabel, xTicks, yTicks }} {...xFormat && { xFormat }} {...yFormat && { yFormat }} margin={{ top: yLabel ? (onCursor ? 40 : 34) : 16 }}
    overlay={onCursor && (() => <input type="range" className="qs-cursor" aria-label="Moment shown" min={x[0]} max={x[1]} step={(x[1] - x[0]) / 600} value={cursor ?? x[0]} aria-valuetext={(xFormat ?? String)(cursor ?? 0)} onChange={e => onCursor(+e.target.value)} />)}>
    {a => { const cy = (v: number) => a.y(Math.max(y[0], Math.min(y[1], v))), cx = (v: number) => a.x(Math.max(x[0], Math.min(x[1], v)))
      return <>
        {bands.map((b, i) => cx(b.to) > cx(b.from) && <g key={i}><rect x={cx(b.from)} width={cx(b.to) - cx(b.from)} height={a.h} fill={b.color ?? 'var(--ink-3)'} opacity={.13} />{b.label && <text className="tick" x={cx(b.from) + 5} y={14}>{b.label}</text>}</g>)}
        {tracks.map((s, i) => { const d = thin(s.data.filter(p => p[0] >= x[0] - 1e-9 && p[0] <= x[1] + 1e-9), 700), color = s.color ?? `var(--s${i + 1})`; return <g key={s.name}>
          {s.area && <path d={d3.area<[number, number]>(p => a.x(p[0]), a.h, p => cy(p[1]))(d) ?? ''} fill={color} opacity={.16} />}
          <path d={d3.line<[number, number]>(p => a.x(p[0]), p => cy(p[1]))(d) ?? ''} fill="none" stroke={color} strokeWidth={s.width ?? 2} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.dash ? '6 5' : undefined} /></g> })}
        {lines.map(l => <g key={l.label}><line className="ref" x2={a.w} y1={cy(l.y)} y2={cy(l.y)} /><text className="mark-label" x={a.w} y={cy(l.y) - 7} textAnchor="end">{l.label}</text></g>)}
        {marks.filter(m => m.x >= x[0] && m.x <= x[1]).map(m => { const px = a.x(m.x), flip = px > a.w * .6; return <g key={m.label}><line x1={px} x2={px} y2={a.h} stroke="var(--ink-2)" strokeWidth={1.5} /><circle cx={px} cy={a.h} r={3.5} fill="var(--ink-2)" /><text className="mark-label" x={px + (flip ? -7 : 7)} y={30} textAnchor={flip ? 'end' : 'start'}>{m.label}</text></g> })}
        {children?.(a)}
        {cursor !== undefined && <line x1={cx(cursor)} x2={cx(cursor)} y2={a.h} stroke="var(--accent)" strokeWidth={2} />}
      </> }}
  </Plot>
}

/** Backlog over time as a mountain of marks, oldest work at the bottom. `counts[i]` holds the jobs waiting at `times[i]`,
 *  split by age from young to old (waitingByAge). One mark stands for `per` jobs; say so with AgeKey. */
export function Mountain({ x, y, times, counts, per, outline, cursor, onCursor, height = 340, label, xLabel, xFormat, xTicks }: {
  x: [number, number]; y: [number, number]; times: number[]; counts: number[][]; per: number
  /** a second run, drawn as a line */
  outline?: { data: [number, number][]; label: string }
  cursor?: number; onCursor?: (t: number) => void; height?: number; label: string; xLabel?: string; xFormat?: (v: number) => string; xTicks?: number | number[]
}) {
  const c = useColors(), canvas = useRef<HTMLCanvasElement>(null), [size, setSize] = useState({ w: 0, h: 0 })
  useEffect(() => {
    const el = canvas.current, { w, h } = size; if (!el || !w) return
    const r = Math.min(2, devicePixelRatio || 1), g = el.getContext('2d')!; el.width = w * r; el.height = h * r; g.scale(r, r)
    const each = per * h / (y[1] - y[0]), m = Math.max(1, Math.round((w < 480 ? 4.4 : 5.8) / each)), pitch = m * each, shade = ageShade(c, counts[0]?.length ?? 1)
    // Each group of m columns shows the backlog once. Its columns are read at their own times, so the slope stays smooth.
    for (let sx = 0; sx + pitch <= w + 1; sx += pitch) {
      const t = x[0] + (sx + pitch / 2) / w * (x[1] - x[0]), row = counts[Math.min(times.length - 1, d3.bisectCenter(times, t))]
      let n = 0, sum = 0
      for (let b = row.length - 1; b >= 0; b--) { sum += row[b]; g.fillStyle = shade(b); for (; n < Math.round(sum / per / m); n++) { g.beginPath(); g.roundRect(sx + .5, h - (n + 1) * pitch + .5, pitch - 1.1, pitch - 1.1, pitch * .3); g.fill() } }
    }
  }, [size, c, times, counts, per, x[0], x[1], y[0], y[1]])
  return <Plot {...{ x, y, height, label, xLabel, xTicks }} {...xFormat && { xFormat }} yLabel="Jobs waiting" margin={{ top: 42 }} overlay={a => <Marks {...a} size={size} setSize={setSize} canvas={canvas}>
    <svg width={a.w} height={a.h} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      {outline && <><path d={d3.line<[number, number]>(p => a.x(p[0]), p => a.y(p[1]))(thin(outline.data, 600)) ?? ''} fill="none" stroke="var(--surface)" strokeWidth={5} opacity={.8} /><path d={d3.line<[number, number]>(p => a.x(p[0]), p => a.y(p[1]))(thin(outline.data, 600)) ?? ''} fill="none" stroke="var(--ink)" strokeWidth={2} strokeLinejoin="round" /></>}
      {cursor !== undefined && <line x1={a.x(cursor)} x2={a.x(cursor)} y2={a.h} stroke="var(--accent)" strokeWidth={2} />}
    </svg>
    {onCursor && <input type="range" className="qs-cursor" aria-label="Moment shown" min={x[0]} max={x[1]} step={(x[1] - x[0]) / 720} value={cursor ?? x[0]} aria-valuetext={(xFormat ?? String)(cursor ?? 0)} onChange={e => onCursor(+e.target.value)} />}
  </Marks>}>{() => null}</Plot>
}
function Marks({ w, h, size, setSize, canvas, children }: PlotArea & { size: { w: number; h: number }; setSize: (s: { w: number; h: number }) => void; canvas: React.RefObject<HTMLCanvasElement | null>; children: ReactNode }) {
  useEffect(() => { if (size.w !== w || size.h !== h) setSize({ w, h }) }, [w, h])
  return <><canvas ref={canvas} style={{ position: 'absolute', inset: 0, width: w, height: h }} aria-hidden />{children}</>
}
const ageShade = (c: Palette, n: number) => { const mix = d3.interpolateLab(c['seq-lo'], c['seq-hi']); return (b: number) => mix(n < 2 ? .7 : .28 + .72 * b / (n - 1)) }
/** Legend for the ages in a Mountain, young to old. */
export function AgeKey({ labels, per, outline }: { labels: string[]; per: number; outline?: string }) {
  const shade = ageShade(useColors(), labels.length)
  return <ul className="qs-key"><li>1 mark = {per} waiting jobs. Age:</li>{labels.map((l, b) => <li key={l}><i style={{ ['--c' as string]: shade(b) }} />{l}</li>)}{outline && <li><i style={{ ['--c' as string]: 'var(--ink)', height: 2, width: 16, borderRadius: 2, border: 0 }} />{outline}</li>}</ul>
}

/* ---- time against load ---- */
/** Calculated average time against load for `workers` on one queue, with a marker at `load`; `others` stay as grey lines. */
export function LoadCurve({ size, workers, load, others = [], points = [], top = 1000, mark, height = 330 }: {
  /** average seconds of work per job */ size: number
  workers: number; /** 0 to 1 */ load: number; others?: number[]
  /** measured averages, seconds */ points?: { load: number; time: number }[]
  /** top of the axis, ms */ top?: number
  /** put a tick where each curve reaches this many ms */ mark?: number
  height?: number
}) {
  const at = (c: number, l: number) => many(c, l * c / size, size).time * 1000
  const curve = (c: number) => { const end = loadWhen(c, size, top / 1000); return [...d3.range(0, end, .005), ...d3.range(Math.max(0, end - .02), end, .0005), end].sort((a, b) => a - b).map(l => [l, Math.min(top, at(c, l))] as [number, number]) }
  const ms = (v: number) => v >= 999.5 ? `${+(v / 1000).toPrecision(2)} s` : `${Math.round(v)} ms`, now = at(workers, load), grey = others.filter(o => o !== workers)
  return <Plot x={[0, 1]} y={[0, top]} height={height} xFormat={v => `${Math.round(v * 100)}%`} xLabel="Share of capacity in use" yLabel="Average time per request (ms)" margin={{ right: 24, top: 38 }}
    label={`Average time against load. ${workers} ${workers === 1 ? 'worker' : 'workers'} at ${Math.round(load * 100)}%: ${ms(now)}. ${grey.map(o => `${o}: ${ms(at(o, load))}`).join('. ')}`}>
    {({ x, y, w, h }) => {
      const line = d3.line<[number, number]>(p => x(p[0]), p => y(p[1])), over = now > top, px = x(load), py = over ? 0 : y(now), flip = px > w * .45
      const spot = (o: number) => { const t = top * Math.max(.3, .82 - .09 * Math.log2(o)); return [x(loadWhen(o, size, t / 1000)), y(t)] as const } // labels step down so that steep curves do not share one
      return <>
        <line x1={px} x2={px} y1={py} y2={h} stroke="var(--line-2)" strokeDasharray="3 4" />
        {grey.map(o => { const [lx, ly] = spot(o), v = at(o, load); return <g key={o}><path d={line(curve(o))!} fill="none" stroke="var(--ink-3)" strokeWidth={1.6} opacity={.75} /><circle cx={px} cy={Math.max(0, y(v))} r={4} fill="var(--surface)" stroke="var(--ink-3)" strokeWidth={2} /><text className="mark-label" x={lx - 7} y={ly + 4} textAnchor="end" style={{ fill: 'var(--ink-2)' }}>{o}</text></g> })}
        <path d={line(curve(workers))!} fill="none" stroke="var(--s1)" strokeWidth={3} strokeLinecap="round" />
        {mark && [workers, ...grey].map(o => { const l = loadWhen(o, size, mark / 1000); return <line key={o} x1={x(l)} x2={x(l)} y1={y(mark) - 6} y2={y(mark) + 6} stroke={o === workers ? 'var(--s1)' : 'var(--ink-3)'} strokeWidth={2.5} strokeLinecap="round" /> })}
        {points.map((p, i) => <circle key={i} cx={x(p.load)} cy={y(Math.min(top, p.time * 1000))} r={4.5} fill="var(--s2)" stroke="var(--surface)" strokeWidth={1.5} />)}
        {over ? <path d={`M${px} -2 l-7 11 h14 z`} fill="var(--s1)" /> : <circle cx={px} cy={py} r={7} fill="var(--s1)" stroke="var(--surface)" strokeWidth={2.5} />}
        <text x={px + (flip ? -15 : 13)} y={Math.max(24, py - 8)} textAnchor={flip ? 'end' : 'start'} className="mark-label" style={{ fontSize: 22, fontWeight: 650, letterSpacing: '-.02em' }}>{ms(now)}</text>
      </>
    }}
  </Plot>
}

/* ---- words and numbers ---- */
/** A row of numbers. `big` for the one that matters. */
export function Readouts({ items }: { items: { label: string; value: ReactNode; unit?: string; big?: boolean; color?: string }[] }) {
  return <dl className="qs-read">{items.map(i => <div key={i.label} className={i.big ? 'big' : ''}><dt>{i.color && <i style={{ background: i.color }} />}{i.label}</dt><dd>{i.value}{i.unit && <small>{i.unit}</small>}</dd></div>)}</dl>
}
/** Legend in the scene's own marks: a job, a working tile, one that only waits, an abandoned job, a free worker. */
export function SceneKey({ items }: { items: { label: string; color?: string; shape?: 'dot' | 'tile' | 'wait' | 'faded' | 'idle' }[] }) {
  return <ul className="qs-key">{items.map(i => <li key={i.label}><i className={i.shape ?? 'dot'} style={{ ['--c' as string]: i.color ?? 'var(--s1)' }} />{i.label}</li>)}</ul>
}
/** Two parts side by side, one above the other on narrow screens. */
export const Split = ({ children }: { children: ReactNode }) => <div className="qs-split">{children}</div>
