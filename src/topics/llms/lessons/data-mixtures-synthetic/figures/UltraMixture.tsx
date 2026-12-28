import { useState } from 'react'
import { DataTable, Figure, Segmented, useWidth } from '@/ui'
import { MODEL, PEOPLE } from './shared'
import './dm.css'

/** Nemotron 3 Ultra, Figure 4: shares of each pretraining phase in percent, grouped. NVIDIA's own category names are listed in `parts`. */
const CATS = [
  { key: 'web', name: 'Web pages as written', color: PEOPLE, parts: [['crawl-high', 6.5, 6.5], ['crawl-medium-high', 5.7, 5.7], ['crawl-medium', 4.3, 0]] },
  { key: 'syn', name: 'Web pages rewritten by models', color: MODEL, parts: [['syn-crawl-high', 22.4, 22.4], ['syn-crawl-medium', 10.3, 3.8]] },
  { key: 'sft', name: 'Instruction-style text', color: `color-mix(in oklab, ${MODEL} 45%, var(--surface))`, parts: [['sft-stem', 9.2, 9.2], ['sft-code', 3.9, 3.9], ['sft-general', 1.6, 4.0]] },
  { key: 'code', name: 'Code', color: 'color-mix(in oklab, var(--ink-2) 85%, var(--surface))', parts: [['code', 14.0, 14.0], ['nemotron-cc-code', 2.1, 2.1]] },
  { key: 'math', name: 'Maths', color: 'color-mix(in oklab, var(--ink-2) 66%, var(--surface))', parts: [['math', 6.4, 6.4]] },
  { key: 'lang', name: 'Other languages (11)', color: 'color-mix(in oklab, var(--ink-2) 50%, var(--surface))', parts: [['multilingual', 5.0, 5.0]] },
  { key: 'docs', name: 'PDFs, papers, Wikipedia and other', color: 'color-mix(in oklab, var(--ink-2) 36%, var(--surface))', parts: [['finepdfs', 4.9, 13.2], ['academic', 1.6, 1.6], ['crawl++', 1.4, 1.4], ['wiki', .6, .6], ['legal', 0, .1]] },
] as const
type Phase = 1 | 2
const share = (c: (typeof CATS)[number], p: Phase) => c.parts.reduce((a, x) => a + (x[p] as number), 0)

export function UltraMixture() {
  const [p, setP] = useState<Phase>(1), [hot, setHot] = useState<string | null>(null), [box, W] = useWidth()
  const wide = W > 600, cols = wide ? 50 : 40, rows = 1000 / cols, cell = W / cols, top = wide ? 58 : 0
  const cells: { key: string; color: string }[] = [], heads: { key: string; name: string; share: number; x: number; w: number }[] = []
  for (const c of CATS) { const s = share(c, p), n = Math.round(s * 10); heads.push({ key: c.key, name: c.name, share: s, x: Math.ceil(cells.length / rows) * cell, w: n / rows * cell }); for (let k = 0; k < n; k++) cells.push({ key: c.key, color: c.color }) }
  return <Figure title="What Nemotron 3 Ultra was trained on" source={{ label: 'NVIDIA, Nemotron 3 Ultra, Figure 4', url: 'https://arxiv.org/abs/2606.15007' }}
    caption="Each square is 0.1% of the tokens in a phase. Compare the web as people wrote it with the web as models rewrote it. Then switch to the last quarter of the run and see what grows."
    controls={<Segmented label="Pretraining phase" options={[{ value: 1, label: 'Phase 1: first 15T tokens' }, { value: 2, label: 'Phase 2: last 5T' }]} value={p} onChange={setP} />}>
    <div ref={box} className="dm-waffle">
      {wide && heads.map((d, i) => <div key={d.key} className="dm-wh" style={{ left: d.x, width: (heads[i + 1]?.x ?? W) - d.x - 10, whiteSpace: d.w > 48 ? undefined : 'nowrap' }}><b className={d.w > 48 ? "" : "small"}>{d.share.toFixed(1)}%</b>{d.w > 95 && <span>{d.name}</span>}</div>)}
      <svg width={W} height={top + rows * cell} role="img" aria-label={`Phase ${p} mixture: ${CATS.map(c => `${c.name} ${share(c, p).toFixed(1)}%`).join(', ')}.`}>
        {cells.slice(0, 1000).map((c, i) => <rect key={i} x={Math.floor(i / rows) * cell} y={top + i % rows * cell} width={cell - (wide ? 2 : 1.2)} height={cell - (wide ? 2 : 1.2)} rx={wide ? 2 : 1} style={{ fill: c.color, opacity: hot && c.key !== hot ? .15 : 1 }} />)}
      </svg>
    </div>
    <ul className="dm-mix-key" onPointerLeave={() => setHot(null)}>{CATS.map(c => <li key={c.key} onPointerEnter={() => setHot(c.key)} onFocus={() => setHot(c.key)} onBlur={() => setHot(null)} tabIndex={0} className={hot === c.key ? 'hot' : ''}>
      <i style={{ background: c.color }} /><span>{c.name}</span><b>{share(c, p).toFixed(1)}%</b></li>)}</ul>
    <DataTable head={['NVIDIA category', 'Grouped here as', 'Phase 1 (%)', 'Phase 2 (%)']} rows={CATS.flatMap(c => c.parts.map(x => [x[0], c.name, x[1], x[2]]))} />
  </Figure>
}
