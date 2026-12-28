import { useEffect, useMemo, useRef, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Button, Figure, Player, Toggle, useColors, useFrameLoop, useWidth } from '@/ui'
import { entropy, GROUP, P0, STEPS, train } from './shared'
import './rip.css'

const KEY = [['Method A', 'var(--s1)'], ['Method B', 'var(--s2)'], ['Wrong', 'var(--line-2)']]
const pct = (v: number) => `${Math.round(100 * v)}%`
/** Exact chance that a group of eight on the second kind of problem holds a right attempt, so it does not depend on the sampled cells. */
const useful = (p: number[]) => 1 - (1 - p[1]) ** GROUP
export function Tapestry() {
  const [seed, setSeed] = useState(1), [hold, setHold] = useState(false), [t, setT] = useState(STEPS), [playing, setPlaying] = useState(false), [box, W] = useWidth()
  const run = useMemo(() => train(seed, hold).map(s => ({ ...s, group: [...s.group].sort((a, b) => b - a), other: [...s.other].sort((a, b) => +(a === 1) - +(b === 1)) })), [seed, hold])
  const c = useColors(), top = useRef<HTMLCanvasElement>(null), low = useRef<HTMLCanvasElement>(null), clock = useRef(0)
  const H = W > 600 ? 200 : 160, L = W > 600 ? 120 : 104
  const loop = useFrameLoop(dt => { clock.current += dt * 24; const n = Math.floor(clock.current); if (n) { clock.current -= n; setT(Math.min(STEPS, t + n)); if (t + n >= STEPS) setPlaying(false) } }, playing)
  useEffect(() => {
    const paint = (cv: HTMLCanvasElement, h: number, cell: (s: typeof run[number], i: number) => [string, number]) => {
      const d = devicePixelRatio || 1; cv.width = W * d; cv.height = h * d
      const g = cv.getContext('2d')!, cw = W / STEPS, ch = h / GROUP, gx = cw > 5 ? 1.4 : .5; g.scale(d, d); g.clearRect(0, 0, W, h)
      run.forEach((s, x) => { for (let y = 0; y < GROUP; y++) { const [fill, a] = x < t ? cell(s, y) : [c.sunken, 1]; g.globalAlpha = a; g.fillStyle = fill; g.beginPath(); g.roundRect(x * cw, y * ch, cw - gx, ch - 2, cw > 5 ? 2 : 1); g.fill() } })
    }
    paint(top.current!, H, (s, i) => [s.group[i] === 0 ? c.s1 : s.group[i] === 1 ? c.s2 : c['line-2'], s.moved ? 1 : .28])
    paint(low.current!, L, (s, i) => s.other[i] === 1 ? [c.s2, 1] : s.other.includes(1) ? [c.s2, .3] : [c.sunken, 1])
  }, [run, t, W, H, L, c])
  const now = run[Math.max(0, t - 1)]
  return <Figure title="A run paints itself into one color" illustrative="Simulated in your browser"
    caption="Each column is one group of eight, sorted by method. Above, blue takes over and columns fade as groups stop disagreeing. Below, the useful groups grow sparse. Then hold the policy near its start and compare."
    controls={<><span className="rip-player"><Player playing={playing} onPlaying={p => { if (p && t >= STEPS) setT(0); setPlaying(p) }} onReset={() => { setPlaying(false); setT(0) }} /></span>
      <Button onClick={() => setSeed(seed + 1)}><RefreshCw size={15} />New run</Button>
      <Toggle label="Hold the policy near its start (KL penalty)" checked={hold} onChange={setHold} /></>}>
    <div ref={loop}>
      <div className="rip-read"><div><strong>{entropy(now.p).toFixed(2)}</strong><span>entropy, nats</span></div><em>Step {t} of {STEPS}</em></div>
      <div ref={box}>
        <div className="rip-bandhead"><h5>Training problems: A and B both work</h5>
          <ul className="legend">{KEY.map(([name, color], i) => <li key={name}><i style={{ ['--c' as string]: color }} />{name}<b className="rip-share">{pct(now.p[i])}</b></li>)}
            <li><span className="rip-fade">{KEY.map(k => <i key={k[0]} style={{ ['--c' as string]: k[1] }} />)}</span>Faded: all eight agree, no update</li></ul></div>
        <canvas ref={top} style={{ width: W, height: H, display: 'block' }} role="img" aria-label={`Eight attempts at each of ${t} training steps. Shares now: method A ${pct(now.p[0])}, method B ${pct(now.p[1])}, wrong ${pct(now.p[2])}.`} />
        <div className="rip-bandhead low"><h5>Other problems, not trained on: only B works</h5><span>Chance that a group holds a right attempt: <b>{pct(useful(P0))}</b> at the start, <b>{pct(useful(now.p))}</b> now</span></div>
        <canvas ref={low} style={{ width: W, height: L, display: 'block' }} role="img" aria-label={`The same policy sampled on problems only method B solves. Chance that a group holds a right attempt: ${pct(useful(P0))} at the start, ${pct(useful(now.p))} now.`} />
        <div className="rip-axis"><span>Start of training</span><span>Step {STEPS}</span></div>
      </div>
    </div>
  </Figure>
}
