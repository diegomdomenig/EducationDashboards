import { useState } from 'react'
import { Button, Figure, Segmented } from '@/ui'
import { Check, X } from 'lucide-react'
import './feed.css'

type Ev = { do: string; set?: 'store' | 'held' | 'list' | 'mark' | 'block' | 'open' }
type Story = { who: string; post: string; copy: string; cause: string; events: Ev[] }
const STORIES = {
  late: { who: 'Mia', post: 'Our garden gate, with the house number', copy: 'Tom’s list', cause: 'deleted', events: [
    { do: 'Mia posts a photo', set: 'store' }, { do: 'A worker starts adding it to lists, and is held up before Tom’s', set: 'held' },
    { do: 'Mia deletes the photo. The delete job finds nothing in Tom’s list', set: 'mark' }, { do: 'The late worker resumes and adds the photo', set: 'list' }, { do: 'Tom opens his feed', set: 'open' }] },
  block: { who: 'Mia', post: 'At the lake again this weekend', copy: 'Tom’s list', cause: 'blocked', events: [
    { do: 'Mia posts', set: 'store' }, { do: 'A worker adds the post to Tom’s list', set: 'list' }, { do: 'Tom blocks Mia. A job to clean his list joins the queue', set: 'block' }, { do: 'Tom opens his feed before the job has run', set: 'open' }] },
  memory: { who: 'The singer', post: 'Backstage, with an address on the door', copy: 'Server’s memory', cause: 'deleted', events: [
    { do: 'The singer posts a photo', set: 'store' }, { do: 'A server loads the singer’s recent posts into its memory', set: 'list' }, { do: 'The singer deletes the photo', set: 'mark' }, { do: 'Tom opens his feed, and this server answers', set: 'open' }] },
} satisfies Record<string, Story>

/** What each place holds after the events so far. Both columns get the same events. */
const after = (events: Ev[], n: number) => { const done = new Set(events.slice(0, n + 1).map(e => e.set)); return { stored: done.has('store'), copied: done.has('list'), held: done.has('held') && !done.has('list'), deleted: done.has('mark'), blocked: done.has('block'), open: done.has('open') } }

export function ThePostComesBack() {
  const [id, setId] = useState<keyof typeof STORIES>('late'), s: Story = STORIES[id], [n, setN] = useState(4), now = after(s.events, n), fresh = s.events[n].set
  const hidden = now.deleted || now.blocked, missed = id === 'late' && fresh === 'mark'
  const Place = ({ name, lit, children }: { name: string; lit?: boolean; children: React.ReactNode }) => <div className={`df-place ${lit ? 'lit' : ''}`}><span>{name}</span><div>{children}</div></div>
  const side = (check: boolean) => {
    const shown = now.copied && !(check && hidden), post = check ? <code>post 501</code> : <>“{s.post}”</>
    return <section className="df-side"><h5>{check ? 'Check when reading' : 'Trust the copy'}</h5><p>{check ? 'The copy holds a reference, and the page asks the truth.' : 'The copy holds the whole post, and the page shows it.'}</p>
      {id === 'late' && <Place name="Held by the late worker" lit={fresh === 'held' || fresh === 'list'}>{now.held ? post : <em>{now.copied ? 'handed over to Tom’s list' : 'nothing'}</em>}</Place>}
      <Place name={s.copy} lit={fresh === 'list' || missed}>{now.copied ? post : <em>{missed ? 'the delete job looks here: nothing to remove' : 'does not have it'}</em>}</Place>
      <Place name="Where posts are stored" lit={fresh === 'store' || fresh === 'mark'}><code>501</code> {now.deleted ? <b className="gone">deleted</b> : 'stored'}</Place>
      {id === 'block' && <Place name="People Tom has blocked" lit={fresh === 'block'}>{now.blocked ? <b className="gone">Mia</b> : <em>nobody</em>}</Place>}
      <div className={`df-screen ${now.open ? shown ? 'bad' : 'good' : ''}`}><span>Tom’s screen</span>
        {!now.open ? <em>not opened yet</em> : shown ? <><div className="df-post"><b>{s.who}</b>{s.post}</div><strong><X size={16} />The {s.cause === 'blocked' ? 'blocked author’s' : 'deleted'} post is shown</strong></>
          : <><div className="df-post none">(other posts)</div><strong><Check size={16} />Post 501 is left out: {s.cause}</strong></>}</div>
    </section>
  }
  return <Figure title="A hidden post that is shown again" illustrative="Invented events"
    controls={<Segmented label="What happens" value={id} onChange={v => { setId(v); setN(STORIES[v].events.length - 1) }} options={[{ value: 'late', label: 'A late worker' }, { value: 'block', label: 'A block' }, { value: 'memory', label: 'A famous post in server memory' }]} />}
    caption="Both columns go through the same events. Choose an event to see what each place holds after it. On the left the post is shown at the end, although every part did its job.">
    <ol className="df-events">{s.events.map((e, i) => <li key={i} className={i <= n ? 'done' : ''}><button type="button" aria-pressed={i === n} onClick={() => setN(i)}><i>{i + 1}</i>{e.do}</button></li>)}</ol>
    <div className="df-steps"><Button disabled={n === 0} onClick={() => setN(n - 1)}>Previous event</Button><Button disabled={n === s.events.length - 1} onClick={() => setN(n + 1)}>Next event</Button></div>
    <div className="df-sides" aria-live="polite">{side(false)}{side(true)}</div>
  </Figure>
}
