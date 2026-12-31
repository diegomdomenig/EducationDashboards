import { useEffect, useMemo, useRef, useState } from 'react'
import { FastForward, Search } from 'lucide-react'
import { Button, Figure, prefersReducedMotion, rng, Slider, useColors, useFrameLoop, useWidth } from '@/ui'
import { descend, PAGE, RANDOM, STREAM, tablePages } from './model'
import './indexes.css'

const STEP = .8, SLOWED = STEP / RANDOM, STRIP = 28
const n0 = (n: number) => Math.round(n).toLocaleString('en-GB')
const span = (s: number) => { const [v, u] = s >= 1 ? [s, 's'] : s >= 1e-3 ? [s * 1e3, 'ms'] : [s * 1e3, 'ms']; return `${+v.toPrecision(v < .1 ? 1 : 2)} ${u}` }
const clamp = (v: number) => Math.max(0, Math.min(1, v)), ease = (v: number) => { const x = clamp(v); return x * x * (3 - 2 * x) }

/** How many table pages one mark stands for, and how large the marks are. Small tables get large marks. */
function field(pages: number, W: number, H: number) {
  const max = Math.floor(W / 4) * Math.floor(H / 4)
  let k = 1; for (const m of [1, 10, 100, 1e3, 1e4]) for (const f of [1, 2, 5]) if (pages / k > max) k = m * f
  const marks = Math.ceil(pages / k); let cols = 1
  const size = (n: number) => Math.min(W / n, H / Math.ceil(marks / n))
  if (marks < 400) { for (let n = 2; n <= marks; n++) if (size(n) > size(cols)) cols = n } else while (Math.ceil(marks / cols) * W / cols > H) cols++
  const c = marks < 400 ? size(cols) : W / cols
  return { k, marks, c, cols, s: c - Math.min(4, Math.max(.9, c * .16)) }
}

export function FivePages() {
  const [exp, setExp] = useState(8), rows = 10 ** exp, [draw, setDraw] = useState({ key: .61803399, row: .4142, col: .81 }), dice = useRef(rng(1972))
  const key = Math.max(1, Math.ceil(draw.key * rows)), path = useMemo(() => descend(rows, key), [rows, key]), n = path.length, end = n + 1
  const total = tablePages(rows), full = total * PAGE / STREAM, rate = RANDOM * STREAM / PAGE
  const [p, setP] = useState(end), [scan, setScan] = useState<number | null>(null), [run, setRun] = useState<'no' | 'search' | 'scan'>('no')
  const read = Math.min(total, scan ?? p * rate), show = full > 12 ? 10 : Math.max(2, full)
  /** Wall-clock time, so that “its real speed” holds on a slow machine too. */
  const clock = useRef(0), box = useFrameLoop<HTMLDivElement>(dt => {
    if (run === 'search') { const next = Math.min(end, p + dt / STEP); setP(next); if (next === end) setRun('no') }
    if (run === 'scan') { const t = performance.now(), real = Math.min(.5, (t - (clock.current || t)) / 1000); clock.current = t; const next = Math.min(total, read + real / show * total); setScan(next); if (next === total) setRun('no') }
  }, run !== 'no')
  const [ref, w] = useWidth(790), C = useColors(), canvas = useRef<HTMLCanvasElement>(null)
  const narrow = w < 560, L = narrow ? 0 : w >= 776 ? w - 600 : 176, W = w - L, H = narrow ? 330 : 392, gap = Math.min(H / n, narrow ? 110 : 131), top = narrow ? 22 : 4, y = (d: number) => top + d * gap, fy = top + n * gap + (narrow ? 26 : 8), FH = (narrow ? 122 : 156) + H - n * gap
  const f = useMemo(() => field(total, W, FH), [total, W, FH])
  /* The found row lies in the right half, so the line to it stays clear of the scan's label. */
  const mark = Math.min(f.marks - 1, Math.floor(draw.row * Math.floor(f.marks / f.cols)) * f.cols + Math.floor((.48 + .5 * draw.col) * f.cols))
  const mx = L + (mark % f.cols + .5) * f.c, my = fy + (Math.floor(mark / f.cols) + .5) * f.c

  useEffect(() => {
    const el = canvas.current!, g = el.getContext('2d', { willReadFrequently: true })!, r = devicePixelRatio || 1
    el.width = W * r; el.height = FH * r; g.scale(r, r)
    const s = f.s, done = read / f.k
    const marks = (color: string, to: number, wide: (i: number) => number) => { g.fillStyle = color; g.beginPath(); for (let i = 0; i < to; i++) g.rect(i % f.cols * f.c, Math.floor(i / f.cols) * f.c, wide(i), s); g.fill() }
    marks(C.neutral, f.marks, () => s)
    marks(C.s2, Math.min(f.marks, Math.ceil(done)), i => Math.max(Math.min(1.5, s), Math.min(1, done - i) * s))
  }, [f, read, W, FH, C])

  const reset = (at: number) => { setP(at); setScan(null) }
  const search = () => { setDraw({ key: dice.current(), row: dice.current(), col: dice.current() }); if (prefersReducedMotion()) { reset(end); setRun('no') } else { reset(0); setRun('search') } }
  const finish = () => { if (run === 'search') setP(end); if (prefersReducedMotion()) setScan(total); else { clock.current = 0; setScan(read >= total ? 0 : read); setRun('scan') } }
  const opened = Math.min(end, Math.ceil(p - 1e-6)), speed = full / show
  const note = run === 'scan' || scan !== null ? speed === 1 ? 'The scan runs at its real speed.' : speed > 1 ? `The scan is shown ${n0(speed)} times faster than it is.` : `The scan is shown ${n0(1 / speed)} times slower than it is.` : `Shown ${n0(SLOWED)} times slower than it is.`

  return <Figure title="Finding one row in a large table" illustrative="Computed; sizes and speeds illustrative"
    controls={<><Slider label="Rows in the table" value={exp} min={3} max={9} onChange={v => { setExp(v); setP(descend(10 ** v, 1).length + 1); setScan(null); setRun('no') }} format={v => n0(10 ** v)} />
      <div className="ix-btns"><Button primary onClick={search}>{!narrow && <Search size={15} />}{narrow ? 'Look up another' : 'Look up another order'}</Button><Button onClick={finish} disabled={run === 'scan'}>{!narrow && <FastForward size={15} />}{narrow ? 'Finish the scan' : 'Let the scan finish'}</Button></div></>}
    caption="Each step opens one page and keeps one entry. Go from a thousand rows to a billion: the lookup grows from three pages to five. Then let the scan finish and wait for it.">
    <div className="ix-five"><div ref={box}><div ref={ref} className="ix-tree" style={{ height: fy + FH + (narrow ? 22 : 0) }}>
      <canvas ref={canvas} style={{ left: L, top: fy, width: W, height: FH }} aria-hidden />
      <svg width={w} height={fy + FH + (narrow ? 22 : 0)} role="img" aria-label={`Searching for order ${n0(key)}: ${path.map(o => `one of ${n0(o.pages)} pages, ${n0(o.before)} rows possible`).join('; ')}; then one row in the table.`}>
        {path.map((o, d) => {
          const seen = ease((p - d) / .3), pick = ease((p - d - .25) / .35), fall = ease((p - d - .55) / .45), slot = W / o.entries, x = L + o.pick * slot, sw = Math.max(3.5, slot - (slot > 6 ? 2 : 0)), yy = y(d), last = d === n - 1, NECK = 26
          const cx = x + sw / 2, by = yy + STRIP, ty = last ? my : y(d + 1), h = ty - by, reach = Math.max(1, o.before / o.entries), one = 300 ** (n - 1 - d), a = o.from + o.pick * one, text = last ? `order ${n0(key)}` : `${n0(a)} to ${n0(Math.min(rows, a + one - 1))}`, tw = text.length * 6.9
          const wide = sw > tw + 16, right = cx < L + W * .55, lx = wide ? cx - tw / 2 : right ? Math.min(x + sw + 9, w - tw) : Math.max(x - 9 - tw, L), each = o.entries > 60 ? 10 : 1, turn = fy - (narrow ? 24 : 6) - by - NECK
          return <g key={d}>
            {!last && fall > 0 && <><clipPath id={`ix-f${d}`}><rect x={0} y={by} width={w} height={h * fall} /></clipPath>
              <path clipPath={`url(#ix-f${d})`} d={`M${x} ${by} V${by + NECK} C${x} ${by + NECK + (h - NECK) * .6} ${L} ${ty - (h - NECK) * .6} ${L} ${ty} H${L + W} C${L + W} ${ty - (h - NECK) * .6} ${x + sw} ${by + NECK + (h - NECK) * .6} ${x + sw} ${by + NECK} V${by} Z`} fill="var(--s1)" opacity={.13} /></>}
            {last && fall > 0 && <path d={`M${cx} ${by} V${by + NECK} C${cx} ${by + NECK + turn * .7} ${mx} ${by + NECK + turn * .3} ${mx} ${by + NECK + turn} V${my}`} pathLength={1} strokeDasharray={`${fall} 2`} fill="none" stroke="var(--s1)" strokeWidth={2} />}
            <rect x={L} y={yy} width={W} height={STRIP} rx={5} fill="var(--sunken)" />
            <g opacity={seen}>
              <rect x={L} y={yy} width={W} height={STRIP} rx={5} fill="color-mix(in oklab, var(--s1) 30%, var(--surface))" />
              <path d={Array.from({ length: Math.ceil(o.entries / each) - 1 }, (_, i) => `M${L + (i + 1) * each * slot - (each * slot > 6 ? 1 : 0)} ${yy}v${STRIP}`).join('')} stroke="var(--surface)" strokeWidth={o.entries > 12 ? 1.4 : 2} />
            </g>
            <rect x={x} y={yy - 3} width={sw} height={STRIP + 6} rx={1.5} fill="var(--s1)" opacity={pick} />
            {pick > 0 && <text className="ix-range" opacity={pick} x={wide ? cx : right ? lx : lx + tw} y={by + 19} textAnchor={wide ? 'middle' : right ? 'start' : 'end'}>{text}</text>}
            <g opacity={.35 + .65 * seen}>{narrow
              ? <text className="ix-sub halo" x={0} y={yy - 7}><tspan className="ix-num">{n0(o.before)}</tspan> left, {d ? `1 of ${n0(o.pages)} pages` : 'top page'}, {o.entries} entries</text>
              : <><text className="ix-num" x={0} y={yy + 15}>{n0(o.before)}<tspan className="ix-sub"> possible</tspan></text><text className="ix-sub" x={0} y={yy + 34}>{d ? `1 of ${n0(o.pages)} pages` : 'the top page'}</text><text className="ix-sub" x={0} y={yy + 51}>{o.entries} entries</text></>}</g>
          </g>
        })}
        {p > n + .5 && <><rect x={mx - f.c / 2} y={my - f.c / 2} width={Math.max(3, f.s)} height={Math.max(3, f.s)} fill="var(--s1)" />{f.c < 24 && <circle cx={mx} cy={my} r={Math.max(9, f.c * .8)} fill="none" stroke="var(--s1)" strokeWidth={2} />}</>}
        {narrow ? <><path d={`M1.5 ${fy - 1}V${fy - 13}H8`} className="ix-front" /><text className="ix-sub" x={12} y={fy - 8}>scan: <tspan className="ix-num">{n0(read)}</tspan> {read === 1 ? 'page' : 'pages'}</text><text className="ix-sub" x={0} y={fy + FH + 17}><tspan className="ix-num">The table</tspan>, {n0(total)} pages{f.k > 1 ? `, ${n0(f.k)} per mark` : ''}</text></>
          : <><path d={`M${L - 22} ${fy + 2}H${L - 3}`} className="ix-front" /><text className="ix-sub" x={0} y={fy + 7}>scan: <tspan className="ix-num">{n0(read)}</tspan> {read === 1 ? 'page' : 'pages'}</text>
            <text className="ix-num" x={0} y={fy + 42}>The table</text><text className="ix-sub" x={0} y={fy + 61}>{n0(total)} pages</text><text className="ix-sub" x={0} y={fy + 78}>{f.k > 1 ? `each mark is ${n0(f.k)} pages` : 'each mark is one page'}</text></>}
      </svg>
    </div></div>
    <div className="ix-race">
      <div style={{ ['--c' as string]: 'var(--s1)' }}><b>{opened}{!narrow && <small> {opened === 1 ? 'page' : 'pages'}</small>}</b><p><i />{narrow ? 'pages with the index' : 'Read with the index'}{p >= end ? `, ${span(end * RANDOM)}${narrow ? '' : '. Found.'}` : ''}</p></div>
      <div style={{ ['--c' as string]: 'var(--s2)' }}><b>{n0(read)}{!narrow && <small> of {n0(total)} pages</small>}</b><p><i />{narrow ? `pages by the scan, which needs ${span(full)}` : `Read by the scan, which needs ${span(full)} in all`}</p></div>
      <p className="ix-note">{note} A page with many entries is divided into groups of ten.</p>
    </div></div>
  </Figure>
}
