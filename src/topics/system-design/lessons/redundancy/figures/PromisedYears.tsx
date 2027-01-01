import { Figure, useWidth, DataTable } from '@/ui'
import './redundancy.css'

/** Ford et al. 2010, Table 3, replication R = 2 to 5: mean days until no copy can be reached. */
const ROWS = [[2, 1.47e5, 4.99e5], [3, 6.82e6, 1.35e9], [4, 1.40e8, 2.75e12], [5, 2.41e9, 8.98e15]] as const
const years = (days: number) => { const y = days / 365.25, [v, u] = y >= 1e12 ? [y / 1e12, ' trillion'] : y >= 1e9 ? [y / 1e9, ' billion'] : y >= 1e6 ? [y / 1e6, ' million'] : [y, '']; return `${v >= 100 ? (+v.toPrecision(2)).toLocaleString('en') : v.toFixed(1)}${u}` }
const times = (v: number) => v >= 1e6 ? `${(v / 1e6).toFixed(1)} million times` : `${v < 10 ? v.toFixed(1) : (+v.toPrecision(2)).toLocaleString('en')} times`

export function PromisedYears() {
  const [ref, w] = useWidth(760), small = w < 560, left = small ? 14 : 92, right = small ? 26 : 60, rowH = small ? 92 : 78, H = ROWS.length * rowH + 40
  const X = (y: number) => left + (w - left - right) * Math.log10(y / 100) / 12
  return <Figure title="How long until no copy can be reached: promised and with real bursts" source={{ label: 'Ford et al., 2010, Table 3', url: 'https://www.usenix.org/legacy/event/osdi10/tech/full_papers/Ford.pdf' }}
    caption="Average years until no copy of one piece of data can be reached, from Google’s model. Each step along the axis is a thousandfold. Compare how fast the two dots move from row to row.">
    <ul className="rd-key"><li><i className="real" />with the measured bursts</li><li><i className="hope" />if failures were independent</li></ul>
    <div ref={ref}><svg width={w} height={H} className="rd-years" role="img" aria-label="With two copies 400 years against 1,400. With five copies 6.6 million against 25 trillion.">
      {[2, 5, 8, 11, 14].map(e => <g key={e}><line x1={X(10 ** e)} x2={X(10 ** e)} y1={4} y2={H - 26} className="grid" /><text x={X(10 ** e)} y={H - 7} textAnchor="middle">{{ 2: '100', 5: '100,000', 8: small ? '100 m' : '100 million', 11: small ? '100 bn' : '100 billion', 14: small ? '100 tn' : '100 trillion' }[e]}</text></g>)}
      {ROWS.map(([n, a, b], i) => { const y = i * rowH + (small ? 60 : 44), xa = X(a / 365.25), xb = X(b / 365.25), tight = xb - xa < 110
        return <g key={n}>
          <text x={0} y={small ? y - 38 : y + 5} className="name">{n} copies</text>
          {small && <text x={w} y={y - 38} textAnchor="end">{times(b / a)} too long</text>}
          <line x1={xa} x2={xb} y1={y} y2={y} className="gap" /><circle cx={xb} cy={y} r={7.5} className="hope" /><circle cx={xa} cy={y} r={8.5} className="real" />
          <text x={tight ? xa - 8 : xa} y={y - 16} textAnchor={tight ? 'start' : xa < left + 40 ? 'start' : 'middle'} className="val">{years(a)}{tight && <tspan className="soft"> and {years(b)}</tspan>}</text>
          {!tight && <text x={xb} y={y - 16} textAnchor={xb > w - 60 ? 'end' : 'middle'}>{years(b)}</text>}
          {!small && <text x={tight ? xb + 18 : (xa + xb) / 2} y={tight ? y + 5 : y + 20} textAnchor={tight ? 'start' : 'middle'} className="off">{times(b / a)} too long</text>}
        </g> })}
    </svg></div>
    <DataTable head={['Copies', 'Years, with bursts', 'Years, independent', 'Ratio']} rows={ROWS.map(([n, a, b]) => [n, years(a), years(b), times(b / a)])} />
  </Figure>
}
