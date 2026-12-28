import { useState } from 'react'
import { Figure, Segmented, useWidth } from '@/ui'
import './superposition.css'

type Config = { d: number; layers: number; ff: number; kv: number; gated: boolean; vocab: number; tied: boolean }
/** ff: MLP units per stream number. kv: total width of the keys (and of the values) as a share of d. */
const MODELS: Record<string, Config> = {
  'Olmo 3 32B': { d: 5120, layers: 64, ff: 5.4, kv: 8 / 40, gated: true, vocab: 100278, tied: false },
  'Olmo 3 7B': { d: 4096, layers: 32, ff: 2.6875, kv: 1, gated: true, vocab: 100278, tied: false },
  'GPT-3 175B': { d: 12288, layers: 96, ff: 4, kv: 1, gated: false, vocab: 50257, tied: true },
}
const count = (c: Config) => ({ attention: c.layers * (2 + 2 * c.kv) * c.d ** 2, mlp: c.layers * (c.gated ? 3 : 2) * c.d ** 2 * c.ff, ends: (c.tied ? 1 : 2) * c.vocab * c.d })
const bn = (v: number) => `${(v / 1e9).toFixed(v < 1e10 ? 2 : 1)}B`, num = (v: number) => Math.round(v).toLocaleString('en-US')
const GAP = 3, REF = 1e7

export function ParameterAreas() {
  const [name, setName] = useState('Olmo 3 32B'), c = MODELS[name], [ref, width] = useWidth()
  const parts = count(c), total = parts.attention + parts.mlp + parts.ends, wide = width > 640
  // The stream side d is drawn at the same length for every model; the reference square carries the scale.
  const d = wide ? (width - 70) / 7.4 : (width - 26) / 5.4, kv = d * c.kv, ff = d * c.ff, sq = Math.sqrt(REF) / c.d * d
  const TOP = wide ? 52 : 26, mx = wide ? 2 * d + 66 : 22, my = wide ? TOP : TOP + d + 68, height = my + 3 * d + 2 * GAP + (wide ? 4 : 66)
  const rows = c.gated ? ['Read, first factor', 'Read, second factor', 'Write'] : ['Read', 'Write']
  const mat = (x: number, y: number, w: number, kind: string, label: string) => <g key={label}><rect x={x} y={y} width={w} height={d} rx={3} className={kind} /><text className={w < 16 ? 'sp-dim' : `sp-mat ${kind}`} x={x + w / 2} y={w < 16 ? y + d + 12 : y + d / 2} dy=".35em" textAnchor="middle">{label}</text></g>
  const att: [number, number, number, string][] = wide
    ? [[0, 0, d, 'Queries'], [d + GAP, 0, d, 'Output'], [0, d + GAP, kv, c.kv === 1 ? 'Keys' : 'K'], [kv + GAP, d + GAP, kv, c.kv === 1 ? 'Values' : 'V']]
    : [[0, 0, d, 'Q'], [d + GAP, 0, d, 'Out'], [2 * (d + GAP), 0, kv, 'K'], [2 * (d + GAP) + kv + GAP, 0, kv, 'V']]
  const rx = wide ? 0 : mx, ry = wide ? TOP + 3 * d + 2 * GAP - sq : my + 3 * d + 2 * GAP + 14
  return <Figure title="One block's weights drawn to scale" source={{ label: 'Olmo 3 configuration', url: 'https://huggingface.co/allenai/Olmo-3-1125-32B/raw/main/config.json' }}
    caption="Each rectangle is a weight matrix, and its area is its number of parameters. Switch models. The dashed square is always 10 million parameters, so it shrinks as the model grows."
    controls={<Segmented label="Model" options={Object.keys(MODELS).map(v => ({ value: v, label: v }))} value={name} onChange={setName} />}>
    <div ref={ref}><svg className="sp-block" width={width} height={height} role="img" aria-label={`Weight matrices of one ${name} block. Attention: queries, output, keys and values. MLP: ${rows.join(', ')}, each ${num(c.d)} by ${num(c.ff * c.d)}`}>
      <text className="sp-h" y={16}>Attention</text>{att.map(([x, y, w, l]) => mat(x, TOP + y, w, 'att', l))}
      <text className="sp-h" x={mx} y={my - 36}>MLP</text>
      <text className="sp-dim" x={mx + ff / 2} y={my - 9} textAnchor="middle">{num(c.ff * c.d)} units</text>
      <text className="sp-dim" x={mx - 12} y={my + d / 2} textAnchor="middle" style={{ writingMode: 'vertical-rl' }}>{num(c.d)}</text>
      {rows.map((l, i) => mat(mx, my + i * (d + GAP), ff, 'mlp', l))}
      <rect x={rx + .75} y={ry} width={sq - 1.5} height={sq - 1.5} rx={2} fill="none" stroke="var(--ink-2)" strokeWidth={1.5} strokeDasharray="4 3" />
      <text className="sp-dim" x={rx + sq + 9} y={ry + sq / 2} dy=".35em">10 million</text>
    </svg></div>
    <div className="sp-total"><h5>Whole model, {c.layers} blocks: {bn(total)} parameters</h5>
      <div className="sp-bar">{([['att', parts.attention], ['mlp', parts.mlp], ['emb', parts.ends]] as const).map(([k, v]) => <i key={k} className={k} style={{ flexGrow: v / total }} />)}</div>
      <ul>{([['att', 'Attention', parts.attention], ['mlp', 'MLP', parts.mlp], ['emb', 'Embedding and output', parts.ends]] as const).map(([k, n, v]) => <li key={k}><i className={k} /><span>{n}<b>{v / total < .01 ? 'under 1' : (100 * v / total).toFixed(0)}%</b>{bn(v)}</span></li>)}</ul></div>
  </Figure>
}
