import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { Button, Figure, Legend, Plot, Segmented, rng, useWidth } from '@/ui'
import './lc.css'

/** Two invented recipes on one floor. A is worse below about 3e20 FLOPs and better above. */
const FLOOR = 1.9, NOISE = .02, BUDGET = 8e20, BIG = 1e25
const RECIPES = [{ name: 'Recipe A', a: 1.7, b: .24, color: 'var(--s1)' }, { name: 'Recipe B', a: 1.2, b: .18, color: 'var(--s2)' }]
const gap = (r: number, c: number) => RECIPES[r].a * (c / 1e18) ** -RECIPES[r].b
const SIZES = [1e18, 3e18, 1e19, 3e19, 1e20, 3e20], START = [0, 0, 1, 1, 1, 0]
const sup = (c: number) => { const e = Math.floor(Math.log10(c) + 1e-9), m = Math.round(c / 10 ** e); return `${m > 1 ? `${m}×` : ''}10${String(e).replace(/./g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d])}` }
const lx = (c: number) => Math.log(c / 1e18)
/** Fixed noise for the k-th run of each recipe at each size, so a plan always shows the same points. */
const draw = rng(5), EPS = RECIPES.map(() => SIZES.map(() => d3.range(420).map(() => draw.normal())))

type Mode = 'known' | 'shared' | 'separate'
const MODES = [{ value: 'known', label: 'Known' }, { value: 'shared', label: 'Fit one for both' }, { value: 'separate', label: 'Fit one each' }] as const
type Fit = { a: number; b: number; f: number; sse: number }
type Points = { c: number; y: number }[][]
/** Power law above a given floor f: a straight line in log space. */
function line(p: Points[number], f: number): Fit {
  const xs = p.map(q => lx(q.c)), z = p.map(q => Math.log(Math.max(1e-4, q.y - f))), mx = d3.mean(xs)!, mz = d3.mean(z)!, sxx = d3.sum(xs, x => (x - mx) ** 2)
  const b = d3.sum(xs, (x, i) => (x - mx) * (z[i] - mz)) / sxx, a = mz - b * mx
  return { a, b, f, sse: d3.sum(xs, (x, i) => (p[i].y - f - Math.exp(a + b * x)) ** 2) }
}
/** Fits recipes that share one floor, searching for the floor with the smallest total squared error. */
function search(ps: Points): Fit[] {
  const top = d3.min(ps.flat(), q => q.y)! - .01
  return d3.range(81).map(i => ps.map(p => line(p, top * i / 80))).reduce((p, q) => d3.sum(q, f => f.sse) < d3.sum(p, f => f.sse) ? q : p)
}
/** A slope needs two sizes. A slope and a floor need three, or many floors fit equally well. */
function fitAll(pts: Points, mode: Mode): Fit[] | null {
  if (new Set(pts[0].map(q => q.c)).size < (mode === 'known' ? 2 : 3)) return null
  return mode === 'known' ? pts.map(p => line(p, FLOOR)) : mode === 'shared' ? search(pts) : pts.flatMap(p => search([p]))
}
const at = (f: Fit, c: number) => f.f + Math.exp(f.a + f.b * lx(c))
const runs = (counts: number[], eps: (r: number, s: number, k: number) => number): Points => RECIPES.map((_, r) => SIZES.flatMap((c, s) => d3.range(counts[s]).map(k => ({ c, y: FLOOR + gap(r, c) + NOISE * eps(r, s, k) }))))
/** Which recipe the plan picks: the lower extrapolation, or with no usable fit, the lower average at the largest size bought. */
function choose(pts: Points, mode: Mode) {
  const fits = fitAll(pts, mode), top = d3.max(pts[0], q => q.c)
  const v = fits ? fits.map(f => at(f, BIG)) : pts.map(p => d3.mean(p.filter(q => q.c === top), q => q.y)!)
  return { fits, pick: v[0] <= v[1] ? 0 : 1 }
}

export function Commit() {
  const [counts, setCounts] = useState(START), [mode, setMode] = useState<Mode>('known')
  const [chosen, setChosen] = useState<number | null>(null), [replay, setReplay] = useState<{ share: number; fan: Fit[][] } | null>(null)
  const [ref, W] = useWidth()
  const left = BUDGET - d3.sum(counts, (n, s) => 2 * n * SIZES[s]), total = d3.sum(counts)
  const pts = useMemo(() => runs(counts, (r, s, k) => EPS[r][s][k]), [counts])
  const { fits, pick } = useMemo(() => choose(pts, mode), [pts, mode])
  const done = chosen !== null, log = mode === 'known', off = log ? FLOOR : 0
  const clear = () => { setChosen(null); setReplay(null) }
  const change = (s: number, d: number) => { setCounts(c => c.map((n, i) => i === s ? n + d : n)); clear() }
  const runReplay = () => {
    const d = rng(99), fan: Fit[][] = []; let ok = 0
    for (let t = 0; t < 1000; t++) { const c = choose(runs(counts, () => d.normal()), mode); if (c.pick === 0) ok++; if (t < 40 && c.fits) fan.push(c.fits) }
    setReplay({ share: ok / 1000, fan })
  }
  const trueBig = [0, 1].map(r => FLOOR + gap(r, BIG)), equal = 1e18 * (gap(1, BIG) / RECIPES[0].a) ** (-1 / RECIPES[0].b)
  const yDom: [number, number] = log ? [.02, 2.5] : [.8, 3.8], small = W < 520
  const status = total === 0 ? 'Buy some runs first.'
    : done ? <><b className={chosen === 0 ? 'g' : 'b'}>{chosen === 0 ? 'Right.' : 'Wrong.'}</b> At {sup(BIG)} FLOPs, A reaches {trueBig[0].toFixed(3)} and B {trueBig[1].toFixed(3)}. A matches B's final loss with {Math.round(BIG / equal)}× less compute.{replay && <> With fresh noise, this plan picks A in <b>{Math.round(100 * replay.share)}%</b> of 1,000 replays.</>}</>
    : fits ? <>Your fits predict that {RECIPES[pick].name} wins at {sup(BIG)}.{mode === 'separate' && ` Fitted floors: ${fits.map((f, i) => `${f.f.toFixed(2)} for ${'AB'[i]}${f.f < yDom[0] ? ' (below the chart)' : ''}`).join(', ')}.`}{mode === 'shared' && ` Fitted floor: ${fits[0].f.toFixed(2)}${fits[0].f < yDom[0] ? ' (below the chart)' : ''}.`}</>
    : <>{log ? 'One size gives no slope.' : 'Fitting a floor needs at least three sizes.'} At the largest size you bought, {RECIPES[pick].name} is lower.</>

  return <Figure title="Commit before the big run" illustrative="Simulated in your browser"
    caption="Commit, then replay the plan to see how much its fits vary. Next, move the whole budget to 10²⁰ and replay again. Then return to three sizes and compare the two ways of fitting the floor."
    controls={<>
      <div className="lc-buy"><span className="seg-label">Runs of each recipe, by size in FLOPs</span><div>{SIZES.map((c, s) => <div key={c} className={counts[s] ? 'on' : ''}><span>{sup(c)}</span>
        <div><button type="button" aria-label={`Remove a run at ${sup(c)}`} disabled={!counts[s]} onClick={() => change(s, -1)}>−</button><b>{counts[s]}</b><button type="button" aria-label={`Add a run at ${sup(c)}`} disabled={2 * SIZES[s] > left * 1.000001} onClick={() => change(s, 1)}>+</button></div></div>)}</div></div>
      <div className="lc-budget"><span className="seg-label">Budget left</span><b>{Math.max(0, Math.round(100 * left / BUDGET))}%</b><i><em style={{ width: `${100 * Math.max(0, left) / BUDGET}%` }} /></i></div>
      <Segmented label="Floor" options={MODES} value={mode} onChange={m => { setMode(m); setReplay(null) }} />
    </>}>
    <div ref={ref}>
      <Legend items={[...RECIPES.map(r => ({ label: r.name, color: r.color })), replay ? { label: 'fits from 40 replays', color: 'var(--line-2)', shape: 'line' as const } : { label: 'your fit, extended', color: 'var(--ink-3)', shape: 'dash' as const }, ...(done ? [{ label: 'true curve', color: 'var(--ink-3)', shape: 'line' as const }] : [])]} />
      <Plot x={[7e17, 2e25]} xLog y={yDom} yLog={log} height={small ? 320 : 380} clip label={`${log ? 'Loss above the floor' : 'Loss'} against training compute for two recipes`} xLabel="Training compute (FLOPs)" yLabel={log ? 'Loss above the floor (log scale)' : 'Loss, floor included (linear scale)'}
        xTicks={[1e18, 1e20, 1e22, 1e24]} xFormat={sup} yTicks={log ? [.03, .1, .3, 1] : [1, 1.5, 2, 2.5, 3, 3.5]} yFormat={v => String(v)}>
        {({ x, y, w, h }) => {
          const ln = (f: (c: number) => number, from = 7e17) => d3.line<number>(e => x(10 ** e), e => y(Math.max(yDom[0] * .7, f(10 ** e))))(d3.range(Math.log10(from), 25.01, .05))!
          const floors = !log && fits ? (mode === 'shared' ? [{ v: fits[0].f, t: 'fitted floor', c: 'var(--ink-3)' }] : fits.map((f, i) => ({ v: f.f, t: `fitted floor, ${'AB'[i]}`, c: RECIPES[i].color }))) : []
          const close = floors.length === 2 && Math.abs(y(floors[0].v) - y(floors[1].v)) < 20
          return <>
            {!done && <g><rect x={x(3.4e20)} width={w - x(3.4e20)} height={h} fill="var(--sunken)" opacity={.6} />
              <text className="tick" x={(x(3.4e20) + x(BIG)) / 2} y={22} textAnchor="middle">Too expensive to test</text></g>}
            <line className="ref" x1={x(BIG)} x2={x(BIG)} y2={h} /><text className="mark-label" x={x(BIG) - 6} y={h - 10} textAnchor="end">final run</text>
            {replay?.fan.map((fs, t) => fs.map((f, i) => <path key={`${t}-${i}`} d={ln(c => at(f, c) - off, 1e19)} fill="none" stroke={RECIPES[i].color} strokeWidth={1} opacity={.22} />))}
            {!replay && floors.map((f, i) => f.v > yDom[0] && <g key={f.t}><line x2={w} y1={y(f.v)} y2={y(f.v)} stroke={f.c} strokeWidth={1} opacity={.7} />
              <text className="tick" x={6} y={y(f.v) + (close && f.v === Math.min(floors[0].v, floors[1].v) && (i === 0 || floors[0].v !== floors[1].v) ? 16 : -7)}>{f.t}</text></g>)}
            {done && RECIPES.map((r, i) => <path key={i} d={ln(c => gap(i, c) + FLOOR - off)} fill="none" stroke={r.color} strokeWidth={2.5} />)}
            {!replay && fits?.map((f, i) => <path key={i} d={ln(c => at(f, c) - off)} fill="none" stroke={RECIPES[i].color} strokeWidth={2} strokeDasharray="6 5" opacity={done ? .6 : 1} />)}
            {pts.map((p, i) => p.map((q, k) => <circle key={`${i}-${k}`} cx={x(q.c) + (i ? 4 : -4)} cy={y(q.y - off)} r={5} fill={RECIPES[i].color} stroke="var(--surface)" strokeWidth={1.5} />))}
            {done && trueBig.map((v, i) => <circle key={i} cx={x(BIG)} cy={y(v - off)} r={6} fill={RECIPES[i].color} stroke="var(--surface)" strokeWidth={2} />)}
            {done && log && <g>
              <path d={`M${x(equal)},${y(gap(1, BIG))}H${x(BIG) - 8}M${x(equal) + 7},${y(gap(1, BIG)) - 5}L${x(equal)},${y(gap(1, BIG))}L${x(equal) + 7},${y(gap(1, BIG)) + 5}`} fill="none" stroke="var(--ink)" strokeWidth={1.5} />
              <text className="mark-label" x={x(equal) - 10} y={y(gap(1, BIG)) + 20} textAnchor="end">{Math.round(BIG / equal)}× less compute</text>
            </g>}
          </> }}
      </Plot>
      <p className="lc-status" aria-live="polite">{status}</p>
      <div className="lc-commit">
        {!done && RECIPES.map((r, i) => <Button key={r.name} disabled={!total} onClick={() => setChosen(i)}><i style={{ background: r.color }} />Commit to {'AB'[i]}</Button>)}
        {done && <><Button primary disabled={!!replay} onClick={runReplay}>Replay this plan 1,000 times</Button><Button onClick={() => { setCounts(START); clear() }}>Start over</Button></>}
      </div>
    </div>
  </Figure>
}
