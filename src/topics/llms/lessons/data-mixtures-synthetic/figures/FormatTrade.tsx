import { DataTable, Figure, Legend, useWidth } from '@/ui'
import './dm.css'

/** Niklaus et al. (2026), Tables 2, 3, 4, 7, 11, 12, 13, 16: 1.2B model, 21B tokens. */
const RAW: Record<string, number[]> = { // ARC, MMLU-Redux, DROP, SQuAD v2, WinoGrande, PIQA, HellaSwag
  fwhq: [17.31, 12.15, 12.33, 34.54, 2.63, 5.73, 7.51],
  maths: [20.73, 14.37, 16.04, 53.81, 3.12, 6.11, 7.68],
  table: [22.76, 14.66, 14.64, 47.37, 2.88, 5.94, 7.38],
  faq: [21.57, 14.22, 16.50, 50.20, 2.74, 6.09, 7.70],
  tutorial: [21.34, 14.11, 17.98, 45.49, 3.71, 6.07, 7.71],
  ency: [19.46, 13.52, 14.24, 42.90, 3.60, 5.90, 7.40],
  only: [20.62, 12.65, 15.67, 33.88, 2.64, 5.66, 6.39],
  dclm: [15.26, 12.78, 16.55, 42.56, 3.90, 7.42, 9.25],
}
const GROUPS = [
  { name: 'Knowledge', tests: 'ARC, MMLU-Redux', idx: [0, 1], color: 'var(--s1)' },
  { name: 'Reading', tests: 'DROP, SQuAD v2', idx: [2, 3], color: 'var(--s4)' },
  { name: 'Common sense', tests: 'WinoGrande, PIQA, HellaSwag', idx: [4, 5, 6], color: 'var(--s7)' },
]
const mean = (k: string, idx: number[]) => idx.reduce((a, i) => a + RAW[k][i], 0) / idx.length
const ROWS = [
  { k: 'maths', name: 'Maths problems', avg: 15.31 }, { k: 'table', name: 'Tables', avg: 14.83 }, { k: 'faq', name: 'FAQs', avg: 14.45 },
  { k: 'tutorial', name: 'Tutorials', avg: 14.30 }, { k: 'ency', name: 'Encyclopaedia entries', avg: 13.14 },
  { k: 'only', name: 'Tutorials only', sub: 'no real half', avg: 12.32, rule: true },
  { k: 'dclm', name: 'DCLM, another corpus', sub: 'not rewritten', avg: 13.77, rule: true },
].map(r => ({ ...r, d: GROUPS.map(g => mean(r.k, g.idx) - mean('fwhq', g.idx)) }))
const BASE = 11.82, LANE = 14
const sign = (d: number, n = 1) => `${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(n)}`

export function FormatTrade() {
  const [box, W] = useWidth(), wide = W > 620, LO = wide ? -1.6 : -2.4, HI = wide ? 13 : 14.2
  const left = wide ? 176 : 0, right = wide ? 92 : 0, top = 46, head = wide ? 0 : 24, rowH = LANE * 3 + 18 + head, plotW = Math.max(120, W - left - right)
  const x = (v: number) => left + (v - LO) / (HI - LO) * plotW, H = top + ROWS.length * rowH + 28
  return <Figure title="Five kinds of rewrite, all better than the original pages"
    source={{ label: 'Niklaus et al., 2026, Tables 2 to 4, 7, 11 to 13 and 16', url: 'https://arxiv.org/abs/2604.13977' }}
    caption="Bars show the change in test score against the FineWeb pages as written. The top five rows are half pages, half rewrites. Compare maths problems with encyclopaedia entries, then see what happens to the reading gain of tutorials when the real half is removed.">
    <Legend items={GROUPS.map(g => ({ label: `${g.name} (${g.tests})`, color: g.color }))} />
    <div ref={box}>
      <svg width={W} height={H} style={{ display: 'block' }} role="img" aria-label={`Change in score against FineWeb pages as written, by test group. ${ROWS.map(r => `${r.name}: ${r.d.map((d, i) => `${GROUPS[i].name} ${sign(d)}`).join(', ')}; overall ${r.avg}`).join('. ')}.`}>
        {[0, 3, 6, 9, 12].map(v => <g key={v}>{(wide ? [[top - 6, H - 26]] : ROWS.map((_, i) => [top + i * rowH + head + 6, top + (i + 1) * rowH - 4])).map(([a, b]) => <line key={a} x1={x(v)} x2={x(v)} y1={a} y2={b} stroke={v ? 'var(--line)' : 'var(--ink)'} strokeWidth={v ? 1 : 1.5} />)}
          <text className="tick" x={x(v)} y={H - 8} textAnchor="middle">{v > 0 ? `+${v}` : v}</text></g>)}
        <text className="dm-note" x={wide ? x(0) : 0} y={top - 14}>{wide ? `FineWeb pages as written, overall ${BASE}` : `0 = FineWeb as written, ${BASE}`}</text>
        <text className="tick" x={W} y={top - 30} textAnchor="end">{wide ? 'Overall' : 'Overall, 12 tests'}</text>
        {wide && <text className="tick" x={W} y={top - 14} textAnchor="end">(all 12 tests)</text>}
        {ROWS.map((r, i) => { const y0 = top + i * rowH, b0 = y0 + head + 9, mid = b0 + LANE * 1.5
          return <g key={r.k}>
            {r.rule && <line x1={0} x2={W} y1={y0 + 1} y2={y0 + 1} stroke="var(--line-2)" />}
            <text className="dm-row" x={0} y={wide ? mid + (r.sub ? -2 : 5) : y0 + 24}>{r.name}{!wide && r.sub && <tspan className="dm-sub" dx={7}>{r.sub}</tspan>}</text>
            {wide && r.sub && <text className="dm-sub" x={0} y={mid + 15}>{r.sub}</text>}
            {r.d.map((d, j) => { const yy = b0 + j * LANE
              return <g key={j}><rect x={Math.min(x(0), x(d))} y={yy + 2} width={Math.max(2, Math.abs(x(d) - x(0)))} height={LANE - 3} rx={2} fill={GROUPS[j].color} />
                <text className="dm-val" x={d < 0 ? x(d) - 5 : x(d) + 5} y={yy + LANE - 2.5} textAnchor={d < 0 ? 'end' : 'start'}>{sign(d)}</text></g> })}
            <text className="dm-avg" x={W} y={wide ? mid + 5 : y0 + 24} textAnchor="end">{r.avg.toFixed(2)}</text>
          </g> })}
      </svg>
    </div>
    <DataTable head={['Training text', ...GROUPS.map(g => `${g.name}, mean of ${g.tests}`), 'Overall, six groups of 12 tests']}
      rows={[['FineWeb pages as written (FineWeb-HQ)', ...GROUPS.map(g => mean('fwhq', g.idx).toFixed(1)), BASE.toFixed(2)], ...ROWS.map(r => [r.name, ...GROUPS.map(g => mean(r.k, g.idx).toFixed(1)), r.avg.toFixed(2)])]} />
  </Figure>
}
