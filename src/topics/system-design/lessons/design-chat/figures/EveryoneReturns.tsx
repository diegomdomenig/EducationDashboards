import { useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import { Figure, Player, rng, Segmented, Slider, Toggle, useColors, useWidth } from '@/ui'
import { Readouts, TimeStrip, useReplay } from '../../../shared/queue/views'
import { CEILING, DOOR, KEPT, LOSSES, PATIENCE, SERVERS, surge, type Loss, type Surge } from './surge'
import './chat.css'

const WAITS = [0, 5, 10, 20, 30, 60, 120, 300, 400, 600], n0 = d3.format(','), cl = (v: number) => Math.max(0, Math.min(1, v)), ease = (p: number) => p * p * (3 - 2 * p)

/** Everything is a function of the moment, so the picture can be scrubbed in both directions. */
function Scene({ s, t, flight, settled }: { s: Surge; t: number; flight: number; settled: boolean }) {
  const c = useColors(), [box, W] = useWidth(), canvas = useRef<HTMLCanvasElement>(null), { per, servers } = LOSSES[s.loss], tall = W < 560
  const H = tall ? 520 : 480, TOP = 30, FLOOR = 158, GATE = 200, LINE = tall ? 256 : 236, LINE_END = LINE + 110, CROWD = LINE_END + 38
  const pre = useMemo(() => {
    const r = rng(5), n = s.dots.length, lost = d3.range(servers).map(i => Math.round((i + .5) * SERVERS / servers)), alive = d3.range(SERVERS).filter(i => !lost.includes(i))
    const pitch = Math.sqrt((W - 4) * (H - CROWD - 6) / n), cols = Math.floor((W - 4) / pitch), rows = Math.ceil(n / cols), cells = d3.shuffler(r)(d3.range(n))
    const crowd = cells.map(k => [2 + (k % cols + .5 + (r() - .5) * .5) * (W - 4) / cols, CROWD + (Math.floor(k / cols) + .5 + (r() - .5) * .5) * (H - CROWD - 4) / rows] as const)
    const homes = s.attempts.filter(a => a.kind === 'served').map(a => a.out), slot = new Map<(typeof s.attempts)[number], number>(); let k = 0
    for (const a of s.attempts) if (a.kind === 'served') slot.set(a, k++)
    return { lost: new Set(lost), alive, crowd, homes, slot, line: s.attempts.filter(a => a.kind !== 'refused') }
  }, [s, W, H])
  const lp = s.loss === 'one' ? (tall ? 6 : 9) : (tall ? 5.2 : 7.2), cols = Math.floor((W - 4) / lp), rows = Math.floor((LINE_END - LINE) / lp), room = cols * rows
  const back = d3.bisectRight(pre.homes, t), head = d3.bisector((a: (typeof pre.line)[number]) => a.out).right(pre.line, t), tail = d3.bisector((a: (typeof pre.line)[number]) => a.at).right(pre.line, t), inLine = Math.max(0, tail - head)
  let stale = 0; for (let i = head; i < tail; i++) if (t > pre.line[i].at + PATIENCE) stale++
  // the door works on the first in line; `busy` when that device has stopped listening
  const first = pre.line[head], busy = head < tail && first.kind === 'quit'
  const level = KEPT + back * per / pre.alive.length, colW = (W - 4) / SERVERS, yOf = (v: number) => FLOOR - (FLOOR - TOP) * v / 172_000, colX = (i: number) => 2 + (i + .5) * colW
  // rows run back and forth, the first place under the door
  const place = (i: number): [number, number] => { const row = Math.floor(i / cols), k = i % cols, half = (k % 2 ? 1 : -1) * Math.ceil(k / 2); return [W / 2 + half * lp + (cols % 2 ? 0 : -lp / 2), LINE + (row + .5) * lp] }
  useEffect(() => {
    const el = canvas.current; if (!el || !W) return
    const k = Math.min(2, devicePixelRatio || 1), g = el.getContext('2d')!
    el.width = Math.round(W * k); el.height = Math.round(H * k); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H)
    const dot = (x: number, y: number, r: number, color: string) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
    // servers
    for (let i = 0; i < SERVERS; i++) {
      const x = colX(i), w = Math.max(3, colW - (tall ? 2 : 4)), dead = pre.lost.has(i)
      g.fillStyle = c.sunken; g.beginPath(); g.roundRect(x - w / 2, TOP, w, FLOOR - TOP, 3); g.fill()
      if (dead) { g.strokeStyle = c.bad; g.lineWidth = 1.25; g.setLineDash([3, 3]); g.stroke(); g.setLineDash([]); continue }
      const y0 = yOf(KEPT), y1 = yOf(level); g.fillStyle = c.neutral; g.fillRect(x - w / 2, y0, w, FLOOR - y0); g.fillStyle = c.s1; g.fillRect(x - w / 2, y1, w, y0 - y1)
    }
    g.strokeStyle = c.ink; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, yOf(CEILING)); g.lineTo(W, yOf(CEILING)); g.stroke()
    // the door
    g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(2, GATE); g.lineTo(W / 2 - 15, GATE); g.moveTo(W / 2 + 15, GATE); g.lineTo(W - 2, GATE); g.stroke()
    // the crowd: whoever is neither in line nor back
    const r = Math.min(2.6, lp * .4)
    s.dots.forEach((list, i) => {
      const last = list[d3.bisector((a: (typeof list)[number]) => a.at).right(list, t) - 1]
      if (last && last.kind === 'served') return
      if (last && last.kind === 'quit' && t < last.at + PATIENCE) return
      dot(pre.crowd[i][0], pre.crowd[i][1], r, c['ink-3'])
    })
    // the line
    for (let i = head; i < Math.min(tail, head + room); i++) {
      const a = pre.line[i], [x, y] = place(i - head), [cx, cy] = pre.crowd[a.dot], p = settled ? 1 : ease(cl((t - a.at) / Math.min(flight, (a.out - a.at) * .5))), old = t > a.at + PATIENCE
      dot(cx + (x - cx) * p, cy + (y - cy) * p, r, old ? c.bad : c.s1)
    }
    // through the door and on to a server
    for (let i = d3.bisector((a: (typeof pre.line)[number]) => a.out).left(pre.line, t - flight * 1.6); i < head; i++) {
      const a = pre.line[i]; if (!a) continue
      const p = cl((t - a.out) / (flight * 1.6))
      if (a.kind === 'quit') { // the same work at the door, then nobody to hand it to
        const q = cl((p - .25) / .5), side = (i * 37 % 100) / 100 - .5
        if (p >= .75) continue
        g.globalAlpha = 1 - q; dot(W / 2 + side * 54 * q, p < .25 ? LINE + (GATE - 8 - LINE) * p * 4 : GATE - 8 - 22 * q, r, c.bad); g.globalAlpha = 1; continue
      }
      const x1 = colX(pre.alive[pre.slot.get(a)! * 7 % pre.alive.length]), y1 = yOf(level), q = cl((p - .25) / .75)
      if (p < .25) dot(W / 2, LINE + (GATE - 8 - LINE) * p * 4, r, c.s1); else dot(W / 2 + (x1 - W / 2) * ease(q), GATE - 8 + (y1 - GATE + 8) * q, r, c.s1)
    }
  }, [s, t, W, H, c, pre, flight, settled])
  const away = s.dots.length - back, each = inLine / Math.max(1, away)
  return <div ref={box} className="dc-stage" style={{ height: H }}>
    <canvas ref={canvas} style={{ height: H }} role="img" aria-label={`After ${Math.round(t)} seconds ${n0(back * per)} devices are back. ${n0(inLine * per)} attempts are in line, ${n0(stale * per)} of them abandoned. ${n0(Math.round(level))} connections on each remaining server.`} />
    <span className="t" style={{ top: 0, left: 0 }}><b>{SERVERS - servers} of 50 servers left</b>{tall ? '' : ', each bar one server'}</span><span className="t r" style={{ top: 0 }}>{tall ? 'line: 160,000' : 'line: ceiling of 160,000 connections'}</span>
    <span className="t" style={{ top: GATE + 7, left: 0 }}><b>{n0(inLine * per)}</b> attempts in line{each >= 1.5 && `, about ${Math.round(each)} per device`}{(stale > 0 || inLine > room) && <>{tall ? <br /> : ', '}{stale > 0 && <><b className="bad">{n0(stale * per)}</b> abandoned</>}{inLine > room && ' (not all drawn)'}</>}</span>
    {busy && <span className="t bad" style={{ top: GATE - 27, left: 0 }}>{tall ? 'busy with abandoned' : 'working on abandoned attempts'}</span>}
    <span className="t r" style={{ top: GATE - 27 }}>door: 5,000 a second</span>
    <span className="t" style={{ top: CROWD - 27, left: 0 }}><b>{n0(Math.max(0, away - (inLine - stale)) * per)}</b> waiting to try</span>
  </div>
}

/** The moment shown before anything is played: when the trouble is at its clearest. */
const still = (loss: Loss, limit: boolean) => loss === 'one' ? 11 : limit ? 185 : 90
export function EveryoneReturns() {
  const [loss, setLoss] = useState<Loss>('one'), [w, setW] = useState(0), [limit, setLimit] = useState(false)
  const s = useMemo(() => surge(loss, WAITS[w], limit), [loss, w, limit]), { devices, per } = LOSSES[loss], speed = s.end / 18, at = still(loss, limit)
  const { t, setT, playing, setPlaying, ref } = useReplay({ from: still('one', false), until: s.end, speed }), never = s.back99 === Infinity
  const start = (on: boolean) => { if (on && (t === at || t >= s.end)) setT(0); setPlaying(on) }
  const change = (l: Loss, door: boolean) => { setLoss(l); setLimit(door); setPlaying(false); setT(still(l, door)) }
  const curve = useMemo(() => { const out: [number, number][] = []; let sum = 0; for (let i = 0; i <= s.end; i++) { out.push([i, 100 * sum / devices]); sum += s.useful[i] } return out }, [s, devices]), best = devices / DOOR, first = devices / Math.max(1, WAITS[w])
  return <Figure title="Everyone comes back" illustrative="Simulated in your browser; capacities are illustrative"
    controls={<><Segmented label="What was lost" value={loss} onChange={v => change(v, limit)} options={[{ value: 'one', label: 'One server' }, { value: 'third', label: 'A third of them' }]} />
      <Slider label="Random wait" value={w} min={0} max={WAITS.length - 1} onChange={v => { setW(v); change(loss, limit) }} format={i => WAITS[i] ? `up to ${WAITS[i]} s` : 'none'} />
      <Toggle label="The door refuses and gives a time" checked={limit} onChange={v => change(loss, v)} /><Player playing={playing} onPlaying={start} onReset={() => { setPlaying(false); setT(at) }} /></>}
    caption="Find the wait that heals the loss of one server, then lose a third of them with the same wait. Try 300 and 400 seconds too. Last, set the wait to none and let the door refuse.">
    <div ref={ref}>
      <ul className="dc-key"><li><i className="d" style={{ background: 'var(--s1)' }} />waiting in line, or back</li><li><i className="d" style={{ background: 'var(--bad)' }} />abandoned attempt, still to be worked on</li><li><i className="d" style={{ background: 'var(--ink-3)' }} />waiting to try</li><li>One dot is {n0(per)} devices</li></ul>
      <Scene s={s} t={t} flight={speed * .45} settled={!playing && t === at} />
      <TimeStrip x={[0, s.end]} y={[0, 100]} height={170} label="Share of the devices that are back, over time" yLabel="Devices back (dashed: the fastest possible)" xLabel="Seconds after the loss" yTicks={[0, 50, 100]} yFormat={v => `${v}%`} cursor={t} onCursor={v => { setPlaying(false); setT(v) }}
        tracks={[{ name: 'fastest possible', data: [[0, 0], [best, 100], [s.end, 100]], color: 'var(--ink-3)', width: 1.75, dash: true }, { name: 'this run', data: curve, color: 'var(--s1)', width: 3 }]} />
      <div className="dc-read"><Readouts items={[{ label: 'until 99% are back', value: never ? 'not in 15 min' : `${Math.round(s.back99)} s` }, { label: 'of the door’s work wasted', value: s.waste > .99 && s.waste < 1 ? 'over 99%' : `${Math.round(s.waste * 100)}%` },
        { label: 'tries a second at first', value: w ? d3.format(',.2r')(first) : n0(first) }, { label: 'per server if all return', value: n0(Math.round(s.perServer / 1000) * 1000) }]} /></div>
    </div>
  </Figure>
}
