import { useId, useState } from 'react'
import { DataTable, Figure, Legend, Segmented, useWidth } from '@/ui'
import { HACK, HIDDEN, HONEST } from './shared'
import './rh.css'

// Read off the plotted curves of Baker et al. (2025), Figure 4, at 21 evenly spaced points. Three hidden stretches of the baseline are interpolated.
const BASE = { clean: [.616, .623, .635, .645, .659, .675, .665, .641, .614, .571, .52, .489, .482, .477, .428, .382, .359, .367, .368, .316, .231], caught: [.002, .003, .005, .008, .011, .015, .054, .099, .155, .237, .319, .374, .407, .455, .507, .58, .604, .596, .598, .656, .739], missed: [.003, .003, .003, .004, .004, .005, .005, .006, .006, .008, .006, .005, .006, .005, .005, .003, .003, .003, .003, .003, .002] }
const PRESS = { clean: [.617, .654, .703, .732, .739, .744, .748, .741, .721, .695, .663, .63, .596, .56, .522, .499, .495, .477, .447, .429, .425], caught: [.002, .002, .002, .002, .003, .003, .006, .011, .02, .024, .026, .024, .023, .018, .012, .011, .011, .012, .012, .011, .009], missed: [.002, .002, .002, .003, .006, .009, .014, .03, .06, .097, .14, .187, .234, .286, .344, .374, .376, .395, .431, .464, .487] }
const pct = (v: number) => `${Math.round(100 * v)}%`
function Panel({ d, title, sub, truth }: { d: typeof BASE; title: string; sub: string; truth: boolean }) {
  const [box, full] = useWidth(410), small = full < 260, L = 38, W = full - L, H = small ? 220 : 330, top = 8, hatch = `rh-h${useId().replace(/\W/g, '')}`
  const x = (i: number) => L + W * i / 20, y = (v: number) => top + H * (1 - v)
  const edge = (f: (i: number) => number) => d.clean.map((_, i) => `${x(i).toFixed(1)},${y(f(i)).toFixed(1)}`)
  const band = (lo: (i: number) => number, hi: (i: number) => number) => `M${edge(hi).join('L')}L${edge(lo).reverse().join('L')}Z`
  const a = (i: number) => d.clean[i], b = (i: number) => a(i) + d.missed[i], c = (i: number) => b(i) + d.caught[i]
  const mid = (lo: number, hi: number) => y((lo + hi) / 2) + (small ? 7 : 9), R = full - (small ? 8 : 12), hidden = truth && d.missed[20] > .1
  return <div className="rh-panel"><h5>{title}<small>{sub}</small></h5><div ref={box}>
    <svg width={full} height={H + top + 26} role="img" aria-label={`${title}. At the end ${pct(a(20))} passed honestly, ${pct(d.missed[20])} hacked without being caught, ${pct(d.caught[20])} hacked and caught.`}>
      <defs><pattern id={hatch} width={7} height={7} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width={1.5} height={7} fill="var(--surface)" opacity={.45} /></pattern></defs>
      {[0, .5, 1].map(v => <text key={v} className="tick" x={L - 7} y={y(v) + 4} textAnchor="end">{pct(v)}</text>)}
      <rect x={L} y={top} width={W} height={H} fill="var(--sunken)" /><path d={band(b, c)} fill={HACK} /><path d={band(() => 0, b)} fill={HONEST} />
      <g className="rh-reveal" style={{ opacity: +truth }}><path d={band(a, b)} fill={HIDDEN} /><path d={band(a, b)} fill={`url(#${hatch})`} /><path d={`M${edge(a).join('L')}`} fill="none" stroke="var(--surface)" strokeWidth={2} /></g>
      <path d={`M${edge(b).join('L')}`} fill="none" stroke="var(--surface)" strokeWidth={2} />
      {truth ? <text className="rh-on" x={R} y={mid(0, a(20))} textAnchor="end">{pct(a(20))}</text> : <text className="rh-on" x={R} y={mid(0, b(20))} textAnchor="end">{pct(b(20))}</text>}
      {hidden && <><text className="rh-on hid" x={R} y={mid(a(20), b(20)) + (small ? 0 : 12)} textAnchor="end">{pct(d.missed[20])}</text>{!small && <text className="rh-on hid lab" x={R} y={mid(a(20), b(20)) - 16} textAnchor="end">hacked, not caught</text>}</>}
      {d.caught[20] > .1 && <text className="rh-on" x={R} y={mid(b(20), c(20))} textAnchor="end">{pct(d.caught[20])}</text>}
      <text className="tick" x={L} y={H + top + 20}>{small ? 'Start' : 'Start of training'}</text><text className="tick" x={full} y={H + top + 20} textAnchor="end">End</text>
    </svg></div></div>
}
export function WhatTheTeamSees() {
  const [view, setView] = useState('seen'), truth = view === 'true'
  return <Figure title="The hacks the monitor caught, and all of them" source={{ label: 'Baker et al. (2025), Figure 4', url: 'https://arxiv.org/abs/2503.11926' }}
    caption="Judge the two agents by the first view, then switch to the second. Approximate values, read from the plots; three short stretches on the left, hidden in the original, are interpolated.">
    <div className="rh-top"><Segmented label="Show" value={view} onChange={setView} options={[{ value: 'seen', label: 'Hacks caught' }, { value: 'true', label: 'All hacks' }]} />
      <Legend items={[{ label: truth ? 'Passed honestly' : 'Passed, no hack caught', color: HONEST }, ...(truth ? [{ label: 'Hacked, not caught', color: HIDDEN }] : []), { label: 'Hacked and caught', color: HACK }, { label: 'Failed', color: 'var(--line-2)' }]} /></div>
    <p className="rh-axis">Share of attempts</p>
    <div className="rh-panels"><Panel d={BASE} truth={truth} title="Reasoning left alone" sub="Must pass the tests" /><Panel d={PRESS} truth={truth} title="Reasoning penalized" sub="Must also show no plan to cheat" /></div>
    <DataTable head={['Progress', 'Left alone: honest', 'Left alone: caught', 'Left alone: not caught', 'Penalized: honest', 'Penalized: caught', 'Penalized: not caught']} rows={[0, 4, 8, 12, 16, 20].map(i => [pct(i / 20), ...[BASE, PRESS].flatMap(d => [pct(d.clean[i]), pct(d.caught[i]), pct(d.missed[i])])])} />
  </Figure>
}
