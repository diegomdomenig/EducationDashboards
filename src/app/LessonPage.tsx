import { Component, lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { MDXProvider } from '@mdx-js/react'
import { Check } from 'lucide-react'
import { lessonsOf, loadLesson, loadQuestions, type LessonRef } from '../topics'
import type { Question, Topic } from '../topics/types'
import { setDone, useProgress, visit } from './store'
import { mdxComponents, Button, SelfTest } from '../ui'

class Boundary extends Component<{ children: ReactNode }, { error?: Error }> {
  state: { error?: Error } = {}
  static getDerivedStateFromError(error: Error) { return { error } }
  render() { return this.state.error ? <p role="alert" data-lesson-error>This lesson failed to render: {this.state.error.message}</p> : this.props.children }
}

export default function LessonPage({ topic }: { topic: Topic }) {
  const { lesson: id } = useParams()
  const refs = useMemo(() => lessonsOf(topic), [topic])
  const ref = refs.find(r => r.lesson.id === id)
  if (!ref) return <div className="page"><h1>Not found</h1><Link to={`/${topic.id}`}>{topic.title}</Link></div>
  return <LessonView key={id} r={ref} refs={refs} />
}

function LessonView({ r, refs }: { r: LessonRef; refs: LessonRef[] }) {
  const { topic, lesson, section } = r, key = `${topic.id}/${lesson.id}`
  const Body = useMemo(() => { const load = loadLesson(topic.id, lesson.id); return load ? lazy(load) : null }, [topic, lesson])
  const done = !!useProgress().done[key]
  const [questions, setQuestions] = useState<Question[]>([])
  const article = useRef<HTMLElement>(null)
  const prev = refs[r.index - 1], next = refs[r.index + 1]
  useEffect(() => { scrollTo(0, 0); document.title = `${lesson.title} · ${topic.title}`; if (r.written) visit(key); loadQuestions(r).then(setQuestions) }, [r, key, lesson, topic])
  return (
    <div className="lesson">
      <ReadBar />
      <article className="prose" ref={article}>
        <header className="lesson-head">
          <p className="crumb">{section.title}, lesson {r.number}</p>
          <h1>{lesson.title}</h1>
          <p className="q">{lesson.question}</p>
        </header>
        <Boundary>
          {Body ? <Suspense fallback={<p className="muted">Loading…</p>}><MDXProvider components={mdxComponents}><Body /></MDXProvider><Ready /></Suspense>
            : <p className="muted">This lesson has not been written yet.</p>}
        </Boundary>
        {questions.length > 0 && <SelfTest questions={questions} />}
        <footer className="lesson-foot">
          {r.written && <div><Button onClick={() => setDone(key, !done)} primary={!done}><Check size={16} />{done ? 'Completed. Undo?' : 'Mark as complete'}</Button></div>}
          {next && <Link className="next" to={`/${topic.id}/${next.lesson.id}`}><small>Next{next.section !== section ? `, in ${next.section.title}` : ''}</small><b>{next.lesson.title}</b><span>{next.lesson.question}</span></Link>}
          {prev && <Link className="prev" to={`/${topic.id}/${prev.lesson.id}`}>Previous: {prev.lesson.title}</Link>}
        </footer>
      </article>
      <Toc article={article} lesson={key} />
    </div>
  )
}

/** Mounted once the lesson body has loaded; screenshots wait for it. */
function Ready() { return <span data-lesson-ready hidden /> }

function ReadBar() {
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const f = () => { const h = document.documentElement; if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight))})` }
    f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f)
  }, [])
  return <div className="read-bar" ref={bar} />
}

function Toc({ article, lesson }: { article: React.RefObject<HTMLElement | null>; lesson: string }) {
  const [heads, setHeads] = useState<{ id: string; text: string }[]>([])
  const [on, setOn] = useState('')
  useEffect(() => {
    const read = () => {
      const hs = [...(article.current?.querySelectorAll<HTMLElement>(':scope > h2[id]') ?? [])]
      setHeads(o => o.length === hs.length && o.every((h, i) => h.id === hs[i].id) ? o : hs.map(h => ({ id: h.id, text: h.textContent ?? '' })))
      setOn(hs.filter(h => h.getBoundingClientRect().top < 140).at(-1)?.id ?? '')
    }
    read()
    const m = new MutationObserver(read); if (article.current) m.observe(article.current, { childList: true })
    addEventListener('scroll', read, { passive: true })
    return () => { m.disconnect(); removeEventListener('scroll', read) }
  }, [article, lesson])
  return <nav className="toc" aria-label="On this page">{heads.map(h => <a key={h.id} href={`#${h.id}`} className={h.id === on ? 'on' : ''}>{h.text}</a>)}</nav>
}
