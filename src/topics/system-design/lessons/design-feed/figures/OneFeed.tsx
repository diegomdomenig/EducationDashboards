import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Figure, Legend, Segmented } from '@/ui'
import './feed.css'

type Post = { who: string; text: string; from: 'list' | 'fetched'; age: number; score?: number; out?: string }
/** Ages in minutes. Scores are invented: higher is shown first. */
const POSTS: Post[] = [
  { who: 'Your sister', text: 'We have a date! 14 June', from: 'list', age: 412, score: 96 },
  { who: 'Village school', text: 'Closed today, the heating has failed', from: 'list', age: 38, score: 91 },
  { who: 'The singer', text: 'A photo from backstage', from: 'fetched', age: 4, score: 84 },
  { who: 'Noor', text: 'Does anyone have a ladder I could borrow?', from: 'list', age: 65, score: 77 },
  { who: 'National weather office', text: 'Storm warning for the coast tonight', from: 'fetched', age: 151, score: 73 },
  { who: 'Cycling club', text: 'Sunday’s route, now with fewer hills', from: 'list', age: 530, score: 60 },
  { who: 'A film magazine', text: 'The ten best endings of the year', from: 'fetched', age: 12, score: 44 },
  { who: 'Jonas', text: 'Lunch', from: 'list', age: 21, score: 31 },
  { who: 'A football club', text: 'Training photos, part 3', from: 'fetched', age: 9, score: 22 },
  { who: 'Jonas', text: 'Also lunch', from: 'list', age: 19, score: 12 },
  { who: 'Mia', text: 'Our garden gate', from: 'list', age: 47, out: 'deleted by its author' },
  { who: 'A radio host', text: 'You will not believe this', from: 'fetched', age: 2, out: 'blocked by this reader' },
]
const COLOR = { list: 'var(--s1)', fetched: 'var(--s2)' }, OLD = 540, PAGE = 7
const ago = (m: number) => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`

export function OneFeed() {
  const [by, setBy] = useState<'rank' | 'time'>('rank'), still = useReducedMotion(), ranked = by === 'rank'
  const rows = POSTS.filter(p => !p.out).sort((a, b) => ranked ? b.score! - a.score! : a.age - b.age)
  const move = { layout: !still, transition: { duration: .5, ease: [.4, 0, .2, 1] as const } }
  const line = (p: Post, i?: number) => <><span className="n">{i === undefined ? '' : i + 1}</span><i className="src" style={{ background: COLOR[p.from] }} role="img" aria-label={p.from === 'list' ? 'from the prepared list' : 'fetched'} />
    <div className="txt"><b>{p.who}</b><span>{p.text}</span></div>
    {p.out ? <em>{p.out}</em> : <div className="by"><span><i style={{ width: `${Math.max(1.5, ranked ? p.score! : 100 * p.age / OLD)}%` }} /></span><small>{ranked ? `score ${p.score}` : ago(p.age)}</small><small className="old">{ranked ? ago(p.age) : `score ${p.score}`}</small></div>}</>
  const item = (p: Post, i: number) => <motion.li key={p.who + p.text} className={i < PAGE ? '' : 'past'} {...move}>{line(p, i)}</motion.li>
  return <Figure title="Where the posts on one page came from" illustrative="Invented feed and scores"
    controls={<Segmented label="Order" value={by} onChange={setBy} options={[{ value: 'rank', label: 'Ranked for this reader' }, { value: 'time', label: 'Newest first' }]} />}
    caption="Switch the order. The best post of the ranked page is almost seven hours old, and newest first pushes it off the page. A ranked feed never needed its posts to arrive in exact order.">
    <p className="df-step">Gather: 12 candidates here</p>
    <Legend items={[{ label: 'from the prepared list', color: COLOR.list }, { label: 'large account, fetched on opening', color: COLOR.fetched }]} />
    <p className="df-step">Filter: two are taken out</p>
    <ul className="df-feed out">{POSTS.filter(p => p.out).map(p => <li key={p.text}>{line(p)}</li>)}</ul>
    <p className="df-step">{ranked ? 'Score' : 'Sort by age'}, then take the first seven</p>
    <ol className="df-feed">{rows.slice(0, PAGE).map(item)}<li key="cut" className="df-cut">end of the first page</li>{rows.slice(PAGE).map((p, i) => item(p, i + PAGE))}</ol>
  </Figure>
}
