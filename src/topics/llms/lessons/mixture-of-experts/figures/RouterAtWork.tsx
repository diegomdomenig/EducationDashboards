import { useDeferredValue, useMemo, useState } from 'react'
import { Shuffle } from 'lucide-react'
import { Button, Figure, Player, Segmented, Slider, rng, useFrameLoop, useWidth } from '@/ui'
import { E, EVERY, K, STEPS, train, type Balance, type Frame } from './sim'
import './moe.css'

const NAMES = ['ending “-amine”', 'closing LaTeX “}”', 'patent wording', '“both … alike”', 'game rules', '“=” in code', 'ending “-ly”', '“bruise”', '“blister”', '“diode”', '“rectifier”', 'brand names', 'court citations', 'acronyms', 'job titles', 'ending “-ase”']
const LEVELS = { off: [0], loss: [.05, .15, .5, 1.5, 5], bias: [.002, .005, .01, .02, .05, .1] }
const SEEDS = [150, 114, 55, 9, 3, 10, 12, 7], color = (q: number) => `var(--s${q + 1})`
const LAST = STEPS / EVERY, GAP = 8, MIN = 20
const DOTS = (() => { const r = rng(4); return Array.from({ length: 56 }, (_, i) => ({ k: i % K, at: r(), off: r(), v: .8 + .4 * r() })) })()

/** Average over neighbouring batches, narrower near the start where things change fast. */
function around(frames: Frame[], pos: number) {
  const half = Math.min(5, pos * .3), a = Math.floor(Math.max(0, Math.min(pos - half, LAST - 2 * half))), b = Math.min(LAST, Math.ceil(Math.min(pos + half, LAST)))
  const flow = new Float32Array(K * E), share = new Float32Array(E); let error = 0; const n = b - a + 1
  for (let i = a; i <= b; i++) { const w = a === b ? 1 : b - a === 1 ? (i === a ? 1 - (pos - a) : pos - a) : 1 / n; frames[i].flow.forEach((v, j) => flow[j] += v * w); frames[i].share.forEach((v, j) => share[j] += v * w); error += frames[i].error * w }
  return { flow, share, error }
}

export function RouterAtWork() {
  const [mode, setMode] = useState<Balance>('off'), [level, setLevel] = useState({ off: 0, loss: 1, bias: 2 }), [seed, setSeed] = useState(0)
  const [u, setU] = useState(1), [clock, setClock] = useState(0), [playing, setPlaying] = useState(false), [box, W] = useWidth()
  const want = useMemo(() => ({ mode, strength: LEVELS[mode][level[mode]], seed: SEEDS[seed] ?? 200 + seed }), [mode, level, seed]), run = useDeferredValue(want)
  const frames = useMemo(() => train(run.mode, run.strength, run.seed), [run])
  // Rows are ordered once per start, by the run without balancing, so that settings can be compared.
  const plain = useMemo(() => train('off', 0, run.seed), [run.seed])
  const order = useMemo(() => { const { flow } = around(plain, LAST), home = Array.from({ length: K }, (_, k) => { let j = 0; for (let q = 1; q < E; q++) if (flow[k * E + q] > flow[k * E + j]) j = q; return j }); return Array.from({ length: K }, (_, k) => k).sort((a, b) => home[a] - home[b] || a - b) }, [plain])
  const bands = useMemo(() => { const pts = Array.from({ length: 101 }, (_, i) => ({ x: i / 100, s: around(frames, LAST * (i / 100) ** 2).share })); return Array.from({ length: E }, (_, q) => { const top: string[] = [], bot: string[] = []; for (const p of pts) { let y = 0; for (let j = 0; j < q; j++) y += p.s[j]; top.push(`${(1000 * p.x).toFixed(1)},${(100 * y).toFixed(2)}`); bot.unshift(`${(1000 * p.x).toFixed(1)},${(100 * (y + p.s[q])).toFixed(2)}`) } return `M${top.join('L')}L${bot.join('L')}Z` }) }, [frames])
  const loop = useFrameLoop<HTMLDivElement>(dt => { setClock(c => c + dt); setU(v => { const n = Math.min(1, v + dt / 14); if (n === 1) setPlaying(false); return n }) }, playing)
  const play = (p: boolean) => { if (p && u >= 1) setU(0); setPlaying(p) }

  const now = around(frames, LAST * u * u), offError = around(plain, LAST * u * u).error, step = Math.round(STEPS * u * u), busiest = Math.max(...now.share) * E, idle = now.share.filter(s => s < .02).length
  const small = W < 600, H = small ? 460 : 500, top = 26, xl = small ? 116 : 142, xr = W - (small ? 102 : 156), bw = small ? 12 : 18
  const slot = H / K, scale = H - GAP * (E - 1) - MIN * E
  // Block positions, then ribbons stacked at both ends.
  let y = top; const blocks = [...now.share].map((s, q) => { const h = MIN + s * scale, b = { q, s, y, h, fill: y + MIN / 2 }; y += h + GAP; return b })
  const cursor = blocks.map(b => b.fill), ribbons: { k: number; q: number; f: number; a0: number; a1: number; b0: number; b1: number }[] = []
  order.forEach((k, row) => {
    let sum = 0; for (let q = 0; q < E; q++) sum += now.flow[k * E + q]
    const h = slot * .74; let a = top + row * slot + (slot - h) / 2
    for (let q = 0; q < E; q++) { const f = now.flow[k * E + q]; if (!f) continue; const d = h * f / sum, e = f * scale; if (f / sum > .012) ribbons.push({ k, q, f: f / sum, a0: a, a1: a + d, b0: cursor[q], b1: cursor[q] + e }); a += d; cursor[q] += e }
  })
  const mid = (xl + xr) / 2, shape = (r: typeof ribbons[0]) => `M${xl},${r.a0}C${mid},${r.a0} ${mid},${r.b0} ${xr},${r.b0}V${r.b1}C${mid},${r.b1} ${mid},${r.a1} ${xl},${r.a1}Z`
  const dots = !playing ? [] : DOTS.map((d, i) => {
    const t = (d.off + clock * .42 * d.v) % 1; let c = 0; const r = ribbons.filter(r => r.k === d.k).find(r => (c += r.f) >= d.at) ?? ribbons.find(r => r.k === d.k)!
    const s = 1 - t, m = (p: number, q: number) => s ** 3 * p + 3 * s * s * t * p + 3 * s * t * t * q + t ** 3 * q
    return { i, x: s ** 3 * xl + 3 * s * s * t * mid + 3 * s * t * t * mid + t ** 3 * xr, y: m((r.a0 + r.a1) / 2, (r.b0 + r.b1) / 2) }
  })
  return <Figure title="Eight experts compete for sixteen kinds of token" illustrative="Simulated in your browser"
    caption="Press play to watch experts drop out within a hundred steps. Then balance through the loss and raise the strength to 5: the loads stay even, and the error ends far above its level without balancing. Too large a bias step also hurts."
    controls={<><Segmented label="Balancing" value={mode} onChange={setMode} options={[{ value: 'off', label: 'Off' }, { value: 'loss', label: 'Through the loss' }, { value: 'bias', label: 'By bias' }]} />
      <Player playing={playing} onPlaying={play} /><Button onClick={() => setSeed(seed + 1)}><Shuffle size={15} />New start</Button>
      <fieldset className="moe-dial" disabled={mode === 'off'}><Slider label={mode === 'bias' ? 'Bias step per batch' : 'Strength of the loss'} value={level[mode]} onChange={v => setLevel({ ...level, [mode]: v })} min={0} max={Math.max(1, LEVELS[mode].length - 1)} format={v => mode === 'off' ? 'off' : String(LEVELS[mode][v])} /></fieldset></>}>
    <div ref={loop}><div ref={box}>
      <svg width={W} height={H + top + 4} role="img" aria-label={`Flow of 16 kinds of token to 8 experts at step ${step}. Shares: ${[...now.share].map(s => `${Math.round(100 * s)}%`).join(', ')}.`} style={{ display: 'block' }}>
        <text className="moe-t" x={xl - 10} y={13} textAnchor="end">Kind of token</text><text className="moe-t" x={xr + bw + 9} y={13}>Expert</text>
        {order.map((k, row) => <text key={k} className="moe-kind" x={xl - 10} y={top + (row + .5) * slot} dy=".34em" textAnchor="end">{NAMES[k]}</text>)}
        {ribbons.map(r => <path key={`${r.k}-${r.q}`} d={shape(r)} fill={color(r.q)} opacity={.62} />)}
        {dots.map(d => <circle key={d.i} cx={d.x} cy={d.y} r={3.2} fill="var(--surface)" />)}
        {blocks.map(b => { const off = b.s < .0005; return <g key={b.q}>
          <rect x={xr + (off ? 1 : 0)} y={b.y + (off ? 1 : 0)} width={bw - (off ? 2 : 0)} height={b.h - (off ? 2 : 0)} rx={4} fill={off ? 'none' : color(b.q)} stroke={off ? 'var(--line-2)' : 'none'} strokeWidth={1.5} strokeDasharray={off ? '3 3' : undefined} />
          <text className={`moe-share ${off ? 'off' : ''}`} x={xr + bw + 9} y={b.y + b.h / 2} dy={!off && b.h > 44 ? '-.2em' : '.34em'}>{b.q + 1}<tspan dx={8}>{off ? 'unused' : b.s < .02 ? 'under 2%' : `${Math.round(100 * b.s)}%${small ? '' : ' of tokens'}`}</tspan></text>
          {!off && b.h > 44 && <text className="moe-fair" x={xr + bw + 9} y={b.y + b.h / 2} dy="1.15em">{(b.s * E).toFixed(1)}× fair share</text>}</g> })}
      </svg>
      <div className="moe-read"><p><b>{now.error.toFixed(3)}</b>{mode === 'off' ? 'prediction error (about 1 before learning)' : `prediction error, against ${offError.toFixed(3)} with balancing off`}</p><p><b>{busiest.toFixed(1)}×</b>fair share at the busiest expert</p><p><b>{idle} of 8</b>experts with under 2% of tokens</p></div>
      <div className="moe-time"><p>Share of tokens per expert during training<span>step {step.toLocaleString('en-US')}</span></p>
        <div><svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden>{bands.map((d, q) => <path key={q} d={d} fill={color(q)} stroke="var(--surface)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />)}</svg>
          <i style={{ left: `${100 * u}%` }} /><input type="range" aria-label="Training step" aria-valuetext={`step ${step}`} min={0} max={1} step={.005} value={u} onChange={e => { setPlaying(false); setU(+e.target.value) }} /></div>
        <ul>{(small ? [0, 100, 500, 1500] : [0, 20, 100, 300, 600, 1000, 1500]).map(s => <li key={s} style={{ left: `${100 * Math.sqrt(s / STEPS)}%` }}>{s.toLocaleString('en-US')}</li>)}</ul></div>
    </div></div>
  </Figure>
}
