import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { lessonsOf } from '../topics'
import type { Topic } from '../topics/types'
import { useProgress } from './store'

/** Every lesson in order, with arcs to the earlier lessons it builds on. */
export function LessonMap({ topic }: { topic: Topic }) {
  const refs = useMemo(() => lessonsOf(topic), [topic]), { done } = useProgress()
  const [on, setOn] = useState<number | null>(null)
  const { x, arcs, sections, W, H } = useMemo(() => {
    const W = 916, gap = 16, step = (W - 20 - gap * (topic.sections.length - 1)) / Math.max(1, refs.length - 1)
    const x = refs.map((r, i) => 10 + i * step + topic.sections.indexOf(r.section) * gap)
    const at = new Map(refs.map((r, i) => [r.lesson.id, i]))
    const arcs = refs.flatMap((r, i) => (r.lesson.needs ?? []).map(n => ({ from: at.get(n)!, to: i })))
    const lift = (a: number, b: number) => Math.min(200, 10 + .42 * (x[b] - x[a])), H = Math.max(40, ...arcs.map(a => lift(a.from, a.to))) + 14
    return { x, W, H, arcs: arcs.map(a => ({ ...a, d: `M${x[a.from]} ${H}C${x[a.from]} ${H - lift(a.from, a.to) * 1.33},${x[a.to]} ${H - lift(a.from, a.to) * 1.33},${x[a.to]} ${H}` })), sections: topic.sections.map((_, s) => { const i = refs.map((r, k) => r.section === topic.sections[s] ? k : -1).filter(k => k >= 0); return (x[i[0]] + x[i.at(-1)!]) / 2 }) }
  }, [topic, refs])
  const role = (a: { from: number; to: number }) => on === null ? '' : a.to === on ? 'up' : a.from === on ? 'down' : 'off'
  const later = on === null ? [] : arcs.filter(a => a.from === on)
  return <div className="map" onPointerLeave={() => setOn(null)}>
    <svg viewBox={`0 0 ${W} ${H + 44}`} role="group" aria-label="Map of lessons and what they build on">
      {arcs.map((a, i) => <path key={i} d={a.d} className={role(a)} opacity={on === null ? .75 : role(a) === 'off' ? .16 : 1} />)}
      {refs.map((r, i) => <Link key={r.lesson.id} to={`/${topic.id}/${r.lesson.id}`} aria-label={r.lesson.title} onPointerEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(null)}
        className={`${done[`${topic.id}/${r.lesson.id}`] ? 'done' : ''} ${on === i ? 'on' : ''} ${later.some(a => a.to === i) ? 'down' : ''}`}><rect x={x[i] - 10} y={H - 14} width={20} height={28} fill="transparent" /><circle cx={x[i]} cy={H} r={5.5} /></Link>)}
      {sections.map((c, s) => <text key={s} className="sec" x={c} y={H + 34} textAnchor="middle">{s + 1}</text>)}
    </svg>
    <p className="map-read">{on === null ? 'Each point is a lesson, grouped by section. Arcs connect a lesson to the earlier ones it builds on. Hover one to trace its connections, or select it to open it.'
      : <><b>{refs[on].number} {refs[on].lesson.title}</b>{refs[on].lesson.needs?.length ? `Builds on ${refs[on].lesson.needs!.map(n => refs.find(r => r.lesson.id === n)!.number).join(', ')}. ` : 'Needs no earlier lesson. '}{later.length ? `Used in ${later.map(a => refs[a.to].number).join(', ')}.` : ''}</>}</p>
  </div>
}
