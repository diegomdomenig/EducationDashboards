import { useState } from 'react'
import { Figure, LessonLink, useWidth } from '@/ui'
import './comparing.css'

type Hold = 'data' | 'people' | 'outside'
const HOLDS: { id: Hold; label: string }[] = [{ id: 'data', label: 'data in its form' }, { id: 'people', label: 'others rely on it' }, { id: 'outside', label: 'an effect outside' }]
const TIMES = ['minutes', 'days', 'weeks', 'months', 'years', 'never']
const CHOICES: { name: string; at: number; holds: Hold[]; lesson: string; why: string; ease: string }[] = [
  { name: 'A time limit on a call', at: .3, holds: [], lesson: 'timeouts', why: 'One number in the settings.', ease: 'Nothing is needed.' },
  { name: 'How long a cache keeps a copy', at: .4, holds: [], lesson: 'caching', why: 'A setting. The copies it governs can be thrown away.', ease: 'Nothing is needed.' },
  { name: 'A feature behind a flag', at: .5, holds: [], lesson: 'safe-releases', why: 'The old path is still in the program, one switch away. Data the feature has already written stays.', ease: 'It is easy because someone paid for the flag beforehand.' },
  { name: 'An extra index', at: .85, holds: ['data'], lesson: 'indexes', why: 'It is data, but the database made it from a table and can drop it or make it again.', ease: 'Check first which queries have come to need it.' },
  { name: 'A line between two modules', at: 1.8, holds: ['people'], lesson: 'boundaries-services', why: 'Other code calls across the line and has to be changed with it.', ease: 'Allow one module to ask another only a few kinds of question.' },
  { name: 'Running a search engine', at: 2.35, holds: ['data'], lesson: 'event-logs', why: 'The index is a copy. Another can be filled from the main database while this one goes on answering.', ease: 'Let the rest of the program ask one search module, which alone knows what stands behind it.' },
  { name: 'An event log', at: 2.7, holds: ['data', 'people'], lesson: 'event-logs', why: 'Each program that reads the log has to be given another source of changes.', ease: 'Know who reads it, and keep the orders database as the record that counts.' },
  { name: 'A module made into a service', at: 3.15, holds: ['data', 'people'], lesson: 'boundaries-services', why: 'It has its own data and its own callers, and both must be moved back into the main program.', ease: 'Separate it as a module first, and only later as a program.' },
  { name: 'Orders in their own database', at: 3.5, holds: ['data', 'people'], lesson: 'live-migration', why: 'New sales are written there from the first minute. Going back is a second migration.', ease: 'Copy every change back to the old database until the new one is trusted.' },
  { name: 'The shard key', at: 3.9, holds: ['data', 'people'], lesson: 'sharding', why: 'Every row is placed by it and every query relies on it. Figma took about nine months to divide its first table.', ease: 'Try the key in the program before any row moves, as Figma did.' },
  { name: 'A field in the public API', at: 4.6, holds: ['people'], lesson: 'api-design', why: 'Programs at other companies read it, and Balcony cannot change them.', ease: 'Publish less. A field can be added later far more easily than removed.' },
  { name: 'An email sent, a card charged', at: 5.8, holds: ['outside'], lesson: 'workflows', why: 'It has happened. A refund or a second email is a new action that makes up for the first.', ease: 'Put it last, after everything that may still fail.' },
]
export function HardToUndo() {
  const [sel, setSel] = useState(5), [only, setOnly] = useState<Hold | null>(null), c = CHOICES[sel], [box, W] = useWidth()
  return <Figure title="Twelve choices, by what it takes to undo them" illustrative="Order is a judgement"
    caption="Each strand is one thing that holds a choice in place. Pick a kind of hold to see where it reaches, and pick a choice to see what would make it easier to undo.">
    <div className="co-holds" role="group" aria-label="Show one kind of hold"><span className="none"><i />code or a setting only</span>{HOLDS.map(h => <button type="button" key={h.id} aria-pressed={only === h.id} onClick={() => setOnly(only === h.id ? null : h.id)}><i style={{ background: `var(--co-${h.id})` }} />{h.label}</button>)}</div>
    <div className="co-undo" ref={box}>
      <div className="scale" aria-hidden><span />
        <div>{TIMES.map(t => <span key={t}>{W < 480 && t === 'minutes' ? 'min' : t}</span>)}</div></div>
      {CHOICES.map((k, i) => { const dim = only && !k.holds.includes(only)
        return <button type="button" key={k.name} aria-pressed={sel === i} className={dim ? 'dim' : ''} onClick={() => setSel(i)}>
          <span className="name">{k.name}</span>
          <span className="track"><span className="strands" style={{ width: `${k.at / 6 * 100}%` }}>{k.holds.length ? k.holds.map(h => <i key={h} className={only && h !== only ? 'dim' : ''} style={{ background: `var(--co-${h})` }} />) : <i className="thin" />}<b /></span></span>
        </button> })}
    </div>
    <div className="co-why" aria-live="polite"><p><b>{c.name}.</b> {c.why}</p><p><b>Easier to undo:</b> {c.ease} See <LessonLink id={c.lesson} />.</p></div>
  </Figure>
}
