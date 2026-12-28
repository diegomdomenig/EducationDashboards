import { useState } from 'react'
import { Figure, Segmented, useWidth } from '@/ui'
import './wtc.css'

// Invented pages: [first year seen, last year seen, junk]. Rows are sorted by the last year.
const PAGES = ([[0, 0, 1], [0, 0, 1], [0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 1], [1, 2, 1], [0, 2, 0], [2, 3, 1], [0, 4, 1], [3, 4, 1], [1, 5, 0], [0, 5, 0], [4, 6, 1], [0, 7, 0], [2, 7, 0], [6, 8, 1], [0, 8, 0], [3, 9, 0], [0, 9, 0], [0, 10, 0], [1, 10, 0], [0, 10, 0], [5, 10, 0], [0, 10, 0], [9, 10, 1]] as [number, number, number][])
const YEARS = 11
export function OldCrawl() {
  const [mode, setMode] = useState('all'), [ref, w] = useWidth(), small = w < 520
  const top = 30, row = small ? 13 : 15, left = 4, right = 6, step = (w - left - right) / YEARS, x = (c: number) => left + step * (c + .5), y = (i: number) => top + 14 + i * row, h = y(PAGES.length) + 2
  const old = PAGES.filter(p => p[0] === 0), kept = old.filter(p => mode === 'each' || p[1] === 0), junk = (a: typeof old) => a.filter(p => p[2]).length
  const color = (p: typeof old[number]) => p[2] ? 'var(--s2)' : 'var(--accent)'
  return <Figure title="Removing copies across all years empties the oldest crawl of its good pages" illustrative="Invented pages"
    caption="Each row is a page, and each dot is a crawl that found it. Switch between the two rules and watch the 2013 column. Pages that stay online are credited to a later year, so what is left in 2013 is whatever soon vanished."
    controls={<Segmented label="Remove copies" value={mode} onChange={setMode} options={[{ value: 'all', label: 'Across all crawls, keep the newest' }, { value: 'each', label: 'Within each crawl only' }]} />}>
    <ul className="legend"><li><i className="dot" style={{ ['--c' as string]: 'var(--accent)' }} />Worth reading</li><li><i className="dot" style={{ ['--c' as string]: 'var(--s2)' }} />Junk</li><li className="wtc-ring" style={{ opacity: mode === 'all' ? 1 : 0 }} aria-hidden={mode !== 'all'}><i />Removed as a copy</li></ul>
    <div ref={ref}><svg width={w} height={h} role="img" aria-label={`Lifelines of 26 pages over eleven yearly crawls. The 2013 crawl keeps ${kept.length} of ${old.length} pages, ${junk(kept)} of them junk.`} style={{ display: 'block' }}>
      <rect x={x(0) - step * .46} y={0} width={step * .92} height={h} rx={8} fill="var(--sunken)" />
      {Array.from({ length: YEARS }, (_, c) => (!small || c % 2 === 0) && <text key={c} x={x(c)} y={19} textAnchor="middle" className={c ? 'tick' : 'mark-label'} style={{ strokeWidth: 0 }}>{2013 + c}</text>)}
      {PAGES.map((p, i) => <g key={i}><line x1={x(p[0])} x2={x(p[1])} y1={y(i)} y2={y(i)} stroke={color(p)} strokeWidth={2} opacity={mode === 'each' ? .35 : .22} />
        {Array.from({ length: p[1] - p[0] + 1 }, (_, d) => { const c = p[0] + d, on = mode === 'each' || c === p[1]; return <circle key={c} cx={x(c)} cy={y(i)} r={on ? (small ? 4.5 : 5.5) : 3} fill={on ? color(p) : 'var(--surface)'} stroke={on ? color(p) : 'var(--line-2)'} strokeWidth={1.5} style={{ transition: 'r .35s, fill .35s, stroke .35s' }} /> })}</g>)}
    </svg></div>
    <p style={{ margin: '12px 0 0', fontSize: 15 }}><b style={{ fontWeight: 650 }}>The 2013 crawl keeps {kept.length} of its {old.length} pages, and {junk(kept)} of those {kept.length} are junk.</b></p>
  </Figure>
}
