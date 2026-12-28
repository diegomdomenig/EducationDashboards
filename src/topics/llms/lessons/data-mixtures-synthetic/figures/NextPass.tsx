import { useState } from 'react'
import * as d3 from 'd3'
import { Figure, Plot, Slider, useWidth } from '@/ui'
import { PEOPLE, R_STAR, passValue, worth } from './shared'
import './dm.css'

const END = 52, TOP = 30, GRID = d3.range(0, END + .01, .25)

export function NextPass() {
  const [n, setN] = useState(10), [r, setR] = useState(R_STAR), [box, W] = useWidth()
  const v = worth(n, r), last = passValue(n, r), ceil = 1 + r, wide = W > 560
  return <Figure title="Each extra pass over the same text is worth less" illustrative="Computed from the published fit"
    source={{ label: 'Muennighoff et al., 2023', url: 'https://arxiv.org/abs/2305.16264' }}
    caption="Move the passes and compare the curve with the straight line. Up to about four they nearly touch. Then change the decay constant: the ceiling moves, but the curve always flattens."
    controls={<>
      <Slider label="Passes over the text" value={n} onChange={setN} min={1} max={50} />
      <Slider label="Decay constant R*" value={r} onChange={setR} min={5} max={22} step={.1} format={x => x === R_STAR ? '15.4 (fitted)' : x.toFixed(1)} />
    </>}>
    <div className="dm-read">
      <div><b>{v.toFixed(1)}</b><span>fresh corpora: what {n} {n === 1 ? 'pass is' : 'passes are'} worth</span></div>
      <div><b style={{ color: PEOPLE }}>{n === 1 ? '100' : Math.round(100 * last)}%</b><span>of fresh text: what pass {n} adds</span></div>
      <div><b>{ceil.toFixed(1)}</b><span>the ceiling, however many passes</span></div>
    </div>
    <div ref={box}><Plot x={[0, END]} y={[0, TOP]} height={wide ? 400 : 330} xTicks={wide ? [1, 4, 10, 20, 30, 40, 50] : [1, 10, 20, 30, 40, 50]} xFormat={String} yTicks={d3.range(0, TOP + 1, 5)} yFormat={String}
      xLabel="Passes over the same unique text" yLabel="Worth, in fresh corpora of the same size" clip
      label={`Effective value of repeated text. ${n} passes are worth ${v.toFixed(1)} fresh corpora; pass ${n} adds ${Math.round(100 * last)}% of a fresh one; ceiling ${ceil.toFixed(1)}.`}>
      {({ x, y, w, h }) => {
        const curve = d3.line<number>(p => x(p), p => y(worth(p, r)))(GRID)!, area = d3.area<number>(p => x(p), h, p => y(worth(p, r)))(GRID)!
        const lost = d3.area<number>(p => x(p), p => y(Math.min(p, TOP)), p => y(worth(p, r)))(GRID)!
        const px = x(n), py = y(v), right = n < 30, ly = y((ceil + TOP) / 2)
        return <>
          <defs><pattern id="dm-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line y2="6" stroke="var(--line-2)" strokeWidth="1.2" /></pattern></defs>
          <path d={area} fill={`color-mix(in oklab, ${PEOPLE} 16%, transparent)`} />
          <path d={lost} fill="url(#dm-hatch)" />
          <line x1={0} x2={w} y1={y(ceil)} y2={y(ceil)} className="ref" />
          <text className="mark-label" x={w - 4} y={y(ceil) - 8} textAnchor="end">Ceiling {ceil.toFixed(1)}</text>
          <line x1={x(0)} y1={y(0)} x2={x(TOP)} y2={y(TOP)} stroke="var(--ink-2)" strokeWidth={1.5} strokeDasharray="2 4" strokeLinecap="round" />
          <text className="dm-note" x={x(25) - 26} y={y(25) - 6} textAnchor="end">If every pass<tspan x={x(25) - 26} dy={17}>were fresh text</tspan></text>
          {(wide || ceil < 20) && <text className="dm-note" x={x(34)} y={ly - 2} textAnchor="middle">Lost to<tspan x={x(34)} dy={16}>repetition</tspan></text>}
          <path d={curve} fill="none" stroke={PEOPLE} strokeWidth={3} strokeLinejoin="round" />
          <line x1={px} x2={px} y1={h} y2={py} stroke="var(--ink)" strokeWidth={1.5} />
          <circle cx={px} cy={py} r={7} fill="var(--ink)" stroke="var(--surface)" strokeWidth={3} />
          <text className="mark-label" x={px + (right ? 14 : -12)} y={Math.min(py + (right || wide ? 24 : 50), h - 8)} textAnchor={right ? 'start' : 'end'}>{n} {n === 1 ? 'pass' : 'passes'} = {v.toFixed(1)}</text>
        </>
      }}
    </Plot></div>
  </Figure>
}
