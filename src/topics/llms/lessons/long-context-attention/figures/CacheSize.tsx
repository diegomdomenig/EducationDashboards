import { useState } from 'react'
import { DataTable, Figure, Slider, useWidth } from '@/ui'
import './lca.css'

const MODELS = [
  { name: 'Llama 3.1 405B', year: 2024, how: 'Shared heads', per: 2048 * 126, nums: '2,048' },
  { name: 'Llama 3.1 70B', year: 2024, how: 'Shared heads', per: 2048 * 80, nums: '2,048' },
  { name: 'DeepSeek-V3', year: 2024, how: 'Compressed', per: 576 * 61, nums: '576' },
  { name: 'DeepSeek-V3.2', year: 2025, how: 'Selection', per: 704 * 61, nums: '704' },
  { name: 'DeepSeek-V4-Pro', year: 2026, how: 'Merged', per: 30 * 160 + 31 * 4, nums: 'about 81' },
]
const gbText = (v: number) => v >= 10 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : v.toFixed(2)
export function CacheSize() {
  const [e, setE] = useState(20), n = 2 ** e, [box, W] = useWidth(), narrow = W < 620, chip = Math.sqrt(80), u = narrow ? 9 : Math.min(13, (W - 4 * 22 - 14) / 56.6)
  const size = (m: typeof MODELS[number], t = n) => m.per * t / 1e9
  const goal = Math.sqrt(size(MODELS[4], 2 ** 20)) * u
  return <Figure title="Memory for one conversation" illustrative="Computed, 1 byte per number"
    caption="Area is memory. The small outline is V4-Pro's cache at a million tokens. Shorten the context until each Llama square fits inside it. Selection made V3.2's square slightly larger than V3's."
    controls={<Slider label="Tokens of context" value={e} onChange={setE} min={13} max={20} format={() => n >= 2 ** 20 ? '1M' : `${n / 1024}K`} />}>
    <div ref={box}><div className="lca-squares">{MODELS.map(m => { const s = Math.sqrt(size(m)) * u, w = Math.max(Math.sqrt(size(m, 2 ** 20)), chip) * u, h = narrow ? w : Math.sqrt(size(MODELS[0], 2 ** 20)) * u
      return <div key={m.name} style={{ width: w + 2 }}><svg width={w + 2} height={h + 2} role="img" aria-label={`${m.name}: ${gbText(size(m))} GB`}>
        <rect className="fill" x={1} width={s} y={h + 1 - s} height={s} rx={Math.min(4, s / 5)} fill={m.name.startsWith('Llama') ? 'var(--neutral)' : 'var(--accent)'} />
        <rect x={1} y={h + 1 - chip * u} width={chip * u} height={chip * u} rx={4} fill="none" stroke="var(--ink)" strokeWidth={1.4} strokeDasharray="4 4" />
        <rect x={1} y={h + 1 - goal} width={goal} height={goal} rx={3} fill="none" stroke="var(--surface)" strokeWidth={5} /><rect x={1} y={h + 1 - goal} width={goal} height={goal} rx={3} fill="none" stroke="var(--ink)" strokeWidth={2} /></svg>
        <p>{m.name.replace(/[- ][^- ]+(-Pro)?$/, '')}<b>{m.name.match(/[^- ]+(-Pro)?$/)![0]}</b><em>{gbText(size(m))} GB</em>{m.how}</p></div> })}</div></div>
    <ul className="lca-key"><li><svg width={20} height={16} aria-hidden><rect x={2} y={1} width={14} height={14} rx={2} fill="none" stroke="var(--ink)" strokeWidth={1.4} strokeDasharray="3 3" /></svg>One 80 GB chip</li><li><svg width={20} height={16} aria-hidden><rect x={5} y={4} width={8} height={8} rx={2} fill="none" stroke="var(--ink)" strokeWidth={2} /></svg>V4-Pro's cache at a million tokens</li></ul>
    <p className="lca-note">V4-Pro is averaged over its two kinds of layer. V3.2 includes scorer keys of 128 numbers.</p>
    <DataTable head={['Model', 'Year', 'Numbers per token and layer', 'Layers', '128K', '1M']} rows={MODELS.map(m => [m.name, String(m.year), m.nums, m.name.includes('405') ? 126 : m.name.startsWith('L') ? 80 : 61, `${gbText(size(m, 2 ** 17))} GB`, `${gbText(size(m, 2 ** 20))} GB`])} />
  </Figure>
}
