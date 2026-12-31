import { useState } from 'react'
import { Figure, useWidth } from '@/ui'
import './queues.css'

type Part = { from: number; to: number; is: 'waiting' | 'work' | 'gone' | 'done' | 'aside'; by?: string; until?: number; tries: number; renewed?: true }
/** Six jobs, seconds after 19:40:00. A claim lasts 30 s. `gone`: still claimed, but whoever claimed it has stopped. */
const JOBS: { job: string; order: string; parts: Part[] }[] = [
  { job: 'Make ticket file', order: 'P-7728', parts: [{ from: 1.5, to: 3.5, is: 'waiting', tries: 0 }, { from: 3.5, to: 4, is: 'work', by: 'worker 1', until: 33.5, tries: 1 }, { from: 4, to: 60, is: 'done', tries: 1 }] },
  { job: 'Make ticket file', order: 'P-7729', parts: [{ from: 4, to: 6, is: 'waiting', tries: 0 }, { from: 6, to: 6.4, is: 'work', by: 'worker 2', until: 36, tries: 1 }, { from: 6.4, to: 36, is: 'gone', by: 'worker 2', until: 36, tries: 1 }, { from: 36, to: 36.5, is: 'work', by: 'worker 1', until: 66, tries: 2 }, { from: 36.5, to: 60, is: 'done', tries: 2 }] },
  { job: 'Make 80 ticket files', order: 'P-7730', parts: [{ from: 8, to: 10, is: 'waiting', tries: 0 }, { from: 10, to: 20, is: 'work', by: 'worker 3', until: 40, tries: 1 }, { from: 20, to: 30, is: 'work', by: 'worker 3', until: 50, tries: 1, renewed: true }, { from: 30, to: 40, is: 'work', by: 'worker 3', until: 60, tries: 1, renewed: true }, { from: 40, to: 50, is: 'work', by: 'worker 3', until: 70, tries: 1, renewed: true }, { from: 50, to: 60, is: 'done', tries: 1 }] },
  { job: 'Send email', order: 'P-7726', parts: [...[1, 3, 7, 15, 31].flatMap((t, i, a): Part[] => [{ from: i ? a[i - 1] + .5 : 0, to: t, is: 'waiting', tries: i }, { from: t, to: t + .5, is: 'work', by: 'an email worker', until: t + 30, tries: i + 1 }]), { from: 31.5, to: 60, is: 'aside', tries: 5 }] },
  { job: 'Send email', order: 'P-7728', parts: [{ from: 1.5, to: 4.5, is: 'waiting', tries: 0 }, { from: 4.5, to: 4.8, is: 'work', by: 'an email worker', until: 34.5, tries: 1 }, { from: 4.8, to: 60, is: 'done', tries: 1 }] },
  { job: 'Charge £60, seat 14C', order: 'P-7731', parts: [{ from: 28, to: 28.1, is: 'work', by: 'server 4', until: 58, tries: 1 }, { from: 28.1, to: 58, is: 'gone', by: 'server 4', until: 58, tries: 1 }, { from: 58, to: 60, is: 'work', by: 'worker 1', until: 88, tries: 2 }] },
]
const clock = (s: number) => `19:${40 + Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const WORDS = { waiting: 'waiting', work: 'claimed', gone: 'claimed', done: 'done', aside: 'set aside' }

export function OneMinute() {
  const [t, setT] = useState(33), [ref, w] = useWidth(), ticks = w < 300 ? [0, 30, 60] : [0, 15, 30, 45, 60], x = (s: number) => `${s / 60 * 100}%`
  return <Figure title="Six jobs, one minute" illustrative="Invented jobs"
    caption="Drag the clock. The words are what the table holds at that moment. The hatching is what it cannot know: whoever claimed the job has stopped. Look for the row that needs a person.">
    <div className="qj-minute">
      <div className="row head"><span>Job</span><div className="track" ref={ref}>{ticks.map(s => <em key={s} style={{ left: x(s) }}>{s % 60 && w < 480 ? `:${s}` : clock(s)}</em>)}</div><span className="now">In the table at <b>{clock(t)}</b></span></div>
      <div className="rows">
        {JOBS.map(j => { const p = j.parts.find(p => t >= p.from && (t < p.to || p.to === 60 && t === 60))
          return <div className="row" key={j.job + j.order}>
            <span className="job"><b>{j.job}</b><em>{j.order}</em></span>
            <div className="track">{j.parts.map((q, i) => <i key={i} className={q.is} style={{ left: x(q.from), width: `max(${q.is === 'work' ? 4 : 1}px, ${x(q.to - q.from)})` }}>{q.renewed && <u />}</i>)}<s style={{ left: x(t) }} /></div>
            <span className={`state ${p?.is ?? 'none'}`}>{p ? <><b>{WORDS[p.is]}</b>{p.by ? ` by ${p.by} until ${clock(p.until!)}` : p.is === 'waiting' && p.tries ? ` after ${p.tries} failed ${p.tries > 1 ? 'attempts' : 'attempt'}` : p.is === 'aside' ? ': address refused 5 times' : p.is === 'done' && p.tries > 1 ? ' on attempt 2' : ''}</> : 'not in the table yet'}</span>
          </div> })}
        <div className="over"><div className="line" style={{ left: x(t) }} /><input type="range" aria-label="Clock" min={0} max={60} step={.5} value={t} aria-valuetext={clock(t)} onChange={e => setT(+e.target.value)} /></div>
      </div>
      <ul className="qj-key"><li><i className="waiting" />waiting</li><li><i className="in" />claimed, being done</li><li><i className="gone" />claimed, nobody at work</li><li><i className="tickm" />claim renewed</li><li><i className="donek" />done</li><li><i className="aside" />set aside for a person</li></ul>
    </div>
  </Figure>
}
