import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ChevronDown, ChevronRight, Moon, PanelLeft, Search, Sun, RotateCcw, BookA } from 'lucide-react'
import { topics, lessonsOf } from '../topics'
import type { Topic } from '../topics/types'
import { toggleTheme, useProgress, useTheme } from './store'
import { TermsProvider } from './terms'
import LessonPage from './LessonPage'
import { Glossary, Home, Review, TopicPage } from './pages'

export default function App() {
  const topicId = useLocation().pathname.split('/')[1]
  const topic = topics.find(t => t.id === topicId)
  const theme = useTheme()
  const [open, setOpen] = useState(() => innerWidth > 900)
  const path = useLocation().pathname
  useEffect(() => { if (innerWidth <= 900) setOpen(false) }, [path])
  return (
    <TermsProvider topic={topic ?? topics[0]}>
      <div className={`shell ${open ? '' : 'closed'}`} style={{ ['--accent' as string]: (topic ?? topics[0]).accent[theme] }}>
        <Sidebar topic={topic ?? topics[0]} close={() => setOpen(false)} />
        <div className="scrim" onClick={() => setOpen(false)} />
        <main>
          {!open && <button className="icon-btn open-side" aria-label="Open sidebar" onClick={() => setOpen(true)}><PanelLeft size={17} /></button>}
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/:topic" element={<WithTopic of={TopicPage} />} />
            <Route path="/:topic/glossary" element={<WithTopic of={Glossary} />} />
            <Route path="/:topic/review" element={<WithTopic of={Review} />} />
            <Route path="/:topic/:lesson" element={<WithTopic of={LessonPage} />} />
          </Routes>
        </main>
      </div>
    </TermsProvider>
  )
}

function WithTopic({ of: Page }: { of: (p: { topic: Topic }) => React.ReactNode }) {
  const topic = topics.find(t => t.id === useParams().topic)
  return topic ? <Page topic={topic} /> : <div className="page"><h1>Not found</h1><Link to="/">All topics</Link></div>
}

function Sidebar({ topic, close }: { topic: Topic; close: () => void }) {
  const theme = useTheme(), nav = useNavigate(), { done } = useProgress()
  const current = useLocation().pathname.split('/')[2]
  const [query, setQuery] = useState('')
  const [toggled, setToggled] = useState<Record<string, boolean>>({})
  const refs = useMemo(() => lessonsOf(topic), [topic])
  const activeSection = refs.find(r => r.lesson.id === current)?.section.id ?? topic.sections[0]?.id
  useEffect(() => { document.querySelector('.nav a.on')?.scrollIntoView({ block: 'nearest' }) }, [current])
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const hit = (s: string) => words.every(w => s.toLowerCase().includes(w))
  return (
    <aside className="side">
      <div className="side-top">
        <div className="brand">
          <Link to="/">Study</Link>
          <button className="icon-btn" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} onClick={toggleTheme}>{theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}</button>
          <button className="icon-btn" aria-label="Close sidebar" onClick={close}><PanelLeft size={17} /></button>
        </div>
        {topics.length > 1
          ? <div className="topic-pick-wrap"><select className="topic-pick" aria-label="Topic" value={topic.id} onChange={e => nav(`/${e.target.value}`)}>{topics.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}</select><ChevronDown size={16} aria-hidden /></div>
          : <Link to={`/${topic.id}`} className="topic-pick" style={{ textDecoration: 'none' }}>{topic.title}</Link>}
        <label className="find"><Search size={15} /><input type="search" placeholder="Find a lesson" value={query} onChange={e => setQuery(e.target.value)} /></label>
      </div>
      <nav className="nav" aria-label="Lessons">
        {topic.sections.map((s, i) => {
          const items = refs.filter(r => r.section === s && (!words.length || hit(`${s.title} ${r.lesson.title} ${r.lesson.question}`)))
          if (words.length && !items.length) return null
          const open = words.length ? true : toggled[s.id] ?? s.id === activeSection
          const n = s.lessons.filter(l => done[`${topic.id}/${l.id}`]).length
          return (
            <div className="nav-sec" key={s.id}>
              <button aria-expanded={open} onClick={() => setToggled({ ...toggled, [s.id]: !open })}>
                <span className="n">{i + 1}</span>{s.title}<span className="count">{n ? `${n}/${s.lessons.length}` : ''}</span>
                {open ? <ChevronDown size={14} color="var(--ink-3)" /> : <ChevronRight size={14} color="var(--ink-3)" />}
              </button>
              {open && <ol>{items.map(r => <li key={r.lesson.id}>
                <NavLink to={`/${topic.id}/${r.lesson.id}`} className={({ isActive }) => `${isActive ? 'on' : ''} ${done[`${topic.id}/${r.lesson.id}`] ? 'done' : ''} ${r.written ? '' : 'soon'}`}>{r.lesson.title}</NavLink>
              </li>)}</ol>}
            </div>
          )
        })}
      </nav>
      <div className="side-foot">
        <NavLink to={`/${topic.id}/review`} className={({ isActive }) => isActive ? 'on' : ''}><RotateCcw size={15} />Review</NavLink>
        <NavLink to={`/${topic.id}/glossary`} className={({ isActive }) => isActive ? 'on' : ''}><BookA size={15} />Glossary</NavLink>
      </div>
    </aside>
  )
}
