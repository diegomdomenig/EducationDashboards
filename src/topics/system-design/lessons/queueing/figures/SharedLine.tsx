import { useEffect, useRef, useState } from 'react'
import { Figure, Player, prefersReducedMotion, Slider, useColors, useFrameLoop, useWidth } from '@/ui'
import { many, one, run, type Job, type Sim } from '../../../shared/queue/engine'
import { speedText, usePlayback } from '../../../shared/queue/views'
import './queueing.css'

const S = .05, N = 16, SPEED = .05, ROW = 22, TILE = 17, DOT = 8, STEP = 11
/** The same arrivals and the same work for both: only the place where a request waits differs. */
const make = (load: number) => { const both = { rate: load / 100 * N / S, size: { exp: S }, start: -120, seed: 215 }
  return [run({ ...both, workers: 1, servers: Array.from({ length: N }, () => ({})), route: 'random' }, 0), run({ ...both, workers: N }, 0)] }

function Lines({ sim, playing, frame }: { sim: Sim; playing: boolean; frame: number }) {
  const [box, W] = useWidth(), canvas = useRef<HTMLCanvasElement>(null), c = useColors(), at = useRef<{ sim: Sim | null; pos: Map<number, [number, number]> }>({ sim: null, pos: new Map() }), shared = sim.servers.length === 1, small = W < 345, grid = shared && small, row = small ? 18 : ROW, tile = small ? 15 : TILE, H = grid ? 132 : N * row
  const paint = (dt: number) => {
    const el = canvas.current; if (!el) return
    const r = Math.min(2, devicePixelRatio || 1), g = el.getContext('2d')!
    if (el.width !== Math.round(W * r) || el.height !== Math.round(H * r)) { el.width = Math.round(W * r); el.height = Math.round(H * r) }
    g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H)
    const fresh = at.current.sim !== sim || !dt || prefersReducedMotion(), old = fresh ? new Map<number, [number, number]>() : at.current.pos, pos = new Map<number, [number, number]>(), k = 1 - Math.exp(-dt * 14)
    // on a narrow screen the workers behind the shared line stand in two rows of eight
    const tx = W - tile - 1, y = (i: number) => i * row + row / 2, gx = W - 8 * 20, tileAt = (i: number): [number, number] => grid ? [gx + (i % 8) * 20, H / 2 + (i < 8 ? -20 : 4)] : [tx, y(i) - tile / 2], front = grid ? gx - 22 : shared ? tx - 48 : tx - 14, room = front, fit = Math.max(1, Math.floor(room / STEP)), slots = shared ? sim.servers[0].slots : sim.servers.map(s => s.slots[0]), waiting = sim.waiting
    const pill = (x: number, py: number, w: number, h: number, rad: number) => { g.beginPath(); g.roundRect(x, py, w, h, rad) }
    // tracks on which requests stand
    g.fillStyle = c.sunken
    if (!shared) for (let i = 0; i < N; i++) { pill(tx - 14 - fit * STEP + 2, y(i) - 7, fit * STEP + 4, 14, 7); g.fill() }
    else { const rows = Math.max(1, Math.ceil(waiting / fit)); for (let q = 0; q < rows; q++) { pill(front - fit * STEP + 2, H / 2 - 7 - q * 17, fit * STEP + 4, 14, 7); g.fill() }
      g.strokeStyle = c['line-2']; g.lineWidth = 1.25; if (grid) { g.beginPath(); g.moveTo(front + 6, H / 2); g.lineTo(gx - 6, H / 2); g.stroke() } else for (let i = 0; i < N; i++) { g.beginPath(); g.moveTo(tx - 40, H / 2); g.bezierCurveTo(tx - 18, H / 2, tx - 26, y(i), tx - 6, y(i)); g.stroke() } }
    slots.forEach((j, i) => {
      const [x, t] = tileAt(i)
      if (!j) { g.fillStyle = c.surface; g.strokeStyle = waiting ? c.ink : c['line-2']; g.lineWidth = waiting ? 2 : 1.25; pill(x + 1, t + 1, tile - 2, tile - 2, 4); g.fill(); g.stroke(); return }
      const p = Math.min(1, (sim.t - j.start) / Math.max(1e-9, j.end - j.start))
      g.save(); pill(x, t, tile, tile, 4); g.clip(); g.fillStyle = c.s1; g.globalAlpha = .22; g.fillRect(x, t, tile, tile); g.globalAlpha = 1; g.fillRect(x, t + tile * (1 - p), tile, tile * p); g.restore()
    })
    const place = (j: Job, x: number, py: number) => { const o = old.get(j.id) ?? [fresh ? x : Math.max(0, x - 46), py] as [number, number], n: [number, number] = [o[0] + (x - o[0]) * (fresh ? 1 : k), o[1] + (py - o[1]) * (fresh ? 1 : k)]; pos.set(j.id, n); g.beginPath(); g.arc(n[0], n[1], DOT / 2, 0, 7); g.fill() }
    g.fillStyle = c.s1; g.textBaseline = 'middle'
    const more: [number, number, number][] = []
    sim.servers.forEach((s, i) => { const most = shared ? fit * (Math.floor((H / 2 - 7) / 17) + 1) : fit, cut = s.waiting > most, q = sim.queue(i, cut ? most - 3 : most)
      q.forEach((j, n) => place(j, front - DOT / 2 - (n % fit) * STEP, shared ? H / 2 - Math.floor(n / fit) * 17 : y(i)))
      if (cut) more.push([front - fit * STEP + 5, shared ? H / 2 - (Math.ceil(most / fit) - 1) * 17 : y(i), s.waiting - q.length]) })
    g.font = '600 12px "Instrument Sans Variable", system-ui, sans-serif'
    for (const [x, py, n] of more) { g.fillStyle = c.ink; g.fillText(`+${n}`, x, py + .5) }
    if (shared && !small) { g.font = '450 13.5px "Instrument Sans Variable", system-ui, sans-serif'; g.fillStyle = c['ink-2']; g.fillText('Nobody waits while a worker is free.', front - fit * STEP + 4, H / 2 + 26) }
    at.current = { sim, pos }
  }
  useEffect(() => { if (!playing) paint(0) }, [sim, frame, playing, c, W])
  const loop = useFrameLoop(paint, playing)
  return <div ref={box}><div ref={loop}><canvas ref={canvas} style={{ height: H }} role="img" aria-label={`${sim.waiting} requests waiting, ${N - sim.running} of ${N} workers free`} /></div></div>
}

export function SharedLine() {
  const [load, setLoad] = useState(90), wanted = useRef(false), play = usePlayback(() => make(load), [load], { speed: SPEED }), rate = load / 100 * N / S
  useEffect(() => { if (wanted.current) play.setPlaying(true) }, [play.sim])
  return <Figure title="Same requests, same sixteen workers, different place to wait" illustrative="Simulated in your browser"
    controls={<><Slider label="How busy the workers are" value={load} min={50} max={96} format={v => `${v}%`} onChange={setLoad} /><Player playing={play.playing} onPlaying={p => { wanted.current = p; play.setPlaying(p) }} onReset={() => { wanted.current = false; play.reset() }} /></>}
    caption="With separate lines, look for free workers next to long lines. With one line that cannot happen. Press play and compare the counts under each heading. The averages are calculated for the long run.">
    <div ref={play.ref}>
      <div className="qg-pair">{play.sim.map((sim, i) => <div key={i}>
        <div className="top"><div><h5>{i ? 'One line for all' : 'A line for each worker'}</h5><span className="sub">{i ? 'the first free worker takes the next' : 'each request is sent to one at random'}</span></div>
          <div><div className="qg-ms">{Math.round(1000 * (i ? many(N, rate, S).time : one(rate / N, S))).toLocaleString('en-US')}<small>ms</small></div><span className="sub">average time</span></div></div>
        <p className="count"><b>{sim.waiting}</b> waiting while <b>{N - sim.running}</b> of 16 workers {N - sim.running === 1 ? 'is' : 'are'} free</p>
        <Lines sim={sim} playing={play.playing} frame={play.frame} /></div>)}</div>
      <div className="qg-foot"><span><i className="dot" style={{ background: 'var(--s1)' }} />request waiting</span><span><i style={{ background: 'var(--s1)' }} />worker, filling as it works</span><span><i style={{ boxShadow: 'inset 0 0 0 2px var(--ink)' }} />free worker while somebody waits</span><span>{speedText(SPEED)}</span></div>
    </div>
  </Figure>
}
