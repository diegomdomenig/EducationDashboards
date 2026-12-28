import { useState } from 'react'
import { Figure, Plot, Slider } from '@/ui'
import './moe.css'

const S = [1.1, 2.72, .6, 1.9, 1.5, 2.3, .9, 1.3], C = 1
export function BiasPicks() {
  const [n, setN] = useState(0), bias = -.05 * n, adj = S.map((s, i) => i === C ? s + bias : s)
  const rank = adj.map((_, i) => i).sort((a, b) => adj[b] - adj[a]), on = rank.slice(0, 2), z = on.reduce((t, i) => t + Math.exp(S[i]), 0), cut = (adj[rank[1]] + adj[rank[2]]) / 2
  return <Figure title="The bias picks, the score weighs" illustrative
    caption="One token, eight experts, and the two above the cut-off run. Expert 2 suits this token best but is overloaded. Move the slider until it loses its place. The solid height, with bias, decides who runs. The original scores set the weights."
    controls={<Slider label="Batches in which expert 2 was overloaded" value={n} onChange={setN} min={0} max={24} />}>
    <Plot label={`Scores of eight experts. Chosen: ${on.map(i => i + 1).join(' and ')}.`} x={[-.5, 7.5]} y={[0, 3.2]} xTicks={[0, 1, 2, 3, 4, 5, 6, 7]} yTicks={[0, 1, 2, 3]} xFormat={v => `${v + 1}`} xLabel="Expert" yLabel="Score, with bias" height={330} margin={{ right: 14 }}>
      {({ x, y, w }) => { const bw = Math.min(54, w / 8 - 8); return <>
        {S.map((s, i) => { const l = x(i) - bw / 2, picked = on.includes(i); return <g key={i}>
          {i === C && n > 0 && <rect x={l + 1} y={y(s) + 1} width={bw - 2} height={y(adj[i]) - y(s)} rx={4} fill="none" stroke="var(--ink-3)" strokeWidth={1.5} strokeDasharray="4 4" />}
          <path d={`M${l},${y(0)}V${y(adj[i]) + 4}q0,-4 4,-4H${l + bw - 4}q4,0 4,4V${y(0)}Z`} fill={picked ? 'var(--accent)' : 'var(--neutral)'} />
          {picked && <text className="moe-w" x={x(i)} y={y(s) - 10} textAnchor="middle">{w < 420 ? '' : 'weight '}{(Math.exp(S[i]) / z).toFixed(2)}</text>}
          </g> })}
        {n > 0 && <><text className="moe-note" x={x(C) + bw / 2 + 7} y={y(S[C]) + 10}>original score</text><text className="moe-w" x={x(C) + bw / 2 + 7} y={y(S[C]) + 28}>bias −{(-bias).toFixed(2)}</text></>}
        <line x1={0} x2={w} y1={y(cut)} y2={y(cut)} stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="6 5" /><text className="moe-note" x={w} y={y(cut) - 7} textAnchor="end">cut-off</text>
      </> }}
    </Plot>
  </Figure>
}
