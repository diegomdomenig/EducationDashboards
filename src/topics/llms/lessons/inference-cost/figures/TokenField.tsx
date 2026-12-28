import { useEffect, useMemo, useRef, useState } from 'react'
import { Figure, Player, Slider, useColors, useFrameLoop, useWidth } from '@/ui'
import { C, int, ms, prefill, step, T_WEIGHTS, us } from './model'
import './ic.css'

const IN = 1000, OUT = 1000, SIZES = [1, 2, 4, 8, 16, 32, 64, 128, 256], BAND = 38, INSET = { w: 300, h: 120, tail: 30 }

/** Rows of time. Every writing row holds the same number of steps, and its width is the time they take. */
function layout(b: number, W: number, wide: boolean) {
  const rows = wide || b > 1 ? 10 : 20, per = OUT / rows, height = wide ? 430 : 370
  const steps = Array.from({ length: OUT }, (_, k) => step(b, IN + k)), read = prefill(b, IN)
  const lengths = Array.from({ length: rows }, (_, r) => steps.slice(r * per, (r + 1) * per).reduce((s, x) => s + x.total, 0))
  const full = lengths[rows - 1], scale = W / full, readRows = Math.ceil(read / full), pitch = Math.floor((height - BAND) / (rows + readRows)), H = pitch - (pitch > 24 ? 5 : 3)
  const group = b === 1 ? 1 : [2, 4, 5, 10, 20, 25].find(g => W * g / per >= 30) ?? 25
  const dots = Math.sqrt(T_WEIGHTS * group * scale * H / (group * b)) >= 4.2
  return { rows, per, height, steps, read, lengths, full, scale, readRows, pitch, H, group, dots, write: lengths.reduce((s, x) => s + x), bandTop: readRows * pitch }
}

function paint(cv: HTMLCanvasElement, W: number, b: number, L: ReturnType<typeof layout>, t: number, c: ReturnType<typeof useColors>) {
  const dpr = Math.min(2, devicePixelRatio || 1), g = cv.getContext('2d')!, snap = (v: number) => Math.round(v * dpr) / dpr
  cv.width = W * dpr; cv.height = L.height * dpr; g.scale(dpr, dpr)
  const box = (color: string, alpha: number, x0: number, x1: number, y: number, h: number) => { g.fillStyle = color; g.globalAlpha = alpha; g.fillRect(snap(x0), y, snap(x1) - snap(x0), h); g.globalAlpha = 1 }
  const hide = (start: number, len: number, y: number) => { if (t < start + len) box(c.sunken, 1, Math.max(0, t - start) * L.scale, len * L.scale, y, L.H) }
  const { H, scale } = L, prompt = L.read / b * scale
  for (let r = 0; r < L.readRows; r++) {
    const len = Math.min(L.full, L.read - r * L.full), y = r * L.pitch
    box(c.s1, 1, 0, len * scale, y, H)
    for (let k = Math.ceil(r * L.full * scale / prompt); k < b && k * prompt < (r * L.full + len) * scale; k++) if (k) box(c.surface, .75, k * prompt - r * W, k * prompt - r * W + 1, y, H)
    hide(r * L.full, len, y)
  }
  let start = L.read
  for (let r = 0; r < L.rows; r++) {
    const y = L.bandTop + BAND + r * L.pitch; let x = 0
    for (let k = r * L.per; k < (r + 1) * L.per; k += L.group) {
      const part = L.steps.slice(k, k + L.group), wait = part.length * T_WEIGHTS * scale, end = x + part.reduce((s, p) => s + p.total, 0) * scale
      const cache = end - x - wait >= .75 ? Math.max(1, end - x - wait) : 0 // thinner than a pixel is left out
      box(c.ink, .13, x, end - cache, y, H); if (cache) box(c.s2, .55, end - cache, end, y, H)
      const busy = part[0].math / T_WEIGHTS * H; if (busy > .4) box(c.s1, 1, x, end - cache, y + H - busy, busy)
      if (L.dots) {
        const m = b * part.length, w = wait - 1, cols = Math.max(1, Math.round(Math.sqrt(m * w / H))), lines = Math.ceil(m / cols), size = Math.min(5, .55 * Math.min(w / cols, H / lines))
        g.fillStyle = c.ink; g.globalAlpha = .8
        for (let i = 0; i < m; i++) { g.beginPath(); g.arc(x + 1 + (i % cols + .5) * w / cols, y + (Math.floor(i / cols) + .5) * H / lines, size / 2, 0, 7); g.fill() }
        g.globalAlpha = 1
      }
      box(c.surface, 1, x, x + 1, y, H); x = end
    }
    hide(start, L.lengths[r], y); start += L.lengths[r]
  }
}

export function TokenField() {
  const [i, setI] = useState(0), [done, setDone] = useState(1), [playing, setPlaying] = useState(false)
  const [box, W] = useWidth(), cv = useRef<HTMLCanvasElement>(null), c = useColors(), b = SIZES[i], wide = W >= 620
  const L = useMemo(() => layout(b, W, wide), [b, W, wide]), total = L.read + L.write, t = done * total
  useEffect(() => { if (cv.current) paint(cv.current, W, b, L, done >= 1 ? Infinity : t, c) }, [W, b, L, t, done, c])
  const seconds = Math.min(9, total), fast = total / seconds
  const loop = useFrameLoop(dt => setDone(d => { const x = d + dt / seconds; if (x >= 1) { setPlaying(false); return 1 } return x }), playing)
  const perRead = L.read / b / IN, perWrite = L.write / b / OUT, ratio = perWrite / perRead, many = b > 1 ? `${b} × ` : '', block = L.read / b * L.scale
  return <Figure title="Where the machine's time goes when it reads, then writes" illustrative="Computed, ideal hardware"
    caption="Play it. The small blue block, magnified above, holds as many tokens as all the grey rows. Later, add requests: the grey time fills with blue arithmetic, and orange cache reading appears beside it."
    controls={<>
      <Slider label="Requests at once" value={i} min={0} max={SIZES.length - 1} onChange={setI} format={k => `${SIZES[k]}`} />
      <Player playing={playing} onPlaying={p => { if (p && done >= 1) setDone(0); setPlaying(p) }} onReset={() => { setPlaying(false); setDone(0) }} />
    </>}>
    <div ref={loop} className="ic-field">
      <div className="ic-top">
        <div className="ic-head"><p>A written token costs</p><b>{ratio.toFixed(ratio < 10 ? 1 : 0)}×</b><p>the machine time of a read one: {us(perWrite)} against {us(perRead)}. Each user sees {int(OUT / L.write)} tokens per second.</p></div>
        <div className="ic-inset"><p><b>Read:</b> {many}1,000 tokens in {ms(L.read)}<small>{b > 1 ? 'One of the prompts, magnified' : 'Magnified'}</small></p>
          <svg width={INSET.w} height={INSET.h + INSET.tail} role="img" aria-label="The block of 1,000 tokens that were read, magnified, with one dot for each token.">
            <defs><pattern id="ic-dots" width={6} height={6} patternUnits="userSpaceOnUse"><circle cx={3} cy={3} r={1.6} fill="var(--surface)" /></pattern></defs>
            <rect width={INSET.w} height={INSET.h} fill={C.math} /><rect width={INSET.w} height={INSET.h} fill="url(#ic-dots)" />
            <path d={`M.5,${INSET.h}V${INSET.h + INSET.tail}M${INSET.w - .5},${INSET.h}L${block},${INSET.h + INSET.tail}`} stroke="var(--ink-3)" fill="none" />
          </svg></div>
      </div>
      <div ref={box} className="ic-canvas" style={{ height: L.height }}>
        <canvas ref={cv} style={{ width: W, height: L.height }} role="img" aria-label={`Machine time drawn as area. Reading takes ${ms(L.read)}, writing ${ms(L.write)}.`} />
        <p style={{ top: L.bandTop + 5 }}><b>Write:</b> {many}1,000 tokens in {ms(L.write)}</p>
      </div>
      <div className="ic-key"><span><i style={{ background: C.math }} />calculating</span><span><i style={{ background: 'color-mix(in oklab, var(--ink) 13%, var(--surface))' }} />fetching weights</span><span><i style={{ background: C.cached }} />fetching the caches</span>{L.dots && <span><u />one token</span>}</div>
      <div className="ic-key"><em>The full width is {ms(L.full)}.</em><em>{ms(t)} of {ms(total)}{fast > 1.05 ? `, plays ${fast.toFixed(1)}× faster than real time` : ', plays in real time'}</em></div>
    </div>
  </Figure>
}
