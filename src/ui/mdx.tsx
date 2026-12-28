import { Link } from 'react-router-dom'
import * as text from './text'

const A = ({ href = '', ...p }: React.ComponentProps<'a'>) =>
  /^https?:/.test(href) ? <a href={href} target="_blank" rel="noreferrer" {...p} /> : href.startsWith('#') ? <a href={href} {...p} /> : <Link to={href} {...(p as object)} />

const Table = (p: React.ComponentProps<'table'>) => <div style={{ overflowX: 'auto' }}><table {...p} /></div>

/** Available in every index.mdx without an import. */
export const mdxComponents = { a: A, table: Table, Term: text.Term, LessonLink: text.LessonLink, Note: text.Note, Deeper: text.Deeper, Sources: text.Sources, Check: text.Check }
