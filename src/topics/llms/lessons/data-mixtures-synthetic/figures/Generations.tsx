import { useMemo, useRef, useState } from 'react'
import { Button, Figure, Player, Slider, Toggle, rng, useFrameLoop, useWidth } from '@/ui'
import { MODEL, PEOPLE } from './shared'
import './dm.css'

const K = 100, N = 1000, G = 20, STOPS = [0, .01, .02, .05, .1, .2, .5, 1]
const H = (() => { let h = 0; for (let k = 1; k <= K; k++) h += 1 / k; return h })()
const TRUE = Array.from({ length: K }, (_, k) => 1 / (k + 1) / H)
const cumsum = (a: number[]) => { let s = 0; return a.map(v => s += v) }
const TRUE_CUM = cumsum(TRUE)
const pick = (c: number[], u: number) => { u *= c[K - 1]; let lo = 0, hi = K - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (c[m] > u) hi = m; else lo = m + 1 } return lo }

/** `real[k]`: every copy of kind k in the training set was drawn from real text, none from a model. */
type Gen = { counts: number[]; real: boolean[]; alive: number }
/** Each generation draws N texts, a share `f` from the real distribution and the rest from the previous model, which is the empirical distribution of its training set. */
function simulate(seed: number, f: number, keep: boolean): Gen[] {
  const r = rng(seed), out: Gen[] = []
  let train: number[] | null = null, model: number[] = Array(K).fill(0)
  for (let g = 0; g < G; g++) {
    const cum = train ? cumsum(train) : TRUE_CUM, n = Array(K).fill(0)
    if (!keep) model = Array(K).fill(0)
    for (let i = 0; i < N; i++) { const real = !train || r() < f, k = pick(real ? TRUE_CUM : cum, r()); n[k]++; if (!real) model[k]++ }
    train = keep && train ? train.map((v, k) => v + n[k]) : n
    out.push({ counts: train, real: model.map(v => v === 0), alive: train.filter(v => v > 0).length })
  }
  return out
}
const RUNS = 100
const average = (f: number, keep: boolean) => { let s = 0; for (let i = 0; i < RUNS; i++) s += simulate(1000 + i, f, keep)[G - 1].alive; return s / RUNS }

export function Generations() {
  const [si, setSi] = useState(0), [keep, setKeep] = useState(false), [seed, setSeed] = useState(7), [t, setT] = useState(G), [playing, setPlaying] = useState(false), [box, W] = useWidth()
  const f = STOPS[si], gens = useMemo(() => simulate(seed, f, keep), [seed, f, keep]), avg = useMemo(() => average(f, keep), [f, keep])
  const clock = useRef(0)
  const loop = useFrameLoop(dt => { clock.current += dt * 4; if (clock.current >= 1) { clock.current = 0; const n = t + 1; setT(Math.min(G, n)); if (n >= G) setPlaying(false) } }, playing)
  const wide = W > 600, labelW = wide ? 92 : 34, countW = wide ? 70 : 34, cw = (W - labelW - countW) / K, rh = wide ? 17 : 13, headH = 54
  const shade = (c: number, real: boolean) => `color-mix(in oklab, ${real ? PEOPLE : MODEL} ${Math.round(28 + 72 * Math.min(1, Math.log(1 + c) / Math.log(1 + 200)))}%, var(--surface))`
  const shown = gens.slice(0, t), last = shown.at(-1)
  return <Figure title="Twenty generations, each trained on the last one's output" illustrative="Simulated in your browser"
    caption="Each row is one generation's training set, each column a kind of text. Press play and watch the right side go blank first. Then add real text to every generation and find the smallest share that keeps 80 kinds alive."
    controls={<>
      <Slider label="Real text mixed into each generation" value={si} onChange={setSi} min={0} max={STOPS.length - 1} format={i => `${Math.round(100 * STOPS[i])}%`} />
      <Toggle label="Keep all earlier data" checked={keep} onChange={setKeep} />
      <Player playing={playing} onPlaying={p => { if (p && t >= G) setT(1); setPlaying(p) }} onReset={() => { setPlaying(false); setT(1) }} />
      <Button onClick={() => setSeed(seed + 1)}>New random run</Button>
    </>}>
    <div className="dm-read">
      <div><b>{last?.alive ?? 0}</b><span>kinds of 100 left after generation {t}, in this run</span></div>
      <div><b>{avg.toFixed(1)}</b><span>left after generation {G}, averaged over {RUNS} runs</span></div>
    </div>
    <div ref={loop}><div ref={box}>
      <svg width={W} height={headH + G * rh + 4} role="img" aria-label={`Kinds of text present in the training set of each generation, with ${Math.round(100 * f)}% real text per generation${keep ? ', keeping all earlier data' : ''}. After generation ${t}: ${last?.alive} of 100. Average over ${RUNS} runs at generation ${G}: ${avg.toFixed(1)}.`}>
        <text className="tick" x={labelW + 14 * cw} y={16}>{wide ? 'How common each kind is in real text' : 'Frequency in real text'}</text>
        <text className="tick" x={labelW + 14 * cw} y={headH - 16}>Common</text><text className="tick" x={W - countW - 4} y={headH - 16} textAnchor="end">Rare</text>
        {TRUE.map((p, k) => <rect key={k} x={labelW + k * cw} y={headH - 8 - p / TRUE[0] * 34} width={Math.max(1, cw - 1)} height={Math.max(1, p / TRUE[0] * 34)} fill="var(--ink-3)" />)}
        {wide && <text className="tick" x={0} y={headH + rh - 4}>Generation</text>}
        <text className="tick" x={W} y={headH - 10} textAnchor="end">{wide ? 'Kinds left' : 'Left'}</text>
        {gens.slice(t).map((_, i) => <rect key={i} x={labelW} y={headH + (t + i) * rh + 1} width={K * cw - 1} height={rh - 2} fill="var(--sunken)" />)}
        {shown.map((g, i) => <g key={i} transform={`translate(0,${headH + i * rh})`}>
          {(i === 0 || (i + 1) % 5 === 0) && <text className="tick" x={labelW - 10} y={rh - 4} textAnchor="end">{i + 1}</text>}
          {g.counts.map((c, k) => c > 0 && <rect key={k} x={labelW + k * cw} y={1} width={Math.max(1, cw - 1)} height={rh - 2} rx={1} fill={shade(c, g.real[k])} />)}
          <text className="tick" style={{ fill: 'var(--ink)' }} x={W} y={rh - 4} textAnchor="end">{g.alive}</text>
        </g>)}
      </svg>
    </div></div>
    <div className="dm-tank-key"><span><i style={{ background: shade(200, true) }} />All copies from real text</span><span><i style={{ background: shade(200, false) }} />Some copies from the previous model</span><span><i style={{ background: `linear-gradient(to right, ${shade(1, false)}, ${shade(200, false)})`, width: 44 }} />Few to many copies</span><span><i />Lost</span></div>
    <p className="dm-by dm-stack"><span aria-hidden={keep}>Each generation trains only on the newest sample of 1,000 texts.</span><span aria-hidden={!keep}>With all earlier data kept, nothing in the first sample can be lost. That follows from the set-up and is not a finding.</span></p>
  </Figure>
}
