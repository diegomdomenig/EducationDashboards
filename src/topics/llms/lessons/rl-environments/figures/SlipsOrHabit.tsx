import { useMemo, useState } from 'react'
import { Shuffle } from 'lucide-react'
import { Button, Figure, Legend, rng, Slider, useWidth } from '@/ui'
import { startMix, train, UPDATES } from './shared'
import './env.css'

const STARTS = [.01, .02, .05, .1, .2, .3, .5], RUNS = 100
const RIGHT = 'var(--s1)', SAME = 'var(--s2)', OTHER = 'var(--neutral)'
const pct = (v: number) => `${Math.round(100 * v)}%`
function Field({ path, title, sub, wins, k }: { path: number[][]; title: string; sub: string; wins: number[]; k: number }) {
  const [box, W] = useWidth(440), small = W < 370, H = small ? 115 : 250, L = 40, T = 8, end = path[UPDATES]
  const x = (t: number) => L + (W - L) * t / UPDATES, y = (v: number) => T + H * (1 - v), edge = (f: (p: number[]) => number) => path.map((p, t) => `${x(t).toFixed(1)},${y(f(p)).toFixed(1)}`)
  const band = (lo: (p: number[]) => number, hi: (p: number[]) => number) => `M${edge(hi).join('L')}L${edge(lo).reverse().join('L')}Z`
  const names = [{ t: 'Right', at: end[0] / 2, tall: end[0], c: 'right' }, { t: 'The recurring mistake', at: end[0] + end[1] / 2, tall: end[1], c: 'same' }]
  const col = (W - L) / STARTS.length, SH = small ? 30 : 44, base = SH + 20
  return <div className="ev-field"><h5>{title}<small>{sub}</small></h5>
    <div ref={box}><svg width={W} height={T + H + 24} role="img" aria-label={`${title}, one run. After ${UPDATES} updates ${pct(end[0])} of attempts are right and ${pct(end[1])} are the recurring mistake.`}>
      <path d={band(p => p[0] + p[1], () => 1)} fill={OTHER} opacity={.55} /><path d={band(p => p[0], p => p[0] + p[1])} fill={SAME} /><path d={band(() => 0, p => p[0])} fill={RIGHT} />
      {[0, 1].map(i => <path key={i} d={`M${edge(p => p[0] + i * p[1]).join('L')}`} fill="none" stroke="var(--surface)" strokeWidth={2} />)}
      {[0, .5, 1].map(v => <text key={v} className="tick" x={L - 7} y={y(v) + 4} textAnchor="end">{pct(v)}</text>)}
      {names.map(n => n.tall > .3 && <text key={n.t} x={W - 14} y={y(n.at) + 5} textAnchor="end" className={`ev-band ${n.c}`}>{n.t}</text>)}
      <text className="tick" x={L} y={T + H + 19}>Start</text><text className="tick" x={W} y={T + H + 19} textAnchor="end">{UPDATES} updates</text>
    </svg></div>
    <h6>Runs out of {RUNS} that end mostly right</h6>
    <svg width={W} height={base + 22} role="img" aria-label={STARTS.map((s, i) => `Starting at ${pct(s)}: ${wins[i]} of ${RUNS} runs`).join('. ')}>
      <rect x={L + k * col} y={0} width={col} height={base + 22} rx={8} fill="var(--accent-wash)" />
      {wins.map((n, i) => { const h = Math.max(2, SH * n / RUNS), cx = L + (i + .5) * col; return <g key={i}><rect x={cx - 11} y={base - h} width={22} height={h} rx={Math.min(3, h / 2)} fill={n ? RIGHT : 'var(--ink-3)'} /><text className="tick" x={cx} y={base - h - 5} textAnchor="middle" style={{ fill: 'var(--ink)', fontWeight: i === k ? 700 : 500 }}>{n}</text><text className="tick" x={cx} y={base + 16} textAnchor="middle">{pct(STARTS[i])}</text></g> })}
    </svg></div>
}
export function SlipsOrHabit() {
  const [k, setK] = useState(1), [seed, setSeed] = useState(1), p = STARTS[k]
  const wins = useMemo(() => [false, true].map(rep => STARTS.map(s => Array.from({ length: RUNS }, (_, i) => train(s, rep, rng(i + 1))[UPDATES][0] > .5).filter(Boolean).length)), [])
  const paths = useMemo(() => [false, true].map(rep => train(p, rep, rng(seed))), [p, seed])
  return <Figure title="Same error rate, opposite outcomes" illustrative="Simulated in your browser"
    caption="The coloured areas follow one run: height is the share of each kind of attempt. Move the starting share of right work and find where the repeated slip stops winning."
    controls={<><Slider label="Right attempts at the start" value={k} onChange={setK} min={0} max={STARTS.length - 1} format={v => pct(STARTS[v])} /><Button onClick={() => setSeed(s => s + 1)}><Shuffle size={15} />Another run</Button></>}>
    <Legend items={[{ label: 'Right', color: RIGHT }, { label: `One recurring mistake (${pct(startMix(p)[1])} at the start)`, color: SAME }, { label: 'Other mistakes', color: OTHER }]} />
    <div className="ev-fields"><Field path={paths[0]} title="Random slips" sub="Any wrong attempt passes 1 time in 10" wins={wins[0]} k={k} /><Field path={paths[1]} title="A repeated slip" sub="The recurring mistake always passes" wins={wins[1]} k={k} /></div>
  </Figure>
}
