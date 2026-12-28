import { useEffect, useMemo, useRef, useState } from 'react'
import { Button, Figure, rng, Segmented, Toggle, useColors, useWidth } from '@/ui'
import './horizon.css'

const SURE = .99, GRID = 250, UP = 80, BARS = 136
/** T choices between A and B, N attempts. One choice settles the outcome. Push on a choice = advantage × (1 if A was chosen − probability of A). */
function simulate(T: number, N: number, sure: boolean, seed: number) {
  const r = rng(seed * 7919 + T * 31 + N), key = Math.floor(T * .37)
  const p = Array.from({ length: T }, (_, j) => j !== key && sure && r() < .9 ? SURE : .5)
  let took: number[][], won: number[]
  do { took = Array.from({ length: N }, () => p.map(q => +(r() < q))); won = took.map(a => a[key]) } while (new Set(won).size < 2)
  const mean = won.reduce((a, b) => a + b, 0) / N
  const push = took.map((a, i) => a.map((c, j) => (won[i] - mean) * (c - p[j])))
  const sum = p.map((_, j) => push.reduce((a, row) => a + row[j], 0) / N)
  const size = (T - 1) * (sure ? .1 + .9 * 4 * SURE * (1 - SURE) : 1)
  return { key, push, sum, share: sum[key] ** 2 / sum.reduce((a, b) => a + b * b, 0), typical: (N - 1) / (N - 1 + size) }
}

export function WhoGetsCredit() {
  const [T, setT] = useState(64), [N, setN] = useState(16), [sure, setSure] = useState(false), [seed, setSeed] = useState(1)
  const [box, W] = useWidth(), canvas = useRef<HTMLCanvasElement>(null), bars = useRef<HTMLCanvasElement>(null), c = useColors()
  const sim = useMemo(() => simulate(T, N, sure, seed), [T, N, sure, seed])
  const cw = W / T, mid = cw * (sim.key + .5)
  useEffect(() => {
    const dpr = devicePixelRatio || 1, gx = cw > 5 ? 1.5 : cw > 2.5 ? .5 : 0, rh = GRID / N, gy = rh > 6 ? 1.5 : 0, px = (v: number) => Math.round(v * dpr)
    const open = (el: HTMLCanvasElement, h: number) => { el.width = px(W); el.height = px(h); return el.getContext('2d')! }
    // Whole device pixels only, so that thin cells do not blur into bands.
    const g = open(canvas.current!, GRID)
    sim.push.forEach((row, i) => { const y = px(i * rh), h = Math.max(1, px((i + 1) * rh) - y - px(gy)); row.forEach((v, j) => {
      const x = px(j * cw); g.globalAlpha = Math.min(1, Math.abs(v) / .3) * (j === sim.key ? 1 : .6); g.fillStyle = v > 0 ? c.s1 : c.s8
      g.fillRect(x, y, Math.max(1, px((j + 1) * cw) - x - px(gx)), h)
    }) })
    const b = open(bars.current!, BARS), y0 = px(UP)
    sim.sum.forEach((v, j) => {
      const x = px(j * cw), full = Math.max(1, px((j + 1) * cw) - x - px(gx)), w = Math.min(full, px(60)), h = px(Math.abs(v) / .27 * 78)
      b.fillStyle = j === sim.key ? c.s1 : c['ink-3']; b.fillRect(x + Math.round((full - w) / 2), v > 0 ? y0 - h : y0, w, h)
    })
    b.fillStyle = c['line-2']; b.fillRect(0, y0, px(W), Math.max(1, px(1)))
  }, [sim, W, cw, N, c])
  const pct = (v: number) => `${Math.round(100 * v)}%`, right = mid > W * .6
  return <Figure title="One choice mattered, and every choice gets pushed" illustrative="Simulated in your browser"
    caption="Raise the choices to 256: the bar in blue hardly changes, but the grey ones multiply and take most of the update. Then raise the attempts, or make most of the other choices near-certain, and watch the grey shrink."
    controls={<>
      <Segmented label="Choices per attempt" options={[4, 16, 64, 256].map(v => ({ value: v, label: String(v) }))} value={T} onChange={setT} />
      <Segmented label="Attempts" options={[16, 64, 256].map(v => ({ value: v, label: String(v) }))} value={N} onChange={setN} />
      <Toggle label="9 in 10 other choices are near-certain" checked={sure} onChange={setSure} />
      <Button onClick={() => setSeed(s => s + 1)}>New attempts</Button></>}>
    <div ref={box}>
      <p className="lh-side">Each row is an attempt. Blue pushes toward option A, red toward option B.</p>
      <div className="lh-pointer"><span style={right ? { right: W - mid + 9 } : { left: mid + 9 }}>the deciding choice</span><i style={{ left: mid }} /></div>
      <canvas ref={canvas} className="lh-canvas" style={{ height: GRID }} role="img" aria-label={`${N} attempts at ${T} choices. The deciding choice receives ${pct(sim.share)} of the squared update.`} />
      <p className="lh-side below">Net push on each choice, averaged over the attempts. Up is toward A, down is toward B.</p>
      <canvas ref={bars} className="lh-canvas" style={{ height: BARS }} aria-hidden="true" />
      <div className="lh-big"><b>{pct(sim.share)}</b><div><div className="lh-share"><i style={{ width: pct(sim.share) }} /><i /></div><strong>of this update</strong> (by squared size) lands on the choice that mattered. Typical for these settings: {pct(sim.typical)}.</div></div>
    </div>
  </Figure>
}
