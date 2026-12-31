import { useState } from 'react'
import { Figure, Segmented } from '@/ui'
import './storage.css'

const PLACES = [
  { name: 'The database’s own memory', sub: 'where every record starts' },
  { name: 'The operating system’s memory', sub: 'an ordinary “write” ends here' },
  { name: 'Memory inside the drive', sub: 'some drives have a battery for it' },
  { name: 'Durable storage', sub: 'a full flush ends here' },
]
/** Each threat empties the places from the top down to `reach`. */
const THREATS = [{ name: 'Program crashes', reach: 1 }, { name: 'Power fails', reach: 3 }, { name: 'Disk destroyed', reach: 4 }]
const PG = 'https://www.postgresql.org/docs/current/'
const WHO = {
  pg: { label: 'PostgreSQL on Linux', at: 3, lose: 'Nothing, if the drive obeys the flush', note: 'The normal setting. The reply waits for the flush.', source: { label: 'PostgreSQL, Reliability', url: PG + 'wal-reliability.html' } },
  async: { label: 'PostgreSQL, asynchronous', at: 0, lose: 'Up to about 0.6 seconds of confirmed changes', note: 'The reply comes first. A background task flushes every 200 ms.', source: { label: 'PostgreSQL, Asynchronous Commit', url: PG + 'wal-async-commit.html' } },
  redis: { label: 'Redis with a log', at: 1, lose: 'About a second of confirmed changes', note: 'By default its log is flushed once a second.', source: { label: 'Redis persistence', url: 'https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/' } },
  mac: { label: 'SQLite on a Mac', at: 2, lose: 'Whatever the drive had not yet stored', note: 'macOS needs a special request to empty the drive’s memory, and by default SQLite does not make it.', source: { label: 'SQLite, fullfsync', url: 'https://www.sqlite.org/pragma.html#pragma_fullfsync' } },
}

export function HowFar() {
  const [id, setId] = useState<keyof typeof WHO>('async'), who = WHO[id]
  return <Figure title="Where is the record when the server says “saved”?"
    caption="Choose a system. Each bar on the right covers the places that one kind of failure empties, and turns red when it reaches a record already called “saved”."
    source={who.source}
    controls={<Segmented label="Who is replying" value={id} onChange={setId} options={(Object.keys(WHO) as (keyof typeof WHO)[]).map(k => ({ value: k, label: WHO[k].label }))} />}>
    <div className="hf">
      <span className="hf-h" style={{ gridColumn: 1 }}>The record’s way down</span>
      {THREATS.map((t, k) => <span key={t.name} className="hf-h c" style={{ gridColumn: k + 2 }}>{t.name}</span>)}
      {PLACES.map((p, k) => <div key={p.name} className={`hf-place d${k} ${k === who.at ? 'here' : ''} ${k > who.at ? 'later' : ''}`} style={{ gridRow: k + 2 }}>
        <i /><div><b>{p.name}</b><span>{p.sub}</span></div>{k === who.at && <em>“Saved”</em>}</div>)}
      {THREATS.map((t, k) => { const hit = who.at < t.reach; return <div key={t.name} className={`hf-bar ${hit ? 'hit' : ''}`} style={{ gridColumn: k + 2, gridRow: `2 / ${t.reach + 2}` }}><span>{hit ? 'can lose it' : 'safe'}</span></div> })}
    </div>
    <div className="hf-end" aria-live="polite"><span>A power cut can take</span><b>{who.lose}</b><p>{who.note}</p></div>
  </Figure>
}
