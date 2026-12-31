import { useState } from 'react'
import { Figure, Plot, Slider } from '@/ui'
import './sharding.css'

const KEEP = [[1, '1 day'], [7, '1 week'], [30, '30 days'], [90, '3 months'], [365, '1 year'], [1095, '3 years'], [3650, '10 years']] as const
const SETS = [{ name: 'Orders', rate: 60, day: 1, tone: 'var(--s3)' }, { name: 'Activity', rate: 87_000, day: 750, tone: 'var(--s1)' }]
const LO = 20_000, HI = 105_000, SOFT = 10_000, HARD = 100_000, AURORA = 281_475
const size = (gb: number) => gb >= 1e6 ? `${+(gb / 1e6).toFixed(1)} PB` : gb >= 1000 ? `${+(gb / 1000).toPrecision(gb >= 1e5 ? 3 : 2)} TB` : `${gb} GB`
const copy = (gb: number) => { const h = gb / 3600; return h < 1 / 60 ? 'seconds' : h < 1 ? `${Math.round(h * 60)} min` : h < 1.05 ? '1 hour' : h < 36 ? `${h < 10 ? h.toFixed(1) : Math.round(h)} hours` : `${h < 240 ? (h / 24).toFixed(1) : Math.round(h / 24)} days` }

export function OutgrowsOneLeader() {
  const [k, setK] = useState(4), [days, word] = KEEP[k]
  return <Figure title="Activity outgrows one leader because of how long it is kept" illustrative="Balcony’s loads are illustrative"
    controls={<Slider label="Keep both for" value={k} min={0} max={KEEP.length - 1} format={v => KEEP[v][1]} onChange={setK} />}
    caption="Change how long the data is kept. Orders stay deep inside even after ten years. Activity starts inside the lighter area, where one leader copes if writes come in batches, and climbs out of it. Its write rate never changes. Both scales grow by factors of ten."
    source={{ label: 'write range derived from PostgresBench, ClickHouse 2026', url: 'https://clickhouse.com/blog/postgresbench' }}>
    <Plot x={[1, 1e6]} y={[1, 1e7]} xLog yLog height={440} margin={{ left: 60, right: 14 }} yFormat={size} xTicks={[1, 10, 100, 1000, 1e4, 1e5, 1e6]} yTicks={[1, 10, 100, 1000, 1e4, 1e5, 1e6, 1e7]} yLabel="Stored in total" xLabel="Row writes a second at the daily peak"
      label={`Write rate against stored size. Kept for ${word}, orders take ${size(days)} and activity ${size(750 * days)}. One leader holds roughly 10 to 100 TB and 20,000 to 105,000 small row writes a second.`}>
      {({ x, y, w, h }) => { const wide = w > 520, burst = 250_000 * 500 * 600 / 1e9
        return <>
          <defs>
            <linearGradient id="sh-right"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
            <linearGradient id="sh-up" x1="0" x2="0" y1="1" y2="0"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
            <linearGradient id="sh-batch"><stop offset="0" stopColor="#fff" /><stop offset=".6" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
            <mask id="sh-mb" maskUnits="userSpaceOnUse" x="0" y="0" width={w} height={h}><rect x={x(LO)} width={w - x(LO)} height={h} fill="url(#sh-batch)" /></mask>
            <mask id="sh-mx" maskUnits="userSpaceOnUse" x="0" y="0" width={w} height={h}><rect width={x(LO)} height={h} fill="#fff" /><rect x={x(LO)} width={x(HI) - x(LO)} height={h} fill="url(#sh-right)" /></mask>
            <mask id="sh-my" maskUnits="userSpaceOnUse" x="0" y="0" width={w} height={h}><rect y={y(SOFT)} width={w} height={h - y(SOFT)} fill="#fff" /><rect y={y(HARD)} width={w} height={y(SOFT) - y(HARD)} fill="url(#sh-up)" /></mask>
          </defs>
          <g mask="url(#sh-mb)"><rect width={w} height={h} fill="color-mix(in oklab, var(--neutral) 27%, var(--surface))" mask="url(#sh-my)" /></g>
          <g mask="url(#sh-mx)"><rect width={w} height={h} fill="color-mix(in oklab, var(--neutral) 55%, var(--surface))" mask="url(#sh-my)" /></g>
          <line x2={w} y1={y(AURORA)} y2={y(AURORA)} stroke="var(--ink-2)" strokeWidth={1} />
          <text className="mark-label" x={8} y={y(AURORA) - 8}>{wide ? 'Aurora, a large hosted database with one writer, stops at 281 TB' : 'Aurora: 281 TB'}</text>
          <text className="mark-label" x={8} y={(y(SOFT) + y(HARD)) / 2 + 5}>{wide ? '10 to 100 TB: slow to copy, restore and clean up' : 'slow to copy and restore'}</text>
          {wide ? <text className="mark-label sh-region" x={8} y={y(2.6)}>one leader is enough</text> : <><text className="mark-label" x={8} y={y(7)}>one leader</text><text className="mark-label" x={8} y={y(7) + 17}>is enough</text></>}
          {(wide ? ['enough if writes', 'come in batches'] : ['enough', 'in batches']).map((t, i) => <text key={t} className="mark-label" x={w - 4} y={y(wide ? 3.6 : 7) + 17 * i} textAnchor="end">{t}</text>)}
          {wide && <><text className="mark-label" x={x(LO) - 8} y={y(9)} textAnchor="end">small transactions reach their limit here</text><path d={`M${x(LO)},${y(9) + 4} H${x(HI)}`} stroke="var(--ink-3)" /></>}
          {SETS.map(s => { const X = x(s.rate), Y = y(s.day * days), right = s.rate < 1000, low = Y > h - 30 ? -17 : 0
            return <g key={s.name}><line x1={X} x2={X} y1={y(s.day)} y2={y(s.day * 3650)} stroke={s.tone} strokeWidth={2} opacity={.45} />
              {[1, 30, 365, 3650].map(d => <g key={d}><line x1={X - 5} x2={X + 5} y1={y(s.day * d)} y2={y(s.day * d)} stroke={s.tone} strokeWidth={2} opacity={.6} />{wide && !right && d !== days && <text className="tick sh-halo" x={X + 12} y={y(s.day * d) + (d === 365 ? 17 : 4)}>{d === 1 ? '1 day' : d === 30 ? '30 days' : d === 365 ? '1 year' : '10 years'}</text>}</g>)}
              <g style={{ transform: `translateY(${Y}px)`, transition: 'transform .35s' }}><circle cx={X} r={9} fill={s.tone} stroke="var(--surface)" strokeWidth={2.5} />
                <text className="mark-label sh-name" x={X + (right ? 17 : -17)} y={-3 + low} textAnchor={right ? 'start' : 'end'}>{s.name}</text><text className="mark-label" x={X + (right ? 17 : -17)} y={14 + low} textAnchor={right ? 'start' : 'end'}>{size(s.day * days)}</text></g></g> })}
          <circle cx={x(250_000)} cy={y(burst)} r={7} fill="var(--surface)" stroke="var(--s1)" strokeWidth={2} strokeDasharray="3 2.5" />
          <text className="mark-label" x={w - 2} y={y(burst) + 25} textAnchor="end">{wide ? 'ten minutes of on-sale crowd: buffer it' : 'on-sale: buffer it'}</text>
        </> }}
    </Plot>
    <p className="sh-line">Kept for {word}. Copying at 1 GB a second takes <b>{copy(days)}</b> for orders and <b>{copy(750 * days)}</b> for activity.</p>
  </Figure>
}
