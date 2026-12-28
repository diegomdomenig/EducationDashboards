import { useState } from 'react'
import { DataTable, Figure, Plot } from '@/ui'
import './icl.css'

/** Tiny attention-only model, 32 token types. step, two-layer loss, previous-token head, matching head, one-layer loss. */
const RUN = [[0, 3.47, .06, .03, 3.47], [332, 2.52, .04, .04, 2.55], [996, 2.26, .04, .04, 2.32], [1328, 2.15, .07, .06, 2.25], [1494, 1.92, .21, .14, 2.23], [1660, 1.58, .36, .26, 2.22], [1992, 1.41, .45, .30, 2.20], [2988, 1.27, .74, .35, 2.16], [3984, 1.14, .95, .46, 2.15]]
const FROM = 1328, TO = 1992

export function HeadsConnect() {
  const [at, setAt] = useState<number | null>(null), r = at === null ? null : RUN[at], now = r ?? RUN[RUN.length - 1], step = <b>Step {now[0].toLocaleString('en-US')}</b>
  const hover = (p: { x: number } | null) => setAt(p && RUN.reduce((b, d, i) => Math.abs(d[0] - p.x) < Math.abs(RUN[b][0] - p.x) ? i : b, 0))
  const Lines = ({ a, cols }: { a: { x: (v: number) => number; y: (v: number) => number; h: number }; cols: { k: number; c: string; name: string; dx?: number; dy: number; at: number }[] }) => <>
    <rect x={a.x(FROM)} width={a.x(TO) - a.x(FROM)} height={a.h} fill="var(--accent)" opacity={.1} />
    {r && <line x1={a.x(r[0])} x2={a.x(r[0])} y2={a.h} stroke="var(--line-2)" />}
    {cols.map(({ k, c, name, dy, at: i, dx = 0 }) => <g key={k}>
      <path d={RUN.map((d, j) => `${j ? 'L' : 'M'}${a.x(d[0])},${a.y(d[k])}`).join('')} fill="none" stroke={c} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
      {RUN.map((d, j) => <circle key={j} cx={a.x(d[0])} cy={a.y(d[k])} r={j === at ? 6 : 4} fill={c} stroke="var(--surface)" strokeWidth={1.5} />)}
      <text className="mark-label" x={a.x(RUN[i][0]) + dx} y={a.y(RUN[i][k]) + dy} textAnchor="end">{name}</text></g>)}</>
  const common = { x: [0, 4000] as [number, number], xTicks: [0, 1000, 2000, 3000, 4000], onHover: hover, margin: { right: 22 } }
  return <Figure title="The loss drops when the two heads connect" illustrative="Tiny model, synthetic sequences"
    caption="Compare the shaded stretch in both charts. Until then two layers are hardly better than one. The levels and step counts belong to this small model only.">
    <p className="icl-read">{step}<span>One layer {now[4].toFixed(2)}</span><span>Two layers {now[1].toFixed(2)}</span></p>
    <Plot {...common} label="Loss over training for a one-layer and a two-layer model. They fall together until step 1,328. Then the two-layer model drops from 2.15 to 1.41 by step 1,992 while the one-layer model stays near 2.2." y={[1, 3.6]} yTicks={[1, 2, 3]} height={300} yLabel="Loss (nats)">
      {a => <><Lines a={a} cols={[{ k: 4, c: 'var(--ink-3)', name: 'One layer', at: 8, dy: -13 }, { k: 1, c: 'var(--accent)', name: 'Two layers', at: 8, dy: -27 }]} /></>}
    </Plot>
    <p className="icl-read">{step}<span>Marking {now[2].toFixed(2)}</span><span>Matching {now[3].toFixed(2)}</span></p>
    <Plot {...common} label="Attention on the target for the two heads of the two-layer model. Both stay near 0.05 until step 1,328, then rise together." y={[0, 1]} yTicks={[0, .5, 1]} height={250} xLabel="Training step" yLabel="Attention on the target, two-layer model">
      {a => <Lines a={a} cols={[{ k: 2, c: 'var(--s2)', name: 'Marking head', at: 7, dx: -12, dy: -8 }, { k: 3, c: 'var(--s1)', name: 'Matching head', at: 8, dy: 40 }]} />}
    </Plot>
    <DataTable head={['Step', 'Loss, one layer', 'Loss, two layers', 'Marking head', 'Matching head']} rows={RUN.map(d => [d[0], d[4], d[1], d[2], d[3]].map((v, i) => i ? v.toFixed(2) : v.toLocaleString('en-US')))} />
  </Figure>
}
