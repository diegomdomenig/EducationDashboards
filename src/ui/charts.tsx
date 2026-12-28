import { useEffect, useRef, useState, type ReactNode } from 'react'
import * as d3 from 'd3'
import { Legend, useWidth } from './figure'

export const compact = (v: number) => {
  const a = Math.abs(v)
  if (a >= 1e15 || (a > 0 && a < 1e-3)) { const e = Math.floor(Math.log10(a)), m = v / 10 ** e; return `${Math.abs(m - 1) < 1e-9 ? '' : `${+m.toFixed(1)}×`}10${String(e).replace(/./g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c] ?? '⁻')}` }
  for (const [n, s] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e4, 'K']] as const) if (a >= n) return `${+(v / (n === 1e4 ? 1e3 : n)).toPrecision(3)}${s}`
  return a >= 1000 ? v.toLocaleString('en-US') : String(+v.toPrecision(3))
}

type Scale = d3.ScaleContinuousNumeric<number, number>
export type PlotArea = { x: Scale; y: Scale; w: number; h: number }
type PlotProps = {
  x: [number, number]; y: [number, number]; xLog?: boolean; yLog?: boolean
  xLabel?: string; yLabel?: string; xTicks?: number | number[]; yTicks?: number | number[]
  xFormat?: (v: number) => string; yFormat?: (v: number) => string
  height?: number; margin?: Partial<Record<'top' | 'right' | 'bottom' | 'left', number>>
  /** accessible description of the drawing */
  label: string
  /** pointer position in data units, or null on leave */
  onHover?: (p: { x: number; y: number } | null) => void
  /** clip marks to the plot area */
  clip?: boolean
  /** svg content in plot coordinates */
  children: (a: PlotArea) => ReactNode
  /** html content positioned over the plot, in plot coordinates */
  overlay?: (a: PlotArea) => ReactNode
}
let clipId = 0
/** Responsive SVG with axes. Draw anything inside using the scales it passes to children. */
export function Plot({ x, y, xLog, yLog, xLabel, yLabel, xTicks = 6, yTicks = 5, xFormat = compact, yFormat = compact, height = 340, margin, label, onHover, clip, children, overlay }: PlotProps) {
  const [ref, width] = useWidth(), svg = useRef<SVGSVGElement>(null), [id] = useState(() => `clip${clipId++}`)
  const m = { top: yLabel ? 30 : 12, right: 18, bottom: xLabel ? 52 : 32, left: 52, ...margin }
  const w = Math.max(40, width - m.left - m.right), h = height - m.top - m.bottom
  const sx: Scale = (xLog ? d3.scaleLog() : d3.scaleLinear()).domain(x).range([0, w]), sy: Scale = (yLog ? d3.scaleLog() : d3.scaleLinear()).domain(y).range([h, 0])
  const ticks = (s: Scale, t: number | number[], log?: boolean, px = w) => {
    if (Array.isArray(t)) return t
    if (!log) return s.ticks(Math.max(2, Math.min(t, Math.floor(px / 60))))
    const [a, b] = s.domain().map(Math.log10), all = d3.range(Math.ceil(a - 1e-9), Math.floor(b + 1e-9) + 1), every = Math.ceil(all.length / Math.max(2, Math.min(t, Math.floor(px / 60))))
    return all.length < 2 ? s.ticks(3) : all.filter((_, i) => i % every === 0).map(e => 10 ** e)
  }
  const area = { x: sx, y: sy, w, h }
  const move = (e: React.PointerEvent) => { const r = svg.current!.getBoundingClientRect(), px = e.clientX - r.left - m.left, py = e.clientY - r.top - m.top; onHover?.(px < -8 || px > w + 8 ? null : { x: sx.invert(Math.max(0, Math.min(w, px))), y: sy.invert(Math.max(0, Math.min(h, py))) }) }
  return <div ref={ref} className="plot">
    <svg ref={svg} width={width} height={height} role="img" aria-label={label} onPointerMove={onHover && move} onPointerDown={onHover && move} onPointerLeave={() => onHover?.(null)}>
      <defs><clipPath id={id}><rect width={w} height={h} /></clipPath></defs>
      <g transform={`translate(${m.left},${m.top})`}>
        {ticks(sy, yTicks, yLog, h * 1.4).map(t => <g key={t} transform={`translate(0,${sy(t)})`}><line x2={w} className="grid" /><text className="tick" x={-10} dy=".32em" textAnchor="end">{yFormat(t)}</text></g>)}
        <line className="axis" x2={w} y1={h} y2={h} />
        {ticks(sx, xTicks, xLog).map(t => <text key={t} className="tick" x={sx(t)} y={h + 20} textAnchor="middle">{xFormat(t)}</text>)}
        {xLabel && <text className="axis-label" x={w / 2} y={h + 43} textAnchor="middle">{xLabel}</text>}
        {yLabel && <text className="axis-label" x={-m.left + 2} y={-16}>{yLabel}</text>}
        <g clipPath={clip ? `url(#${id})` : undefined}>{children(area)}</g>
      </g>
    </svg>
    {overlay && <div className="plot-overlay" style={{ left: m.left, top: m.top, width: w, height: h }}>{overlay(area)}</div>}
  </div>
}

/** Tooltip for a Plot overlay, x/y in plot pixels. Flips at the right edge. */
export function PlotTip({ x, y, w, children }: { x: number; y: number; w: number; children: ReactNode }) {
  const flip = x > w * .6
  return <div className="tip" style={{ left: x, top: y, transform: `translate(${flip ? 'calc(-100% - 12px)' : '12px'}, -50%)` }}>{children}</div>
}

export type Series = { name: string; data: [number, number][]; color?: string; dash?: boolean; area?: boolean; dots?: boolean; faint?: boolean }
const color = (s: Series, i: number) => s.faint ? 'var(--line-2)' : s.color ?? `var(--s${i + 1})`

/** Line chart with crosshair tooltip, legend and a data table. */
export function LineChart({ series, xName = 'x', smooth, refs = [], ...plot }: { series: Series[]; xName?: string; smooth?: boolean; refs?: { y?: number; x?: number; label: string }[] } & Omit<PlotProps, 'children' | 'overlay' | 'onHover'>) {
  const [hx, setHx] = useState<number | null>(null)
  const xf = plot.xFormat ?? compact, yf = plot.yFormat ?? compact
  const near = (s: Series) => s.data.reduce((a, b) => { const d = (v: number) => plot.xLog ? Math.abs(Math.log(v / hx!)) : Math.abs(v - hx!); return d(b[0]) < d(a[0]) ? b : a })
  const at = hx === null ? null : near(series.find(s => !s.faint) ?? series[0])[0]
  useEffect(() => { for (const s of series) for (const [px, py] of s.data) if (px < plot.x[0] - 1e-9 || px > plot.x[1] * (1 + 1e-9) || py < plot.y[0] - 1e-9 || py > plot.y[1] * (1 + 1e-9)) { console.error(`LineChart "${plot.label}": series "${s.name}" leaves the axis range at (${px}, ${py})`); return } })
  return <>
    {series.length > 1 && <Legend items={series.map((s, i) => ({ label: s.name, color: color(s, i), shape: s.dash ? 'dash' : 'line' }))} />}
    <Plot {...plot} onHover={p => setHx(p?.x ?? null)} overlay={({ x, w, h }) => at !== null && <PlotTip x={x(at)} y={h * .35} w={w}><b>{xName}: {xf(at)}</b>{series.map((s, i) => <span key={s.name}><i style={{ background: color(s, i) }} />{s.name}<em>{yf(near(s)[1])}</em></span>)}</PlotTip>}>
      {({ x, y, w, h }) => {
        const line = d3.line<[number, number]>(d => x(d[0]), d => y(d[1])), ar = d3.area<[number, number]>(d => x(d[0]), h, d => y(d[1]))
        if (smooth) { line.curve(d3.curveMonotoneX); ar.curve(d3.curveMonotoneX) }
        return <>
          {refs.map(r => r.y !== undefined ? <g key={r.label}><line className="ref" x2={w} y1={y(r.y)} y2={y(r.y)} /><text className="mark-label" x={w} y={y(r.y) - 7} textAnchor="end">{r.label}</text></g> : <g key={r.label}><line className="ref" x1={x(r.x!)} x2={x(r.x!)} y2={h} /><text className="mark-label" x={x(r.x!) + 6} y={11}>{r.label}</text></g>)}
          {at !== null && <line x1={x(at)} x2={x(at)} y2={h} stroke="var(--line-2)" />}
          {series.map((s, i) => <g key={s.name}>{s.area && <path d={ar(s.data)!} fill={color(s, i)} opacity={.1} />}<path d={line(s.data)!} fill="none" stroke={color(s, i)} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.dash ? '6 5' : undefined} />
            {s.dots && s.data.map(d => <circle key={d[0]} cx={x(d[0])} cy={y(d[1])} r={4} fill={color(s, i)} stroke="var(--surface)" strokeWidth={2} />)}
            {at !== null && <circle cx={x(near(s)[0])} cy={y(near(s)[1])} r={5} fill={color(s, i)} stroke="var(--surface)" strokeWidth={2} />}</g>)}
        </>
      }}
    </Plot>
    <DataTable head={[xName, ...series.map(s => s.name)]} rows={d3.sort(new Set(series.flatMap(s => s.data.map(d => d[0])))).filter((_, i, a) => i % Math.ceil(a.length / 24) === 0).map(v => [xf(v), ...series.map(s => { const p = s.data.find(d => d[0] === v); return p ? yf(p[1]) : '' })])} />
  </>
}

/** Horizontal bars, one row per item. Values share one axis starting at zero. */
export function BarChart({ rows, format = compact, max, label }: { rows: { label: string; value: number; color?: string; note?: string }[]; format?: (v: number) => string; max?: number; label: string }) {
  const top = max ?? Math.max(...rows.map(r => r.value))
  return <div className="bars" role="list" aria-label={label}>{rows.map(r => <div role="listitem" key={r.label}><span className="bl">{r.label}{r.note && <small>{r.note}</small>}</span><span className="bt"><i style={{ width: `${100 * r.value / top}%`, background: r.color ?? 'var(--s1)' }} /><em>{format(r.value)}</em></span></div>)}</div>
}

/** Collapsed table twin of a chart. */
export function DataTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return <details className="data-table"><summary>Show data</summary><div><table><thead><tr>{head.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div></details>
}

/** Matrix heatmap (attention, similarity). values[row][col], 0..max */
export function Heatmap({ values, rows, cols, max, format = v => v.toFixed(2), rowTitle, colTitle, label }: { values: (number | null)[][]; rows: string[]; cols: string[]; max?: number; format?: (v: number) => string; rowTitle?: string; colTitle?: string; label: string }) {
  const [h, setH] = useState<[number, number] | null>(null), top = max ?? Math.max(...values.flat().map(v => v ?? 0))
  const v = h && values[h[0]][h[1]]
  return <div className="heat"><div className="heat-grid" role="img" aria-label={label} style={{ gridTemplateColumns: `max-content repeat(${cols.length}, minmax(14px, 1fr))` }} onPointerLeave={() => setH(null)}>
    <span />{cols.map((c, j) => <span key={j} className={`hc ${h?.[1] === j ? 'on' : ''}`}>{c}</span>)}
    {values.map((r, i) => [<span key={`r${i}`} className={`hr ${h?.[0] === i ? 'on' : ''}`}>{rows[i]}</span>, ...r.map((x, j) => <i key={`${i}-${j}`} onPointerEnter={() => setH([i, j])} style={{ background: x === null ? 'transparent' : `color-mix(in oklab, var(--seq-hi) ${100 * x / top}%, var(--seq-lo))`, boxShadow: x === null ? 'inset 0 0 0 1px var(--line)' : undefined }} />)])}
  </div><p className="heat-read">{h ? <>{rowTitle ?? 'Row'} <b>{rows[h[0]]}</b>, {(colTitle ?? 'column').toLowerCase()} <b>{cols[h[1]]}</b>: {v === null ? 'masked' : format(v as number)}</> : `${rowTitle ? `Rows: ${rowTitle.toLowerCase()}. ` : ''}${colTitle ? `Columns: ${colTitle.toLowerCase()}. ` : ''}Hover a cell for its value.`}</p></div>
}
