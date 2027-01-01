import { useState } from 'react'
import { Button, Figure, LessonLink, Slider, useWidth } from '@/ui'
import { BalconyMap, MapReadout, nameOf, RecapPanel, STAGES, type Recap } from '../../../shared/map/map'
import './agent.css'

const r = (broke: string, added: string, problem: string, lesson: string, title?: string): Recap => ({ broke, added, problem, title, more: <LessonLink id={lesson} /> })
const recaps: Record<string, Recap> = {
  servers: r('One machine could not do the work of a busy evening.', 'First one server, then six, 56 and 84, all running the same program.', 'Whatever one server remembers, the others do not know.', 'stateless-servers', 'The servers'),
  db: r('A program forgets everything when it stops.', 'One place that keeps facts, and later two copies that follow it.', 'Everything depends on it, and its copies are late.', 'replication', 'The database'),
  payment: r('Balcony cannot charge a card itself.', 'An outside company, called with a key.', 'When it is silent, nobody knows whether the money moved.', 'idempotency'),
  email: r('A buyer needs proof of the purchase.', 'An outside company that sends it.', 'An email cannot be taken back, and it may go out twice.', 'queues'),
  balancer: r('With several servers, somebody has to choose one.', 'A machine in front that spreads the requests.', 'A wrong health check takes away good servers.', 'load-balancing'),
  cache: r('The same lookups kept the database busy.', 'Answers kept in memory for a short time.', 'Answers can be old, so they may never decide a sale.', 'caching'),
  files: r('A poster saved on one server was missing on the others.', 'One shared store for whole files.', 'A file and the row that names it can disagree.', 'stateless-servers'),
  cdn: r('Every picture travelled all the way from Balcony’s machines.', 'Copies close to the visitors.', 'A wrong copy stays until it expires or is removed.', 'cdn'),
  collector: r('Browsers send up to 87,000 small records a second.', 'A small service that takes them in batches.', 'One more program to run and to watch.', 'sharding'),
  activity: r('A whole year of activity, 270 TB and growing, had to stay within quick reach.', 'A store split by event and time.', 'A question that names no event has to go to every part.', 'sharding'),
  coordinator: r('Ana had paid, and there was no ticket.', 'Code that stores how far each purchase has come.', 'Halfway states that somebody has to watch.', 'workflows'),
  workers: r('Every buyer waited for a slow email company.', 'Programs that do the work after the reply.', 'Work can pile up where nobody sees it.', 'queues'),
  relay: r('A crash between saving an order and passing it on left search and reports wrong.', 'A program that forwards what the database has saved.', 'It can send an event twice.', 'event-logs'),
  log: r('Several programs each needed every order, in the same sequence.', 'A list of events that is kept after it is read.', 'What is written there is hard to take back.', 'event-logs'),
  search: r('A misspelled name found nothing.', 'A copy of the events made for searching.', 'It is always slightly old.', 'event-logs'),
  reports: r('Large sums slowed the database that sells the tickets.', 'Totals kept in tables of their own.', 'Totals change when late events arrive.', 'batch-stream'),
  'waiting-room': r('500,000 people came within a minute. Serving all of them would have served nobody.', 'A place to wait, and a door with a limit.', 'Most people wait and then hear that it is sold out.', 'overload'),
  'time-limits': r('One slow provider held so many workers that the whole site stopped.', 'An end to every wait.', 'After a limit, nobody knows whether the work was done.', 'timeouts'),
  backups: r('A mistaken deletion was copied faithfully to every follower.', 'Older copies under a separate account.', 'They prove nothing until one has been restored.', 'backups-recovery'),
  target: r('Every server was healthy, and some buyers could not buy.', 'An agreed amount of failure, measured on purchases.', 'When it is used up, releases have to pause.', 'reliability-targets'),
  release: r('A bad version would have reached everybody at once.', 'Releases in stages, with a way back.', 'Two versions run side by side.', 'safe-releases'),
  partners: r('Venues wanted their own programs to sell and check tickets.', 'Access for programs that Balcony does not control.', 'They cannot be changed or corrected from here.', 'api-design'),
  'public-api': r('Programs outside Balcony depended on details that kept changing.', 'A contract about what may be asked and answered.', 'Whatever is promised is hard to take back.', 'api-design'),
  'search-service': r('A heavy search slowed the sale.', 'A separate service with its own copy.', 'A call that was inside one program now crosses a network.', 'boundaries-services'),
  'orders-db': r('Heavy work by another team could reach ticket sales.', 'A database of its own for orders, seats and holds. Never split.', 'Orders and events can no longer be read in one query.', 'live-migration'),
  rights: r('One stolen key could delete everything.', 'Few, separate, short-lived rights for each part.', 'More identities to look after.', 'security'),
  loop: r('1,200 customers wrote in free text, which rules cannot read.', 'A program that asks a model for each next step.', 'The model can be deceived, and may choose differently the next time.', 'workflows', 'The agent’s loop'),
  'run-record': r('The machine was lost at 02:40, and the night’s history with it.', 'Every decision and result, kept in a database.', 'It holds customers’ messages, and has to be protected like orders.', 'workflows'),
  workspace: r('Code written by a model ran beside everything else.', 'A closed machine that can be thrown away.', 'It can vanish at any moment, so nothing may live only there.', 'security'),
  gateway: r('A deceived agent could use any key within its reach.', 'A service that holds the keys and checks each action.', 'The unusual case is refused too, and goes to a person.', 'security'),
}
/** Before the parts had copies, their reasons were simpler. */
const early: Record<string, Recap> = {
  servers: r('A buyer’s browser cannot decide who owns a seat.', 'One program that answers every request.', 'When it stops, Balcony stops.', 'request-path', 'The server'),
  db: r('A program forgets everything when it stops.', 'One place that keeps facts.', 'If its disk is lost, every order is lost.', 'storage-engines', 'The database'),
}
type Answer = { from: number; text: string; parts: string[] }
const QUESTIONS: { q: string; a: Answer[] }[] = [
  { q: 'Where does the work wait?', a: [
    { from: 1, text: 'At the one server. Thirty requests a second leave it mostly idle, so the wait is short.', parts: ['servers'] },
    { from: 3, text: 'At the database, which all the servers share. The cache keeps most questions away from it.', parts: ['db', 'cache'] },
    { from: 5, text: 'In the jobs table, after the reply. The age of the oldest job shows whether the workers keep up.', parts: ['workers', 'db'] },
    { from: 6, text: 'At the door. On the day of the big sale, people wait before they cost anything.', parts: ['waiting-room', 'workers'] },
    { from: 9, text: 'Cases wait in the jobs table. At night nobody is in a hurry, so ten runs at a time are enough.', parts: ['orders-db', 'loop'] }] },
  { q: 'Which copy is the truth?', a: [
    { from: 1, text: 'The database. There is no other copy.', parts: ['db'] },
    { from: 3, text: 'Still the database. The cache and the CDN hold copies that may be old.', parts: ['db', 'cache', 'cdn'] },
    { from: 4, text: 'The leader. Its followers are faithful and late.', parts: ['db'] },
    { from: 5, text: 'The leader, for orders and seats. The search index and the reports are copies that can be rebuilt.', parts: ['db', 'log', 'search', 'reports'] },
    { from: 7, text: 'For a sale, the orders database. For an event or an account, the main database.', parts: ['orders-db', 'db'] },
    { from: 9, text: 'For a refund, the payment provider and the run record. The workspace never holds the only copy.', parts: ['orders-db', 'run-record', 'payment', 'workspace'] }] },
  { q: 'What if it happens twice, or stops halfway?', a: [
    { from: 1, text: 'The buyer cannot tell. Only the database knows whether the purchase was saved.', parts: ['db'] },
    { from: 2, text: 'Inside the database, a transaction allows no halfway. A charge outside it still can stop there.', parts: ['db', 'payment'] },
    { from: 5, text: 'Halfway is a stored state with a time limit, and every charge carries a key.', parts: ['coordinator', 'payment', 'relay', 'workers', 'db'] },
    { from: 7, text: 'As before. The purchase and its stored state have moved to a database of their own.', parts: ['coordinator', 'payment', 'relay', 'workers', 'orders-db'] },
    { from: 9, text: 'The model may decide differently, so its decisions are recorded, and code makes the key.', parts: ['run-record', 'loop', 'gateway', 'payment'] }] },
  { q: 'What else goes down with it?', a: [
    { from: 1, text: 'Everything. If either machine stops, Balcony stops.', parts: ['servers', 'db'] },
    { from: 3, text: 'One server of six can go. The database still takes everything with it.', parts: ['db'] },
    { from: 4, text: 'A follower takes over from a lost leader. All three still run the same program and take the same commands.', parts: ['db'] },
    { from: 6, text: 'A whole building can go, a slow provider is cut off, and a bad release reaches few.', parts: ['servers', 'db', 'time-limits', 'release', 'backups'] },
    { from: 7, text: 'Search can fail without the sale, and a stolen key opens little.', parts: ['search-service', 'orders-db', 'rights'] },
    { from: 9, text: 'One case. A deceived run reaches one order and no keys.', parts: ['gateway', 'workspace', 'loop'] }] },
  { q: 'Do we need this yet, and can we undo it?', a: [
    { from: 1, text: 'Two machines and nothing else. This is the easiest system to change that Balcony will ever have.', parts: ['servers', 'db'] },
    { from: 3, text: 'More servers, because one was full. They are also easy to remove again.', parts: ['servers', 'balancer'] },
    { from: 4, text: 'Only the activity stream was split, to keep a growing year of it within quick reach. Orders did not need it.', parts: ['activity', 'collector'] },
    { from: 5, text: 'A table of jobs was enough of a queue. The log came when several programs needed every order.', parts: ['db', 'workers', 'log'] },
    { from: 7, text: 'Two services left the main program. The rest stayed modules, which are easier to move.', parts: ['servers', 'search-service', 'activity'] },
    { from: 9, text: 'The agent handles 20 cases first. Steps that cannot be undone go to a person.', parts: ['loop', 'gateway'] }] },
]
export function WholeCourse() {
  const [k, setK] = useState(0), [id, setId] = useState<string | null>('db'), [q, setQ] = useState<number | null>(0), [ref, w] = useWidth(), small = w < 620, s = STAGES[k]
  const answer = q === null ? undefined : QUESTIONS[q].a.findLast(a => a.from <= k + 1)!
  const go = (n: number) => { setK(n); const added = STAGES[n].added.map(a => a.split(/[/.]/)[0]).find(a => recaps[a] && !['db', 'servers', 'orders-db'].includes(a)); setId(added ?? 'db') }
  const names = answer?.parts.map(p => nameOf(p, s.stage)).join(', ')
  const part = <RecapPanel stage={s.stage} recaps={{ ...recaps, ...(k < 3 && { db: early.db }), ...(k < 2 && { servers: early.servers }) }} selected={id} empty={id === 'browsers' ? 'The buyers. They are the reason for the rest.' : 'Select a part of the map.'} labels={{ broke: 'What broke before it', added: 'What it is', problem: 'The problem it brought' }} />
  return <Figure title="Balcony, from the first map to the last" illustrative
    caption="Keep one question and move through the stages: the answer changes, and so do the parts that give it. Or select a part of the map for what broke before it and the problem it brought."
    controls={<div className="ag-stage"><Slider label="Stage" min={0} max={STAGES.length - 1} value={k} onChange={go} format={n => STAGES[n].title} /><Button primary disabled={k === STAGES.length - 1} onClick={() => go(k + 1)}>Next stage</Button><p aria-live="polite"><b>{s.servers === 1 ? '1 server' : `${s.servers} servers`}.</b> {s.note} {s.load}.</p></div>}>
    <div ref={ref}>
      {small && <div className="ag-pick"><label>One of the five questions<select value={q ?? ''} onChange={e => setQ(+e.target.value)}><option value="" disabled>Choose a question</option>{QUESTIONS.map((x, i) => <option key={x.q} value={i}>{x.q}</option>)}</select></label><p aria-live="polite">{answer?.text ?? 'The selected part is described below the map.'}</p></div>}
      <BalconyMap names={{ release: 'Releases' }} stage={s.stage} label={`Balcony, ${s.title}`} selected={q === null ? id : null} onSelect={v => { setId(v); setQ(null) }} focus={answer?.parts} />
      {small ? q === null && <div className="bm-readout">{part}</div> : <MapReadout>
        <section className="ag-ask"><h5>The five questions</h5>{QUESTIONS.map((x, i) => <button type="button" key={x.q} aria-pressed={q === i} onClick={() => setQ(i)}>{x.q}</button>)}</section>
        <div className="ag-read"><div data-hide={q !== null || undefined} inert={q !== null}>{part}</div>
          {answer && <section className="ag-answer" aria-live="polite"><h5>{QUESTIONS[q!].q}</h5><p>{answer.text}</p><p className="parts">Highlighted: {names}</p></section>}</div>
      </MapReadout>}
    </div>
  </Figure>
}
