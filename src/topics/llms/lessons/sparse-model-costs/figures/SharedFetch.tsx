import { useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import { Button, Figure, Plot, prefersReducedMotion, Slider, useColors, useFrameLoop, useWidth } from '@/ui'
import { BALANCE, C, CHOSEN, denseMs, EXPERTS, route, sig, sparseMs } from './model'
import './smc.css'

const TOP = 14, KEEP = 900, SEED = 44, SHARED = EXPERTS
/** Strength of the fill: visible at one token, full at 148 or more. */
const shade = (n: number) => .3 + .7 * Math.min(1, Math.log(1 + n) / Math.log(1 + BALANCE))
type Pick = [token: number, cell: number]

/** Squares of weights, colored by the number of tokens that use them. With `fall`, a new batch drops in from the top while p runs from 0 to 1. */
function Layer({ load, before, fall, cols, cell, p, hue, dots, top = 0, label }: { load: ArrayLike<number>; before?: ArrayLike<number>; fall?: Pick[]; cols: number; cell: number; p: number; hue: string; dots: boolean; top?: number; label: string }) {
  const cv = useRef<HTMLCanvasElement>(null), c = useColors(), W = cols * cell, H = Math.ceil(load.length / cols) * cell + top
  useEffect(() => {
    const el = cv.current!, dpr = Math.min(2, devicePixelRatio || 1); el.width = W * dpr; el.height = H * dpr
    const g = el.getContext('2d')!; g.scale(dpr, dpr)
    const mix = d3.interpolateLab(c.surface, hue), s = cell - 2, at = (i: number) => [i % cols * cell + 1, top + Math.floor(i / cols) * cell + 1]
    const level = (n: number) => n > 0 ? shade(n) : 0, turn = d3.easeCubicInOut(Math.min(1, Math.max(0, (p - .3) / .6)))
    for (let i = 0; i < load.length; i++) {
      const [x, y] = at(i), v = level(before ? before[i] : load[i]) * (1 - turn) + level(load[i]) * turn
      g.beginPath(); g.roundRect(x, y, s, s, Math.min(4, cell / 5))
      if (v > .02) { g.fillStyle = mix(v); g.fill() } else { g.strokeStyle = c['line-2']; g.lineWidth = 1; g.globalAlpha = .7; g.stroke(); g.globalAlpha = 1 }
      if (!dots || p < 1 || !load[i]) continue
      // one dot per token, up to a full 8 by 8 texture
      const n = Math.min(64, load[i]), side = Math.ceil(Math.sqrt(n)), lines = Math.ceil(n / side), step = s / side
      g.fillStyle = c.ink; g.globalAlpha = .6
      for (let k = 0; k < n; k++) { g.beginPath(); g.arc(x + (k % side + .5) * step, y + (Math.floor(k / side) + .5 + (side - lines) / 2) * step, Math.max(.7, Math.min(1.9, step * .28)), 0, 7); g.fill() }
      g.globalAlpha = 1
    }
    if (p < 1 && fall) {
      const last = 1 + (fall.at(-1)?.[0] ?? 0); g.fillStyle = c.ink
      for (const [t, i] of fall) {
        const [x, y] = at(i), from = (t + .5) / last * W, q = d3.easeCubicInOut(Math.min(1, Math.max(0, p * 1.5 - .5 * t / last)))
        if (q >= 1) continue
        g.globalAlpha = .75; g.beginPath(); g.arc(from + (x + s / 2 - from) * q, 5 + (y + s / 2 - 5) * q, 1.9, 0, 7); g.fill()
      }
      g.globalAlpha = 1
    }
  }, [load, before, fall, cols, cell, p, hue, dots, top, c, W, H])
  return <canvas ref={cv} style={{ width: W, height: H }} role="img" aria-label={label} />
}

export function SharedFetch() {
  const [e, setE] = useState(6), [seed, setSeed] = useState(SEED), [prev, setPrev] = useState(SEED), [p, setP] = useState(1), [box, W] = useWidth(), c = useColors(), b = 2 ** e
  const loop = useFrameLoop<HTMLDivElement>(dt => setP(v => Math.min(1, v + dt / 1.5)), p < 1)
  const now = useMemo(() => { const r = route(b, seed, KEEP); return { load: [...r.load, b], picks: r.picks } }, [b, seed])
  const before = useMemo(() => [...route(b, prev, 0).load, b], [b, prev])
  const dense = useMemo(() => Array<number>(CHOSEN + 1).fill(b), [b])
  const read = now.load.filter(n => n > 0).length, dots = d3.max(now.load.slice(0, SHARED))! <= 9
  const wide = W >= 640, cols = wide ? 35 : 22, cell = Math.floor(W / cols), unit = b === 1 ? 'token' : 'tokens'
  const xs = d3.range(0, 15.01, .125).map(v => 2 ** v), ratio = sparseMs(b) / denseMs(b)
  return <Figure title="The dense layer shares every fetch. The sparse layer scatters its tokens." illustrative="Computed, random routing"
    caption="Start at one token and slide right. The two busy times are equal, then split, then meet again near 4,700 tokens, when even a scattered batch gives every expert enough to do."
    controls={<div className="smc-run"><Slider label="Tokens in the batch" value={e} min={0} max={15} onChange={v => { setE(v); setPrev(seed); setP(1) }} format={v => (2 ** v).toLocaleString('en-US')} /><Button onClick={() => { setPrev(seed); setSeed(seed + 1); setP(prefersReducedMotion() ? 1 : 0) }}>{wide ? 'Route another batch' : 'New batch'}</Button></div>}>
    <div ref={loop}><div ref={box} className="smc-layers">
      <section className="dense"><Layer load={dense} cols={7} cell={cell} p={1} hue={c.s1} dots={dots} label={`Dense layer: 7 squares, each used by ${b} ${unit}`} />
        <p><b>{sig(b)}</b><span><strong>Dense layer</strong>{unit} per fetch, 7 of 7 {wide && 'squares '}read</span></p></section>
      <section><p><b>{sig(7 * b / read)}</b><span><strong>V4-Pro layer</strong>{b === 1 ? 'token' : 'tokens'} per fetch, {read} of 385 squares read</span></p>
        <Layer load={now.load} before={before} fall={now.picks} cols={cols} cell={cell} p={p} hue={c.s2} dots={dots} top={TOP} label={`Sparse layer: ${read} of 385 squares read, ${sig(7 * b / read)} tokens per square on average`} /></section>
    </div></div>
    <div className="smc-key"><span><i className="empty" />Not read</span><span>{wide ? 'Read for 1 token' : '1 token'}<u>{[1, 4, 12, 42, 148].map(n => <i key={n} style={{ background: `color-mix(in lab, ${C.sparse} ${100 * shade(n)}%, var(--surface))` }} />)}</u>148 or more</span></div>
    <p className="smc-say"><b>{sig(ratio)} ×</b><span>the busy chip time per token on V4-Pro, relative to the dense model</span></p>
    <Plot label={`Busy chip time per token against batch size. At ${b} tokens the dense model takes ${sig(denseMs(b))} ms and V4-Pro ${sig(sparseMs(b))} ms.`} height={wide ? 270 : 190} x={[1, 32768]} y={[.05, 30]} xLog yLog xTicks={wide ? [1, 8, 64, 512, 4096, 32768] : [1, 64, 4096]} yTicks={[.1, 1, 10]} xFormat={v => v.toLocaleString('en-US')} yFormat={v => `${v} ms`} xLabel="Tokens in the batch" yLabel="Busy chip time per token, whole model">
      {({ x, y, h }) => {
        const line = (f: (b: number) => number) => d3.line<number>(v => x(v), v => y(f(v)))(xs)!, area = d3.area<number>(v => x(v), v => y(denseMs(v)), v => y(sparseMs(v)))(xs)!
        return <>
          <path d={area} fill={C.sparse} opacity={.13} />
          <line className="ref" x1={x(8192)} x2={x(8192)} y1={0} y2={h} /><text className="mark-label" x={x(8192) - 8} y={11} textAnchor="end">{wide ? 'Reading one 8,192-token prompt' : 'One 8,192-token prompt'}</text>
          <path d={line(denseMs)} fill="none" stroke={C.dense} strokeWidth={2.5} /><path d={line(sparseMs)} fill="none" stroke={C.sparse} strokeWidth={2.5} />
          <line x1={x(b)} x2={x(b)} y1={y(sparseMs(b))} y2={y(denseMs(b))} stroke="var(--ink)" strokeWidth={2} />
          {[[denseMs(b), C.dense], [sparseMs(b), C.sparse]].map(([v, k]) => <circle key={k as string} cx={x(b)} cy={y(v as number)} r={6} fill={k as string} stroke="var(--surface)" strokeWidth={2} />)}
        </>
      }}
    </Plot>
  </Figure>
}
