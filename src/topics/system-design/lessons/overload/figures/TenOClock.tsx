import { useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import { Figure, Player, prefersReducedMotion, rng, Segmented, Slider, useColors, useFrameLoop, useWidth } from '@/ui'
import { Readouts, TimeStrip, useReplay } from '../../../shared/queue/views'
import { CORES, counts, DOTS, END, PER, progress, sale, SEATS, speedAt, type Policy, type Sale } from './door'
import './overload.css'

type Box = { x: number; y: number; w: number; h: number }
type Plan = { W: number; H: number; tall: boolean; out: Box; inn: Box; whole: Box; door: Box; hall: { x: number; y: number; r: number }[]; stage: Box; hallBox: Box; pile: Box; pay: Box; payAll: Box }
const count = d3.format(','), mins = (s: number) => s === Infinity ? 'never' : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`

/** 200 places in curved rows around a stage */
function seating(b: Box) {
  const R = Math.min(b.w / 2, b.h * .96) - 5, cx = b.x + b.w / 2, cy = b.y + b.h * .96, rows = 8, r0 = R * .36, radii = d3.range(rows).map(i => r0 + (R - r0) * i / (rows - 1)), sum = d3.sum(radii), spots: { x: number; y: number; r: number }[] = []
  let used = 0
  radii.forEach((r, i) => { const n = i === rows - 1 ? SEATS - used : Math.round(SEATS * r / sum); used += n; for (let k = 0; k < n; k++) { const a = Math.PI * (k + .5) / n; spots.push({ x: cx - r * Math.cos(a), y: cy - r * Math.sin(a), r: Math.min((R - r0) / rows, Math.PI * r / n) * .42 }) } })
  return { spots, stage: { x: cx - R * .17, y: cy - R * .1, w: R * .34, h: R * .13 } }
}
/** `inn` and `pay` are used with a door, `whole` and `payAll` without one */
function plan(W: number): Plan {
  const tall = W < 640, H = tall ? 478 : 450, top = 46
  if (tall) {
    const hw = Math.min(W * .58, 240), hallBox = { x: 2, y: 372, w: hw, h: hw / 2 + 3 }, s = seating(hallBox), full = { x: 2, w: W - 4 }
    return { W, H, tall, out: { ...full, y: 30, h: 104 }, inn: { ...full, y: 180, h: 84 }, whole: { ...full, y: top, h: 170 }, pay: { ...full, y: 292, h: 26 }, payAll: { ...full, y: 246, h: 72 }, door: { x: W / 2, y: 145, w: 26, h: 0 }, hall: s.spots, stage: s.stage, hallBox, pile: { x: hw + 20, y: 372, w: W - hw - 22, h: H - 376 } }
  }
  const hw = W * .32, gap = 30, left = W - hw - gap, wall = left * .6, hallBox = { x: W - hw, y: top - 4, w: hw, h: hw * .56 }, s = seating(hallBox), low = hallBox.y + hallBox.h + 62, inn = { x: wall + 20, w: left - wall - 20 }, whole = { x: 2, w: left - 2 }
  return { W, H, tall, out: { x: 2, y: top, w: wall - 20, h: H - top - 4 }, inn: { ...inn, y: top, h: 302 }, whole: { ...whole, y: top, h: 250 }, pay: { ...inn, y: 390, h: 56 }, payAll: { ...whole, y: 338, h: 108 }, door: { x: wall, y: top + (H - top) / 2, w: 0, h: 30 }, hall: s.spots, stage: s.stage, hallBox, pile: { x: W - hw + 4, y: low, w: hw - 8, h: H - low - 4 } }
}
/** places in the line at the checkout, the front of it on the right */
function queue(b: Box, n: number) {
  const pitch = Math.sqrt(b.w * b.h / n), rows = Math.max(1, Math.round(b.h / pitch)), cols = Math.ceil(n / rows), dx = b.w / cols, dy = b.h / rows
  return { at: (i: number) => { const c = Math.min(cols - 1, Math.floor(i / rows)), k = i % rows; return [b.x + b.w - (c + .5) * dx, b.y + ((c % 2 ? rows - 1 - k : k) + .5) * dy] as const }, size: Math.min(dx, dy) }
}
/** one place per dot in a box: a shuffled grid, slightly loosened */
function scatter(b: Box, seed: number) {
  const r = rng(seed), pitch = Math.sqrt(b.w * b.h / DOTS), cols = Math.ceil(b.w / pitch), rows = Math.ceil(DOTS / cols), cell = d3.range(DOTS), xy = new Float32Array(DOTS * 2)
  for (let i = DOTS - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cell[i], cell[j]] = [cell[j], cell[i]] }
  cell.forEach((c, i) => { xy[2 * i] = b.x + (c % cols + .5 + (r() - .5) * .5) * b.w / cols; xy[2 * i + 1] = b.y + (Math.floor(c / cols) + .5 + (r() - .5) * .5) * b.h / rows })
  return { xy, size: Math.min(b.w / cols, b.h / rows) }
}
type Moving = { x: Float32Array; y: Float32Array; through: Uint8Array; placed: boolean; p: Plan | null }
const SHADES = 12

function Scene({ s, t, playing }: { s: Sale; t: number; playing: boolean }) {
  const c = useColors(), [box, W] = useWidth(), p = useMemo(() => plan(W), [W]), door = s.policy === 'admit'
  const spots = useMemo(() => ({ out: scatter(p.out, 3), inn: scatter(p.inn, 4), whole: scatter(p.whole, 5), pile: scatter(p.pile, 6), pay: queue(p.pay, 200), payAll: queue(p.payAll, 2500) }), [p])
  const shade = useMemo(() => { const m = d3.interpolateLab(c['seq-lo'], c['seq-hi']); return d3.range(SHADES).map(i => m(.3 + .7 * i / (SHADES - 1))) }, [c])
  const canvas = useRef<HTMLCanvasElement>(null), st = useRef<Moving>({ x: new Float32Array(DOTS), y: new Float32Array(DOTS), through: new Uint8Array(DOTS), placed: false, p: null }), [live, setLive] = useState(false)
  // Thousands of dots a frame: each colour and size is drawn once and then stamped.
  const stamps = useMemo(() => new Map<string, HTMLCanvasElement>(), [c, p])
  const stamp = (color: string, r: number, k: number, hollow = false) => {
    const key = `${color} ${r.toFixed(2)} ${hollow}`; let b = stamps.get(key)
    if (!b) { b = document.createElement('canvas'); b.width = b.height = Math.ceil(2 * r * k) + 2; const q = b.getContext('2d')!; q.fillStyle = color; q.beginPath(); if (hollow) { q.strokeStyle = color; q.lineWidth = .8 * k; q.arc(b.width / 2, b.width / 2, r * k - q.lineWidth / 2, 0, 7); q.stroke() } else { q.arc(b.width / 2, b.width / 2, r * k, 0, 7); q.fill() } stamps.set(key, b) }
    return b
  }
  const paint = (dt: number) => {
    const el = canvas.current; if (!el || !W) return false
    const k = Math.min(2, devicePixelRatio || 1), g = el.getContext('2d')!
    if (el.width !== Math.round(p.W * k) || el.height !== Math.round(p.H * k)) { el.width = Math.round(p.W * k); el.height = Math.round(p.H * k) }
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, p.W, p.H)
    const m = st.current, jump = m.p !== p || !dt || prefersReducedMotion(), ease = jump ? 1 : 1 - Math.exp(-dt * 7), quick = jump ? 1 : 1 - Math.exp(-dt * 14); m.p = p
    // the seats, empty
    g.fillStyle = c.sunken; g.strokeStyle = c['line-2']; g.lineWidth = 1
    for (const q of p.hall) { g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill(); g.stroke() }
    g.fillStyle = c['line-2']; g.beginPath(); g.roundRect(p.stage.x, p.stage.y, p.stage.w, p.stage.h, 4); g.fill()
    // the wall with its opening
    if (door) {
      g.strokeStyle = c.ink; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath()
      if (p.tall) { const y = p.door.y; g.moveTo(2, y); g.lineTo(p.door.x - 15, y); g.moveTo(p.door.x + 15, y); g.lineTo(p.W - 2, y) }
      else { const x = p.door.x; g.moveTo(x, p.out.y); g.lineTo(x, p.door.y - 15); g.moveTo(x, p.door.y + 15); g.lineTo(x, p.H - 4) }
      g.stroke()
    }
    const rGone = spots.pile.size * .4, rOut = Math.min(2.6, spots.out.size * .36), rIn = door ? (p.tall ? 2.6 : 3.4) : Math.min(2.8, spots.whole.size * .37)
    const line = door ? spots.pay : spots.payAll, rPay = Math.min(3, line.size * .38), served = s.sold[Math.min(END, Math.floor(t))] / PER, lost = t > s.collapse
    // the checkout is the last part of the inside
    const strip = door ? p.pay : p.payAll; g.strokeStyle = c['line-2']; g.lineWidth = 1; g.beginPath(); g.moveTo(strip.x, strip.y + strip.h + 2); g.lineTo(strip.x + strip.w, strip.y + strip.h + 2); g.stroke()
    let moving = false
    for (let i = 0; i < DOTS; i++) {
      const d = s.dots[i], sold = t >= d.ticket, gone = !sold && t >= d.leave, inside = !sold && !gone && t >= d.enter
      const paying = inside && t >= d.finish, spot = paying ? line.at(Math.max(0, (i >> 1) - served)) : null
      const home = sold || spot ? null : gone ? spots.pile.xy : inside ? (door ? spots.inn : spots.whole).xy : spots.out.xy, tx = sold ? p.hall[d.seat].x : spot ? spot[0] : home![2 * i], ty = sold ? p.hall[d.seat].y : spot ? spot[1] : home![2 * i + 1]
      if (t < d.arrive) { m.x[i] = tx; m.y[i] = ty; m.through[i] = 0; continue }
      let gx = tx, gy = ty, e = ease
      if (inside && door && !m.through[i]) { if (jump) m.through[i] = 1; else { gx = p.door.x; gy = p.door.y; e = quick; if (Math.hypot(m.x[i] - gx, m.y[i] - gy) < 14) m.through[i] = 1 } }
      if (!inside && !sold && !gone) m.through[i] = 0
      m.x[i] += (gx - m.x[i]) * e; m.y[i] += (gy - m.y[i]) * e
      if (Math.abs(m.x[i] - tx) + Math.abs(m.y[i] - ty) > .5) moving = true
      const color = gone ? c['ink-3'] : sold ? c.s2 : inside && lost ? shade[7] : inside ? shade[Math.min(SHADES - 1, Math.floor(progress(s, d, t) * SHADES))] : c['ink-3'], r = gone ? rGone : sold ? p.hall[d.seat].r + .4 : paying ? rPay : inside ? rIn : rOut
      const b = stamp(color, r, k, inside && lost), half = b.width / k / 2; g.drawImage(b, m.x[i] - half, m.y[i] - half, 2 * half, 2 * half)
    }
    return moving
  }
  useEffect(() => { if (!playing && paint(st.current.p === p ? .001 : 0)) setLive(true) }, [s, t, p, c, playing])
  const loop = useFrameLoop(dt => { if (dt && !paint(dt) && !playing) setLive(false) }, playing || live)
  const n = counts(s, t), pace = speedAt(s, t), at = (b: Box, y = b.y - 46) => ({ left: b.x, top: y, width: b.w }), left = n.left + n.turned, pay = door ? p.pay : p.payAll
  const how = t > s.collapse ? 'inside, no answer comes in time' : s.policy === 'random' && pace < .995 ? `inside, at ${Math.round(pace * 100)}% of the normal speed` : door ? 'inside' : 'inside, nobody outside'
  return <div ref={box}><div ref={loop} className="ov-stage" style={{ height: p.H }}>
    <canvas ref={canvas} style={{ height: p.H }} role="img" aria-label={`${mins(t)} after opening: ${count(n.outside)} people waiting outside, ${count(n.inside)} inside, ${count(n.tickets)} seats paid for, ${count(left)} left without a ticket`} />
    {door && <div className="lab" style={at(p.out, 0)}><b>{count(n.outside)}</b><span>waiting outside</span></div>}
    <div className="lab" style={door ? at(p.inn, p.tall ? p.inn.y - 29 : 0) : at(p.whole, p.tall ? 10 : 0)}><b>{count(n.inside)}</b><span>{how}</span></div>
    <div className="lab small" style={at(pay, pay.y - (p.tall ? 23 : 29))}><b>{count(n.paying)}</b><span>{p.tall || !door ? 'of them waiting to pay' : 'waiting to pay'}</span></div>
    <div className={p.tall ? 'lab two' : 'lab'} style={at(p.hallBox, p.tall ? 328 : 0)}><b>{count(n.tickets)}</b><span>of 20,000 seats sold</span></div>
    <div className={p.tall ? 'lab two' : 'lab'} style={at(p.pile, p.tall ? 328 : p.pile.y - 40)}><b>{count(left)}</b><span>{p.tall ? 'left, no ticket' : 'left without a ticket'}</span></div>
  </div></div>
}

const STILL = 360
const NAMES: Record<Policy, string> = { everyone: 'Let everyone in', random: 'Refuse requests at random', admit: 'Admit people at a set rate' }
export function TenOClock() {
  const [policy, setPolicy] = useState<Policy>('admit'), [rate, setRate] = useState(100)
  const runs = useMemo(() => ({ admit: sale('admit', rate), random: sale('random', 0), everyone: sale('everyone', 0) }), [rate]), s = runs[policy]
  // the collapse is over in half a minute and then nothing changes, so that run is slow and short
  const { t, setT, playing, setPlaying, reset, ref } = useReplay({ from: STILL, until: END, speed: { admit: 40, random: 95, everyone: 15 }[policy] }), over = t >= (policy === 'everyone' ? 120 : s.soldOut + 20), done = s.soldOut < Infinity
  useEffect(() => { if (over) setPlaying(false) }, [over, playing])
  // the figure opens on a telling moment, and the first Play goes back to ten o'clock
  const start = (on: boolean) => { if (on && (over || t === STILL)) setT(0); setPlaying(on) }
  return <Figure title="Half a million people, 20,000 seats" illustrative="Simulated in your browser"
    controls={<><Segmented label="What the site does" value={policy} onChange={setPolicy} options={(['admit', 'random', 'everyone'] as const).map(v => ({ value: v, label: NAMES[v] }))} />
      <div className="ov-rate" inert={policy !== 'admit'}><Slider label="People admitted per second" value={rate} min={25} max={400} step={25} onChange={setRate} /></div><Player playing={playing} onPlaying={start} onReset={reset} /></>}
    caption="Each dot is 100 people, and each place in the hall 100 seats. Play random refusal: everybody moves together, and nobody has a ticket until minute 24. Then try a door of 200 or more, and watch the line at the checkout.">
    <div ref={ref}>
      <div className="ov-key"><span><i className="grey" />outside</span>{policy === 'everyone' && t > s.collapse ? <span><i className="hollow" />inside, answers come too late</span> : <span><i className="ramp" />inside, first page to last</span>}<span><i className="seat" />has a ticket</span></div>
      <Scene s={s} t={t} playing={playing} />
      <TimeStrip x={[0, END]} y={[0, 20000]} height={190} label="Seats paid for over time under the three rules" yLabel="Seats paid for" xLabel="Minutes after ten o’clock" cursor={t} onCursor={v => { setPlaying(false); setT(v) }}
        xTicks={[0, 300, 600, 900, 1200, 1500, 1800, 2100, 2400]} xFormat={v => String(Math.round(v / 60))} yTicks={[0, 10000, 20000]} yFormat={v => v ? `${v / 1000}k` : '0'}
        tracks={(['admit', 'random', 'everyone'] as const).slice().sort((a, b) => Number(a === policy) - Number(b === policy)).map(k => ({ name: k, data: runs[k].sold.map((v, i) => [i, v] as [number, number]), color: k === policy ? 'var(--s2)' : 'var(--ink-3)', width: k === policy ? 3 : 1.75 }))} >
        {a => (['admit', 'random'] as const).map(k => {
          // right of a steep line, above a shallow one, so that the two never meet
          const flat = k === 'admit' && runs.admit.soldOut > 1200, v = flat ? 14000 : 9000, x = a.x(runs[k].sold.findIndex(n => n >= v))
          return <text key={k} className="mark-label" x={x + (flat ? -10 : 10)} y={a.y(v) + 4} textAnchor={flat ? 'end' : 'start'} style={k === policy ? { fill: 'var(--ink)', fontWeight: 650 } : undefined}>{k === 'admit' ? 'set rate' : 'at random'}</text> }).concat(<text key="none" className="mark-label" x={a.w} y={a.y(0) - 8} textAnchor="end" style={policy === 'everyone' ? { fill: 'var(--ink)', fontWeight: 650 } : undefined}>{a.w < 420 ? 'everyone: 0' : 'everyone in: none'}</text>)}
      </TimeStrip>
      <div className="ov-read"><div><h5>At this moment</h5><Readouts items={[{ label: `of ${CORES} processor cores busy`, value: Math.round(s.busy[Math.min(END, Math.floor(t) + 1)] ?? 0) }]} /></div>
        <div><h5>By the end</h5><Readouts items={[
          { label: done ? 'last seat paid for, minutes after ten' : 'last seat paid for, while the crowd stays', value: mins(s.soldOut) },
          done ? { label: 'core-seconds of work', value: count(Math.round(s.work[END] / 100) * 100) } : { label: 'core-seconds of work, with no end', value: '321 a second' },
          { label: 'of that work was for people who got no ticket', value: `${Math.round(s.waste * 100)}%` }]} /></div></div>
    </div>
  </Figure>
}
