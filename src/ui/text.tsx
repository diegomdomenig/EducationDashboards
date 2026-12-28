import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import katex from 'katex'
import { ChevronRight } from 'lucide-react'
import { useTopic } from '../app/terms'
import { lessonsOf } from '../topics'
import type { Question } from '../topics/types'

/** Inline or display math for use inside figures: <Tex>{'e^{x}'}</Tex> */
export function Tex({ children, display = false }: { children: string; display?: boolean }) {
  const html = useMemo(() => katex.renderToString(children, { throwOnError: false, displayMode: display }), [children, display])
  return <span dangerouslySetInnerHTML={{ __html: html }} />
}

/** Plain strings with $math$, *emphasis* and `code` (used for terms, questions, captions). */
export function Rich({ text }: { text: string }) {
  return <>{text.split(/(\$[^$]+\$|`[^`]+`|\*[^*]+\*)/).map((s, i) =>
    s.length > 2 && s[0] === '$' && s.endsWith('$') ? <Tex key={i}>{s.slice(1, -1)}</Tex>
      : s.length > 2 && s[0] === '`' ? <code key={i}>{s.slice(1, -1)}</code>
        : s.length > 2 && s[0] === '*' ? <em key={i}>{s.slice(1, -1)}</em> : s)}</>
}

/** <Term id="logit">logits</Term>. Definitions live in lessons/<id>/terms.ts; any lesson may reference any earlier term. */
export function Term({ id, children }: { id: string; children: ReactNode }) {
  const { terms, topic } = useTopic(), t = terms.get(id), here = useLocation().pathname
  const [open, setOpen] = useState(false), [shift, setShift] = useState({ x: 0, up: false })
  const root = useRef<HTMLSpanElement>(null), timer = useRef(0), pop = useId()
  const show = () => {
    clearTimeout(timer.current)
    const r = root.current!.getBoundingClientRect(), w = Math.min(320, innerWidth - 24)
    setShift({ x: Math.max(12, Math.min(r.left, innerWidth - w - 12)) - r.left, up: r.bottom > innerHeight - 200 }); setOpen(true)
  }
  const hide = () => { timer.current = window.setTimeout(() => setOpen(false), 120) }
  useEffect(() => () => clearTimeout(timer.current), [])
  const to = t && `/${topic.id}/${t.ref.lesson.id}`
  return <span className="term" ref={root} data-term={id} data-missing={terms.size > 0 && !t ? '' : undefined} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}>
    <button type="button" aria-describedby={open ? pop : undefined} onClick={show} onKeyDown={e => e.key === 'Escape' && setOpen(false)}>{children}</button>
    {open && t && <span className={`term-pop ${shift.up ? 'up' : ''}`} id={pop} role="tooltip" style={{ left: shift.x }}><b>{t.term}</b><Rich text={t.def} />{to !== here && <Link to={to!}>Introduced in: {t.ref.lesson.title}</Link>}</span>}
  </span>
}

/** <LessonLink id="rlhf" /> reads "the RLHF lesson" in a sentence, capitalized where one starts. Children replace the text. */
export function LessonLink({ id, children }: { id: string; children?: ReactNode }) {
  const { topic } = useTopic(), lesson = lessonsOf(topic).find(r => r.lesson.id === id)?.lesson
  const ref = useRef<HTMLAnchorElement>(null), [starts, setStarts] = useState(false)
  useLayoutEffect(() => {
    const block = ref.current?.closest('p, li, td, th, h2, h3, figcaption, div')
    if (!block) return
    const before = document.createRange(); before.setStart(block, 0); before.setEndBefore(ref.current!)
    const text = before.toString().trim()
    setStarts(!text || /[.!?][)"”’]*$/.test(text))
  }, [id])
  const name = lesson?.short ? `${starts ? 'The' : 'the'} ${lesson.short} lesson` : lesson?.title ?? id
  return <Link ref={ref} to={`/${topic.id}/${id}`} title={children || lesson?.short ? lesson?.title : undefined} data-lesson-link={id}>{children ?? name}</Link>
}

const kinds = { key: 'Key idea', caveat: 'Caveat', contested: 'Contested', open: 'Open question', example: 'Worked example' }
export function Note({ kind = 'key', title, children }: { kind?: keyof typeof kinds; title?: string; children: ReactNode }) {
  return <aside className={`note ${kind}`}><p className="note-t">{kinds[kind]}{title ? `: ${title}` : ''}</p>{children}</aside>
}

/** Collapsed optional depth: derivations, edge cases, history. The lesson must read well without opening it. */
export function Deeper({ title, children }: { title: string; children: ReactNode }) {
  return <details className="deeper"><summary><ChevronRight size={16} />{title}</summary><div>{children}</div></details>
}

/** Mid-lesson prediction or recall question with a revealed answer. */
export function Check({ q, children }: { q: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return <div className="check"><p className="check-q"><Rich text={q} /></p>{open ? <div className="check-a">{children}</div> : <button type="button" className="btn" onClick={() => setOpen(true)}>Show answer</button>}</div>
}

export function SelfTest({ questions }: { questions: Question[] }) {
  return <section className="selftest"><h2 id="self-test">Test yourself</h2><p className="muted">Answer each from memory before opening it. After you mark the lesson complete, these also appear in Review.</p>
    {questions.map(x => <details key={x.q}><summary><ChevronRight size={16} /><span><Rich text={x.q} /></span></summary><p><Rich text={x.a} /></p></details>)}</section>
}

/** <Sources items={[{ title, by, year, url, note }]} /> at the end of the lesson. */
export function Sources({ items }: { items: { title: string; by?: string; year?: number | string; url: string; note?: string }[] }) {
  return <section className="sources"><h2 id="sources">Sources and further reading</h2><ul>{items.map(s => <li key={s.url + s.title}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a>{(s.by || s.year) && <span className="muted"> {[s.by, s.year].filter(Boolean).join(', ')}</span>}{s.note && <span className="src-note">{s.note}</span>}</li>)}</ul></section>
}
