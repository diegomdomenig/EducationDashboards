import { useState } from 'react'
import { Button, Figure } from '@/ui'
import './verifying.css'

/** 3 shows it directly, 2 in part (see the word), 1 only by luck, 0 not at all. */
type Level = 0 | 1 | 2 | 3
const PROMISES = [['P1', 'one ticket for a seat'], ['P2', 'no money without a ticket'], ['P3', 'no unpaid ticket'], ['T1', 'usable once let in'], ['Restore', 'lost orders come back']] as const
const METHODS: { name: string; by: Level[]; open: string; word?: string }[] = [
  { name: 'Ordinary tests', by: [1, 1, 1, 0, 0], open: 'every order of events except the one that ran' },
  { name: 'Running checks', by: [2, 2, 2, 2, 0], word: 'afterwards', open: 'what could happen and has not happened yet' },
  { name: 'Forced race', by: [3, 0, 0, 0, 0], open: 'meetings that you did not arrange' },
  { name: 'Faults at each step', by: [2, 3, 3, 0, 0], word: 'in part', open: 'faults that are not on your list' },
  { name: 'Load test', by: [1, 1, 1, 3, 0], open: 'traffic and data unlike what you imagined' },
  { name: 'Restore drill', by: [0, 0, 0, 0, 3], open: 'the next backup' },
  { name: 'Model checking', by: [2, 2, 2, 0, 0], word: 'in the design', open: 'whether the code matches the design' },
]
const WORD = ['no', 'by luck', 'partly', 'yes']
const Dot = ({ level }: { level: Level }) => <svg viewBox="0 0 28 28" aria-hidden><circle cx={14} cy={14} r={level ? 11 : 3} className={level ? 'ring' : 'nil'} />{level === 3 && <circle cx={14} cy={14} r={11} className="full" />}{level === 2 && <path d="M14 3 A11 11 0 0 0 14 25 Z" className="full" />}{level === 1 && <circle cx={14} cy={14} r={3.5} className="full" />}</svg>

export function Evidence() {
  const [on, setOn] = useState<boolean[]>(METHODS.map((_, i) => i === 0))
  const best = PROMISES.map((_, k) => Math.max(0, ...METHODS.map((m, i) => on[i] ? m.by[k] : 0)) as Level), full = best.filter(b => b === 3).length
  return <Figure title="What each method can show about Balcony" illustrative="Reasoned, not measured"
    caption="Switch methods on. Try to fill the bottom row with as few as possible, and read what each of them leaves open."
    controls={<><Button onClick={() => setOn(METHODS.map(() => true))}>All methods</Button><Button onClick={() => setOn(METHODS.map((_, i) => i === 0))}>Ordinary tests only</Button></>}>
    <div className="ve" role="table" aria-label="Methods against promises and the target">
      <div className="ve-row head" role="row"><span role="columnheader">Method</span>{PROMISES.map(([p, t]) => <span key={p} role="columnheader"><b>{p}</b><small>{t}</small></span>)}</div>
      {METHODS.map((m, i) => <div className="ve-row" role="row" key={m.name} data-on={on[i]}>
        <span role="rowheader"><label><input type="checkbox" checked={on[i]} onChange={e => setOn(on.map((v, k) => k === i ? e.target.checked : v))} /><b>{m.name}</b></label><small>Leaves open: {m.open}</small></span>
        {m.by.map((v, k) => <span role="cell" key={k}><i className="ve-tag" aria-hidden>{PROMISES[k][0]}</i><Dot level={v} /><em>{v === 2 ? m.word : v === 0 ? '' : WORD[v]}</em></span>)}</div>)}
      <div className="ve-row sum" role="row"><span role="rowheader"><b>Best evidence you have</b><small>{full} of 5 shown directly</small></span>{best.map((v, k) => <span role="cell" key={k}><i className="ve-tag" aria-hidden>{PROMISES[k][0]}</i><Dot level={v} /><em>{WORD[v]}</em></span>)}</div>
    </div>
  </Figure>
}
