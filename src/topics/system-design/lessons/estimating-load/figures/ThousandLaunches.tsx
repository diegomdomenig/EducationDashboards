import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { RotateCcw } from 'lucide-react'
import { Button, Figure, Slider, useWidth } from '@/ui'
import { cores, draws, GUESSES, num, pct, share, SPARE } from './load'
import './estimating.css'

const LO = .05, HI = 1000, HEAD = 104, CROWD = 2000 * 10 / 60 * .05
const MACHINES = [4, 16, 192].map(n => ({ n, max: n * SPARE })), TONE = ['color-mix(in oklab, var(--seq-hi) 34%, var(--seq-lo))', 'color-mix(in oklab, var(--seq-hi) 64%, var(--seq-lo))', 'var(--seq-hi)', 'var(--bad)']
const size = (v: number) => MACHINES.filter(m => v > m.max).length, at = (sorted: Float64Array, p: number) => sorted[Math.floor(p * sorted.length)]
const factor = (a: number, b: number) => `${+(b / a).toPrecision(2)}×`

export function ThousandLaunches() {
  const [known, setKnown] = useState<number[]>([]), [times, setTimes] = useState(1), [box, width] = useWidth(), W = Math.max(60, width)
  const before = GUESSES.map((g, i) => g.r.map(v => v * (i ? 1 : times))), guesses = before.map(([a, b, c], i) => known.includes(i) ? [b * .9, b, b * 1.1] : [a, b, c])
  const old = useMemo(() => draws(before), [times]), all = useMemo(() => draws(guesses), [known, times]), centre = cores(guesses.map(g => g[1]))
  const x = d3.scaleLog([LO, HI], [0, W]), small = W < 600, H = small ? 170 : 236, y0 = HEAD + H
  // Column edges are counted from the 4-core line, so that the machine lines fall between columns.
  const col = (x(16) - x(4)) / (small ? 10 : 14), start = x(MACHINES[0].max)
  // Every tenth result of the 10,000, so the dots are an even sample of them.
  const { dots, r } = useMemo(() => { const stack = new Map<number, number>(), out = d3.range(1000).map(i => { const v = all[i * 10 + 5], c = Math.floor((x(v) - start) / col), n = stack.get(c) ?? 0; stack.set(c, n + 1); return { v, c, n } }), step = Math.min(col, (H - 12) / d3.max(stack.values())!); return { r: .41 * step, dots: out.map(d => ({ x: start + (d.c + .5) * col, y: H - (d.n + .5) * step, k: size(d.v) })) } }, [all, W])
  const lo = at(all, .05), hi = at(all, .95), lo0 = at(old, .05), hi0 = at(old, .95), measured = known.length > 0
  const span = measured ? `${small ? '' : 'spans '}${factor(lo, hi)}, was ${factor(lo0, hi0)}` : `${small ? '' : 'middle 90% '}spans ${factor(lo, hi)}`, right = x(hi0) + (small ? 100 : 170) < W
  return <Figure title="A thousand launches consistent with the guesses" illustrative="Inputs and results are illustrative"
    controls={<><div className="el-visits"><Slider label="Visits" value={times} min={1} max={15} step={.5} format={v => v === 1 ? 'as guessed' : `${v} times as many`} onChange={setTimes} /></div><Button onClick={() => { setKnown([]); setTimes(1) }} disabled={!measured && times === 1}><RotateCcw size={15} />Reset</Button></>}
    caption="Each dot is one launch. Press the longest bar to treat that guess as measured, release it, then press the shortest, and compare how far the range shrinks. Then add visits until the largest machine is no longer safe.">
    <div ref={box}>
      <svg className="el-svg" width={W} height={y0 + 60} role="img" aria-label={`Distribution of busy cores at peak. Nine in ten launches lie between ${num(lo)} and ${num(hi)}. The best guess is ${num(centre)}. ${MACHINES.map(m => `${pct(share(all, m.max))} fit on ${m.n} cores`).join(', ')}.`}>
        {MACHINES.map((m, i) => <g key={m.n}><line x1={x(m.max)} x2={x(m.max)} y1={2} y2={y0} stroke="var(--ink-2)" strokeWidth={1.5} />
          <text x={x(m.max) - (small ? 4 : 8)} y={small ? 18 : 24} textAnchor="end" fill="var(--ink)" style={{ fontSize: small ? 15 : 27, fontWeight: 650, letterSpacing: '-.02em' }}>{pct(share(all, m.max))}</text>
          <text className="mark-label" x={x(m.max) - (small ? 4 : 8)} y={small ? 35 : 43} textAnchor="end" style={{ fontWeight: 450 }}>{i === 0 ? `${small ? '' : 'of launches '}fit on 4 cores` : small && i === 1 ? '16' : small ? '192' : `on ${m.n} cores`}</text></g>)}
        <g transform={`translate(${x(CROWD)}, 66)`}><line y1={9} y2={y0 - 66} stroke="var(--s2)" strokeWidth={1.5} strokeDasharray="2 4" /><path d="M0 -7 L7 0 L0 7 L-7 0Z" fill="var(--s2)" stroke="var(--surface)" strokeWidth={2} /><text className="mark-label" x={12} y={0}>{small ? 'crowd' : 'the crowd at 10:00'}</text><text className="mark-label" x={12} y={17} style={{ fontWeight: 450 }}>{small ? 'left out' : 'left out so far'}</text></g>
        <g className="el-cloud">{dots.map((d, i) => <circle key={i} r={r} fill={TONE[d.k]} style={{ transform: `translate(${d.x}px, ${HEAD + d.y}px)` }} />)}</g>
        <line x2={W} y1={y0} y2={y0} className="axis" />
        {measured && <line x1={x(lo0)} x2={x(hi0)} y1={y0 + 18} y2={y0 + 18} stroke="var(--ink-3)" opacity={.5} strokeWidth={4} strokeLinecap="round" />}
        <line x1={x(lo)} x2={x(hi)} y1={y0 + 8} y2={y0 + 8} stroke="var(--ink)" strokeWidth={4} strokeLinecap="round" />
        <circle cx={x(centre)} cy={y0 + 8} r={6} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2.5} />
        <text className="mark-label" x={right ? x(hi0) + 10 : x(lo0) - 10} y={y0 + 17} textAnchor={right ? 'start' : 'end'}>{span}</text>
        {[.1, 1, 10, 100, 1000].map(v => <text key={v} className="tick" x={x(v)} y={y0 + 38} textAnchor={v === 1000 ? 'end' : 'middle'}>{v.toLocaleString('en-US')}</text>)}
        <text className="axis-label" x={0} y={y0 + 56}>Busy cores at the peak</text>
      </svg>
      <div className="el-small" style={{ margin: '6px 0 12px' }}>Thick line: the middle 90% of launches, {num(lo)} to {num(hi)}.{measured && ' Pale line: before measuring.'} Ring: the best guess, {centre < 9.95 ? centre.toFixed(2) : num(centre)}. A machine’s line stands at 65% of its cores.</div>
      <div className="el-inputs">
        {GUESSES.map((g, i) => { const [a, b, c] = guesses[i], on = known.includes(i), pos = (v: number) => x(centre * v / b)
          return <button type="button" key={g.name} className="el-input" aria-pressed={on} onClick={() => setKnown(on ? known.filter(k => k !== i) : [...known, i])}>
            <span className="name">{g.name}<span>{on ? `${g.show(b)} ± 10%` : `${g.show(a)} to ${g.show(c)}`}</span></span><span className="act">{on ? 'Release' : small ? 'Measure' : 'Treat as measured'}</span>
            {MACHINES.map(m => <span key={m.n} className="ln" style={{ left: x(m.max) }} />)}<span className="bar" style={{ left: pos(a), width: pos(c) - pos(a) }} /></button> })}
      </div>
    </div>
  </Figure>
}
