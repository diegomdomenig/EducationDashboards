import { useState } from 'react'
import { Figure } from '@/ui'
import './concurrency.css'

type Race = 'lost' | 'skew'
/** What a level does with the race: lets both commit, aborts the second on a changed row, aborts one after watching reads, or makes reads lock. */
type Way = 'both' | 'changed' | 'watched' | 'locks'
type Level = { db: string; star?: boolean; lost: Way; skew: Way; some?: boolean }
const GROUPS: { name: string; levels: Level[]; tag?: string }[] = [
  { name: 'Read committed', levels: [{ db: 'PostgreSQL', star: true, lost: 'both', skew: 'both' }, { db: 'Oracle', star: true, lost: 'both', skew: 'both' }, { db: 'SQL Server', star: true, lost: 'both', skew: 'both' }] },
  { name: 'Repeatable read', tag: 'same name, different result', levels: [{ db: 'PostgreSQL', lost: 'changed', skew: 'both' }, { db: 'MySQL', star: true, lost: 'both', skew: 'both' }] },
  { name: 'Serializable', levels: [{ db: 'PostgreSQL', lost: 'changed', skew: 'watched' }, { db: 'MySQL', lost: 'locks', skew: 'locks' }, { db: 'Oracle', lost: 'changed', skew: 'both', some: true }] },
]
type Line = { who: 0 | 1; text: string }
/** What happens on every database, and then what each way of handling it leads to. */
const RACES: Record<Race, { people: [string, string]; tones: [string, string]; reads: Line[]; writes: Line[]; ends: Record<Way, string>; good: string; bad: string }> = {
  lost: { people: ['Ana', 'Ben'], tones: ['A', 'B'], reads: [{ who: 0, text: 'reads 14C: free' }, { who: 1, text: 'reads 14C: free' }],
    writes: [{ who: 0, text: 'marks 14C sold' }, { who: 1, text: 'marks 14C sold: waits' }, { who: 0, text: 'commits' }],
    ends: { both: 'Ben’s write goes ahead, and he commits.', changed: 'Ana commits first. The row has changed since Ben read it, so he is aborted.', watched: '', locks: 'Both reads locked the row, so neither can write. Ben is aborted.' }, good: '14C is sold once', bad: '14C is sold twice' },
  skew: { people: ['Ben, tab 1', 'Ben, tab 2'], tones: ['B', 'T'], reads: [{ who: 0, text: 'counts tickets: 0' }, { who: 1, text: 'counts tickets: 0' }],
    writes: [{ who: 0, text: 'adds 3 tickets' }, { who: 1, text: 'adds 3 tickets' }, { who: 0, text: 'commits' }],
    ends: { both: 'Both tabs commit their 3 tickets.', changed: '', watched: 'Tab 1 commits first. Tab 2’s count is now out of date, so it is aborted.', locks: 'Both counts took locks, so neither can add. Tab 2 is aborted.' }, good: '3 tickets, limit 4', bad: '6 tickets, limit 4' },
}

export function SameName() {
  const [pick, setPick] = useState<{ g: number; i: number; race: Race }>({ g: 1, i: 1, race: 'lost' }), { race } = pick, r = RACES[race], group = GROUPS[pick.g]
  const ways = [...new Set(group.levels.map(l => l[race]))], steps = ways.includes('locks') ? r.reads : [...r.reads, ...r.writes]
  const cell = (g: number, i: number, race: Race) => { const l = GROUPS[g].levels[i], can = l[race] === 'both', on = pick.g === g && pick.i === i && pick.race === race
    return <td><button type="button" className={can ? 'can' : 'not'} aria-pressed={on} onClick={() => setPick({ g, i, race })}>{can ? 'possible' : 'prevented'}{race === 'skew' && l.some ? ' *' : ''}</button></td> }
  return <Figure title="The same name, different promises" source={{ label: 'Hermitage test results', url: 'https://github.com/ept/hermitage' }}
    caption="Select a cell to see what each database under that name does with the race. The cells are one project’s test results. It does not state all versions, so check your own database. The steps are illustrative.">
    <div className="cl">
      <table><thead><tr><th scope="col">Level and database</th><th scope="col">Lost update</th><th scope="col">Write skew</th></tr></thead>
        {GROUPS.map((g, gi) => <tbody key={g.name} className={g.tag ? 'band' : undefined}><tr><th scope="rowgroup" colSpan={3}>{g.name}{g.tag && <em>{g.tag}</em>}</th></tr>{g.levels.map((l, i) => <tr key={l.db}><th scope="row">{l.db}{l.star && <small>default</small>}</th>{cell(gi, i, 'lost')}{cell(gi, i, 'skew')}</tr>)}</tbody>)}
      </table>
      <div className="cl-play" aria-live="polite">
        <h5>{group.name}: {race === 'lost' ? 'lost update' : 'write skew'}</h5>
        <div className="cl-names">{r.people.map((p, i) => <b key={p} className={r.tones[i]}>{p}</b>)}</div>
        <ol>{steps.map((l, k) => <li key={k} className={`w${l.who}`}>{l.text}</li>)}</ol>
        <p className="cl-part">{ways.length > 1 ? 'The same so far. Then:' : 'Then, in every one of them:'}</p>
        <div className="cl-ends">{ways.map(w => { const dbs = group.levels.filter(l => l[race] === w), bad = w === 'both'
          return <div key={w} className={bad ? 'bad' : 'good'} data-on={w === group.levels[pick.i][race] || undefined}><span>{dbs.map(l => l.db).join(', ')}</span><b>{bad ? r.bad : r.good}</b><p>{r.ends[w]}</p></div> })}</div>
      </div>
    </div>
    <p className="cl-foot">* Oracle’s level allows write skew in general. In one test shaped like this one the project once saw an abort, which its author could not reproduce. All eight levels prevent reading uncommitted data.</p>
  </Figure>
}
