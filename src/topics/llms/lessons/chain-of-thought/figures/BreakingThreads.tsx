import { useMemo, useState } from 'react'
import { Figure, Legend, Plot, rng, Segmented, Slider } from '@/ui'
import './cot.css'

const CHAINS = 60, STEPS = 100
const DRAWS = (() => { const r = rng(5); return Array.from({ length: CHAINS }, () => Array.from({ length: STEPS }, () => [r(), r()])) })()
const pct = (v: number) => `${Math.round(100 * v)}%`, survive = (q: number, d: number) => 1 - (1 - q) * (1 - d)
const PRESETS = [{ value: 'base', label: 'Baseline', q: .98, d: 0 }, { value: 'better', label: '99% per step', q: .99, d: 0 }, { value: 'repair', label: 'Repair 80%', q: .98, d: .8 }]
export function BreakingThreads() {
  const [q, setQ] = useState(.98), [d, setD] = useState(0), [at, setAt] = useState(50), [seen, setSeen] = useState(['base'])
  const now = PRESETS.find(p => Math.abs(p.q - q) < 1e-6 && Math.abs(p.d - d) < 1e-6)?.value ?? '', keep = survive(q, d)
  const pick = (v: string) => { const p = PRESETS.find(p => p.value === v)!; setQ(p.q); setD(p.d); setSeen(s => s.includes(v) ? s : [...s, v]) }
  const chains = useMemo(() => DRAWS.map(c => { let end = STEPS, broke = false; const fixed: number[] = []
    for (let s = 0; s < STEPS && !broke; s++) if (c[s][0] > q) { if (c[s][1] < d) fixed.push(s + 1); else { end = s + 1; broke = true } }
    return { end, broke, fixed } }).sort((a, b) => b.end - a.end || +a.broke - +b.broke), [q, d])
  const alive = chains.filter(c => c.end > at || !c.broke).length
  const curves = [...PRESETS.filter(p => p.value !== now && seen.includes(p.value)).map(p => ({ name: p.label, k: survive(p.q, p.d), on: false })), { name: PRESETS.find(p => p.value === now)?.label ?? 'Your setting', k: keep, on: true }]
  const path = (k: number, x: (v: number) => number, y: (v: number) => number) => Array.from({ length: STEPS + 1 }, (_, s) => `${s ? 'L' : 'M'}${x(s)},${y(k ** s)}`).join('')
  return <Figure title="Sixty chains, each drawn up to its first unrepaired mistake" illustrative="Simulated with independent errors"
    caption="Choose *99% per step*, then *Repair 80%*. Each curve you visit stays in grey, so you can compare them. Then change the chain length: repair matters more as chains grow."
    controls={<><Segmented label="Compare" options={PRESETS} value={now} onChange={pick} />
      <Slider label="Accuracy of each step" value={q} onChange={setQ} min={.9} max={.995} step={.005} format={v => `${(100 * v).toFixed(1)}%`} /><Slider label="Mistakes repaired" value={d} onChange={setD} min={0} max={.95} step={.05} format={pct} /><Slider label="Chain length" value={at} onChange={setAt} min={1} max={STEPS} /></>}>
    <div className="cot-read" style={{ marginBottom: 12 }}><strong>{pct(keep ** at)} survive {at} {at === 1 ? 'step' : 'steps'}</strong>In this simulation, {alive} of {CHAINS}.</div>
    <Legend items={[{ label: 'Still correct', color: 'var(--s1)', shape: 'line' }, { label: 'Unrepaired mistake', color: 'var(--bad)' }, ...(d > 0 ? [{ label: 'Repaired mistake', color: 'var(--ink)' }] : []), { label: 'Expected share', color: 'var(--ink)', shape: 'dash' }]} />
    <Plot x={[0, STEPS]} y={[0, 1]} height={450} margin={{ right: 92 }} xLabel="Steps in the chain" yLabel="Share of chains" yFormat={pct} label={`${pct(keep ** at)} of chains are expected to survive ${at} steps`}>
      {({ x, y, w, h }) => { const Y = (i: number) => y((i + .5) / CHAINS)
        const tags = curves.map(c => ({ ...c, y: y(c.k ** STEPS) })).sort((a, b) => b.y - a.y); tags.forEach((t, i) => { t.y = Math.min(t.y, i ? tags[i - 1].y - 36 : h - 16) })
        return <>
          <path d={chains.map((c, i) => `M0,${Y(i)}H${x(c.end)}`).join('')} stroke="var(--s1)" strokeWidth={2} />
          {chains.map((c, i) => c.broke && <circle key={i} cx={x(c.end)} cy={Y(i)} r={3} fill="var(--bad)" />)}
          {chains.flatMap((c, i) => c.fixed.map(s => <circle key={`${i}-${s}`} cx={x(s)} cy={Y(i)} r={3} fill="var(--ink)" stroke="var(--surface)" />))}
          {curves.map(c => <g key={c.name} fill="none"><path d={path(c.k, x, y)} stroke="var(--surface)" strokeWidth={5} /><path d={path(c.k, x, y)} stroke={c.on ? 'var(--ink)' : 'var(--ink-3)'} strokeWidth={2} strokeDasharray={c.on ? '7 4' : undefined} /></g>)}
          <line x1={x(at)} x2={x(at)} y1={0} y2={h} stroke="var(--ink)" /><circle cx={x(at)} cy={y(keep ** at)} r={6} fill="var(--ink)" stroke="var(--surface)" strokeWidth={2} />
          {tags.map(t => <g key={t.name} className={`cot-tag ${t.on ? 'on' : ''}`} transform={`translate(${w + 8},${t.y})`}><text>{t.name}</text><text y={16}>{pct(t.k ** at)} at {at}</text></g>)}
        </> }}
    </Plot>
  </Figure>
}
