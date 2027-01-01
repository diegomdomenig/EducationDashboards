import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { RotateCcw, Undo2 } from 'lucide-react'
import { Button, Figure, prefersReducedMotion, rng, Segmented, useColors, useWidth } from '@/ui'
import './reliability.css'

type View = 'none' | 'building' | 'organizer' | 'version' | 'both'
type Buy = { north: boolean; fresh: boolean; org: number; building: number; second: number; drop: number }
const RATE = 139, START = 30, LEVEL = 14.4, HEAD = 46, GAP = 8, FIELD = 300
const OTHERS = [14, 11, 10, 9, 8, 7, 7, 6, 5, 4, 4], VIEWS: { value: View; label: string }[] = [{ value: 'none', label: 'Together' }, { value: 'building', label: 'Building' }, { value: 'organizer', label: 'Organizer' }, { value: 'version', label: 'Version' }, { value: 'both', label: 'Organizer and version' }]
/** Purchases minute by minute from 13:50. The four combinations keep their exact shares, and the failing one is spread evenly over the buildings; everything else is drawn at random. */
const ALL: Buy[] = (() => {
  const r = rng(812), out: Buy[] = [], shares = [[true, true, .015], [true, false, .135], [false, true, .085], [false, false, .765]] as const, given = [0, 0, 0, 0]
  for (let m = 0; m < 150; m++) {
    const some: Buy[] = []
    let rest = RATE
    shares.forEach(([north, fresh, s], i) => { const k = i === 3 ? rest : Math.round(s * RATE * (m + 1)) - given[i], first = given[i]; given[i] += k; rest -= k
      for (let j = 0; j < k; j++) { let u = r() * 85, org = 0; if (!north) { while ((u -= OTHERS[org]) > 0 && org < 10) org++; org++ } some.push({ north, fresh, org, building: i ? Math.floor(r() * 3) : (first + j) % 3, second: m * 60 + Math.floor(r() * 60), drop: r() }) } })
    out.push(...some.sort((a, b) => a.second - b.second))
  }
  return out
})()
const clock = (min: number) => { const t = 13 * 60 + 50 + min; return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` }
const at = (s: number) => `${clock(Math.floor(s / 60))}:${String(s % 60).padStart(2, '0')}`
const pct = (k: number, n: number) => { const v = 100 * k / n; return v === 0 || v === 100 ? `${v}%` : `${v.toFixed(1)}%` }

/** Where each dot goes: groups are blocks whose area is their number of purchases, so every dot has the same room. */
function arrange(buys: Buy[], view: View, W: number, isNew: (b: Buy) => boolean) {
  const cols = view === 'building' ? 3 : view === 'organizer' || view === 'both' ? 12 : 1, rows = view === 'version' || view === 'both' ? 2 : 1, F = rows === 2 ? FIELD : FIELD + HEAD + 6
  const col = (b: Buy) => cols === 3 ? b.building : cols === 12 ? b.org : 0, line = (b: Buy) => rows === 2 && !isNew(b) ? 1 : 0
  const n = Array.from({ length: cols * rows }, () => 0), nc = Array(cols).fill(0), nr = Array(rows).fill(0)
  for (const b of buys) { n[line(b) * cols + col(b)]++; nc[col(b)]++; nr[line(b)]++ }
  const gap = cols === 12 ? (W < 500 ? 3 : 5) : GAP * 2, aw = W - gap * (cols - 1), tot = buys.length
  const cw = nc.map(v => aw * v / tot), cx = cw.map((_, i) => cw.slice(0, i).reduce((a, b) => a + b, 0) + gap * i)
  let p = Math.sqrt(aw * F / tot) * 1.1
  // the largest spacing at which the rows of blocks fit; the little height left over is shared out between the dots
  const need = (q: number) => nr.map((_, l) => Math.max(...cw.map((w, c) => Math.ceil(n[l * cols + c] / Math.max(1, Math.floor(w / q))) * q)))
  while (need(p).reduce((a, b) => a + b, 0) > F) p *= .995
  const raw = need(p), fill = Math.min(1.15, F / raw.reduce((a, b) => a + b, 0)), hs = raw.map(v => v * fill), ry = hs.map((_, l) => HEAD * (l + 1) + (l ? hs[0] + 6 : 0)), seen = Array(cols * rows).fill(0), pos = new Float32Array(buys.length * 2)
  buys.forEach((b, i) => { const c = col(b), l = line(b), k = seen[l * cols + c]++, tall = Math.ceil(n[l * cols + c] / Math.max(1, Math.floor(cw[c] / p))); pos[2 * i] = cx[c] + (Math.floor(k / tall) + .5) * p; pos[2 * i + 1] = ry[l] + (k % tall + .5) * p * fill })
  return { pos, p, cx, cw, ry, height: HEAD * 2 + 6 + FIELD + 4 }
}

const STEPS = [{ name: 'Check the hold', ms: 12 }, { name: 'Compute the price', ms: 3 }, { name: 'Reserve the payment', ms: 100 }, { name: 'Mark it sold', ms: 5 }]
function Trace({ buy }: { buy: Buy }) {
  const [ref, W] = useWidth(), L = W > 560 ? 150 : 128, w = W - L - 8, x = (ms: number) => L + ms / 120 * w
  let t = 0
  return <><h5>One failed purchase, {at(buy.second)}</h5><div ref={ref}><svg className="rt-svg" width={W} height={150} role="img" aria-label="Check the hold, 12 ms. Compute the price, 3 ms, error. Reserve the payment and mark it sold were never reached.">
    {STEPS.map((s, i) => { const from = t, y = i * 30; t += s.ms; const done = i < 2; return <g key={s.name}><text className="mark-label" x={0} y={y + 17} style={{ fontWeight: 500, opacity: done ? 1 : .7 }}>{s.name}</text>
      <rect x={x(from)} y={y + 4} width={Math.max(4, x(from + s.ms) - x(from))} height={18} rx={3} fill={i === 0 ? 'var(--ink-3)' : i === 1 ? 'var(--bad)' : 'none'} stroke={done ? 'none' : 'var(--line-2)'} strokeDasharray={done ? undefined : '4 3'} />
      <text className="mark-label" x={done ? x(from + s.ms) + 8 : i === 2 ? x(from) + 10 : x(from) - 10} y={y + 18} textAnchor={i === 3 ? 'end' : 'start'} style={{ fontWeight: done ? 600 : 400 }}>{i === 0 ? '12 ms' : i === 1 ? '3 ms, error' : 'never reached'}</text></g> })}
    {[0, 40, 80, 120].map(v => <text key={v} className="tick" x={x(v)} y={140} textAnchor={v === 120 ? 'end' : v ? 'middle' : 'start'}>{v}{v === 120 ? ' ms' : ''}</text>)}
  </svg></div></>
}

/** 1.5% of purchases fail while the fault lasts, 15 times what 99.9% permits. The last hour holds so many minutes of it. */
export function EveryServerGreen() {
  const [view, setView] = useState<View>('none'), [seen, setSeen] = useState<View[]>(['none']), [now, setNow] = useState(START), [back, setBack] = useState<number | null>(null), [pick, setPick] = useState<number | null>(null), [log, setLog] = useState(false), [runs, setRuns] = useState<number[]>([])
  const [box, W] = useWidth(), canvas = useRef<HTMLCanvasElement>(null), c = useColors(), cur = useRef<Float32Array | null>(null), raf = useRef(0)
  const buys = useMemo(() => ALL.slice(0, now * RATE), [now]), end = back ?? Infinity
  // once it has been taken back, the new version serves nobody
  const isNew = (b: Buy) => b.fresh && b.second < end * 60, failed = (b: Buy) => b.north && isNew(b)
  const grid = useMemo(() => arrange(buys, view, W, isNew), [buys, view, W, end])
  const failures = buys.filter(failed), burn = 15 * Math.max(0, Math.min(now, end) - Math.max(0, now - 60)) / 60, rings = burn >= LEVEL
  const last = useRef({ W, view, n: 0 })

  useLayoutEffect(() => {
    const el = canvas.current!, g = el.getContext('2d')!, dpr = Math.min(3, devicePixelRatio || 1), to = grid.pos, was = cur.current, same = was && last.current.W === W && !prefersReducedMotion() && (last.current.view !== view || last.current.n !== buys.length)
    const from = new Float32Array(to.length)
    for (let i = 0; i < to.length; i += 2) { const old = same && i < was!.length; from[i] = old ? was![i] : to[i]; from[i + 1] = old ? was![i + 1] : same ? -20 - 160 * buys[i / 2].drop : to[i + 1] }
    last.current = { W, view, n: buys.length }
    el.width = W * dpr; el.height = grid.height * dpr; cancelAnimationFrame(raf.current)
    const ok = `color-mix(in oklab, ${c['ink-3']} 52%, ${c.surface})`, small = grid.p * .36, big = grid.p * .56, pos = new Float32Array(to.length), bad = buys.map(failed)
    // thousands of dots a frame: stamping a small picture is far cheaper than drawing circles
    const stamp = (r: number, fill: string) => { const d = document.createElement('canvas'), q = d.getContext('2d')!; d.width = d.height = Math.ceil(2 * r * dpr) + 2; q.fillStyle = fill; q.beginPath(); q.arc(d.width / 2, d.width / 2, r * dpr, 0, 7); q.fill(); return d }
    const grey = stamp(small, ok), red = stamp(big, c.bad), put = (d: HTMLCanvasElement, i: number) => g.drawImage(d, pos[2 * i] - d.width / 2 / dpr, pos[2 * i + 1] - d.width / 2 / dpr, d.width / dpr, d.width / dpr)
    const draw = (k: number) => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, grid.height)
      for (let i = 0; i < buys.length; i++) { const d = buys[i].drop * .35, q = Math.max(0, Math.min(1, (k - d) / .65)), e = q * q * (3 - 2 * q), a = 2 * i; pos[a] = from[a] + (to[a] - from[a]) * e; pos[a + 1] = from[a + 1] + (to[a + 1] - from[a + 1]) * e; if (!bad[i]) put(grey, i) }
      for (let i = 0; i < buys.length; i++) if (bad[i]) put(red, i)
      if (pick !== null && buys[pick]) { g.strokeStyle = c.ink; g.lineWidth = 2; g.beginPath(); g.arc(pos[2 * pick], pos[2 * pick + 1], grid.p * .56 + 4, 0, 7); g.stroke() }
      cur.current = pos
    }
    if (!same) { draw(1); return }
    const t0 = performance.now(), tick = (t: number) => { const k = Math.min(1, (t - t0) / 1300); draw(k); if (k < 1) raf.current = requestAnimationFrame(tick) }
    draw(0); raf.current = requestAnimationFrame(tick)
  }, [grid, W, c, pick, back])
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const look = (v: View) => { setView(v); if (!seen.includes(v)) { setSeen([...seen, v]); if (!(v === 'both' && seen.includes('organizer') && seen.includes('version'))) setNow(now + 1) } }
  const open = (i: number) => { if (pick === null) setNow(now + 10); setPick(i) }
  const reset = () => { cur.current = null; setView('none'); setSeen(['none']); setNow(START); setBack(null); setPick(null); setLog(false) }
  const near = (e: React.MouseEvent) => { const q = canvas.current!.getBoundingClientRect(), mx = e.clientX - q.left, my = e.clientY - q.top; let best = -1, d = 16; buys.forEach((b, i) => { if (!failed(b)) return; const z = Math.hypot(grid.pos[2 * i] - mx, grid.pos[2 * i + 1] - my); if (z < d) { d = z; best = i } }); return best }
  const another = () => { const from = pick ?? Math.floor(buys.length * .4), i = buys.findIndex((b, i) => i > from && failed(b)); open(i >= 0 ? i : buys.findIndex(failed)) }
  const takeBack = () => { setBack(now + 2); setNow(now + 2); if (!runs.includes(now + 2)) setRuns([...runs, now + 2].sort((a, b) => a - b)) }
  const lost = (until: number) => ALL.filter(b => b.north && b.fresh && b.second < until * 60).length

  const rate = (f: (b: Buy) => boolean) => { const s = buys.filter(f); return pct(s.filter(failed).length, s.length) }
  const tag = (name: string, value: string, x: number, line = 0, right = false) => <div key={name} className={`rt-tag ${right ? 'r' : ''} ${value !== '0%' ? 'hot' : ''}`} style={{ top: grid.ry[line] - HEAD + 2, ...right ? { right: 0 } : { left: x } }}>{name}<b>{value}</b></div>
  const second = grid.cx[1] ?? 0, tight = W < 560
  const tags = view === 'none' ? [tag('Purchases that failed', rate(() => true), 0)]
    : view === 'building' ? [0, 1, 2].map(i => tag(`Building ${'ABC'[i]}`, rate(b => b.building === i), grid.cx[i]))
      : view === 'organizer' ? [tag('Northlight', rate(b => b.north), 0), tag('All other organizers', rate(b => !b.north), second, 0, tight)]
        : view === 'version' ? [tag('New version', rate(isNew), 0), tag('Old version', rate(b => !isNew(b)), 0, 1)]
          : [tag('Northlight, new', rate(b => b.north && isNew(b)), 0), tag('Others, new version', rate(b => !b.north && isNew(b)), second, 0, tight), tag('Northlight, old', rate(b => b.north && !isNew(b)), 0, 1), tag('Others, old version', rate(b => !b.north && !isNew(b)), second, 1, tight)]
  return <Figure title="Every server is healthy, and one purchase in 67 fails" illustrative="Simulated in your browser"
    controls={<Segmented label="Divide the purchases by" options={VIEWS} value={view} onChange={look} />}
    caption="Each dot is a purchase since 13:50. Divide them in different ways and watch where the red ones go. Take the new version back as soon as you know enough. Then reset, open a purchase and its log entry first, and compare the number of failures.">
    <div className="rt-servers"><div aria-hidden>{Array.from({ length: 84 }, (_, i) => <i key={i} />)}</div><span>84 of 84 servers healthy</span></div>
    <div className="rt-field" ref={box} style={{ height: grid.height }}><canvas ref={canvas} style={{ height: grid.height }} onClick={e => { const i = near(e); if (i >= 0) open(i) }} onMouseMove={e => { e.currentTarget.style.cursor = near(e) >= 0 ? 'pointer' : 'default' }} role="img" aria-label={`${buys.length} purchases, ${failures.length} failed. ${VIEWS.find(v => v.value === view)!.label}.`} />{tags}</div>
    <p className="rt-key"><span><i style={{ background: 'var(--bad)' }} />failed (select one to open it)</span><span><i style={{ background: 'color-mix(in oklab, var(--ink-3) 52%, var(--surface))' }} />worked</span>{(view === 'organizer' || view === 'both') && <span>Each narrow block is one organizer or a group of small ones</span>}</p>
    <div className="rt-live" aria-live="polite"><div><b>{clock(now)}</b>{back === null ? 'and still failing' : `failures ended at ${clock(back)}`}</div><div><b>{failures.length}</b>failed attempts so far</div>
      <div>Burn rate over the last hour: {burn.toFixed(1)}<div className={`rt-gauge ${rings ? 'on' : ''}`}><i style={{ width: `${Math.min(100, burn / 20 * 100)}%` }} /><u style={{ left: `${LEVEL / 20 * 100}%` }} /></div>{rings ? 'Above 14.4: the alarm for all purchases is ringing' : `The alarm rings at ${LEVEL}`}</div></div>
    <div className="rt-actions"><Button primary={back === null && (seen.includes('version') || seen.includes('both'))} disabled={back !== null} onClick={takeBack}><Undo2 size={15} />Take new version back, 2 min</Button>
      <Button onClick={another}>{pick === null ? 'Open a failure, 10 min' : 'Open another failure'}</Button>
      <Button disabled={pick === null || log} onClick={() => { setLog(true); setNow(now + 15) }}>Find its log entry, 15 min</Button><Button onClick={reset}><RotateCcw size={15} />Reset</Button></div>
    {runs.length > 0 && <p className="rt-runs">Your runs: {runs.map((t, i) => <span key={t}>{i ? ', ' : ''}ended at {clock(t)} with <b>{lost(t)}</b> failures</span>)}.</p>}
    {pick !== null && <div className="rt-one"><Trace buy={ALL[pick]} />{log && <div className="rt-log">{at(ALL[pick].second)} <b>error</b> in “compute the price”: <b>discount rule of type 'member' not known</b><br />organizer=northlight version=new building={'ABC'[ALL[pick].building]} purchase={48100 + pick}</div>}</div>}
  </Figure>
}
