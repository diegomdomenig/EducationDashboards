import { Fragment, useState } from 'react'
import { Figure, Segmented } from '@/ui'
import './fr.css'

const HEAD = [['Olmo 3 32B', 'Allen Institute, 2025'], ['DeepSeek-V4-Pro', 'DeepSeek, 2026'], ['Kimi K3', 'Moonshot, 2026']]
// a leading ? marks something the report does not state, or that was not released
const GROUPS: [string, [string, string, string, string][]][] = [
  ['Pretraining', [
    ['Parameters', '32B, all used', '1.6T, 49B used per token', '2.8T, 104B used per token'],
    ['Tokens read', '5.5T, plus two short later stages', '33T', '?Not stated'],
    ['Input', 'Text', 'Text', 'Text, images and video from the start'],
    ['Data mixture', 'Published in full', '?Kinds only, no shares', '?Kinds only, no shares'],
    ['Attention', 'Short window in three of four layers', 'Merged entries in every layer', 'Running summary in three of four layers'],
  ]],
  ['Post-training', [
    ['Demonstrations', 'Published in full', '?Amount not stated', '?Amount not stated'],
    ['Comparisons', 'DPO', '?None described', '?None described'],
    ['RL', 'One run on mixed tasks', 'Specialists by domain and effort', 'Three domains at three effort levels'],
    ['Work with no answer key', 'A judge model gives a score', 'The policy judges, with written criteria', 'A judge writes criteria, then compares'],
    ['Merging specialists', 'No specialists to merge', 'More than ten teachers', 'Nine teachers'],
  ]],
  ['What an outsider gets', [
    ['Weights', 'Yes', 'Yes', 'Yes'],
    ['Training data', 'Yes', '?Not released', '?Not released'],
    ['Time or cost', '56 days, $2.75M to rent', '?Not stated', '?Not stated'],
    ['Contamination checks', 'Described', '?Not mentioned', '?Not mentioned'],
    ['Safety', 'Benchmarks reported', '?Not mentioned', 'Hacking ability tested; no other safety tests mentioned'],
  ]],
]
const gap = (c: string) => c[0] === '?', ALL = GROUPS.flatMap(g => g[1])
const COUNT = HEAD.map((_, i) => ALL.filter(r => gap(r[i + 1])).length)
export function ThreeRecipes() {
  const [view, setView] = useState<'all' | 'gaps'>('all'), only = view === 'gaps'
  return <Figure title="Three recipes, and the holes in their reports" controls={<Segmented label="Show" value={view} onChange={setView} options={[{ value: 'all', label: 'The recipes' }, { value: 'gaps', label: 'Only the gaps' }]} />}
    caption="Read across for the recipes, then switch to the gaps. The least capable of the three models teaches most about how it was made. “Not mentioned” rests on our search of each report’s text. Reports are linked under Sources.">
    <p className="fr-key"><i />Not stated in the report, or not released</p>
    <div className={`fr-rec ${only ? 'gaps' : ''}`}>
      <div className="corner" />{HEAD.map(([a, b], k) => <div className="h" key={a}>{a}<small>{only ? `${COUNT[k]} gaps` : b}</small></div>)}
      {GROUPS.map(([g, rows]) => <Fragment key={g}>{!only && <div className="grp">{g}</div>}{rows.filter(r => !only || r.slice(1).some(gap)).map(([r, ...cells]) => <Fragment key={r}><div className="r">{r}</div>{cells.map((c, i) => <div key={i} className={`c ${gap(c) ? 'gap' : ''}`}><span>{gap(c) ? c.slice(1) : c}</span></div>)}</Fragment>)}</Fragment>)}
    </div>
  </Figure>
}
