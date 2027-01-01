import { useMemo, useState } from 'react'
import { Figure, Plot, Segmented } from '@/ui'
import type { Job } from '../../../shared/queue/engine'
import { FROM, search } from './callers'
import './retry.css'

/** One request in every quarter second, followed from its arrival until the server has answered it. */
function pick() {
  const jobs = search({ load: 140, attempts: 3, length: 30 }, Infinity).runTo(82).finished.sort((a, b) => a.id - b.id), out: Job[] = []
  for (let t = 58.5; t < 65.01; t += .25) { const j = jobs.find(j => j.arrive >= t); if (j) out.push(j) }
  return out
}
export function LateAnswers() {
  const jobs = useMemo(pick, []), [view, setView] = useState<'callers' | 'server'>('callers'), server = view === 'server', n = jobs.length, last = jobs.findLastIndex(j => j.left === Infinity)
  return <Figure title="The first seconds of the spike, request by request" illustrative="Simulated in your browser"
    controls={<Segmented label="Show what is known to" options={[{ value: 'callers', label: 'the callers' }, { value: 'server', label: 'the server' }]} value={view} onChange={setView} />}
    caption="Each row is one request, from its arrival to its answer. Below the horizontal line every answer comes after the caller’s one second is over. Switch to the server’s view: it did the same kind of work for each row and cannot see the difference.">
    <ul className="rs-key"><li><i className="wait" />waiting{server ? '' : ', caller still there'}</li>{!server && <li><i className="gone" />waiting, caller has left</li>}<li><i className="dot" />{server ? 'work done, answer sent' : 'work done, answer received'}</li>{!server && <li><i className="dot late" />work done, answer to nobody</li>}</ul>
    <Plot x={[-2, 14.5]} y={[n - .2, -.8]} height={n * 14 + 90} margin={{ left: 18, top: 14 }} yTicks={[]} xTicks={[0, 2, 4, 6, 8, 10, 12, 14]} xLabel="Seconds since the spike began" label={`${n} requests in order of arrival. The first ${last + 1} or so are answered within a second. Later ones wait longer and longer, up to more than ten seconds, after their callers have left.`}>
      {({ x, y, w }) => <>
        <line x1={x(0)} x2={x(0)} y2={y(last + .5)} stroke="var(--ink-3)" strokeDasharray="3 4" /><text className="tick" x={x(0) + 8} y={10}>the spike begins</text>
        {jobs.map((j, i) => { const a = j.arrive - FROM, e = j.end - FROM, late = j.left < Infinity, seen = late && !server ? a + 1 : e, Y = y(i)
          return <g key={j.id}><line x1={x(a)} x2={x(seen)} y1={Y} y2={Y} stroke="var(--s1)" strokeWidth={2.5} strokeLinecap="round" />{seen < e && <line x1={x(seen)} x2={x(e)} y1={Y} y2={Y} stroke="var(--ink-3)" strokeWidth={2} />}
            <circle cx={x(e)} cy={Y} r={4.5} fill={late && !server ? 'var(--surface)' : 'var(--s1)'} stroke={late && !server ? 'var(--ink-3)' : 'var(--s1)'} strokeWidth={2.25} /></g> })}
        {!server && <text className="mark-label" x={x(jobs[n - 3].arrive - FROM) - 10} y={y(n - 3) + 4.5} textAnchor="end">caller leaves after 1 s</text>}
        {!server && <><line x2={w} y1={y(last + .5)} y2={y(last + .5)} stroke="var(--line-2)" /><text className="mark-label" x={w} y={y(last + .5) - 9} textAnchor="end">answered in time</text><text className="mark-label" x={w} y={y(last + .5) + 20} textAnchor="end">too late, every one</text></>}
      </>}
    </Plot>
  </Figure>
}
