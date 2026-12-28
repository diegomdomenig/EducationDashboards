import { useState } from 'react'
import * as d3 from 'd3'
import { DataTable, Figure, Plot, PlotTip, useWidth } from '@/ui'
import './over.css'

/** Read off Figure 5 of Stiennon et al. (2020): KL, reward model's prediction, people's preference. */
const D: [number, number, number][] = [[0, .37, .24], [1.7, .56, .38], [6, .69, .43], [9.4, .75, .47], [20, .87, .46], [70, .99, .42], [250, 1, .06]]
const pos = (kl: number) => Math.log1p(kl), pct = (v: number) => `${Math.round(100 * v)}%`, TICKS = [0, 2, 5, 10, 25, 75, 250]
export function HumanCheck() {
  const [hx, setHx] = useState<number | null>(null), [box, W] = useWidth(), narrow = W < 560, at = hx === null ? null : D.reduce((a, b) => Math.abs(pos(b[0]) - hx) < Math.abs(pos(a[0]) - hx) ? b : a)
  return <Figure title="The scorer’s approval reaches 100% as people’s falls to 6%" source={{ label: 'Stiennon et al. (2020), Figure 5', url: 'https://arxiv.org/abs/2009.01325' }}
    caption="The supervised starting model and six models trained against one reward model. Values are approximate, read from the plot. Shading shows how far the scorer overstates each. The gap exists before any optimization, and training widens it.">
    <div ref={box}>{narrow && <p className="ov-read"><b>{(at ?? D[6])[0]} nats</b><span><i style={{ background: 'var(--s7)' }} />Reward model {pct((at ?? D[6])[1])}</span><span><i style={{ background: 'var(--s1)' }} />People {pct((at ?? D[6])[2])}</span></p>}</div>
    <Plot label="Share of summaries preferred to a person's summary, as predicted by the reward model and as chosen by people, against KL distance" x={[0, pos(250)]} y={[0, 1]} height={470} margin={{ right: 74, top: 38 }}
      xTicks={TICKS.map(pos)} yTicks={[0, .25, .5, .75, 1]} xFormat={v => String(Math.round(Math.expm1(v)))} yFormat={pct} xLabel="KL distance from the start (nats, compressed)" yLabel="Summaries preferred to the one a person wrote" onHover={p => setHx(p?.x ?? null)}
      overlay={({ x, y, w }) => at && !narrow && <PlotTip x={x(pos(at[0]))} y={y((at[1] + at[2]) / 2)} w={w}><b>About {at[0]} nats</b><span><i style={{ background: 'var(--s7)' }} />Reward model<em>{pct(at[1])}</em></span><span><i style={{ background: 'var(--s1)' }} />People<em>{pct(at[2])}</em></span></PlotTip>}>
      {({ x, y, w, h }) => { const tiny = w < 460, X = (d: typeof D[number]) => x(pos(d[0])), bo = x(pos(5.2))
        return <>
          <defs><linearGradient id="ov-gap" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="var(--s7)" stopOpacity=".07" /><stop offset="1" stopColor="var(--s7)" stopOpacity=".36" /></linearGradient></defs>
          <path d={d3.area<typeof D[number]>(X, d => y(d[2]), d => y(d[1]))(D)!} fill="url(#ov-gap)" />
          <line x1={bo} x2={bo} y1={y(.12)} y2={h} stroke="var(--ink-3)" strokeWidth={1} /><text className="tick" x={bo + (tiny ? -6 : 8)} y={y(.06)} textAnchor={tiny ? 'end' : 'start'}>{tiny ? 'Best of 512' : 'Best of 512 reaches this far'}</text>
          {[1, 2].map(k => <g key={k}><path d={d3.line<typeof D[number]>(X, d => y(d[k]))(D)!} fill="none" stroke={k === 1 ? 'var(--s7)' : 'var(--s1)'} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
            {D.map(d => <circle key={d[0]} cx={X(d)} cy={y(d[k])} r={at === d ? 8 : 6} fill={k === 1 ? 'var(--s7)' : 'var(--s1)'} stroke="var(--surface)" strokeWidth={2} />)}</g>)}
          <text className="ov-big" x={X(D[3])} y={y(.75) - 20} textAnchor="end">{tiny ? 'Scorer' : 'What the reward model predicts'}</text><text className="ov-big" x={X(D[4])} y={y(.46) + 34} dx={tiny ? 12 : 62} textAnchor="middle">{tiny ? 'People' : 'What people choose'}</text>
          <line x1={X(D[3])} x2={X(D[3])} y1={y(.47) + 10} y2={y(.31)} stroke="var(--ink)" strokeWidth={1.5} /><text className="ov-big" x={X(D[3])} y={y(.31) + 18} textAnchor="middle">{tiny ? 'Peak: 47%' : 'People’s peak: 47%'}</text>
          <text className="ov-huge" x={w + 12} y={y(1) + 10} style={{ fontSize: 24 }}>100%</text><text className="ov-huge" x={w + 12} y={y(.06) + 8} style={{ fontSize: 24 }}>6%</text>
        </> }}
    </Plot>
    <DataTable head={['KL (nats)', 'Reward model', 'People']} rows={D.map(d => [d[0], pct(d[1]), pct(d[2])])} />
  </Figure>
}
