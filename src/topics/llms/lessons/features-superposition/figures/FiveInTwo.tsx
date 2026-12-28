import { useEffect, useMemo, useRef, useState } from 'react'
import { Button, Figure, rng, useColors, useFrameLoop, useWidth } from '@/ui'
import { createToy, HUES, hidden, hue, N, size, TRAINED, type Weights } from './toy'
import './superposition.css'

const STEPS = 8000, PER_SECOND = 1100, DOTS = 1800, VIEW = 1.5
const PRESETS = [{ p: 1, name: 'Always', W: TRAINED.always, seed: 0 }, { p: .3, name: '30% of the time', W: TRAINED.third, seed: 1 }, { p: .05, name: '5% of the time', W: TRAINED.rare, seed: 0 }] as const
/** Inputs with at least one active feature. Inputs with none all land on the origin. */
function inputs(p: number) {
  const r = rng(11), out: Float64Array[] = []
  while (out.length < DOTS) { const x = Float64Array.from({ length: N }, () => { const on = r() < p, v = r(); return on ? v : 0 }); if (x.some(v => v > 0)) out.push(x) }
  return out
}
/** Inputs with one active feature lie exactly under its arrow, so dots are nudged a little to be seen, as in a strip plot. */
const NUDGE = (() => { const r = rng(5); return Array.from({ length: DOTS }, () => [r.normal() * .04, r.normal() * .04]) })()
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))

function Thumb({ W }: { W: Weights }) {
  return <svg viewBox="-1.35 -1.35 2.7 2.7" width={54} height={54} aria-hidden>{Array.from({ length: N }, (_, i) => size(W, i) > .5 && <g key={i} style={{ color: hue(i) }}><line x2={W[i]} y2={-W[N + i]} stroke="currentColor" strokeWidth={.13} strokeLinecap="round" /><circle cx={W[i]} cy={-W[N + i]} r={.16} fill="currentColor" /></g>)}</svg>
}

export function FiveInTwo() {
  const colors = useColors(), [box, width] = useWidth(), canvas = useRef<HTMLCanvasElement>(null)
  const [p, setP] = useState(.05), [seed, setSeed] = useState(0), [playing, setPlaying] = useState(false), [, tick] = useState(0)
  const toy = useRef(createToy(0, TRAINED.rare)), left = useRef(0), owed = useRef(0)
  const high = Math.min(width, 540), W = toy.current.W, dots = useMemo(() => inputs(p), [p]), tones = useMemo(() => HUES.map(h => rgb(colors[h])), [colors])
  const train = (s: number, q = p) => { toy.current = createToy(s); left.current = STEPS; owed.current = 0; setSeed(s); setP(q); setPlaying(true) }
  const loop = useFrameLoop(dt => {
    owed.current += dt * PER_SECOND; const n = Math.min(40, Math.floor(owed.current)); owed.current = Math.max(0, Math.min(40, owed.current - n))
    for (let k = 0; k < n && left.current > 0; k++, left.current--) toy.current.step(p)
    tick(t => t + 1); if (left.current <= 0) setPlaying(false)
  }, playing)
  useEffect(() => {
    const c = canvas.current!, g = c.getContext('2d')!, dpr = Math.min(2, devicePixelRatio || 1), k = high / 2 / VIEW
    c.width = width * dpr; c.height = high * dpr; g.setTransform(dpr, 0, 0, dpr, width * dpr / 2, high * dpr / 2)
    g.clearRect(-width / 2, -high / 2, width, high)
    g.strokeStyle = colors.line; g.lineWidth = 1; g.beginPath(); g.moveTo(-width / 2, 0); g.lineTo(width / 2, 0); g.moveTo(0, -high / 2); g.lineTo(0, high / 2); g.stroke()
    // Each dot is one input after compression, tinted by the mix of features active in it.
    for (const [n, x] of dots.entries()) {
      const at = hidden(W, x), a = at[0] + NUDGE[n][0], b = at[1] + NUDGE[n][1]; let s = 0; const m = [0, 0, 0]
      for (let i = 0; i < N; i++) { s += x[i]; for (let q = 0; q < 3; q++) m[q] += x[i] * tones[i][q] }
      g.fillStyle = `rgba(${m.map(v => Math.round(v / s)).join(',')},.5)`; g.beginPath(); g.arc(a * k, -b * k, high > 400 ? 3 : 2.2, 0, 7); g.fill()
    }
    for (let i = N - 1; i >= 0; i--) {
      const l = size(W, i), ex = W[i] * k, ey = -W[N + i] * k, ux = W[i] / (l || 1), uy = -W[N + i] / (l || 1), head = Math.min(high > 400 ? 22 : 16, l * k * .7)
      const bx = ex - ux * head, by = ey - uy * head
      for (const [style, w] of [[colors.surface, high > 400 ? 9 : 7], [colors[HUES[i]], high > 400 ? 6 : 4]] as const) {
        g.strokeStyle = g.fillStyle = style; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(bx, by); g.stroke()
        const e = style === colors.surface ? 2.5 : 0, hw = head * .55 + e; g.beginPath(); g.moveTo(ex + ux * e * 1.6, ey + uy * e * 1.6); g.lineTo(bx - uy * hw - ux * e, by + ux * hw - uy * e); g.lineTo(bx + uy * hw - ux * e, by - ux * hw - uy * e); g.closePath(); g.fill()
      }
      if (l > .5) { g.fillStyle = colors.ink; g.font = '650 18px "Instrument Sans Variable", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), ex + ux * 20, ey + uy * 20) }
    }
  })
  const kept = Array.from({ length: N }, (_, i) => size(W, i) > .5), stored = kept.filter(Boolean).length, dropped = kept.flatMap((k, i) => k ? [] : [i + 1]), busy = left.current > 0
  const status = busy ? `${playing ? 'Training' : 'Paused'}, step ${(STEPS - left.current).toLocaleString('en-US')} of ${STEPS.toLocaleString('en-US')}` : `${stored} stored${dropped.length ? `, dropped: ${dropped.join(', ')}` : ''}`
  return <Figure title="The rarer the features, the more of them share the plane" illustrative="Trained in your browser on synthetic data" source={{ label: 'model from Elhage et al., 2022', url: 'https://transformer-circuits.pub/2022/toy_model/index.html' }}
    caption="Choose how often features are active and watch the model train from a random start. When all are always on, two survive. When they are rare, all five do. Train again to start from other random arrows."
    controls={<div className="sp-presets"><span>Each feature is active</span><div role="group" aria-label="How often each feature is active">{PRESETS.map(q => <button type="button" key={q.p} aria-pressed={p === q.p} onClick={() => train(q.seed, q.p)}><Thumb W={q.W} />{q.name}</button>)}</div></div>}>
    <div ref={loop}><div ref={box} className="sp-canvas">
      <canvas ref={canvas} style={{ width, height: high }} role="img" aria-label={`Directions of five features in a plane: ${status}`} />
      <div className="sp-foot"><p><b>{status}</b></p><Button onClick={() => busy ? setPlaying(!playing) : train(seed + 1)}>{busy ? playing ? 'Pause' : 'Resume' : 'Train again'}</Button></div>
      <p className="sp-hint">Arrows: the direction given to each feature. Dots: inputs after compression, coloured by their active features.</p>
    </div></div>
  </Figure>
}
