import { useState } from 'react'
import { Figure, Legend, Segmented, Slider, useWidth } from '@/ui'
import { COMPUTE, compute, FAST, secs, SLOW, tokens, TRAFFIC, traffic } from './model'
import './dt.css'

const N = 8, LANE = 10, PITCH = 12.5, BLOCK = N * PITCH, HEAD = 34
type Bar = { x: number; w: number; lane?: number; send?: boolean }

export function OneStep() {
  const [k, setK] = useState(3), [link, setLink] = useState<number>(SLOW), [j, setJ] = useState(3), [ref, W] = useWidth()
  const T = 1024 * 2 ** k, m = 2 ** j, STRIPES = W < 560 ? 12 : 32, C = compute(T), tx = traffic('text', T) / link, ma = traffic('matrix', T) / link
  // Weights are fetched for the forward pass and again for the backward pass, then gradients are sent.
  const text: Bar[] = [{ x: 0, w: tx / 3, send: true }, { x: tx / 3, w: C / 3 }, { x: (tx + C) / 3, w: tx / 3, send: true }, { x: (2 * tx + C) / 3, w: 2 * C / 3 }, { x: 2 * tx / 3 + C, w: tx / 3, send: true }]
  // Forward takes a third of the computing, backward two thirds. The stripes stand for groups of layers.
  let at = 0; const matrix: Bar[] = []
  for (let i = 0; i < STRIPES; i++) { const c = C * (i < STRIPES / 2 ? 1 : 2) / (1.5 * STRIPES), s = ma / STRIPES; matrix.push({ x: at, w: c }, { x: at + c, w: s, send: true }); at += c + s }
  const f = C / 3 / m, b = 2 * f, layer: Bar[] = []
  for (let s = 0; s < N; s++) for (let i = 0; i < m; i++) layer.push({ lane: s, x: (s + i) * f, w: f }, { lane: s, x: (N - 1 + m) * f + (N - 1 - s + i) * b, w: b })
  const rows = [
    { name: 'Text cut', note: 'exchange around each pass', bars: text, total: C + tx },
    { name: 'Matrix cut', note: 'exchange in every layer', bars: matrix, total: C + ma },
    { name: 'Layer cut', note: 'GPUs wait for each other', bars: layer, total: C * (m + N - 1) / m },
  ]
  const H = HEAD + BLOCK + 26
  return <Figure title="One step, eight GPUs, three patterns of lost time" illustrative="Computed estimates"
    caption="Each block is one whole step for eight GPUs, one per line, so width is share of the step. Switch to the fast link, then go back and give each GPU fewer tokens. The text cut suffers most, because its exchange does not shrink."
    controls={<>
      <Segmented label="Link between the GPUs" value={link} onChange={setLink} options={[{ value: FAST, label: 'Server, 450 GB/s' }, { value: SLOW, label: 'Network, 50 GB/s' }]} />
      <Slider label="Tokens per GPU" value={k} onChange={setK} min={0} max={6} format={v => tokens(1024 * 2 ** v)} />
      <Slider label="Pieces in the layer cut" value={j} onChange={setJ} min={0} max={6} format={v => String(2 ** v)} />
    </>}>
    <Legend items={[{ label: 'Computing (at most)', color: COMPUTE }, { label: 'Exchanging', color: TRAFFIC }, { label: 'Waiting', color: 'var(--neutral)' }]} />
    <div className="dt-step" ref={ref}><svg width={W} height={H * 3 - 14} role="img" aria-label={rows.map(r => `${r.name}: step of ${secs(r.total)}, computing ${Math.round(100 * C / r.total)}%`).join('. ')}>
      {rows.map((r, i) => { const sx = (v: number) => v / r.total * W; return <g key={r.name} transform={`translate(0,${i * H})`}>
        <text y={20}><tspan className="dt-h">{r.name}</tspan>{W >= 560 && <tspan className="dt-s" dx={10}>{r.note}</tspan>}</text>
        <text className="dt-s" x={W} y={20} textAnchor="end"><tspan className="dt-n">{Math.round(100 * C / r.total)}% computing</tspan>, {secs(r.total)}</text>
        <g transform={`translate(0,${HEAD})`}>
          <rect width={sx(r.total)} height={BLOCK - PITCH + LANE} fill="var(--neutral)" />
          {r.bars.map((q, n) => <rect key={n} x={sx(q.x)} width={Math.max(.4, sx(q.w))} y={(q.lane ?? 0) * PITCH} height={q.lane === undefined ? BLOCK - PITCH + LANE : LANE} fill={q.send ? TRAFFIC : COMPUTE} />)}
          {/* piece boundaries */ i === 2 && sx(f) > 5 && r.bars.map((q, n) => <line key={n} x1={sx(q.x)} x2={sx(q.x)} y1={q.lane! * PITCH} y2={q.lane! * PITCH + LANE} stroke="var(--surface)" />)}
          {Array.from({ length: N - 1 }, (_, n) => <rect key={n} y={n * PITCH + LANE} width={W} height={PITCH - LANE} fill="var(--surface)" />)}
        </g>
      </g> })}
    </svg></div>
  </Figure>
}
