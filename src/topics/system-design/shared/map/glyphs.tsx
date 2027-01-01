import type { ReactNode } from 'react'
import type { Content, Copy, MapPart, Rect } from './stages'

/* Every shape takes its colours from CSS variables set by its state (map.css):
   --solid keeps data after a restart, dots are memory, --face is a casing, --edge its outline. */
export type Draw = { r: Rect; /** svg units per screen pixel, so that text keeps its size */ f: number; contents: Content[]; content: (c: Content, r: Rect, node: ReactNode) => ReactNode; lost?: number; /** machines drawn in a state of their own */ mark?: { count: number; state: string }; dots: string; big?: boolean; count: number }

export const width = (s: string, size = 12.5) => s.length * size * .53
const T = ({ x, y, f, s = 12.5, children, cls = '', a = 'middle', w }: { x: number; y: number; f: number; s?: number; children: ReactNode; cls?: string; a?: 'start' | 'middle' | 'end'; w?: number }) => <text x={x} y={y} textAnchor={a} fontSize={s * f} fontWeight={w} className={cls}>{children}</text>
const D = 5
const Case = ({ x, y, w, h, d = D, rx = 2 }: Rect & { d?: number; rx?: number }) => <><path d={`M${x + rx} ${y}l${d} ${-d}H${x + w + d}V${y + h - d - rx}l${-d} ${d}`} className="g-side" /><rect {...{ x, y, rx }} width={w} height={h} className="g-face" /></>
const line = (d: string, cls = 'g-line') => <path d={d} className={cls} />

export function Drum({ x, y, w, h }: Rect) {
  const e = Math.min(w * .16, h * .16, 16), b = y + h - e
  return <><path d={`M${x} ${y + e}V${b}A${w / 2} ${e} 0 0 0 ${x + w} ${b}V${y + e}`} className="g-solid" /><ellipse cx={x + w / 2} cy={y + e} rx={w / 2} ry={e} className="g-lid" /></>
}
const Pill = ({ r, c, f }: { r: Rect; c: Content; f: number }) => <><rect {...r} width={r.w} height={r.h} rx={3} className={`g-pill ${c.added ? 'is-added' : ''}`} /><T x={r.x + r.w / 2} y={r.y + r.h / 2 + 4.2 * f} f={f} s={12} cls={c.added ? 't-on' : 't-pill'}>{c.short ?? c.label}</T></>

/** One database machine: the drum, its name and role, and what sits beside the data. */
export function DbCopy({ r, copy, d, bare }: { r: Rect; copy: Copy; d: Draw; /** a tag stands where the role would be */ bare?: boolean }) {
  const { f } = d, w = Math.min(42, r.w * .36), extra = d.contents.filter(c => ['jobs', 'outbox'].includes(c.id)), x = r.x + w + (r.w < 95 ? 6 : 9), pw = r.x + r.w - x - (r.w < 95 ? 0 : 2)
  const lead = extra.length > 0 && copy.role === 'leader'
  return <><Drum x={r.x} y={r.y + 3} w={w} h={r.h - 6} />
    {lead ? <><T x={x} y={r.y + 11} f={f} a="start" cls="t" w={650}>{copy.name}{pw > 62 && <tspan className="t2" fontWeight={450} dx={4}>{copy.role}</tspan>}</T>{extra.map((c, i) => { const q = { x, y: r.y + 16 + i * 19.5, w: pw, h: 17 }; return <g key={c.id}>{d.content(c, q, <Pill r={q} c={c} f={f} />)}</g> })}</>
      : <><T x={x} y={r.y + r.h / 2 - 2} f={f} a="start" cls="t" w={650}>{copy.name ?? copy.id}</T><T x={x} y={r.y + r.h / 2 + 14} f={f} a="start" cls="t2">{bare ? '' : copy.role}</T></>}</>
}

export function Database({ d }: { d: Draw }) {
  const { r, f, contents } = d, n = contents.length, cols = r.w > 200 && n > 4 ? 2 : r.w > 250 && n > 3 ? 2 : 1, rows = Math.ceil(n / cols), e = Math.min(r.w * .16, r.h * .16, 16)
  const step = Math.min(38, (r.h - e * 2 - 30) / rows), top = r.y + e * 2 + 6 + (r.h - e * 3 - 6 - step * rows) / 2, cw = (r.w - 20) / cols
  return <><Drum {...r} />{contents.map((c, i) => {
    const col = Math.floor(i / rows), q = { x: r.x + 10 + col * cw + 3, y: top + (i % rows) * step + 2, w: cw - 6, h: step - 5 }
    return <g key={c.id}>{d.content(c, q, <>{c.added ? <rect {...q} width={q.w} height={q.h} rx={3} className="g-inset" /> : i % rows > 0 && <line x1={q.x} x2={q.x + q.w} y1={q.y - 2.5} y2={q.y - 2.5} className="g-rule" />}<T x={q.x + q.w / 2} y={q.y + q.h / 2 + 4.5 * f} f={f} s={r.w > 150 ? 13.5 : 12.5} cls={c.added ? 't-added' : 't-on'} w={c.added ? 600 : 500}>{c.label}</T></>)}</g>
  })}</>
}

/** The first machine, cut open: memory above, disk below. */
function OpenServer({ d }: { d: Draw }) {
  const { r, f, contents } = d, mem = contents.filter(c => c.store === 'memory'), disk = contents.filter(c => c.store === 'disk'), p = 12, mh = (r.h - p * 3) * .62, dh = r.h - p * 3 - mh, my = r.y + p, dy = my + mh + p, w = r.w - p * 2, x = r.x + p
  const rowH = Math.min(38, (mh - 30) / mem.length)
  return <><Case {...r} d={12} rx={4} />
    <rect x={x} y={my} width={w} height={mh} rx={3} fill={d.dots} className="g-mem" /><T x={x + 10} y={my + 18} f={f} a="start" cls="t2 halo">Memory</T>
    {mem.map((c, i) => { const q = { x: x + 9, y: my + 27 + i * rowH, w: w - 18, h: rowH - 7 }; return <g key={c.id}>{d.content(c, q, <><rect {...q} width={q.w} height={q.h} rx={3} className="g-chip" /><T x={q.x + q.w / 2} y={q.y + q.h / 2 + 4.5 * f} f={f} s={13.5} cls="t" w={500}>{c.label}</T></>)}</g> })}
    <rect x={x} y={dy} width={w} height={dh} rx={3} className="g-solid" /><T x={x + 10} y={dy + 18} f={f} a="start" cls="t-on dim">Disk</T>
    {disk.map((c, i) => { const q = { x: x + 9, y: dy + 24 + i * 28, w: w - 18, h: dh - 30 }; return <g key={c.id}>{d.content(c, q, <><line x1={q.x} x2={q.x + q.w} y1={q.y} y2={q.y} className="g-rule" /><T x={q.x + q.w / 2} y={q.y + q.h / 2 + 5 * f} f={f} s={13.5} cls="t-on" w={500}>{c.label}</T></>)}</g> })}</>
}

/** As many machines as the site really has. The dark foot of each is its disk. */
export function Rack({ r, count, d }: { r: Rect; count: number; d: Draw }) {
  const cols = count <= 6 ? (r.w > r.h * 1.6 ? 3 : 2) : 14, rows = Math.ceil(count / cols), g = count <= 6 ? 8 : 2.6, w = (r.w - g * (cols + 1)) / cols, h = (r.h - g * (rows + 1)) / rows
  const m = d.mark, from = m ? Math.max(0, Math.min((rows - 1) * cols, count - m.count)) : 0
  return <><Case {...r} />{Array.from({ length: count }, (_, i) => {
    const x = r.x + g + (i % cols) * (w + g), y = r.y + g + Math.floor(i / cols) * (h + g), foot = count <= 6 ? h * .26 : Math.max(4, h * .24)
    return <g key={i} className={i < (d.lost ?? 0) ? 'unit lost' : m && i >= from && i < from + m.count ? `unit marked st-${m.state}` : 'unit'}><rect x={x} y={y} width={w} height={h} rx={count <= 6 ? 2.5 : 1} fill={count <= 6 ? d.dots : undefined} className={count <= 6 ? 'g-unit g-mem' : 'g-unit'} /><rect x={x} y={y + h - foot} width={w} height={foot} rx={count <= 6 ? 2.5 : 1} className="g-foot" />{i < (d.lost ?? 0) && <path d={`M${x + w * .2} ${y + h * .2}L${x + w * .8} ${y + h * .8}M${x + w * .8} ${y + h * .2}L${x + w * .2} ${y + h * .8}`} className="g-x" />}</g>
  })}</>
}
export function Modules({ r, c, d }: { r: Rect; c: Content; d: Draw }) {
  return <>{d.content(c, { x: r.x, y: r.y - 5, w: r.w, h: 10 }, <g className={c.added ? 'g-mod is-added' : 'g-mod'}>{[1, 2, 3, 4].map(i => <line key={i} x1={r.x + r.w * i / 5} x2={r.x + r.w * i / 5} y1={r.y - 4} y2={r.y + r.h + 3} />)}</g>)}</>
}
export const Balancer = ({ r }: { r: Rect }) => {
  const tall = r.h > r.w, n = tall ? 3 : 5, cx = r.x + r.w / 2, cy = r.y + r.h / 2
  return <><Case {...r} />{Array.from({ length: n }, (_, i) => { const t = (i + 1) / (n + 1); return <path key={i} className="g-line" d={tall ? `M${r.x + 5} ${cy}C${cx} ${cy} ${cx - 3} ${r.y + r.h * t} ${r.x + r.w - 5} ${r.y + r.h * t}` : `M${cx} ${r.y + 4}C${cx} ${cy} ${r.x + r.w * t} ${cy - 2} ${r.x + r.w * t} ${r.y + r.h - 4}`} /> })}<circle cx={tall ? r.x + 6 : cx} cy={tall ? cy : r.y + 5} r={3} className="g-solid" /></>
}
export const Cache = ({ r, d }: { r: Rect; d: Draw }) => {
  const n = Math.max(1, Math.round(r.h / 22)), h = (r.h - 5 * (n + 1)) / n
  return <><Case {...r} /><rect x={r.x + 3} y={r.y + 3} width={r.w - 6} height={r.h - 6} rx={2} fill={d.dots} className="g-mem" />{r.h > 30 && Array.from({ length: n }, (_, i) => <rect key={i} x={r.x + 9} y={r.y + 5 + i * (h + 5) + h * .25} width={(r.w - 18) * [.9, .6, .8, .5, 1, .7, .55][i % 7]} height={Math.max(4, h * .4)} rx={1.5} className="g-chip" />)}</>
}
export const Shards = ({ r, count = 100 }: { r: Rect; count?: number }) => {
  const cols = count > 10 ? 20 : 4, rows = count / cols, w = r.w / cols, h = r.h / rows
  return <><path d={`M${r.x} ${r.y}l5 -5H${r.x + r.w + 5}V${r.y + r.h - 5}l-5 5V${r.y}z`} className="g-side" />{Array.from({ length: count }, (_, i) => <rect key={i} x={r.x + (i % cols) * w + .7} y={r.y + Math.floor(i / cols) * h + .7} width={w - 1.4} height={h - 1.4} rx={.8} className="g-solid flat" />)}</>
}

export function Glyph({ part, d }: { part: MapPart; d: Draw }) {
  const { r } = d, { x, y, w, h } = r, cx = x + w / 2, cy = y + h / 2, X = (t: number) => x + w * t, Y = (t: number) => y + h * t
  switch (part.kind) {
    case 'servers': return d.big ? <OpenServer d={d} /> : <Rack r={r} count={d.count} d={d} />
    case 'database': return <Database d={d} />
    case 'balancer': return <Balancer r={r} />
    case 'cache': return <Cache r={r} d={d} />
    case 'shards': return <Shards r={r} count={part.id === 'activity' ? 100 : 8} />
    case 'browser': return <>{[2, 1, 0].map(i => <g key={i} transform={`translate(${i * 5} ${-i * 5})`}><rect x={x} y={y + 8} width={w - 10} height={h - 8} rx={5} className="g-paper" />{i === 0 && <><path d={`M${x} ${y + 21}h${w - 10}`} className="g-line" />{[7, 14, 21].map(k => <circle key={k} cx={x + k} cy={y + 14.5} r={1.8} className="g-dot" />)}{[0, 1, 2].map(a => [0, 1, 2, 3, 4, 5].map(b => <circle key={`${a}${b}`} cx={x + (w - 10) * (.17 + b * .133)} cy={y + 21 + (h - 21) * (.27 + a * .24)} r={Math.min(3.4, w * .035)} className={a === 1 && b === 3 ? 'g-seat on' : 'g-seat'} />))}</>}</g>)}</>
    case 'partners': return <>{[1, 0].map(i => <rect key={i} x={x + i * 6} y={y + 5 - i * 5} width={w - 6} height={h - 5} rx={4} className="g-paper" />)}{line(`M${X(.3)} ${Y(.42)}l-7 7l7 7M${X(.58)} ${Y(.42)}l7 7l-7 7`, 'g-line strong')}</>
    case 'card': return <><rect {...r} width={w} height={h} rx={6} className="g-paper" /><rect x={x} y={Y(.22)} width={w} height={h * .19} className="g-dark" />{line(`M${X(.12)} ${Y(.74)}h${w * .3}M${X(.7)} ${Y(.74)}h${w * .17}`, 'g-line strong')}</>
    case 'mail': return <><rect {...r} width={w} height={h} rx={4} className="g-paper" />{line(`M${x + 2} ${y + 3}L${cx} ${Y(.6)}L${x + w - 2} ${y + 3}`, 'g-line strong')}</>
    case 'cdn': return <>{[1, .68, .36].map(k => <path key={k} d={`M${cx - w / 2 * k} ${y + h}A${w / 2 * k} ${h * k} 0 0 1 ${cx + w / 2 * k} ${y + h}`} className={k === 1 ? 'g-face' : 'g-line'} />)}{line(`M${x - 3} ${y + h}h${w + 6}`, 'g-line strong')}{[12, 42, 74, 106, 138, 168].map((a, i) => { const t = a * Math.PI / 180; return <rect key={a} x={cx - Math.cos(t) * w / 2 - 4.5} y={y + h - Math.sin(t) * h - 4.5} width={9} height={9} rx={1.5} className={i % 2 ? 'g-chip' : 'g-chip'} /> })}</>
    case 'files': return <><Case {...r} />{[0, 1, 2, 3].map(i => [0, 1].map(j => { const a = x + 5 + i * (w - 6) / 4, b = y + 5 + j * (h - 6) / 2, ww = (w - 6) / 4 - 4, hh = (h - 6) / 2 - 4; return <g key={`${i}${j}`}><rect x={a} y={b} width={ww} height={hh} rx={1.5} className="g-solid flat" /><path d={`M${a + 2} ${b + hh - 3}l${ww * .3} ${-hh * .4}l${ww * .2} ${hh * .2}l${ww * .15} ${-hh * .15}l${ww * .2} ${hh * .35}z`} className="g-cut" /></g> }))}</>
    case 'collector': return <><Case {...r} />{[.12, .3, .5, .7, .88].map(t => <path key={t} d={`M${x} ${Y(t)}C${X(.5)} ${Y(t)} ${X(.45)} ${cy} ${X(.8)} ${cy}`} className="g-line" />)}<rect x={X(.78)} y={cy - 9} width={w * .22} height={18} className="g-solid flat" /></>
    case 'coordinator': return <><Case {...r} />{line(`M${X(.14)} ${cy}H${X(.86)}`, 'g-line strong')}{[.14, .38, .62, .86].map((t, i) => <circle key={t} cx={X(t)} cy={cy} r={6} className={i < 2 ? 'g-solid' : 'g-chip'} />)}</>
    case 'workers': return <>{[0, 1, 2].map(i => { const ww = (w - 12) / 3, a = x + i * (ww + 6); return <g key={i}><Case x={a} y={y} w={ww} h={h} d={4} /><circle cx={a + ww / 2} cy={Y(.36)} r={ww * .26} className="g-chip" /><path d={`M${a + ww / 2} ${Y(.36)}v${-ww * .18}M${a + ww / 2} ${Y(.36)}h${ww * .14}`} className="g-line" /><path d={`M${a + 4} ${Y(.74)}h${ww - 8}`} className="g-line strong" /></g> })}</>
    case 'relay': return <><circle cx={cx} cy={cy} r={w / 2} className="g-face" />{line(`M${cx} ${y + 5}V${y + h - 6}m-4 -4l4 4l4 -4`, 'g-line strong')}</>
    case 'log': { const n = 13, cw = w / n; return <><rect {...r} width={w} height={h} rx={2} className="g-face" />{Array.from({ length: n }, (_, i) => <rect key={i} x={x + i * cw + 1.5} y={y + 3} width={cw - 3} height={h - 6} className="g-solid flat" opacity={.2 + .8 * (i / n) ** 1.3} />)}</> }
    case 'index': return <><Case {...r} />{[0, 1, 2, 3].map(i => <g key={i}><rect x={x + 7} y={y + 8 + i * (h - 12) / 4} width={w * [.3, .22, .34, .26][i]} height={4.5} className="g-solid flat" /><path d={`M${X(.5)} ${y + 10 + i * (h - 12) / 4}h${w * .1}`} className="g-line" />{Array.from({ length: [3, 1, 2, 3][i] }, (_, k) => <circle key={k} cx={X(.68) + k * 9} cy={y + 10 + i * (h - 12) / 4} r={2.6} className="g-solid flat" />)}</g>)}</>
    case 'reports': return <><Case {...r} />{[.35, .55, .42, .75, .62, .9].map((t, i) => <rect key={i} x={x + 8 + i * (w - 14) / 6} y={y + h - 6 - (h - 14) * t} width={(w - 14) / 6 - 4} height={(h - 14) * t} className="g-solid flat" />)}</>
    case 'queue': return <><rect {...r} width={w} height={h} rx={3} className="g-face" />{Array.from({ length: 24 }, (_, i) => { const row = Math.floor(i / 8), k = i % 8, t = row % 2 ? 7 - k : k; return <circle key={i} cx={x + 10 + t * (w - 20) / 7} cy={y + h * (.22 + row * .28)} r={3.2} className={i > 20 ? 'g-solid flat' : 'g-dot'} /> })}{line(`M${x + 4} ${Y(.36)}H${X(.86)}M${X(.14)} ${Y(.64)}H${x + w - 4}`)}</>
    case 'target': return <><circle cx={cx} cy={cy} r={w / 2} className="g-face" /><circle cx={cx} cy={cy} r={w * .3} className="g-line" /><circle cx={cx} cy={cy} r={w * .12} className="g-solid" /></>
    case 'clock': return <><circle cx={cx} cy={cy} r={w / 2} className="g-face" />{line(`M${cx} ${cy - w * .3}V${cy}L${cx + w * .22} ${cy + w * .12}`, 'g-line strong')}</>
    case 'key': return <><circle cx={cx} cy={cy} r={w / 2} className="g-face" /><circle cx={cx - 4} cy={cy} r={3.2} className="g-line strong" />{line(`M${cx - .8} ${cy}h8v3.5m-3 -3.5v2.5`, 'g-line strong')}</>
    case 'door': return <><rect {...r} width={w} height={h} rx={3} className="g-face" />{line(`M${X(.24)} ${Y(.25)}c-7 0 -1 10 -8 10c7 0 1 10 8 10M${X(.76)} ${Y(.25)}c7 0 1 10 8 10c-7 0 -1 10 -8 10`, 'g-line strong')}{[.38, .5, .62].map(t => <circle key={t} cx={X(t)} cy={cy} r={2.6} className="g-solid flat" />)}</>
    case 'backups': return <><rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} rx={2} className="g-vault" />{[0, 1, 2].map(i => <Drum key={i} x={x + 5 + i * (w - 8) / 3} y={y + 7} w={(w - 8) / 3 - 4} h={h - 14} />)}</>
    case 'release': return <><Case {...r} />{[.14, .3, .52, .86].map((t, i) => <rect key={i} x={x + 6 + i * (w - 9) / 4} y={y + h - 6 - (h - 12) * t} width={(w - 9) / 4 - 3} height={(h - 12) * t} className={i ? 'g-chip' : 'g-solid flat'} />)}</>
    case 'service': return <><Case {...r} />{[0, 1, 2, 3, 4].map(i => <g key={i}><rect x={x + 5 + i * (w - 6) / 5} y={y + 5} width={(w - 6) / 5 - 4} height={h - 10} rx={1} className="g-unit" /><rect x={x + 5 + i * (w - 6) / 5} y={y + h - 15} width={(w - 6) / 5 - 4} height={10} rx={1} className="g-foot" /></g>)}</>
    case 'control': return <><Case {...r} />{[.2, .4, .6, .8].map((t, i) => <g key={t}><path d={`M${X(t)} ${y + 9}V${y + h - 9}`} className="g-line" /><rect x={X(t) - 5} y={Y([.3, .55, .22, .6][i])} width={10} height={7} rx={1.5} className="g-solid flat" /></g>)}</>
    case 'laptop': return <><rect x={x + 7} y={y} width={w - 14} height={h - 10} rx={3} className="g-paper" /><path d={`M${x} ${y + h}l7 -9h${w - 14}l7 9z`} className="g-paper" />{line(`M${x + 15} ${y + 11}l6 5l-6 5m10 0h10`, 'g-line strong')}</>
    case 'badge': return <><rect {...r} width={w} height={h} rx={4} className="g-paper" /><circle cx={cx} cy={Y(.36)} r={6.5} className="g-dark" /><path d={`M${cx - 13} ${Y(.8)}a13 11 0 0 1 26 0z`} className="g-dark" /></>
    case 'package': return <><path d={`M${cx} ${y}L${x + w} ${Y(.25)}V${Y(.76)}L${cx} ${y + h}L${x} ${Y(.76)}V${Y(.25)}z`} className="g-paper" />{line(`M${x} ${Y(.25)}L${cx} ${Y(.5)}L${x + w} ${Y(.25)}M${cx} ${Y(.5)}V${y + h}`)}</>
    case 'loop': { const q = w * .4; return <><circle cx={cx} cy={cy} r={w / 2} className="g-face" /><path d={`M${cx + q * .7} ${cy - q * .55}A${q * .85} ${q * .85} 0 1 0 ${cx + q * .85} ${cy + 2}`} className="g-line heavy" /><path d={`M${cx + q * .28} ${cy - q * .62}h${q * .52}v${-q * .5}`} className="g-line heavy" /></> }
    case 'record': return <><Case {...r} />{[0, 1, 2, 3, 4].map(i => <g key={i}><circle cx={x + 10} cy={y + 8 + i * (h - 14) / 4.2} r={2.2} className="g-solid flat" /><path d={`M${x + 18} ${y + 8 + i * (h - 14) / 4.2}h${w * [.5, .62, .4, .58, .3][i]}`} className="g-line strong" /></g>)}</>
    case 'workspace': return <><rect {...r} width={w} height={h} rx={3} fill={d.dots} className="g-mem" />{line(`M${X(.2)} ${Y(.32)}l8 7l-8 7M${X(.42)} ${Y(.62)}h${w * .3}`, 'g-line heavy')}</>
    case 'gateway': return <><Case {...r} />{[.2, .32, .68, .8].map(t => <path key={t} d={`M${X(t)} ${y + 6}V${y + h - 6}`} className="g-line strong" />)}<circle cx={cx} cy={cy - 4} r={5} className="g-line heavy" />{line(`M${cx} ${cy + 1}v11m0 -4h5`, 'g-line heavy')}</>
  }
}
