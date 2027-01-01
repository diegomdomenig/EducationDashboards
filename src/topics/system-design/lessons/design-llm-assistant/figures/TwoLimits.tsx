import { Figure, useWidth } from '@/ui'
import './assistant.css'

const SHORT = 347, LONG = 9, READ = 23850, CONTRACT = 200000, WRITE = 400, TOP = 1.12
/** [name, limit per minute, one short question, one contract] in the unit of that limit */
const ROWS: [string, number, number, number, string][] = [
  ['Requests', 13000, 1, 1, 'requests'],
  ['Text read by the model', 10e6, READ, CONTRACT, 'tokens'],
  ['Text written by the model', 2e6, WRITE, WRITE, 'tokens'],
]
const big = (v: number) => v >= 1e6 ? `${+(v / 1e6).toFixed(1)} million` : v >= 1e5 ? `${Math.round(v / 1e3)},000` : v.toLocaleString('en-US')

export function TwoLimits() {
  const [box, W] = useWidth(), x = (share: number) => share / TOP * W
  return <Figure title="One busy minute, measured against three limits" illustrative="Illustrative traffic, real limits" source={{ label: 'Anthropic, rate limits (Scale tier, Claude Sonnet 5.6), 31 December 2026', url: 'https://platform.claude.com/docs/en/api/rate-limits' }}
    caption="Nine contracts are an invisible sliver of the first bar and almost a fifth of the second, where they carry the minute over the line. A token is a piece of text, often part of a word.">
    <div className="la-key"><span><i style={{ ['--c' as string]: 'var(--s1)' }} />{SHORT} ordinary questions</span><span><i style={{ ['--c' as string]: 'var(--s2)' }} />{LONG} contracts</span></div>
    <div className="la-limits" ref={box}>{ROWS.map(([name, limit, a, b, unit]) => {
      const total = SHORT * a + LONG * b, one = x(a / limit), from = x(SHORT * a / limit), wide = x(b / limit), fine = one > 1.5, over = total > limit, end = x(total / limit)
      return <div key={name}>
        <div className="head"><b>{name}</b><span className="la-big" style={over ? { color: 'var(--bad)' } : undefined}>{(100 * total / limit).toFixed(total / limit > .5 || total / limit < .03 ? 1 : 0)}%</span><span className="la-sub">{big(total)} of {big(limit)} {unit}</span></div>
        <svg width={W} height={over ? 54 : 34} role="img" aria-label={`${name}: ${big(total)} of ${big(limit)} allowed, of which contracts ${big(LONG * b)}`}>
          <rect y={5} width={x(1)} height={24} rx={4} fill="var(--sunken)" stroke="var(--line)" />
          {fine ? Array.from({ length: SHORT }, (_, i) => <rect key={i} x={i * one} y={5} width={one * .68} height={24} fill="var(--s1)" />) : <rect y={5} width={from} height={24} fill="var(--s1)" />}
          {wide > 4 ? Array.from({ length: LONG }, (_, i) => <rect key={i} x={from + i * wide + .5} y={5} width={wide - 2} height={24} rx={2} fill="var(--s2)" />) : <rect x={from} y={5} width={Math.max(1.5, LONG * wide)} height={24} fill="var(--s2)" />}
          {over && <><rect x={x(1)} y={5} width={end - x(1)} height={24} fill="var(--bad)" /><text x={end + 5} y={22} fontSize={13} fontWeight={620} fill="var(--ink)">over</text>
            <text x={0} y={49} fontSize={13.5} fill="var(--ink-2)">{SHORT} questions, {Math.round(100 * SHORT * a / limit)}%</text><text x={end} y={49} fontSize={13.5} fill="var(--ink-2)" textAnchor="end">{LONG} contracts, {Math.round(100 * LONG * b / limit)}%</text></>}
          <rect x={x(1) - 1} y={0} width={2} height={34} fill="var(--ink)" />
        </svg></div> })}</div>
    <div className="la-sub" style={{ textAlign: 'right', marginTop: 6 }}>The upright line is the limit for one minute.</div>
  </Figure>
}
