import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Button, Figure, prefersReducedMotion, rng, Segmented, useColors, useFrameLoop, useWidth } from '@/ui'
import { LAYOUTS, PEAK, SHARDS, top, type Ask, type Key } from './model'
import './sharding.css'

type Show = 'stored' | 'writes' | Ask
const KEYS: { value: Key; label: string }[] = [{ value: 'visitor', label: 'Visitor' }, { value: 'date', label: 'Date' }, { value: 'event', label: 'Event' }, { value: 'both', label: 'Event and day' }]
const SHOWS: { value: Show; label: string }[] = [{ value: 'stored', label: 'Size' }, { value: 'writes', label: 'Writes' }, { value: 'live', label: 'Live screen' }, { value: 'bot', label: 'Bot check' }, { value: 'month', label: '30-day report' }]
const ASKS = [['live', 'Live screen'], ['bot', 'Bot check'], ['month', '30-day report']] as const
const DOT = 250, SKY = 17.5, SLOW = 3.4, TRIP = .55
const END = { stored: .5, writes: 6, ask: 4.2 }
const tb = (v: number) => v >= 10 ? `${v.toFixed(0)} TB` : v >= .1 ? `${v.toFixed(1)} TB` : `${Math.round(v * 1000)} GB`
const PIECE: Record<Key, string> = { visitor: 'a few MB', date: '750 GB', event: tb(LAYOUTS.event.largest), both: tb(LAYOUTS.both.largest) }
const rate = (v: number) => (+v.toPrecision(2)).toLocaleString('en')
/** Steps for a shard's write rate: at most `to` records a second gets `mix` percent of the strong end. */
const STEPS = [{ to: 0, mix: -1, label: 'none' }, { to: 1000, mix: 12, label: 'under 1,000/s' }, { to: 3000, mix: 45, label: 'to 3,000' }, { to: 10_000, mix: 75, label: 'to 10,000' }, { to: 1e9, mix: 100, label: 'above' }]
const DOTS = (() => { const r = rng(5); return Array.from({ length: 360 }, () => [r(), r(), r()] as const) })()
const COLS = Array.from({ length: SHARDS }, (_, i) => i).sort((p, q) => (p % 10 + Math.floor(p / 10)) - (q % 10 + Math.floor(q / 10)))

export function HundredShards() {
  const [key, setKey] = useState<Key>('event'), [show, setShow] = useState<Show>('stored'), [run, setRun] = useState(1), [playing, setPlaying] = useState(false), [done, setDone] = useState(0)
  const [box, W] = useWidth(860), cv = useRef<HTMLCanvasElement>(null), clock = useRef(0), c = useColors(), small = W < 600
  const heights = useRef([...LAYOUTS.event.stored]), stars = useRef([...LAYOUTS.event.star])
  const call = useRef<HTMLParagraphElement>(null), [label, setLabel] = useState([0, 0])
  const L = LAYOUTS[key], asked = show === 'stored' || show === 'writes' ? null : L.asks[show], mode = asked ? 'ask' : show as 'stored' | 'writes'
  const full = top(L.stored), busy = top(L.writes), n = asked?.length ?? 0
  /** When each asked shard has replied. One shard in a hundred is slow. */
  const replies = useMemo(() => { const r = rng(run * 7919 + 13); return Array.from({ length: SHARDS }, () => r() < .01 ? SLOW : 1 + r() * .55) }, [run])

  // Geometry: a ten by ten field seen at an angle. z is pixels per TB.
  const a = Math.min(27, (W - 12) / 20), b = a * .5, z = a * .32, H = Math.round(SKY * z + 20 * b + (small ? 42 : 24)), cx = W / 2, y0 = SKY * z + 12
  const spot = (i: number) => { const col = i % 10, row = Math.floor(i / 10); return [cx + (col - row) * a, y0 + (col + row + 1) * b] as const }
  const src = [small ? 10 : Math.max(16, cx - 9.2 * a), H - (small ? 32 : 16)] as const

  const draw = () => {
    const el = cv.current, g = el?.getContext('2d'); if (!el || !g) return
    const dpr = Math.min(2, devicePixelRatio || 1), t = clock.current, end = asked && asked.every(i => t >= replies[i] + TRIP)
    if (el.width !== Math.round(W * dpr) || el.height !== Math.round(H * dpr)) { el.width = Math.round(W * dpr); el.height = Math.round(H * dpr) }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H)
    const mix = (x: string, p: number, y = c.surface) => `color-mix(in oklab, ${x} ${p}%, ${y})`
    const set = new Set(asked), A = a * .84, B = b * .84, deep = mix(c.s1, 62, c.ink)
    const poly = (p: number[], fill: string) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fillStyle = fill; g.fill() }
    for (const i of COLS) {
      const [x, y] = spot(i), h = heights.current[i], star = Math.min(h, stars.current[i]), rest = h - star, up = y - h * z, hit = set.has(i), back = hit && !end && t >= replies[i] + TRIP
      const hue = hit ? c.s2 : c.s1, dim = mode === 'writes' ? .45 : asked && !hit ? .42 : back ? .5 : 1
      g.beginPath(); g.moveTo(x, y - B); g.lineTo(x + A, y); g.lineTo(x, y + B); g.lineTo(x - A, y); g.closePath(); g.fillStyle = c.sunken; g.fill()
      const block = (lo: number, hi: number, ink: string, p: number) => { const l = y - lo * z, u = y - hi * z
        poly([x - A, l, x, l + B, x, u + B, x - A, u], mix(ink, p * .76 * dim)); poly([x + A, l, x, l + B, x, u + B, x + A, u], mix(ink, p * dim)) }
      block(0, rest, hue, 82)
      const sum = L.pieces[i].reduce((q, v) => q + v, 0), scale = sum ? Math.min(1, rest / sum) : 0; let at = 0
      g.strokeStyle = c.surface; g.lineWidth = 1.1
      for (const p of L.pieces[i]) { at += p * scale; if (at < rest - .05 && p * scale * z > 2) { const u = y - at * z; g.beginPath(); g.moveTo(x - A, u); g.lineTo(x, u + B); g.lineTo(x + A, u); g.stroke() } }
      if (star * z > .3 && mode !== 'writes') block(rest, h, hit ? mix(c.s2, 62, c.ink) : deep, 100)
      let roof = mix(hue, (hit ? 70 : 36) * dim)
      if (mode === 'stored') roof = mix(deep, 82 * Math.min(1, star / .1), roof)
      if (mode === 'writes') { const s = STEPS.find(q => L.writes[i] <= q.to)!; roof = s.mix < 0 ? c.sunken : mix(c['seq-hi'], s.mix, c['seq-lo']) }
      poly([x, up - B, x + A, up, x, up + B, x - A, up], roof)
    }
    if (mode === 'writes') {
      g.fillStyle = c.ink; let k = 0
      const size = Math.max(1.1, a * .065)
      for (const i of COLS) {
        const m = Math.round(L.writes[i] / DOT), [x, y] = spot(i), from = 6, len = y - heights.current[i] * z - from
        const strong = key !== 'visitor' && i === busy ? .9 : .3
        for (let j = 0; j < m; j++, k++) {
          const [p, q, r] = DOTS[k % DOTS.length], f = (p + t * .34 * (.8 + .4 * r)) % 1, side = (q - .5) * A * 1.1
          g.globalAlpha = Math.min(1, f * 5) * strong; g.beginPath(); g.arc(x + side, from + f * len, size, 0, 7); g.fill()
        }
      }
      g.globalAlpha = 1
    } else if (asked) {
      const [sx, sy] = src, out = Math.min(1, t / .7), many = asked.length > 40
      const late = (i: number) => !end && t > 2.2 && t < replies[i] + TRIP
      for (const i of [...asked].sort((p, q) => +late(p) - +late(q))) {
        const [x, y] = spot(i), up = y - heights.current[i] * z, wait = late(i), back = t >= replies[i] + TRIP
        g.strokeStyle = wait ? c.ink : c.s2; g.lineWidth = wait ? 2 : many ? .8 : 1.6; g.globalAlpha = wait ? 1 : end ? (many ? .3 : .8) : back ? .15 : many ? .4 : .85
        g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + (x - sx) * out, sy + (up - sy) * out); g.stroke()
        if (wait) { g.beginPath(); g.moveTo(x, up - B); g.lineTo(x + A, up); g.lineTo(x + A, y); g.lineTo(x, y + B); g.lineTo(x - A, y); g.lineTo(x - A, up); g.closePath(); g.globalAlpha = .9; g.fillStyle = c.s2; g.fill(); g.globalAlpha = 1; g.stroke() }
        g.globalAlpha = 1
        const f = (t - replies[i]) / TRIP
        if (f > 0 && f < 1) { g.fillStyle = c.s2; g.beginPath(); g.arc(x + (sx - x) * f, up + (sy - up) * f, 3.4, 0, 7); g.fill() }
      }
      g.fillStyle = c.ink; g.beginPath(); g.arc(sx, sy, 6, 0, 7); g.fill()
    }
  }
  const loop = useFrameLoop<HTMLDivElement>(dt => {
    clock.current += dt
    let moving = false
    const ease = (from: number[], to: number[]) => from.map((v, i) => { const next = v + (to[i] - v) * Math.min(1, dt * 5); if (Math.abs(to[i] - next) < .004) return to[i]; moving = true; return next })
    heights.current = ease(heights.current, L.stored); stars.current = ease(stars.current, L.star)
    setDone(asked ? asked.filter(i => clock.current >= replies[i] + TRIP).length : 0); draw()
    if (!moving && clock.current >= END[mode]) setPlaying(false)
  }, playing)
  useEffect(draw)
  useLayoutEffect(() => { const e = call.current; if (e) setLabel([e.offsetWidth, e.offsetHeight]) }, [key, show, W])
  const start = (k: Key, s: Show) => {
    clock.current = 0; setDone(0); setRun(r => r + 1); setKey(k); setShow(s); setPlaying(true)
    if (prefersReducedMotion()) { clock.current = END.ask; heights.current = [...LAYOUTS[k].stored]; stars.current = [...LAYOUTS[k].star] }
  }

  const slow = asked?.filter(i => replies[i] === SLOW).length ?? 0, slowText = slow === 1 ? 'one slow shard' : `${slow} slow shards`
  const status = mode === 'stored' ? <><b>The musical takes 15 TB a year.</b> {key === 'event' ? 'It is one key, so all of it is on one shard.' : key === 'both' ? 'Its 365 days are placed one by one, so nearly every shard holds a little of it.' : 'Every shard holds a little of it.'}</>
    : mode === 'writes' ? <><b>{rate(PEAK)} records a second at peak.</b> {key === 'date' ? 'One shard receives all of them.' : key === 'visitor' ? `Every shard receives about ${rate(L.writes[busy])} of them.` : `The busiest shard receives ${rate(L.writes[busy])} of them.`}</>
    : done < n ? <><b>{done} of {n} {n === 1 ? 'reply' : 'replies'}.</b> {slow > 0 && done >= n - slow ? `Everything waits for ${slowText}.` : 'The answer is not complete yet.'}</>
    : n === 1 ? <><b>One shard asked, one reply.</b> The answer is complete.</>
    : <><b>All {n} replies are in.</b> {slow ? `The whole answer waited for ${slowText}.` : 'No shard was slow this time.'} At 1 slow reply in 100, {Math.round(100 * (1 - .99 ** n))}% of these questions meet a slow shard.</>
  const [head, sub] = asked ? [`Asks ${n} of 100 shards`, '']
    : mode === 'stored' ? key === 'event' ? [`Fullest: ${tb(L.stored[full])}`, `${tb(L.largest)} of it is the musical`] : key === 'visitor' ? ['Every shard: about 2.7 TB', ''] : [`Fullest: ${tb(L.stored[full])}`, 'average: 2.7 TB']
    : key === 'date' ? [`Busiest: ${rate(L.writes[busy])}/s`, 'today’s records; the rest get none'] : key === 'visitor' ? [`Every shard: about ${rate(L.writes[busy])}/s`, ''] : [`Busiest: ${rate(L.writes[busy])}/s`, `average: ${rate(PEAK / SHARDS)}/s`]
  // A line only where it singles out a shard that looks different.
  const target = mode === 'stored' && key === 'event' ? full : mode === 'writes' && (key === 'event' || key === 'date') ? busy : -1
  const [tx, ty] = target < 0 ? [0, 0] : [spot(target)[0], spot(target)[1] - L.stored[target] * z]
  const tones: [string, string][] = [['color-mix(in oklab, var(--s1) 62%, var(--ink))', 'the musical'], ['color-mix(in oklab, var(--s1) 70%, var(--surface))', key === 'date' ? 'other events, one layer for each date' : 'other events']]
  const cell = (k: Key, q: Ask) => LAYOUTS[k].asks[q].length
  const measures: { name: string; tight: string; is: Show[]; of: (k: Key) => string | number; short?: (k: Key) => string }[] = [
    ...ASKS.map(([q, name]) => ({ name, tight: `${name} asks`, is: [q] as Show[], of: (k: Key) => cell(k, q) })),
    { name: 'Busiest shard at peak', tight: 'Busiest, per second', is: ['writes'], of: k => `${rate(Math.max(...LAYOUTS[k].writes))}/s`, short: k => rate(Math.max(...LAYOUTS[k].writes)) },
    { name: 'Fullest shard', tight: 'Fullest shard', is: ['stored'], of: k => tb(Math.max(...LAYOUTS[k].stored)) },
    { name: 'Largest piece', tight: 'Largest piece', is: [], of: k => PIECE[k] },
  ]

  return <Figure title="The key decides where records go and who must answer" illustrative="Illustrative; layout is computed"
    caption="Keep one view and change the key, or keep the key and change the view. No key gives one shard for everything. Heights share one scale across keys. Dates are dealt out to the shards in turn; everything else is hashed."
    controls={<><Segmented label="Shard key" options={KEYS} value={key} onChange={k => start(k, show)} /><Segmented label="Show" options={SHOWS} value={show} onChange={s => start(key, s)} /></>}>
    <div ref={loop}><div ref={box} className="sh-field">
      <p className="sh-call" ref={call}><b>{head}</b>{sub && <span>{sub}</span>}</p>
      <canvas ref={cv} style={{ width: W, height: H }} role="img" aria-label={`A field of 100 shards with the key ${key}. The fullest stores ${tb(L.stored[full])}. ${asked ? `This question asks ${n} shards.` : `The busiest receives ${rate(L.writes[busy])} records a second.`}`} />
      {target >= 0 && <svg width={W} height={H} aria-hidden><path d={`M${small ? 30 : Math.min(label[0] - 12, tx - 8)},${small ? 1 : label[1] + 3} L${tx},${ty}`} /><circle cx={tx} cy={ty} r={3.5} /></svg>}
      {asked && <p className="sh-from" style={small ? { left: 0, bottom: 0 } : { right: W - src[0] + 13, bottom: H - src[1] - 11 }}>{show === 'bot' ? 'the bot check' : show === 'live' ? 'an organizer’s screen' : 'the report'}</p>}
    </div></div>
    <div className="sh-status"><p aria-live="polite">{status}</p>{mode !== 'stored' && <Button onClick={() => start(key, show)}><RotateCcw size={15} />{asked ? 'Ask again' : 'Replay'}</Button>}</div>
    <div className="sh-keyline">{mode === 'writes' ? <>{STEPS.map(s => <span key={s.label}><i style={{ background: s.mix < 0 ? 'var(--sunken)' : `color-mix(in oklab, var(--seq-hi) ${s.mix}%, var(--seq-lo))` }} />{s.label}</span>)}<span><i className="dot" />{DOT} records a second</span></>
      : <>{tones.map(([tone, name]) => <span key={name}><i style={{ background: tone }} />{name}</span>)}{asked && <span><i style={{ background: 'var(--s2)' }} />asked by this question</span>}</>}</div>
    {small ? <table className="sh-table tall"><thead><tr><th>Shards asked, load and size</th>{KEYS.map(k => <th key={k.value} className={k.value === key ? 'on' : undefined}>{k.label}</th>)}</tr></thead>
      <tbody>{measures.map(m => <tr key={m.name}><th scope="row">{m.tight}</th>{KEYS.map(k => <td key={k.value} className={`${k.value === key ? 'on' : ''} ${k.value === key && m.is.includes(show) ? 'hit' : ''}`}>{(m.short ?? m.of)(k.value)}</td>)}</tr>)}</tbody></table>
    : <table className="sh-table"><thead><tr><th rowSpan={2}>Key</th><th colSpan={3}>Shards asked</th>{measures.slice(3).map(m => <th key={m.name} rowSpan={2}>{m.name}</th>)}</tr>
      <tr>{ASKS.map(([q, name]) => <th key={q}>{name}</th>)}</tr></thead>
      <tbody>{KEYS.map(k => <tr key={k.value} className={k.value === key ? 'on' : undefined}><th scope="row">{k.label}</th>{measures.map(m => <td key={m.name} className={k.value === key && m.is.includes(show) ? 'hit' : undefined}>{m.of(k.value)}</td>)}</tr>)}</tbody></table>}
  </Figure>
}
