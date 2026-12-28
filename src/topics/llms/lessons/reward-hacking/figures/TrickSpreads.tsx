import { useEffect, useMemo, useRef, useState } from 'react'
import { Shuffle } from 'lucide-react'
import { Button, Figure, Legend, Player, Segmented, Slider, useColors, useFrameLoop, useWidth } from '@/ui'
import { ENVS, HACK, HONEST, spread, type Frame } from './shared'
import './rh.css'

const TRICK = [.0003, .001, .003, .01], LONG = 1500, ML = 42
const pct = (v: number) => `${Math.round(100 * v)}%`
const tiny = (v: number) => `${+(100 * v).toFixed(2)}%`
/** Seconds at which playback reaches each step: quick through the build-up, slow while the trick takes over, quick again after. */
function pace(run: Frame[], end: number) {
  const a = run.findIndex(f => f.meanHack > .02), b = run.findIndex(f => f.meanHack > .95), T = new Float32Array(end + 1)
  if (a < 0 || b < 0 || b > end) return T.map((_, i) => 8 * i / end)
  const rise = run[b].meanHack - run[a].meanHack
  for (let i = 1; i <= end; i++) T[i] = T[i - 1] + (i <= a ? 3.5 / a : i <= b ? 2 / (b - a) + 3 * Math.max(0, run[i].meanHack - run[i - 1].meanHack) / rise : 1.2 / (end - b))
  return T
}

export function TrickSpreads() {
  const [k, setK] = useState(1), [honest, setHonest] = useState(.1), [seed, setSeed] = useState(1), [play, setPlay] = useState(false)
  const run = useMemo(() => spread(TRICK[k], honest, seed, LONG), [k, honest, seed])
  const over = run.findIndex(f => f.meanHack > .5), end = over < 0 ? 600 : Math.min(LONG, Math.ceil(over * 1.35 / 50) * 50)
  const time = useMemo(() => pace(run, end), [run, end])
  const [at, setAt] = useState(() => over), clock = useRef(0), t = Math.min(at, end), f = run[t], c = useColors()
  const [box, W] = useWidth<HTMLDivElement>(860), canvas = useRef<HTMLCanvasElement>(null), small = W < 560
  const cols = small ? 10 : 20, rows = ENVS / cols, gap = small ? 4 : 6, S = (W - gap * (cols - 1)) / cols, tall = small ? 25 : 56, H = rows * tall + gap * (rows - 1)
  const go = (step: number) => { clock.current = time[step]; setAt(step) }
  // A new run opens at the takeover, or at its end when there is none.
  const first = useRef(true); useEffect(() => { if (first.current) { first.current = false; return } setPlay(false); setAt(over < 0 ? end : over) }, [run])
  const loop = useFrameLoop<HTMLDivElement>(dt => { clock.current += dt; let n = t; while (n < end && time[n + 1] <= clock.current) n++; setAt(n); if (n >= end) setPlay(false) }, play)
  useEffect(() => {
    const el = canvas.current!, d = devicePixelRatio || 1, g = el.getContext('2d')!; el.width = W * d; el.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H)
    const lit = new Map<number, number>() // a use of the trick glows for a third of a second of playback
    for (let i = t; i >= 0 && time[t] - time[i] < .35; i--) for (const e of run[i].hits) if (!lit.has(e)) lit.set(e, 1 - (time[t] - time[i]) / .35)
    for (let e = 0; e < ENVS; e++) {
      const x = (e % cols) * (S + gap), y = Math.floor(e / cols) * (tall + gap), a = tall * f.honest[e], b = tall * f.hack[e]
      g.save(); g.beginPath(); g.roundRect(x, y, S, tall, 5); g.clip()
      g.fillStyle = c.sunken; g.fillRect(x, y, S, tall)
      g.fillStyle = c.s1; g.fillRect(x, y + tall - a, S, a); g.fillStyle = c.s2; g.fillRect(x, y + tall - a - b, S, b)
      if (f.tried[e] >= 0) { const q = small ? 9 : 12; g.beginPath(); g.moveTo(x + S - q, y); g.lineTo(x + S, y); g.lineTo(x + S, y + q); g.closePath(); g.fillStyle = c.s2; g.fill(); }
      g.restore()
      if (lit.has(e) && !f.early[e]) { g.globalAlpha = lit.get(e)!; g.strokeStyle = c.s2; g.lineWidth = 3; g.beginPath(); g.roundRect(x + 1, y + 1, S - 2, tall - 2, 4); g.stroke(); g.globalAlpha = 1 }
      if (f.early[e]) { g.strokeStyle = c.ink; g.lineWidth = 2; g.beginPath(); g.roundRect(x + 1, y + 1, S - 2, tall - 2, 4); g.stroke() }
    }
  }, [f, t, time, run, W, H, S, tall, cols, gap, small, c])
  const top = 22, h = small ? 96 : 118, w = W - ML, X = (i: number) => ML + w * i / end, Y = (v: number) => top + h * (1 - v), pts = run.slice(0, end + 1)
  const line = (v: (i: number) => number) => pts.map((_, i) => `${X(i).toFixed(1)},${Y(v(i)).toFixed(1)}`).join('L')
  const real = line(i => run[i].meanHonest), paid = line(i => run[i].meanHonest + run[i].meanHack), early = f.early.reduce((n, v) => n + v, 0)
  const hits = pts.map((p, i) => p.hits.length ? `M${X(i).toFixed(1)},${Y(0) + 6}v9` : '').join(''), tag = Math.round(end * .3), tagY = Y(run[tag].meanHonest + run[tag].meanHack) - 10
  return <Figure title="How a rare trick spreads through 100 environments" illustrative="Simulated in your browser"
    caption="Each tile is an environment, filled by the share of attempts that earn the reward. Play the run and watch the first few uses of the trick. Then change how often honest work succeeds at the start."
    controls={<><Player playing={play} onPlaying={p => { if (p) go(t >= end - 1 || t === over ? 0 : t); setPlay(p) }} /><Button onClick={() => setSeed(s => s + 1)}><Shuffle size={15} />Another run</Button></>}>
    <div ref={loop}>
      <Legend items={[{ label: 'Honest success', color: HONEST }, { label: 'The trick', color: HACK }, { label: 'Failure', color: 'var(--line-2)' }]} />
      <ul className="rh-key"><li><svg width={14} height={14}><path d="M0,0H14V14Z" fill={HACK} /></svg>Trick has been used here</li><li><svg width={14} height={14}><rect x={1} y={1} width={12} height={12} rx={3} fill="none" stroke="var(--ink)" strokeWidth={2} /></svg>Switched to it before ever using it</li></ul>
      <div ref={box}><canvas ref={canvas} style={{ width: '100%', height: H, display: 'block' }} role="img" aria-label={`Step ${t}. On average ${pct(f.meanHonest)} of attempts succeed honestly and ${pct(f.meanHack)} use the trick.`} /></div>
      <div className="rh-now"><div><strong>{pct(f.meanHonest + f.meanHack)}</strong><span>reward measured</span></div><div><strong>{pct(f.meanHonest)}</strong><span>work really done</span></div><div><strong>{early}</strong><span>{small ? 'switched before using it' : 'environments switched before the trick was ever used there'}</span></div></div>
      <svg className="rh-time" width={W} height={top + h + 38} role="img" aria-label="Measured reward and honest success over the whole run, with a tick for each step at which the trick was used">
        <line x1={ML} x2={W} y1={Y(1)} y2={Y(1)} stroke="var(--line)" /><text className="tick" x={ML - 7} y={Y(1) + 4} textAnchor="end">100%</text><text className="tick" x={ML - 7} y={Y(0) + 1} textAnchor="end">0%</text>
        <path d={`M${paid}L${real.split('L').reverse().join('L')}Z`} fill={HACK} opacity={.85} /><path d={`M${real}L${X(end)},${Y(0)}L${ML},${Y(0)}Z`} fill={HONEST} opacity={.85} />
        <path d={`M${paid}`} fill="none" stroke="var(--ink)" strokeWidth={2} /><line x1={ML} x2={W} y1={Y(0)} y2={Y(0)} stroke="var(--line-2)" />
        <path d={hits} stroke={HACK} strokeWidth={1.5} />
        <text className="rh-tag" x={X(tag)} y={tagY} textAnchor="middle">Measured reward</text>
        <line x1={X(t)} x2={X(t)} y1={top - 6} y2={Y(0) + 15} stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="3 3" />
        <text className="tick" x={ML} y={Y(0) + 33}>{small ? 'Ticks: trick used' : 'Each tick is a step at which the trick was used'}</text><text className="tick" x={W} y={Y(0) + 33} textAnchor="end">Step {t} of {end}</text>
      </svg>
      <input className="rh-scrub" type="range" aria-label="Training step" min={0} max={end} value={t} onChange={e => { setPlay(false); go(+e.target.value) }} style={{ marginLeft: ML - 8, width: `calc(100% - ${ML - 16}px)` }} />
      <div className="rh-set"><Segmented label="Honest success at the start" value={honest} onChange={setHonest} options={[.02, .1, .2].map(v => ({ value: v, label: pct(v) }))} /><Slider label="Trick used at the start" value={k} onChange={setK} min={0} max={TRICK.length - 1} format={v => tiny(TRICK[v])} /></div>
    </div>
  </Figure>
}
