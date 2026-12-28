import { useState } from 'react'
import { Button, DataTable, Figure, Plot, Segmented, Toggle } from '@/ui'
import './icl.css'

const gcd = (a: number, b: number): number => b ? gcd(b, a % b) : a, range = (n: number) => Array.from({ length: n }, (_, i) => i + 1)
const RULES = [
  { id: 'half', name: 'Half of n', f: (n: number) => n / 2, prior: .5, c: 'var(--s2)' },
  { id: 'coprime', name: 'How many share no factor with n', f: (n: number) => range(n).filter(k => gcd(k, n) === 1).length, prior: .1, c: 'var(--s7)' },
  { id: 'div', name: 'Number of divisors', f: (n: number) => range(n).filter(k => n % k === 0).length, prior: .1, c: 'var(--accent)' },
]
const ELSE = .3, OFFSETS = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5], INPUTS = [8, 10, 12, 16], NS = range(18).slice(3), HIT = .95, MISS = .05 / 100, ANY = 1 / 100
/** Exact posterior. Each hypothesis is a rule plus an offset c. "Something else" gives 1/100 to any answer. */
function posterior(shown: number, add: number, family: boolean) {
  const hyp = RULES.flatMap(r => [{ r, c: 0, p: r.prior * (family ? .9 : 1) }, ...(family ? OFFSETS.map(c => ({ r, c, p: r.prior * .1 / OFFSETS.length })) : [])])
  let other = ELSE
  for (const n of INPUTS.slice(0, shown)) { const y = RULES[2].f(n) + add; hyp.forEach(h => { h.p *= h.r.f(n) + h.c === y ? HIT : MISS }); other *= ANY }
  const z = other + hyp.reduce((s, h) => s + h.p, 0)
  return { hyp: hyp.map(h => ({ ...h, p: h.p / z })), other: other / z }
}
const pc = (p: number) => p > 0 && p < .005 ? '<1%' : p > .995 && p < 1 ? '>99%' : `${Math.round(100 * p)}%`

export function WhichRule() {
  const [shown, setShown] = useState(1), [add, setAdd] = useState(0), [family, setFamily] = useState(false)
  const { hyp, other } = posterior(shown, add, family), best = hyp.reduce((a, b) => b.p > a.p ? b : a), lost = other > best.p
  const tied = hyp.filter(h => h.p > best.p * .98), answers = [...new Set(tied.map(h => h.r.f(360) + h.c))], sign = (c: number) => c ? ` ${c > 0 ? '+' : '−'} ${Math.abs(c)}` : ''
  return <Figure title="Each example eliminates rules" illustrative="Invented prior, exact arithmetic"
    caption="Add examples and watch rules fade as they miss. Then switch to “Divisors + 3”: every listed rule fails until you allow unknown offsets. With no examples, pale bands cover every offset. One example collapses each band to a line."
    controls={<>
      <div className="icl-step"><Button primary disabled={shown === 4} onClick={() => setShown(shown + 1)}>Add an example</Button><Button disabled={!shown} onClick={() => setShown(shown - 1)}>Remove</Button></div>
      <Segmented label="Rule behind the examples" value={add} onChange={setAdd} options={[{ value: 0, label: 'Divisors' }, { value: 3, label: 'Divisors + 3' }]} />
      <Toggle label="Allow unknown offsets" checked={family} onChange={setFamily} /></>}>
    <div className="icl-chips" aria-label="The prompt so far">{INPUTS.slice(0, shown).map(n => <span key={n}>{n} → {RULES[2].f(n) + add}</span>)}<span className="ask">360 → ?</span></div>
    <div className="icl-rules">
      <Plot label={`Three rules drawn as curves over n from 4 to 18, with ${shown} example points.`} x={[3.5, 18.5]} y={[0, 21]} clip={false} height={400} xTicks={[4, 6, 8, 10, 12, 14, 16, 18]} yTicks={[0, 5, 10, 15, 20]} xLabel="Input n" yLabel="Output" margin={{ left: 34, right: 10 }}>
        {({ x, y, w, h }) => { const path = (f: (n: number) => number) => NS.map((n, i) => `${i ? 'L' : 'M'}${x(n)},${y(f(n))}`).join('')
          return <>
            <svg width={w} height={h} style={{ overflow: 'hidden' }}>
              {RULES.map(r => { const mass = hyp.filter(h => h.r === r).reduce((s, h) => s + h.p, 0), edge = (d: number, ns: number[]) => ns.map(n => `${x(n)},${y(Math.max(0, r.f(n) + d))}`)
                return <polygon key={r.id} points={[...edge(5, NS), ...edge(-5, [...NS].reverse())].join(' ')} fill={r.c} opacity={!family || shown || mass < .02 ? 0 : .17} style={{ transition: 'opacity .6s' }} /> })}
              {hyp.filter(h => !h.c || h.p >= .05).map(({ r, c, p }) => <path key={r.id + c} d={path(n => r.f(n) + c)} fill="none" stroke={p < .05 ? 'var(--ink-3)' : r.c} strokeLinejoin="round" strokeLinecap="round" strokeWidth={p < .05 ? 1.25 : 2 + 5 * Math.sqrt(p)} opacity={p < .05 ? .45 : .5 + .5 * Math.sqrt(p)} style={{ transition: 'stroke-width .45s, opacity .45s' }} />)}
            </svg>
            {INPUTS.slice(0, shown).map(n => { const v = RULES[2].f(n) + add
              return <g key={n} transform={`translate(${x(n)},${y(v)})`}><line y2={h - y(v)} stroke="var(--ink)" strokeDasharray="2 5" opacity={.5} /><circle r={8} fill="var(--ink)" stroke="var(--surface)" strokeWidth={3} /></g> })}
          </> }}
      </Plot>
      <div aria-live="polite">
        <div className="icl-post">
          {RULES.map(r => { const hs = hyp.filter(h => h.r === r), p = hs.reduce((s, h) => s + h.p, 0), top = hs.reduce((a, b) => b.p > a.p ? b : a)
            return <div key={r.id} style={{ ['--c' as string]: r.c }}><span>{r.name}{top.p > .02 && sign(top.c)}</span><b>{pc(p)}</b><div className="bar"><i style={{ width: `${100 * p}%` }} /></div></div> })}
          <div style={{ ['--c' as string]: 'var(--ink-3)' }}><span>Something else</span><b>{pc(other)}</b><div className="bar"><i style={{ width: `${100 * other}%` }} /></div></div>
        </div>
        <div className="icl-ans">Best answer for 360<strong>{lost ? 'No rule fits' : answers.join(' or ')}</strong></div>
      </div>
    </div>
    <DataTable head={['Rule', ...INPUTS.map(n => `n = ${n}`), 'n = 360']} rows={RULES.map(r => [r.name, ...INPUTS.map(r.f), r.f(360)])} />
  </Figure>
}
