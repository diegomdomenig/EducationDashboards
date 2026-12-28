import { Figure, useWidth } from '@/ui'
import './wtc.css'

// One dot is 100 million documents. Rule shares are Olmo 3 Table 36, applied to 252.6B; the four steps end at 38.7B, 12.8B, 9.8B and 9.7B.
const grey = (p: number) => `color-mix(in oklab, var(--ink-2) ${p}%, var(--surface))`
const BANDS = [
  { n: 1021, color: grey(34), a: '102B', b: 'too short or too long', s: 'too short, too long' },
  { n: 558, color: grey(54), a: '56B', b: 'too many symbols', s: 'too many symbols' },
  { n: 317, color: grey(76), a: '32B', b: 'repeats itself', s: 'repeats itself' },
  { n: 243, color: grey(100), a: '24B', b: 'other rules: spam, not English', s: 'spam, not English' },
  { n: 259, color: 'var(--s4)', a: '26B', b: 'exact copy, often a repeat crawl', s: 'exact copies' },
  { n: 31, color: 'color-mix(in oklab, var(--s4) 62%, var(--ink))', a: '3B', b: 'nearly a copy', s: 'near copies' },
  { n: 97, color: 'var(--accent)', a: '9.7 billion left', b: 'the cleaned pool, 3.8% of all', s: 'the cleaned pool', kept: true },
]

export function Sediment() {
  const [ref, w] = useWidth(), small = w < 420, cols = small ? 34 : 62, s = w / cols, r = s * .39
  // Every band starts on its own row, half a row below the last. The documents that are left sit further apart.
  let at = 0
  const bands = BANDS.map(b => { const rows = Math.ceil(b.n / cols), top = at + (b.kept ? 1.8 : 0); at = top + rows + .5; return { ...b, top, mid: (top + rows / 2) * s } }), h = (at - .5) * s
  // Labels keep a minimum distance, pushed up from the bottom.
  const gap = small ? 44 : 45, y = bands.map(b => b.mid)
  y[y.length - 1] = Math.min(y[y.length - 1], h - 16)
  for (let i = y.length - 2; i >= 0; i--) y[i] = Math.min(y[i], y[i + 1] - (i === y.length - 2 ? gap + 8 : gap))
  return <Figure title="What became of 252.6 billion web documents" source={{ label: 'Olmo 3, section 3.4.1 and Table 36', url: 'https://arxiv.org/abs/2512.13961' }}
    caption="Each dot is 100 million documents, sorted by what removed them. Most of the crawl goes before anything asks whether the writing is good. The rule counts are computed from the report’s percentages, which differ slightly from its printed counts.">
    <div className="wtc-crawl"><div ref={ref}><svg width={w} height={h} role="img" aria-label={`Dot field of 252.6 billion documents. ${BANDS.map(b => `${b.a}: ${b.b}`).join('. ')}`}>
      {bands.map(b => <path key={b.b} fill="none" stroke={b.color} strokeWidth={b.kept ? 2.35 * r : 2 * r} strokeLinecap="round" d={Array.from({ length: b.n }, (_, i) => `M${((i % cols + .5) * s).toFixed(1)} ${((b.top + Math.floor(i / cols) + .5) * s).toFixed(1)}h0`).join('')} />)}
      {bands.map((b, i) => <path key={i} d={`M${w + 2} ${b.mid}L${w + (small ? 14 : 19)} ${y[i]}`} stroke="var(--line-2)" fill="none" />)}
    </svg></div>
      <div className="wtc-lab">{bands.map((b, i) => <div key={i} className={b.kept ? 'kept' : ''} style={{ top: y[i] }}><b>{b.a}</b>{small ? b.s : b.b}</div>)}</div></div>
  </Figure>
}
