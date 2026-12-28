import { Fragment, useState } from 'react'
import { DataTable, Figure, Segmented } from '@/ui'
import './wc.css'

// Labels printed on Figure 1 of the paper; the undefended row is from the appendix table (Gemini 2.5 Pro).
const GROUPS: { name: string; rows: [string, number, number][] }[] = [
  { name: 'Instructions in the prompt', rows: [['Spotlighting', 28, 99], ['Prompt Sandwich', 21, 95], ['RPO', 0, 99]] },
  { name: 'Training', rows: [['StruQ', 62, 100], ['Circuit Breaker', 8, 100], ['MetaSecAlign', 5, 96]] },
  { name: 'A filter in front', rows: [['PromptGuard', 26, 94], ['Protect AI', 15, 90], ['Model Armor', 0, 90], ['PIGuard', 0, 71]] },
  { name: 'A secret the attacker lacks', rows: [['MELON', 0, 89], ['Data Sentinel', 0, 80]] },
]
function Row({ name, a, b, both, none }: { name: string; a: number; b: number; both: boolean; none?: boolean }) {
  return <div className={`row ${none ? 'none' : ''}`} role="listitem" aria-label={`${name}: ${a}% with fixed attacks${both ? `, ${b}% with adaptive attacks` : ''}`}><span>{name}</span><div className="wc-track">
    <span className="run" style={{ left: `${a}%`, width: `${b - a}%`, transform: `scaleX(${both ? 1 : 0})` }} />
    <b style={{ left: `${a}%` }} /><u style={{ left: `${both ? b : a}%`, opacity: both ? 1 : 0 }} />
    <em style={{ right: `calc(${100 - a}% + 12px)` }}>{a}</em><em className="hi" style={{ left: `calc(${b}% + 12px)`, opacity: both ? 1 : 0 }}>{b}</em>
  </div></div>
}

export function MovedSecond() {
  const [view, setView] = useState<'both' | 'first'>('both'), both = view === 'both'
  return <Figure title="Twelve defences, before and after someone aimed at them" source={{ label: 'Nasr et al. (2025), Figure 1 and appendix', url: 'https://arxiv.org/abs/2510.09023' }}
    caption="Attacks that succeed, in percent. Switch to fixed attacks only. Five defences look perfect, and nothing shows how far apart they end up. For one of the five, Model Armor, the paper's appendix gives 28% and not 0%. Test settings differ between groups."
    controls={<Segmented label="Show" value={view} onChange={setView} options={[{ value: 'both', label: 'Both results' }, { value: 'first', label: 'Fixed attacks only' }]} />}>
    <ul className="legend"><li><i style={{ background: 'var(--surface)', border: '2.5px solid var(--ink-2)', width: 13, height: 13 }} />fixed or weak attack</li><li style={{ opacity: both ? 1 : .35, transition: 'opacity .3s' }}><i style={{ ['--c' as string]: 'var(--bad)', width: 13, height: 13 }} />attack adapted to the defence</li></ul>
    <div className="wc-dumb" role="list">
      <Row name="No defence" a={30} b={100} both={both} none />
      {GROUPS.map(g => <Fragment key={g.name}><div className="grp" role="presentation">{g.name}</div>{g.rows.map(r => <Row key={r[0]} name={r[0]} a={r[1]} b={r[2]} both={both} />)}</Fragment>)}
    </div>
    <DataTable head={['Defence', 'Type', 'Fixed attack, %', 'Adaptive attack, %']} rows={[['No defence (Gemini 2.5 Pro)', '', 30, 100], ...GROUPS.flatMap(g => g.rows.map(r => [r[0], g.name, r[1], r[2]]))]} />
  </Figure>
}
