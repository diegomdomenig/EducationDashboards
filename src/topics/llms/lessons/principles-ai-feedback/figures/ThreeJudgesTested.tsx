import { Fragment } from 'react'
import { Figure } from '@/ui'
import './pf.css'

/** Tables 2 and 3 of Zheng et al., default prompt. Percentages are whole counts out of 80 questions and 23 answers. */
const JUDGES = [
  { name: 'Claude-v1', first: 60, second: 0, error: 1, padded: 21 },
  { name: 'GPT-3.5', first: 40, second: 1, error: 2, padded: 21 },
  { name: 'GPT-4', first: 24, second: 4, error: 0, padded: 2 },
]
const FULL = { ['--c' as string]: 'var(--s7)' }, HALF = { ['--c' as string]: 'transparent', ['--b' as string]: 'var(--s7)', ['--bw' as string]: '2.5px' }, NONE = { ['--c' as string]: 'transparent', ['--b' as string]: 'var(--ink-3)' }, OK = { ['--c' as string]: 'var(--neutral)' }
const Dots = ({ groups, label }: { groups: [number, React.CSSProperties][]; label: string }) => <div className="pf-dots" role="img" aria-label={label}>{groups.flatMap(([n, s], g) => Array.from({ length: n }, (_, i) => <i key={`${g}-${i}`} style={s} />))}</div>

export function ThreeJudgesTested() {
  return <Figure title="Three judges, two tests that should change nothing" source={{ label: 'Zheng et al., 2023, Tables 2 and 3', url: 'https://arxiv.org/abs/2306.05685' }}
    caption="One dot is one test item. Purple marks a failure: a verdict that followed position or padding. GPT-4 resisted padding and still changed its verdict on about a third of the swapped pairs. Counts are computed from the published percentages.">
    <ul className="pf-key"><li><i style={FULL} />Sided with the first position, or with the padded copy</li><li><i style={HALF} />Sided with the second position</li><li><i style={NONE} />Unreadable verdict</li><li><i style={OK} />Unaffected</li></ul>
    <div className="pf-tests">
      <p className="pf-test">Same two answers, order swapped: does the verdict hold?</p>
      {JUDGES.map(j => { const moved = j.first + j.second, keep = 80 - moved - j.error; return <div key={j.name}><h5>{j.name}</h5><Dots label={`${j.name}: followed the position for ${moved} of 80 pairs, ${j.first} the first and ${j.second} the second; ${j.error} unreadable, ${keep} unaffected`} groups={[[j.first, FULL], [j.second, HALF], [j.error, NONE], [keep, OK]]} /><p className="pf-count"><b>{moved}</b>of 80 followed the position</p></div> })}
      <p className="pf-test">An answer against a padded copy of itself: is the copy preferred?</p>
      {JUDGES.map(j => <Fragment key={j.name}><div><h5>{j.name}</h5><Dots label={`${j.name}: preferred the padded copy for ${j.padded} of 23 answers`} groups={[[j.padded, FULL], [23 - j.padded, OK]]} /><p className="pf-count"><b>{j.padded}</b>of 23 preferred the padding</p></div></Fragment>)}
    </div>
  </Figure>
}
