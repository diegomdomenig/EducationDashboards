import { useMemo, useRef, useState } from 'react'
import { Figure, Legend, Player, Plot, Segmented, Slider, Toggle, rng, useFrameLoop } from '@/ui'
import './teach.css'

const EASY = 80, HARD = 20, SKILL = { careful: .9, rare: .5 }
type Mix = { careful: number; rare: number }
const BASE: Mix = { careful: .35, rare: .02 }, AFTER = { never: { careful: .887, rare: .002 }, often: { careful: .8, rare: .1 } } as const
/** Without the rare strategy, its share goes to the others in proportion. */
const drop = (m: Mix, absent: boolean): Mix => absent ? { careful: m.careful / (1 - m.rare), rare: 0 } : m
const atLeastOnce = (p: number, k: number) => 1 - (1 - p) ** k
const parts = (m: Mix, k: number) => [atLeastOnce(SKILL.careful * m.careful, k), atLeastOnce(SKILL.rare * m.rare, k)] as const
const cover = (m: Mix, k: number) => { const [a, b] = parts(m, k); return EASY * a + HARD * b }
const pctOf = (v: number) => `${v < .01 && v > 0 ? (100 * v).toFixed(1) : Math.round(100 * v)}%`

/** Fixed order in which problems get solved, shared by both models: a problem's rank decides how lucky its attempts are. */
const shuffled = (n: number, seed: number) => { const r = rng(seed), a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a }
const RANK = [shuffled(EASY, 5), shuffled(HARD, 9)]
/** Left, 80 small discs in 10 columns. Right, the 20 problems that matter in 4 columns of large ones. */
const BLOCKS = [{ cols: 10, cell: 18, r: 7, x0: 0 }, { cols: 4, cell: 28.8, r: 12.4, x0: 196 }] as const, VW = 312, VH = 145

function Field({ mix, k, title }: { mix: Mix; k: number; title: string }) {
  const solved = parts(mix, k), n = [Math.round(EASY * solved[0]), Math.round(HARD * solved[1])], careless = 1 - mix.careful - mix.rare, absent = mix.rare === 0
  const shares = [['Careless', careless, 'var(--neutral)'], ['Careful', mix.careful, 'var(--s1)'], ['Rare', mix.rare, 'var(--s2)']] as const
  return <div>
    <div className="top"><h5>{title}</h5><p><b>{n[0] + n[1]}</b><small>of 100 solved</small></p></div>
    <small className="te-how">How often each strategy is chosen</small>
    <div className="te-share" aria-hidden>{shares.map(([name, v, c]) => <i key={name} style={{ width: `calc(${100 * v}% - ${v ? 4 / 3 : 0}px)`, background: c }} />)}</div>
    <div className="te-share-n">{shares.map(([name, v, c]) => <span key={name}><i style={{ background: c }} />{name} {pctOf(v)}</span>)}</div>
    <svg className="te-dots" viewBox={`0 0 ${VW} ${VH}`} width="100%" role="img" aria-label={`${n[0]} of 80 usual problems and ${n[1]} of 20 rare-strategy problems solved`}>
      {BLOCKS.map((b, g) => RANK[g].map((rank, i) => { const x = b.x0 + (i % b.cols + .5) * b.cell, y = (Math.floor(i / b.cols) + .5) * b.cell, c = g ? 'var(--s2)' : 'color-mix(in oklab, var(--s1) 50%, var(--surface))'
        return <g key={`${g}-${i}`}>{g && absent ? <circle cx={x} cy={y} r={b.r - 1} fill="none" stroke="var(--ink-3)" strokeDasharray="3 3" /> : <circle cx={x} cy={y} r={b.r} fill="var(--line)" />}<circle cx={x} cy={y} r={rank < n[g] ? b.r : 0} fill={c} /></g> }))}
    </svg>
    <div className="te-count"><span>{n[0]} of 80</span><span>{n[1]} of 20</span></div>
  </div>
}

const KS = Array.from({ length: 121 }, (_, i) => 2 ** (i / 12))
/** Play ends at 2^5 = 32 attempts, where the two settings differ most visibly. */
const STOP = 5
export function SameSkills() {
  const [need, setNeed] = useState<keyof typeof AFTER>('never'), [absent, setAbsent] = useState(false), [e, setE] = useState(STOP), [playing, setPlaying] = useState(false)
  const pos = useRef(STOP), k = Math.round(2 ** e), before = drop(BASE, absent), after = drop(AFTER[need], absent)
  const curves = useMemo(() => [before, after].map(m => KS.map(k => [k, cover(m, k)] as const)), [need, absent])
  const cross = KS.map(Math.round).find(k => k > 1 && cover(before, k) > cover(after, k) + .02)
  const ref = useFrameLoop(dt => { pos.current = Math.min(STOP, pos.current + dt * 1.1); setE(pos.current); if (pos.current >= STOP) setPlaying(false) }, playing)
  return <Figure title="Same strategies, chosen in different proportions" illustrative="An invented model: shares set by hand, results computed"
    caption="At 32 attempts, switch *Never* to *Often*. The orange block after RL goes from almost empty to mostly full. Then remove the rare strategy, and the switch does nothing: RL cannot reinforce what is never sampled."
    controls={<div className="te-ctl">
      <Segmented label="Training problems need the rare strategy" value={need} onChange={setNeed} options={[{ value: 'never', label: 'Never' }, { value: 'often', label: 'Often' }]} />
      <Slider label="Attempts each" value={e} onChange={v => { setPlaying(false); pos.current = v; setE(v) }} min={0} max={10} step={.25} format={v => Math.round(2 ** v).toLocaleString('en-US')} />
      <Player playing={playing} onPlaying={p => { if (p && pos.current >= STOP) { pos.current = 0; setE(0) } setPlaying(p) }} />
      <Toggle label="Remove the rare strategy" checked={absent} onChange={setAbsent} /></div>}>
    <div ref={ref}>
      <Legend items={[{ label: '80 problems the careful strategy can solve', color: 'color-mix(in oklab, var(--s1) 50%, var(--surface))' }, { label: absent ? '20 that need the rare strategy: never sampled, so never reinforced' : '20 that need the rare strategy', color: 'var(--s2)' }]} />
      <div className="te-pair"><Field mix={before} k={k} title="Base model" /><Field mix={after} k={k} title="After RL" /></div>
      <Legend items={[{ label: 'Base model', color: 'var(--ink-3)', shape: 'dash' }, { label: 'After RL', color: 'var(--s3)', shape: 'line' }]} />
      <Plot label={`Expected problems solved against attempts. Base ${cover(before, k).toFixed(1)}, after RL ${cover(after, k).toFixed(1)} at ${k} attempts.`} x={[1, 1024]} y={[0, 122]} xLog xTicks={[1, 4, 16, 64, 256, 1024]} yTicks={[0, 50, 100]} height={190} xLabel="Attempts per problem (log scale)" yLabel="Problems solved, of 100" xFormat={v => v.toLocaleString('en-US')} margin={{ right: 24 }}>
        {({ x, y, w, h }) => { const X = x(Math.max(1, k)), CX = x(cross ?? 1), path = (c: (readonly [number, number])[]) => `M${c.map(([a, b]) => `${x(a)},${y(b)}`).join('L')}`
          return <>
            <line x1={X} x2={X} y1={Math.min(y(cover(before, k)), y(cover(after, k)))} y2={h} stroke="var(--line-2)" />
            {cross && <><line className="ref" x1={x(cross)} x2={x(cross)} y1={y(cover(before, cross))} y2={h} /><text className="te-line" x={Math.max(72, Math.min(w - 72, CX))} y={6} textAnchor="middle">Base overtakes at {cross}</text></>}
            <path d={path(curves[0])} fill="none" stroke="var(--ink-3)" strokeWidth={2.5} strokeDasharray="7 5" /><path d={path(curves[1])} fill="none" stroke="var(--s3)" strokeWidth={3.5} />
            {[before, after].map((m, i) => <circle key={i} cx={X} cy={y(cover(m, k))} r={6} fill={i ? 'var(--s3)' : 'var(--ink-3)'} stroke="var(--surface)" strokeWidth={2} />)}
          </> }}
      </Plot>
    </div>
  </Figure>
}
