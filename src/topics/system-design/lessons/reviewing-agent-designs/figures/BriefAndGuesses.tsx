import { useState } from 'react'
import { Check, Plus } from 'lucide-react'
import { Figure, Segmented } from '@/ui'
import { EXTRA } from './design'
import './review.css'

type Row = { title: string; text: string; guess: string; effect: string; promises: string[]; cores?: number; systems?: number }
const ROWS: Row[] = [
  { title: 'Must always hold', text: 'P1, P2 and P3, and the target T1.', guess: 'Duplicates are rare. Support handles them.', effect: 'Nothing keeps P1, P2 or P3', promises: ['P1', 'P2', 'P3'] },
  { title: 'Load', text: '500,000 people, 20,000 seats, 896 cores.', guess: 'The site scales to serve all visitors.', effect: `About ${EXTRA.toLocaleString('en-US')} more cores, if they are at most 65% busy`, promises: [], cores: EXTRA },
  { title: 'May be out of date', text: 'The seat map by 5 seconds. The decision to sell, never.', guess: 'The cache says whether a seat is free, also at checkout.', effect: 'P1 has no protection', promises: ['P1'] },
  { title: 'Out of scope', text: 'Selling through the loss of a region.', guess: 'Two regions each sell every seat from their own copy.', effect: 'P1 has no protection, and a second copy of everything to run', promises: ['P1'], systems: 1 },
  { title: 'Must not change', text: 'Orders stay in one database with one leader.', guess: 'Orders are split over several databases, by buyer.', effect: 'P1 has no protection, and more databases to run', promises: ['P1'], systems: 1 },
  { title: 'Ask first', text: 'Monthly costs, promises to buyers, deleting data.', guess: 'A hosted queue is added.', effect: 'A monthly bill, and a new system to run', promises: [], systems: 1 },
]
export function BriefAndGuesses() {
  const [has, setHas] = useState<boolean[]>(ROWS.map(() => false)), open = ROWS.filter((_, i) => !has[i])
  const promises = ['P1', 'P2', 'P3'], lost = new Set(open.flatMap(r => r.promises)), cores = open.reduce((a, r) => a + (r.cores ?? 0), 0), systems = open.reduce((a, r) => a + (r.systems ?? 0), 0), n = has.filter(Boolean).length
  return <Figure title="Every missing line is filled with a guess" illustrative="Constructed; each guess is one of many possible"
    caption="Add lines of the brief by selecting them. Each guess sounds reasonable, and no design would mark it as a guess. Try every line except the third."
    controls={<Segmented label="What the agent is given" value={n === 0 ? 'loose' : n === 6 ? 'full' : 'some'} onChange={v => v !== 'some' && setHas(ROWS.map(() => v === 'full'))} options={[{ value: 'loose', label: 'the loose request' }, { value: 'full', label: 'the full brief' }, ...(n > 0 && n < 6 ? [{ value: 'some', label: `${n} of 6 lines` }] : [])]} />}>
    <div className="rb-cols rb-heads"><b>The brief</b><b>What the design then says</b></div>
    <p className="rb-ask">“Design the on-sale so that it can handle half a million people.”</p>
    <ul className="rb">{ROWS.map((r, i) => <li key={r.title} className={has[i] ? 'has' : 'gap'}>
      <button type="button" aria-pressed={has[i]} onClick={() => setHas(h => h.map((v, j) => j === i ? !v : v))}><i>{has[i] ? <Check size={15} /> : <Plus size={15} />}</i><span><b>{r.title}</b>{r.text}</span></button>
      <svg viewBox="0 0 40 10" preserveAspectRatio="none" aria-hidden><path d="M0 5H40" /></svg>
      <div>{has[i] ? <span className="rb-set">Settled by the brief</span> : <><q>{r.guess}</q><small>{r.effect}</small></>}</div></li>)}</ul>
    <dl className="rb-sum" aria-live="polite"><div className={lost.size ? 'on' : ''}><dt>promises without protection</dt><dd>{promises.map(p => <i key={p} className={lost.has(p) ? 'lost' : ''}>{p}</i>)}</dd></div><div className={cores ? 'on' : ''}><dt>extra cores</dt><dd>{cores.toLocaleString('en-US')}</dd></div><div className={systems ? 'on' : ''}><dt>new systems to run</dt><dd>{systems}</dd></div></dl>
  </Figure>
}
