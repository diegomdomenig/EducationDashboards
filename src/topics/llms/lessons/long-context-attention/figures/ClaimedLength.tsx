import { useState } from 'react'
import { DataTable, Figure, Plot, PlotTip, useWidth } from '@/ui'
import './lca.css'

const K = 1024
const DATA = [
  { name: 'Nemotron 3 Ultra (base)', year: 2026, color: 'var(--accent)', pts: [[64, 95.30], [128, 92.49], [256, 86.22], [512, 84.54], [1024, 76.83]], at: [512, 90.5] },
  { name: 'Mistral Large 3 (base)', year: 2026, color: 'var(--s7)', pts: [[64, 90.11], [128, 55.77], [256, 35.50]], at: [215, 47] },
  { name: 'Llama 3.1 70B', year: 2024, color: 'var(--ink-3)', pts: [[4, 96.5], [8, 95.8], [16, 95.4], [32, 94.8], [64, 88.4], [128, 66.6]], at: [145, 68] },
  { name: 'GPT-4 Turbo', year: 2023, color: 'var(--ink-3)', pts: [[4, 96.6], [8, 96.3], [16, 95.2], [32, 93.2], [64, 87.0], [128, 81.2]], at: [150, 78.5] },
] as const
const f = (v: number) => v >= K * K ? '1M' : `${v / K}K`
export function ClaimedLength() {
  const [hx, setHx] = useState<number | null>(null), [box, W] = useWidth(), narrow = W < 560
  const xs = [4, 8, 16, 32, 64, 128, 256, 512, 1024], near = hx === null ? null : xs.reduce((a, b) => Math.abs(Math.log(b * K / hx)) < Math.abs(Math.log(a * K / hx)) ? b : a)
  return <Figure title="Scores fall before the context runs out" source={{ label: 'Nemotron 3 Ultra (2026), Table 2', url: 'https://arxiv.org/abs/2606.15007' }}
    caption="Each line ends at the model's advertised length (large ring). See where it crosses the pass mark. The 2026 tests may use other prompts, so compare shapes across years, not levels.">
    <div ref={box}><Plot label="RULER scores by context length for four models" height={narrow ? 340 : 420} xLog x={[3.6 * K, 1.12 * K * K]} y={[0, 100]} xTicks={(narrow ? [4, 32, 256, 1024] : xs).map(v => v * K)} xFormat={f} yTicks={[0, 25, 50, 75, 100]} xLabel="Tokens of context" yLabel="Score" margin={{ right: 24 }}
      onHover={p => setHx(p?.x ?? null)} overlay={({ x, w, h }) => near && <PlotTip x={x(near * K)} y={h * .72} w={w}><b>{f(near * K)} tokens</b>{DATA.map(s => { const p = s.pts.find(q => q[0] === near); return p && <span key={s.name}><i style={{ background: s.color }} />{s.name}<em>{p[1]}</em></span> })}</PlotTip>}>
      {({ x, y, w }) => <>
        <line className="ref" x2={w} y1={y(85.6)} y2={y(85.6)} /><text className="mark-label" x={2} y={y(85.6) + 19}>Pass mark 85.6</text>
        {[...DATA].reverse().map(s => <g key={s.name}><path d={'M' + s.pts.map(p => `${x(p[0] * K)},${y(p[1])}`).join('L')} fill="none" stroke={s.color} strokeWidth={s.year === 2026 ? 3 : 2} strokeLinejoin="round" />
          {s.pts.map(p => <circle key={p[0]} cx={x(p[0] * K)} cy={y(p[1])} r={s.year === 2026 ? 5 : 4} fill={s.color} stroke="var(--surface)" strokeWidth={2} />)}
          <circle cx={x(s.pts[s.pts.length - 1][0] * K)} cy={y(s.pts[s.pts.length - 1][1])} r={9} fill="none" stroke={s.color} strokeWidth={2} /></g>)}
        {DATA.map((s, i) => { const [lx, ly] = narrow && !i ? [1000, 97] : narrow && i === 2 ? [98, 61] : s.at, end = i === 0 || (narrow && i === 2); return <text key={s.name} className="mark-label" x={x(lx * K)} y={y(ly)} textAnchor={end ? (narrow ? 'end' : 'middle') : 'start'}>{narrow ? s.name.replace(/ \(base\)| Turbo/, '') : `${s.name}, ${s.year}`}</text> })}
      </>}
    </Plot></div>
    <p className="lca-note">Llama 3.1 and GPT-4: <a href="https://arxiv.org/abs/2404.06654" target="_blank" rel="noreferrer">RULER, Table 3</a>. The other two: NVIDIA's Nemotron 3 Ultra report.</p>
    <DataTable head={['Tokens', ...DATA.map(s => s.name)]} rows={xs.map(v => [f(v * K), ...DATA.map(s => s.pts.find(p => p[0] === v)?.[1] ?? '')])} />
  </Figure>
}
