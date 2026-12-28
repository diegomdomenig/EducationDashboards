import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { Button, DataTable, Figure, Plot, rng, Slider } from '@/ui'
import { sig } from './model'

type M = number[][]
const mul = (a: M, b: M): M => a.map(r => b[0].map((_, j) => r.reduce((s, v, k) => s + v * b[k][j], 0)))
/** Largest absolute row sum: the most any output can grow when every input is at most 1. The measure used in the paper. */
const gain = (a: M) => Math.max(...a.map(r => r.reduce((s, v) => s + Math.abs(v), 0)))
/** Non-negative, then rows and columns scaled to sum to one, 20 rounds. */
function balance(m: M): M {
  let a = m.map(r => r.map(Math.abs))
  for (let i = 0; i < 20; i++) { const c = a[0].map((_, j) => a.reduce((p, r) => p + r[j], 0)); a = a.map(r => r.map((v, j) => v / c[j])); a = a.map(r => { const s = r.reduce((p, q) => p + q); return r.map(v => v / s) }) }
  return a
}
const I: M = [0, 1, 2, 3].map(i => [0, 1, 2, 3].map(j => +(i === j))), LOW = .25, HIGH = 1e5, RUNS = 21
export function SixtyMixings() {
  const [noise, setNoise] = useState(.25), [seed, setSeed] = useState(1)
  const { free, held } = useMemo(() => {
    const r = rng(seed); let b = I; const held = [1]
    const free = d3.range(RUNS).map(n => { let a = I; const g = [1]; for (let l = 1; l <= 60; l++) { const m = I.map(row => row.map(v => v + noise * r.normal())); a = mul(m, a); g.push(gain(a)); if (!n) { b = mul(balance(m), b); held.push(gain(b)) } } return g })
    return { free, held }
  }, [noise, seed])
  return <Figure source={{ label: 'reported peak from Xie et al. (2025)', url: 'https://arxiv.org/abs/2512.24880' }} title="Small gains compound across sixty layers" illustrative="Simulated in your browser"
    caption="Each red line passes through sixty random 4 by 4 matrices, all close to the identity. Raise the size of the changes and the free runs climb by powers of ten. The constrained run stays at 1. The gain is for the signal that is amplified most."
    controls={<><Slider label="Size of the changes" value={noise} min={.05} max={.3} step={.05} onChange={setNoise} format={v => v.toFixed(2)} /><Button onClick={() => setSeed(seed + 1)}>New random matrices</Button></>}>
    <Plot label={`Largest gain by layer. After 60 layers the free runs range from ${sig(d3.min(free, f => f[60])!)} to ${sig(d3.max(free, f => f[60])!)}, and the constrained run is at ${sig(held[60])}.`} height={340} x={[0, 60]} y={[LOW, HIGH]} yLog clip margin={{ left: 64 }} yTicks={[1, 10, 100, 1000, 1e4, 1e5]} yFormat={sig} xLabel="Layers passed" yLabel="Largest gain">
      {({ x, y, w }) => {
        const wide = w > 420, line = d3.line<number>((_, i) => x(i), v => y(Math.max(LOW, v)))
        return <>
          {free.slice(1).map((f, i) => <path key={i} d={line(f)!} fill="none" stroke="var(--s8)" strokeWidth={1.25} opacity={.28} />)}
          <line className="ref" x2={w} y1={y(3000)} y2={y(3000)} /><text className="mark-label" x={8} y={y(3000) - 8}>{wide ? 'Reported in a 27B model: about 3,000' : '27B model: about 3,000'}</text>
          <path d={line(free[0])!} fill="none" stroke="var(--s8)" strokeWidth={3} strokeLinejoin="round" />
          <path d={line(held)!} fill="none" stroke="var(--accent)" strokeWidth={3} />
          <text className="mark-label" x={8} y={y(3000) + 20}>Free mixing, {RUNS} runs</text>
          <text className="mark-label" x={w - 4} y={y(1) + 20} textAnchor="end">Rows and columns sum to one</text>
        </>
      }}
    </Plot>
    <DataTable head={['Layers passed', 'Free, bold run', 'Free, median run', 'Constrained']} rows={d3.range(0, 61, 5).map(l => [l, sig(free[0][l]), sig(d3.median(free, f => f[l])!), sig(held[l])])} />
  </Figure>
}
