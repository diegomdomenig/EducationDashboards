import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Button, Figure, Legend, prefersReducedMotion, Segmented, useColors, useFrameLoop, useWidth } from '@/ui'
import { ANA, ask, FAN, ORDERS, QUESTIONS, year, type Q, type Sort } from './model'
import './indexes.css'

const PAGES = Math.ceil(ORDERS / FAN), n0 = (n: number) => n.toLocaleString('en-GB'), MOVE = .9, PAD = 4
const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }), when = (t: number) => DATE.format(Date.UTC(2026, 0, 1) + t * 864e5)

export function TwoOrders() {
  const data = useMemo(year, []), [sort, setSort] = useState<Sort>('bt'), [q, setQ] = useState<Q>('hour'), [k, setK] = useState(0), [u, setU] = useState(1)
  const now = useMemo(() => ask(data, sort, q), [data, sort, q]), was = useMemo(() => ask(data, sort === 'bt' ? 'tb' : 'bt', q), [data, sort, q])
  const [root, full] = useWidth(790), stacked = full < 640, AROUND = stacked ? 2 : 4
  const [ref, w] = useWidth(530), C = useColors(), canvas = useRef<HTMLCanvasElement>(null)
  const cols = Math.round(w / (w < 420 ? 9 : 12.4)), c = (w - 2 * PAD + 2) / cols, H = Math.ceil(PAGES / cols) * c - 2 + 2 * PAD
  const loop = useFrameLoop<HTMLDivElement>(dt => setU(v => Math.min(1, v + dt / MOVE)), u < 1)
  const at = now.at[k], page = Math.floor(at / FAN), start = Math.max(0, Math.min(ORDERS - 2 * AROUND - 1, at - AROUND))

  useEffect(() => {
    const el = canvas.current!, g = el.getContext('2d', { willReadFrequently: true })!, r = devicePixelRatio || 1, e = u * u * (3 - 2 * u), s = c - 2
    el.width = w * r; el.height = H * r; g.scale(r, r)
    const xy = (p: number) => [PAD + p % cols * c, PAD + Math.floor(p / cols) * c] as const
    /* One path for each shade: drawing the cells one by one is slow while they move. */
    const cells = (color: string, alpha: number, has: (p: number) => boolean) => { if (!alpha) return; g.globalAlpha = alpha; g.fillStyle = color; g.beginPath(); for (let p = 0; p < PAGES; p++) if (has(p)) g.roundRect(...xy(p), s, s, 2); g.fill() }
    cells(C.neutral, .45, () => true)
    cells(C.s2, .5, p => was.read.has(p) && now.read.has(p))
    cells(C.s2, .5 * (1 - e), p => was.read.has(p) && !now.read.has(p))
    cells(C.s2, .5 * e, p => now.read.has(p) && !was.read.has(p))
    g.globalAlpha = 1; g.fillStyle = C.s1
    now.ids.forEach((id, i) => { const [x0, y0] = xy(Math.floor(was.at[was.ids.indexOf(id)] / FAN)), [x1, y1] = xy(Math.floor(now.at[i] / FAN)); g.beginPath(); g.roundRect(x0 + (x1 - x0) * e, y0 + (y1 - y0) * e, s, s, 2); g.fill() })
    if (u === 1) { const [x, y] = xy(page); g.strokeStyle = C.ink; g.lineWidth = 2; g.beginPath(); g.roundRect(x - 2.5, y - 2.5, s + 5, s + 5, 4); g.stroke() }
  }, [now, was, u, w, C, page])

  const flip = (s: Sort) => { if (s === sort) return; setSort(s); setK(0); setU(prefersReducedMotion() ? 1 : 0) }
  const entry = (i: number) => { const id = data.sorted[sort][i], o = data.orders[id], hit = now.ids.includes(id), who = <span key="b">{o.buyer === ANA ? 'Ana' : `buyer ${n0(o.buyer)}`}</span>, t = <span key="t">{when(o.t)}</span>
    return <li key={i} className={hit ? 'hit' : ''}>{sort === 'bt' ? [who, t] : [t, who]}</li> }
  return <Figure title="The same orders, sorted in two ways" illustrative="Computed from invented orders"
    controls={<><Segmented label="Index sorted by" value={sort} onChange={flip} options={[{ value: 'bt', label: 'Buyer, then time' }, { value: 'tb', label: 'Time, then buyer' }]} />
      <Segmented label="Question" value={q} onChange={v => { setQ(v); setK(0); setU(1) }} options={(Object.keys(QUESTIONS) as Q[]).map(value => ({ value, label: QUESTIONS[value].label }))} /></>}
    caption="Swap the columns for each question. A good order gathers the blue pages into one stretch, and the orange disappears. The list shows the entries around one answer, in the order of the index.">
    <div ref={root}><dl className="ix-read" aria-live="polite">
      <div className="big"><dt>index pages read, of {n0(PAGES)}</dt><dd>{n0(now.read.size)}</dd></div>
      <div><dt>orders wanted</dt><dd>{now.at.length}</dd></div>
      <div><dt>{now.stretches === 1 ? 'place' : 'separate places'}</dt><dd>{now.stretches}</dd></div>
    </dl></div>
    <div className={`ix-orders ${stacked ? 'stacked' : ''}`} ref={loop}>
      <div><Legend items={[{ label: 'holds an answer', color: 'var(--s1)' }, { label: 'read, nothing found', color: 'color-mix(in oklab, var(--s2) 55%, var(--surface))' }, { label: 'not read', color: 'color-mix(in oklab, var(--neutral) 55%, var(--surface))' }]} />
        <div ref={ref}><canvas ref={canvas} style={{ width: w, height: H, display: 'block' }} role="img" aria-label={`${PAGES} index pages. ${now.read.size} are read and ${now.found.size} hold an answer.`} /></div></div>
      <div className="ix-lens">
        <p><b>Inside page {n0(page + 1)}</b><span>answer {k + 1} of {now.at.length}</span></p>
        <ol>{Array.from({ length: 2 * AROUND + 1 }, (_, i) => entry(start + i))}</ol>
        <Button onClick={() => setK((k + 1) % now.at.length)}>Next answer<ArrowRight size={15} /></Button>
      </div>
    </div>
  </Figure>
}
