import { useEffect, useMemo, useRef, useState } from 'react'
import { Button, Figure, rng, Slider, useColors, useFrameLoop, useWidth } from '@/ui'
import './wc.css'

const COLS = 40, ROWS = 25, N = COLS * ROWS, MISS = .1
/** layers[k][cell] is true where filter k misses. Each misses exactly 100 of 1,000; `shared` of those are one common patch. */
function punch(layers: number, shared: number) {
  const r = rng(12), all = Array.from({ length: N }, (_, i) => i), d = (i: number) => Math.hypot(i % COLS - 27, (Math.floor(i / COLS) - 14) * 1.05)
  const patch = new Set([...all].sort((a, b) => d(a) - d(b)).slice(0, shared)), rest = all.filter(i => !patch.has(i))
  return Array.from({ length: layers }, () => { const pool = [...rest], own = new Set(patch); while (own.size < MISS * N) own.add(pool.splice(Math.floor(r() * pool.length), 1)[0]); return own })
}
/** Attacks per 1,000 expected to pass k filters whose misses are independent. */
const independent = (k: number) => { const v = N * MISS ** k; return v < .99 ? 'fewer than 1' : `about ${Math.round(v)}` }

export function PunchedSheets() {
  const [layers, setLayers] = useState(3), [shared, setShared] = useState(50), [falling, setFalling] = useState(false), [landed, setLanded] = useState(0)
  const holes = useMemo(() => punch(layers, shared), [layers, shared]), c = useColors(), [box, width] = useWidth(), canvas = useRef<HTMLCanvasElement>(null), t = useRef(9)
  const stop = useMemo(() => Array.from({ length: N }, (_, i) => { const k = holes.findIndex(h => !h.has(i)); return k < 0 ? layers : k }), [holes, layers]), delay = useMemo(() => { const r = rng(5); return Array.from({ length: N }, () => r() * 1.1) }, [])
  const H = width < 500 ? 400 : 480
  const height = (i: number, time: number) => -.09 + Math.max(0, time - delay[i]) * 2.2
  const draw = () => {
    const el = canvas.current; if (!el) return
    const g = el.getContext('2d')!, dpr = devicePixelRatio || 1; if (el.width !== Math.round(width * dpr) || el.height !== H * dpr) { el.width = Math.round(width * dpr); el.height = H * dpr }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, width, H)
    // Oblique projection: columns run right, rows run down and to the left, layers are stacked vertically.
    const cw = width / (COLS + ROWS * .5) * .985, sk = cw * .5, ch = Math.min(cw * .36, 3.8), sheet = ROWS * ch, top = 46, gap = (H - sheet - top - 6) / layers
    const P = (u: number, v: number, z: number) => [u * cw + (ROWS - v) * sk, top + v * ch + z * gap] as const
    const quad = (u: number, v: number, w: number, h: number, z: number) => { const a = P(u, v, z), b = P(u + w, v, z), e = P(u + w, v + h, z), f = P(u, v + h, z); g.moveTo(...a); g.lineTo(...b); g.lineTo(...e); g.lineTo(...f); g.closePath() }
    const time = t.current, z = (i: number) => Math.min(stop[i], height(i, time))
    const beams = (from: number) => { for (let i = 0; i < N; i++) if (stop[i] === layers) {
      const u = i % COLS + .5, v = Math.floor(i / COLS) + .5, lo = from < 0 ? -.09 : from, hi = Math.min(z(i), from < 0 ? 0 : from + 1); if (hi <= lo) continue
      const a = P(u, v, lo), b = P(u, v, hi); g.strokeStyle = c.bad; g.globalAlpha = .62; g.lineWidth = Math.max(1.4, cw * .22); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.globalAlpha = 1 } }
    // floor
    g.fillStyle = c.sunken; g.beginPath(); quad(0, 0, COLS, ROWS, layers); g.fill()
    g.fillStyle = c.bad; g.beginPath(); for (let i = 0; i < N; i++) if (stop[i] === layers && z(i) >= layers) quad(i % COLS + .08, Math.floor(i / COLS) + .08, .84, .84, layers); g.fill()
    for (let k = layers - 1; k >= 0; k--) {
      beams(k)
      g.fillStyle = c['seq-hi']; g.globalAlpha = .2; g.beginPath(); quad(0, 0, COLS, ROWS, k); g.fill(); g.globalAlpha = 1
      g.strokeStyle = c.s1; g.lineWidth = 1.5; g.beginPath(); quad(0, 0, COLS, ROWS, k); g.stroke()
      g.fillStyle = c.surface; g.beginPath(); for (const i of holes[k]) quad(i % COLS + .04, Math.floor(i / COLS) + .04, .92, .92, k); g.fill()
      g.fillStyle = c.s1; g.beginPath(); for (let i = 0; i < N; i++) if (stop[i] === k && z(i) >= k) { const p = P(i % COLS + .5, Math.floor(i / COLS) + .5, k); g.moveTo(p[0] + 1.3, p[1]); g.arc(p[0], p[1], Math.max(.9, cw * .13), 0, 7) } g.fill()
      g.fillStyle = c.ink; g.beginPath(); if (time < 9) for (let i = 0; i < N; i++) { const q = z(i); if (q < stop[i] && q >= k - 1 && q < k) { const p = P(i % COLS + .5, Math.floor(i / COLS) + .5, q); g.moveTo(p[0] + 1.6, p[1]); g.arc(p[0], p[1], 1.6, 0, 7) } } g.fill()
    }
    beams(-1)
    if (shared) {
      // Name the common patch above the top sheet, with a leader to its far edge.
      const [ax, ay] = P(27.5, 14.5 - Math.sqrt(shared / Math.PI), 0), ly = 19
      g.strokeStyle = c.ink; g.lineWidth = 1.5; g.beginPath(); g.moveTo(ax, ly + 6); g.lineTo(ax, ay); g.stroke()
      g.fillStyle = c.ink; g.font = `550 13.5px ${getComputedStyle(el).fontFamily}`; g.textAlign = 'center'; g.fillText('missed by every filter', ax, ly)
    }
  }
  useEffect(draw)
  const loop = useFrameLoop<HTMLDivElement>(dt => { t.current += dt; if (t.current > 1.3 + layers / 2.2) { t.current = 9; setFalling(false) } setLanded(stop.filter((s, i) => s === layers && height(i, t.current) >= layers).length); draw() }, falling)
  const passed = stop.filter(s => s === layers).length, shown = falling ? landed : passed
  return <Figure title="Many filters, one blind spot" illustrative="Simulated attacks"
    caption="Each sheet is a filter with 100 holes for 1,000 attacks. Set the shared holes to zero, and stacking filters works. Bring some back, and add filters again: nothing you add removes that patch."
    controls={<><Button primary onClick={() => { t.current = 0; setLanded(0); setFalling(true) }}>Send 1,000 attacks</Button>
      <Slider label="Holes that all filters share" value={shared} min={0} max={100} step={5} onChange={v => { t.current = 9; setFalling(false); setShared(v) }} format={v => `${v} of 100`} />
      <Slider label="Number of filters" value={layers} min={1} max={5} onChange={v => { t.current = 9; setFalling(false); setLayers(v) }} /></>}>
    <ul className="legend"><li><i className="hole" />hole in a filter</li><li><i style={{ ['--c' as string]: 'var(--s1)' }} />attack stopped</li><li><i style={{ ['--c' as string]: 'var(--bad)', borderRadius: 2 }} />attack that got through</li></ul>
    <div className="wc-sheets" ref={loop}>
      <div ref={box}><canvas ref={canvas} style={{ height: H }} role="img" aria-label={`${layers} filters; ${passed} of 1,000 attacks pass all of them`} /></div>
      <div><div><div className="wc-big">{shown}</div><p>of 1,000 attacks got through</p></div><div className="alt"><b>{independent(layers)}</b><p>of 1,000 expected if the filters failed independently</p></div></div>
    </div>
  </Figure>
}
