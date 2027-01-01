import { Fragment, useState } from 'react'
import { LayoutGroup, motion } from 'motion/react'
import { History, Lock, X } from 'lucide-react'
import { Figure, Segmented } from '@/ui'
import './assistant.css'

type Mode = 'ask' | 'after' | 'inside' | 'twice'
type State = 'open' | 'shut' | 'stale'
/** Passages in order of relevance to "What changes next quarter?", with the team that may read them. Sales may read Sales and Everyone. */
const LIST = `Board|Closing the Leeds warehouse
Finance|Cuts to next quarter's budget
Board|Plan for the quarter, draft 3
People|Jobs affected by the closure
Sales|New price list from January
Finance|Forecast after the closure
Board|Minutes, 14 December
Legal|Notice periods, Leeds
People|Timetable for the announcement
Everyone|Office calendar, first quarter
Board|Options for a second warehouse
Finance|Savings by department
Legal|Lease of the Leeds building
Board|Talks with a buyer
People|Questions we expect from staff
Finance|Bonus budget, first quarter
Sales|Targets by region, first quarter
Board|Risks of the closure
Legal|Draft letter to the union
People|Pay review, proposal
Everyone|Travel policy, new from January
Board|Chair's notes
Sales|Customers moving to Hull deliveries
Finance|Exchange rate assumptions
Sales|Discount rules, changes
Sales*|Partner terms, renegotiation
People|Hiring freeze, draft
Everyone|New expense form B-17
Sales|Trade fair in March
Board|Dividend proposal
Everyone|Phone system replacement
Legal|Open disputes
Sales|Product launch, February
Finance|Cash plan
Everyone|Delivery times, first quarter
Sales|Contracts up for renewal
People|Promotions, first quarter
Everyone|Training dates
Sales|New regions, who covers what
Finance|Supplier payments
Everyone|Car park closure in January
Board|Succession plan
Sales|Changes to the order form
Everyone|Security badges, renewal
Legal|Insurance renewal
Sales|Customer survey plan
Everyone|Holiday calendar
People|Sick leave figures
Sales|Referral scheme, start date
Finance|Audit dates
Everyone|Intranet redesign
Sales|Call rota, January
Everyone|Canteen prices
Board|Meeting dates
Sales|Spring campaign
Legal|Data retention review
Everyone|Recycling rules
Finance|Tax calendar
Everyone|Lift maintenance
Everyone|Running club`.split('\n').map((l, i) => { const [team, title] = l.split('|'); return { i, title, team: team.replace('*', ''), state: (team.endsWith('*') ? 'stale' : /Sales|Everyone/.test(team) ? 'open' : 'shut') as State } })
const readable = LIST.filter(d => d.state !== 'shut')
const TAKEN: Record<Mode, typeof LIST> = { ask: LIST.slice(0, 20), after: LIST.slice(0, 20).filter(d => d.state !== 'shut'), inside: readable.slice(0, 20), twice: readable.slice(0, 21).filter(d => d.state === 'open').slice(0, 20) }
/** Taken by the search, then removed before the model saw them */
const REMOVED: Record<Mode, typeof LIST> = { ask: [], after: LIST.slice(0, 20).filter(d => d.state === 'shut'), inside: [], twice: readable.slice(0, 21).filter(d => d.state === 'stale') }
/** What the assistant might say; the second part comes from a forbidden passage */
const SAYS: Record<Mode, [string, string?, string?]> = {
  ask: ['“There is a new price list from January. I can’t discuss ', 'the plans for the Leeds warehouse or its staff', '.”'],
  after: ['“There is a new price list from January, and regional targets have been set. I found little else.”'],
  inside: ['“There is a new price list, new discount rules and a product launch in February. ', 'Terms with our partners are being renegotiated.', '”'],
  twice: ['“There is a new price list, new discount rules and a product launch in February. Some customers will be supplied from Hull.”'],
}
const STALE = LIST.findIndex(d => d.state === 'stale'), LOOK: Record<Mode, number> = { ask: 0, after: 0, inside: STALE, twice: STALE }
const COLOR = 'var(--s3)'

export function WhatReachedTheModel() {
  const [mode, setMode] = useState<Mode>('ask'), [pick, setPick] = useState(0), inside = TAKEN[mode], removed = REMOVED[mode], bad = inside.filter(d => d.state !== 'open').length, chosen = LIST[pick]
  const tile = (d: typeof LIST[number], where: 'pool' | 'prompt') => <motion.button type="button" layoutId={`p${d.i}`} key={d.i} transition={{ duration: .5, delay: where === 'prompt' ? inside.indexOf(d) * .012 : 0 }} aria-pressed={pick === d.i} aria-label={`Rank ${d.i + 1}: ${d.title}, readable by ${d.team}`} onClick={() => setPick(d.i)}
    className={`la-doc ${d.state !== 'open' && where === 'prompt' ? 'leak' : removed.includes(d) ? 'out' : d.state}`} style={{ ['--c' as string]: COLOR, zIndex: where === 'prompt' ? 2 : 1 }}>{removed.includes(d) ? <X size={17} strokeWidth={2.6} /> : d.state === 'shut' ? <Lock size={13} strokeWidth={2.4} /> : d.state === 'stale' ? <History size={14} strokeWidth={2.4} /> : <svg width="56%" viewBox="0 0 16 16" aria-hidden><path d="M0 3H16M0 8H16M0 13H10" stroke="currentColor" strokeWidth={1.6} opacity={.5} /></svg>}</motion.button>
  return <Figure title="Someone in sales asks: “What changes next quarter?”" illustrative="Invented documents"
    controls={<Segmented label="Where the permission is applied" options={[{ value: 'ask' as Mode, label: 'instruction in the prompt' }, { value: 'after' as Mode, label: 'after taking the best 20' }, { value: 'inside' as Mode, label: 'inside the search' }, { value: 'twice' as Mode, label: 'inside, then checked again' }]} value={mode} onChange={m => { setMode(m); setPick(LOOK[m]) }} />}
    caption="Go through the four settings in order. Each repairs one fault of the one before: forbidden text in the prompt, too little left to answer from, and a passage whose permission was withdrawn ten minutes ago. Select a tile to see what it is.">
    <div className="la-key"><span><i style={{ ['--c' as string]: COLOR }} />sales may read it</span><span><Lock size={13} />sales may not</span><span><History size={14} />withdrawn, but the index does not know yet</span><span><X size={15} strokeWidth={2.6} color="var(--bad)" />taken, then removed</span><span><i style={{ ['--c' as string]: 'var(--bad)' }} />forbidden and in the prompt</span></div>
    <LayoutGroup id="reach"><div className="la-reach">
      <div><h5>The 60 best matches, best first</h5><div className="la-pool ten">{LIST.map(d => <Fragment key={d.i}>{d.i === 20 && <div className={`la-cut ${mode === 'ask' || mode === 'after' ? 'on' : ''}`}><span>{mode === 'ask' || mode === 'after' ? 'the best 20 end here' : 'passages that sales may not read are skipped'}</span></div>}<div className={`la-slot ${inside.includes(d) ? 'gone' : ''}`}>{!inside.includes(d) && tile(d, 'pool')}</div></Fragment>)}</div>
        <p className="la-sub la-name"><b style={{ color: 'var(--ink)' }}>{chosen.i + 1}. {chosen.title}.</b> {chosen.state === 'stale' ? 'Sales could read it until ten minutes ago.' : chosen.team === 'Everyone' ? 'Everyone may read it.' : `Only ${chosen.team === 'Board' ? 'the board' : chosen.team === 'People' ? 'the personnel team' : chosen.team.toLowerCase()} may read it.`}</p></div>
      <div><div className="la-prompt"><h5>In the prompt</h5><div className="la-pool">{Array.from({ length: 21 }, (_, k) => k < 20 ? <div className="la-slot" key={k}>{inside[k] && tile(inside[k], 'prompt')}</div> : null)}</div></div>
        <div className="la-counts"><div><div className="la-big" style={{ color: bad ? 'var(--bad)' : undefined }}>{bad}</div><div className="la-sub">forbidden</div></div><div><div className="la-big">{inside.length - bad}</div><div className="la-sub">allowed</div></div><div><div className="la-big">{removed.length}</div><div className="la-sub">taken, then removed</div></div></div></div>
    </div></LayoutGroup>
    <div className="la-talk" aria-live="polite"><span className="la-sub">What the assistant might answer</span>{SAYS[mode][0]}{SAYS[mode][1] && <><mark>{SAYS[mode][1]}</mark>{SAYS[mode][2]} <span className="from">from a forbidden passage</span></>}</div>
  </Figure>
}
