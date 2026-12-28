import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import { lessonsOf, loadQuestions, topics, type LessonRef } from '../topics'
import type { Topic } from '../topics/types'
import { grade, useProgress, useTheme } from './store'
import { useTopic } from './terms'
import { Button, Rich } from '../ui'
import { LessonMap } from './LessonMap'

const useTitle = (t: string) => useEffect(() => { document.title = t; scrollTo(0, 0) }, [t])

function Progress({ topic }: { topic: Topic }) {
  const { done } = useProgress(), refs = lessonsOf(topic), n = refs.filter(r => done[`${topic.id}/${r.lesson.id}`]).length
  return <div style={{ maxWidth: 360, display: 'grid', gap: 6 }}><div className="bar"><i style={{ width: `${100 * n / Math.max(1, refs.length)}%` }} /></div><span className="muted">{n} of {refs.length} lessons complete</span></div>
}
function useResume(topic: Topic) {
  const { last, done } = useProgress(), refs = lessonsOf(topic)
  const at = refs.find(r => `${topic.id}/${r.lesson.id}` === last)
  return (at && !done[last!] ? at : refs.slice(at ? at.index : 0).find(r => !done[`${topic.id}/${r.lesson.id}`])) ?? refs[0]
}

export function Home() {
  useTitle('Study')
  const theme = useTheme()
  return <div className="page"><h1>Topics</h1><div style={{ display: 'grid', gap: 16, marginTop: 32 }}>
    {topics.map(t => <Link key={t.id} to={`/${t.id}`} className="topic-card" style={{ ['--accent' as string]: t.accent[theme] }}><h2>{t.title}</h2><p>{t.summary}</p><div style={{ marginTop: 12 }}><Progress topic={t} /></div></Link>)}
  </div></div>
}

export function TopicPage({ topic }: { topic: Topic }) {
  useTitle(topic.title)
  const { done, last } = useProgress(), refs = lessonsOf(topic), resume = useResume(topic)
  return <div className="page">
    <h1>{topic.title}</h1>
    <p className="lead">{topic.thread}</p>
    <div style={{ display: 'flex', gap: 28, alignItems: 'center', flexWrap: 'wrap', marginBottom: 40 }}>
      {resume && <Link to={`/${topic.id}/${resume.lesson.id}`} className="btn primary">{last ? `Continue: ${resume.lesson.title}` : 'Start the first lesson'}</Link>}
      <div style={{ width: 260 }}><Progress topic={topic} /></div>
    </div>
    <LessonMap topic={topic} />
    {topic.sections.map((s, i) => <section className="sec-row" key={s.id}>
      <div><h2>{i + 1}. {s.title}</h2><p>{s.summary}</p></div>
      <ol>{refs.filter(r => r.section === s).map(r => <li key={r.lesson.id}><Link to={`/${topic.id}/${r.lesson.id}`}><span className="n">{r.number}</span><span><b>{r.lesson.title}</b><span className="q">{r.lesson.question}</span></span>{done[`${topic.id}/${r.lesson.id}`] ? <Check size={16} color="var(--accent)" aria-label="Completed" /> : <i />}</Link></li>)}</ol>
    </section>)}
  </div>
}

export function Glossary({ topic }: { topic: Topic }) {
  useTitle(`Glossary · ${topic.title}`)
  const { terms } = useTopic(), [q, setQ] = useState('')
  const list = [...terms.values()].filter(t => `${t.term} ${t.def}`.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.term.localeCompare(b.term))
  return <div className="page"><h1>Glossary</h1>
    <label className="find" style={{ maxWidth: 360, background: 'var(--surface)', margin: '24px 0' }}><input type="search" placeholder="Filter terms" value={q} onChange={e => setQ(e.target.value)} /></label>
    <dl style={{ margin: 0 }}>{list.map(t => <div className="gloss" key={t.key} id={t.key}><dt>{t.term}</dt><dd><Rich text={t.def} /> <Link to={`/${topic.id}/${t.ref.lesson.id}`}>{t.ref.lesson.title}</Link></dd></div>)}</dl>
    {!list.length && <p className="muted">No matching terms.</p>}
  </div>
}

type Item = { id: string; q: string; a: string; ref: LessonRef }
export function Review({ topic }: { topic: Topic }) {
  useTitle(`Review · ${topic.title}`)
  const { done, cards } = useProgress()
  const [items, setItems] = useState<Item[] | null>(null), [shown, setShown] = useState(false), [now] = useState(Date.now), [seen, setSeen] = useState(0)
  const doneKeys = Object.keys(done).sort().join()
  const refs = useMemo(() => lessonsOf(topic).filter(r => done[`${topic.id}/${r.lesson.id}`]), [topic, doneKeys]) // eslint-disable-line
  useEffect(() => { let on = true; Promise.all(refs.map(async ref => (await loadQuestions(ref)).map(x => ({ ...x, ref, id: `${topic.id}/${ref.lesson.id}/${x.q}` })))).then(r => on && setItems(r.flat())); return () => { on = false } }, [refs, topic])
  // A missed card is due again immediately, so it goes to the back of the queue.
  const due = (items ?? []).filter(i => (cards[i.id]?.due ?? 0) <= Date.now()).sort((a, b) => (cards[a.id]?.due ?? 0) - (cards[b.id]?.due ?? 0))
  const card = due[0], upcoming = (items ?? []).map(i => cards[i.id]?.due ?? 0).filter(d => d > now).sort((a, b) => a - b)[0]
  const answer = (knew: boolean) => { grade(card.id, knew); setShown(false); setSeen(seen + 1) }
  return <div className="page"><h1>Review</h1>
    <p className="lead">Questions from the lessons you have completed. Answer from memory before revealing. Each question you know comes back after a longer interval, up to 90 days; one you miss comes back in this session.</p>
    {items === null ? null : !refs.length ? <p>Mark a lesson as complete and its questions will appear here.</p>
      : !card ? <p>Nothing is due.{upcoming ? ` The next question is due ${new Date(upcoming).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}.` : ''}</p>
        : <div className="card"><span className="muted">{due.length} due{seen ? `, ${seen} answered` : ''} · {card.ref.lesson.title}</span>
          <p className="q"><Rich text={card.q} /></p>
          {shown ? <><p className="a"><Rich text={card.a} /></p><div style={{ display: 'flex', gap: 10 }}><Button primary onClick={() => answer(true)}>I knew it</Button><Button onClick={() => answer(false)}>I missed it</Button></div></>
            : <Button primary onClick={() => setShown(true)}>Show answer</Button>}
        </div>}
  </div>
}
