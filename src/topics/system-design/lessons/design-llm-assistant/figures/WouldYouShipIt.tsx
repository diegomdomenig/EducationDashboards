import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Figure, Segmented } from '@/ui'
import './assistant.css'

/** name, questions, right before, got better, got worse */
type Group = [string, number, number, number, number]
const GROUPS: Group[] = [['Look up a fact', 250, 205, 30, 10], ['How do I …?', 125, 100, 18, 10], ['Compare', 75, 57, 8, 6], ['Exceptions', 50, 39, 2, 12]]
const total = (i: 1 | 2 | 3 | 4) => GROUPS.reduce((s, g) => s + g[i], 0), ALL = total(1), BEFORE = total(2), AFTER = BEFORE + total(3) - total(4), pc = (a: number, b: number) => `${(100 * a / b).toFixed(1)}%`
const HEALTH = [['average time', '9.7 s', '6.4 s'], ['cost of a conversation', '$0.11', '$0.10'], ['failed requests', '0.3%', '0.3%'], ['available', '99.9%', '99.9%']]
const PAIRS: [string, React.ReactNode, string][] = [
  ['Can I carry over unused holiday?', <>“Yes, up to 5 days, until 31 March. <mark>This does not apply during your first year.</mark>”</>, '“Yes, up to 5 days, until 31 March.”'],
  ['Is my taxi to the airport paid for?', <>“Yes, with a receipt. <mark>Not if a shuttle runs at that time.</mark>”</>, '“Yes, with a receipt.”'],
]
const LO = 50, HI = 100, at = (v: number) => `${100 * (v - LO) / (HI - LO)}%`

function Row({ group: [name, n, right, up, down], all }: { group: Group; all?: boolean }) {
  const a = 100 * right / n, b = 100 * (right + up - down) / n, worse = b < a, color = worse ? 'var(--bad)' : 'var(--good)'
  return <div className={`la-row ${worse ? 'hit' : ''} ${all ? 'all' : ''}`}><div><b>{name}</b><span className="la-sub">{n} questions</span></div>
    <svg width="100%" height={40} role="img" aria-label={`${name}: ${a.toFixed(0)}% right before, ${b.toFixed(0)}% after`}>
      {[60, 70, 80, 90].map(v => <line key={v} x1={at(v)} x2={at(v)} y1={0} y2={40} stroke="var(--line)" />)}
      <line x1={at(a)} x2={at(b)} y1={20} y2={20} stroke={color} strokeWidth={4} />
      <circle cx={at(a)} cy={20} r={6} fill="var(--surface)" stroke="var(--ink-3)" strokeWidth={2} /><circle cx={at(b)} cy={20} r={7} fill={color} />
      <svg x={at(a)} y={0} overflow="visible"><text x={worse ? 13 : -13} y={25} textAnchor={worse ? 'start' : 'end'} fontSize={13.5} fill="var(--ink-2)">{a.toFixed(0)}%</text></svg>
      <svg x={at(b)} y={0} overflow="visible"><text x={worse ? -13 : 13} y={25} textAnchor={worse ? 'end' : 'start'} fontSize={14} fontWeight={650} fill="var(--ink)">{b.toFixed(0)}%</text></svg>
    </svg>
    <span className="la-sub n">{up} got better,<br />{down} got worse</span></div>
}

export function WouldYouShipIt() {
  const [view, setView] = useState('average')
  return <Figure title="One added line: “Answer in at most three sentences.”" illustrative
    controls={<Segmented label="Show the test results" options={[{ value: 'average', label: 'as an average' }, { value: 'group', label: 'by kind of question' }]} value={view} onChange={setView} />}
    caption="Decide with the average alone: would you keep the line? Then open the kinds of question.">
    <div className="la-health">{HEALTH.map(([name, a, b]) => <div key={name}><div className="v"><s>{a}</s> <ArrowRight size={14} style={{ verticalAlign: -1, color: 'var(--ink-3)' }} /> {b}</div><div className="la-sub">{name}</div></div>)}</div>
    <div className="la-score"><span><s>{pc(BEFORE, ALL)}</s> <ArrowRight size={28} style={{ verticalAlign: -2, color: 'var(--ink-3)' }} /> {pc(AFTER, ALL)}</span><span className="la-sub">of {ALL} test questions answered correctly,<br />before and after the added line</span></div>
    {view === 'group' && <><div className="la-groups">
      <p>Three kinds improved. Questions about exceptions fell by 20 points.</p>
      <div className="la-key"><span><i className="ring" />right before</span><span><i className="ball" style={{ ['--c' as string]: 'var(--good)' }} />after, better</span><span><i className="ball" style={{ ['--c' as string]: 'var(--bad)' }} />after, worse</span></div>
      {GROUPS.map(g => <Row key={g[0]} group={g} />)}<Row all group={['All together', ALL, BEFORE, total(3), total(4)]} />
    </div>
    <div className="la-pairs">{PAIRS.map(([q, a, b]) => <div key={q}><p><b>{q}</b></p><p><span className="la-sub">Before</span>{a}</p><p><span className="la-sub">After, marked wrong</span>{b}</p></div>)}</div></>}
  </Figure>
}
