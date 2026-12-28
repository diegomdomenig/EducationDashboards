import { useState } from 'react'
import * as d3 from 'd3'
import { Button, Figure, Legend, Plot, Slider, useWidth } from '@/ui'
import { bestLoss, bestSize, big, computeFor, dataError, E, flops, loss, sizeError, tokensFor } from './law'
import './scaling.css'

const LO = 9, EDGE = 8.9, HI = 12.3, TOP = 2.45, BOTTOM = 1.75, GRID = d3.range(EDGE, HI + .001, .02), BUDGETS = d3.range(21, 26.01, .5)
const SIZE = 'var(--s2)', DATA = 'var(--s1)'
export function Valley() {
  const [logC, setLogC] = useState(Math.log10(6 * 280e9 * 300e9)), [logN, setLogN] = useState(Math.log10(280e9)), [box, W] = useWidth()
  const wide = W > 600, C = 10 ** logC, N = 10 ** logN, D = tokensFor(C, N), se = sizeError(N), de = dataError(D), L = E + se + de, best = bestSize(C), wasted = Math.max(0, 1 - computeFor(L) / C)
  const at = (c: number) => (l: number) => loss(10 ** l, tokensFor(c, 10 ** l))
  return <Figure title="Every budget has its own valley" illustrative="Computed from a published fit" source={{ label: 'Epoch AI refit', url: 'https://arxiv.org/abs/2404.10102' }}
    caption="Drag across the chart to find the lowest point, starting from Gopher's split. Notice how flat the bottom is. Then raise the budget and watch the valley move down and to the right."
    controls={<>
      <Slider label="Training budget (FLOPs)" value={logC} onChange={setLogC} min={21} max={26} step={.01} format={v => flops(10 ** v)} />
      <Slider label="Model size" value={logN} onChange={setLogN} min={LO} max={HI - .02} step={.005} format={v => big(10 ** v)} />
      <Button onClick={() => setLogN(Math.log10(best))}>Go to the lowest point</Button></>}>
    <dl className="sl-read">
      <div style={{ ['--c' as string]: 'var(--line-2)' }}><dt>Parameters</dt><dd>{big(N)}<small>reading {big(D)} tokens</small></dd></div>
      <div className="part" style={{ ['--c' as string]: SIZE }}><dt>Error from size</dt><dd>{se.toFixed(3)}<small>nats per token</small></dd></div>
      <div className="part" style={{ ['--c' as string]: DATA }}><dt>Error from too little text</dt><dd>{de.toFixed(3)}<small>nats per token</small></dd></div>
      <div style={{ ['--c' as string]: 'var(--ink)' }}><dt>Compute wasted</dt><dd>{wasted > .99 ? '>99' : Math.round(100 * wasted)}%<small>against the best split</small></dd></div>
    </dl>
    <div ref={box}><Plot x={[10 ** EDGE, 10 ** HI]} y={[BOTTOM, TOP]} xLog height={wide ? 500 : 400} yTicks={[1.8, 2, 2.2, 2.4]} yFormat={v => v.toFixed(1)} xTicks={[1e9, 1e10, 1e11, 1e12]} xLabel="Parameters" yLabel="Predicted loss (nats per token, axis cut at 1.75)"
      label={`Predicted loss against model size for budgets from 10^20 to 10^27 FLOPs. Selected budget ${C.toExponential(1)}: best size ${big(best)}. Current size ${big(N)}, loss ${L.toFixed(3)}.`}
      overlay={({ x }) => { const go = (e: React.PointerEvent<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(); setLogN(Math.max(LO, Math.min(HI - .02, Math.log10(x.invert(e.clientX - r.left))))) }
        return <div className="sl-drag" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); go(e) }} onPointerMove={e => { if (e.buttons) go(e) }} /> }}>
      {({ x, y, w, h }) => {
        const X = (l: number) => x(10 ** l), line = (f: (l: number) => number) => d3.line<number>(X, l => y(f(l)))(GRID)!
        const between = (a: (l: number) => number, b: (l: number) => number) => d3.area<number>(X, l => y(a(l)), l => y(b(l)))(GRID)!
        const wall = (l: number) => E + sizeError(10 ** l), px = X(logN), floor = d3.line<number>(e => x(bestSize(10 ** e)), e => y(bestLoss(10 ** e)))([...d3.range(20, logC, .05), logC])!, off = L > TOP, my = off ? 14 : y(L)
        // The label for the blue area sits right of the marker, or left of it, wherever the area is tall enough.
        const tw = 168, right = px < w - tw - 28, tx = right ? w - 10 : px - 18, mid = (p: number) => { const l = Math.log10(x.invert(p)); return [Math.max(0, y(at(C)(l))), y(wall(l))] }
        const [t0, b0] = mid(Math.max(0, tx - tw)), [t1, b1] = mid(tx), top = Math.max(t0, t1), bot = Math.min(b0, b1)
        const exit = (b: number) => GRID.filter(l => l > Math.log10(bestSize(10 ** b)) && at(10 ** b)(l) < 2.41).at(-1)!
        const left = px > w * .62
        return <>
          <defs><clipPath id="sl-valley"><rect width={w} height={h} /></clipPath></defs>
          <g clipPath="url(#sl-valley)"><rect y={y(E)} width={w} height={h - y(E)} fill="var(--line)" />
          <path d={between(() => E, wall)} fill={`color-mix(in oklab, ${SIZE} 62%, var(--surface))`} />
          <path d={between(wall, at(C))} fill={`color-mix(in oklab, ${DATA} 58%, var(--surface))`} />
          {BUDGETS.filter(b => b < logC - .12).map(b => <path key={b} d={line(at(10 ** b))} fill="none" stroke="var(--ink-3)" strokeWidth={1} opacity={.6} />)}
          <path d={floor} fill="none" stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="2 5" strokeLinecap="round" />
          <path d={line(at(C))} fill="none" stroke="var(--ink)" strokeWidth={3} />
          <line x1={px} x2={px} y1={y(L)} y2={y(E + se)} stroke={DATA} strokeWidth={5} /><line x1={px} x2={px} y1={y(E + se)} y2={y(E)} stroke={SIZE} strokeWidth={5} /></g>
          {BUDGETS.filter(b => b % 1 === 0 && b > 21 && b < logC - .3).map(b => { const l = exit(b); return <text key={b} className="sl-sub" x={X(l) - 10} y={y(at(10 ** b)(l)) - 1} textAnchor="end">{flops(10 ** b)}{wide && ' FLOPs'}</text> })}
          <circle cx={x(best)} cy={y(bestLoss(C))} r={5} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2} />
          {off ? <path d={`M${px},${my - 13}l12,20h-24z`} fill="var(--ink)" stroke="var(--surface)" strokeWidth={3} /> : <circle cx={px} cy={my} r={10} fill="var(--ink)" stroke="var(--surface)" strokeWidth={3} />}
          <text className="sl-area" style={off ? { stroke: 'none' } : undefined} x={px + (left ? -16 : 16)} y={off ? my + 5 : my - 16} textAnchor={left ? 'end' : 'start'}>{big(N)}{off && `, loss ${L.toFixed(2)}`}</text>
          {!(off && px < w * .6) && <text className="sl-sub" x={x(2e9) + 8} y={y(2.42)}>{wide ? 'Best split at each budget' : 'Best splits'}</text>}
          {wide && bot - top > 24 && <text style={{ font: '600 14px var(--sans)', fill: 'var(--ink)' }} x={tx} y={(top + bot) / 2 + 5} textAnchor="end">Error from too little text</text>}
          {wide && <text style={{ font: '600 14px var(--sans)', fill: 'var(--ink)' }} x={px < 140 ? px + 14 : 12} y={y(1.9)}>Error from size</text>}
          <text className="tick" style={{ fill: 'var(--ink)' }} x={w - 10} y={(y(E) + h) / 2 + 4} textAnchor="end">{wide ? 'Fitted floor, 1.82: neither size nor text removes this' : 'Fitted floor, 1.82'}</text>
        </>
      }}
    </Plot></div>
    {!wide && <Legend items={[{ label: 'Error from size', color: SIZE }, { label: 'Error from too little text', color: DATA }]} />}
  </Figure>
}
