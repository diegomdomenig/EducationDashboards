import { useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { Button, Figure, Legend, Slider, useWidth } from '@/ui'
import { correct, demos, END, firstSeen, path, roll, student, teacher, type P } from './path'
import './limits.css'

const TOP = 3.4, REACH = 2, START: P = [1.2, path(1.2) + 1.7]
export function OffThePath() {
  const [push, setPush] = useState<P>(START), [seen, setSeen] = useState(firstSeen), [round, setRound] = useState(0), [ref, width] = useWidth()
  const H = width < 560 ? 360 : 460, X = (x: number) => x / END * width, Y = (y: number) => H / 2 - y / TOP * (H / 2)
  const run = useMemo(() => roll(p => student(seen, p), push), [seen, push]), ideal = useMemo(() => roll(teacher, push), [push])
  const d = (ps: P[]) => ps.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join('')
  const field = useMemo(() => {
    const cols = Math.max(9, Math.round(width / 36)), rows = Math.round(H / 34)
    return Array.from({ length: cols * rows }, (_, k) => {
      const at: P = [(k % cols + .5) / cols * END, TOP - (Math.floor(k / cols) + .5) / rows * 2 * TOP], m = student(seen, at), gap = path(at[0]) - at[1]
      const back = (m[1] - (path(at[0] + m[0]) - path(at[0]))) * Math.sign(gap) / (.45 * Math.max(.25, Math.abs(gap)))
      const d = Math.sqrt(Math.min(...seen.map(s => (s.at[0] - at[0]) ** 2 + (s.at[1] - at[1]) ** 2))), near = Math.max(0, Math.min(1, 1.6 - d / .6))
      return { at, a: Math.atan2(-m[1] * H / (2 * TOP), m[0] * width / END) * 180 / Math.PI, back: Math.abs(gap) < .3 ? 0 : near * Math.max(0, Math.min(1, back)) }
    })
  }, [seen, width, H])
  const move = (p: P) => { const x = Math.max(0, Math.min(8.5, p[0])); setPush([x, path(x) + Math.max(-REACH, Math.min(REACH, p[1] - path(x)))]) }
  const end = run[run.length - 1], miss = Math.abs(end[1] - path(end[0])), offset = push[1] - path(push[0]), last = ideal[ideal.length - 1], goal = Math.abs(last[1] - path(last[0])), back = miss < goal + .1
  return <Figure title="A student who has only seen the path cannot steer back to it" illustrative="Simulated in your browser"
    caption="Add corrections until the student recovers. Then push it to the other side of the path: it is lost again, because it has no examples there. Needles show its move at each point, blue where nearby examples steer it back."
    controls={<><Slider label="Push away from the path" value={+offset.toFixed(1)} onChange={v => move([push[0], path(push[0]) + v])} min={-REACH} max={REACH} step={.1} format={v => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)}`} />
      <Button primary disabled={back} onClick={() => { setSeen(correct(seen, run)); setRound(round + 1) }}>{back ? 'Student recovers from here' : 'Add the teacher’s corrections'}</Button><Button onClick={() => { setSeen(firstSeen); setRound(0); setPush(START) }}>Start again</Button></>}>
    <Legend items={[{ label: 'Student', color: 'var(--s2)', shape: 'line' }, { label: 'Teacher from the same point', color: 'var(--s1)', shape: 'dash' }, { label: 'The teacher’s ten runs', color: 'color-mix(in oklab, var(--s1) 40%, var(--surface))', shape: 'line' }, { label: 'Corrected state', color: 'var(--s1)' }]} />
    <div ref={ref} className="li-path"><svg width={width} height={H} role="img" aria-label={`After ${round} rounds of corrections the student ends ${miss.toFixed(2)} from the path`} onClick={e => { const b = e.currentTarget.getBoundingClientRect(); move([(e.clientX - b.left) / width * END, TOP - (e.clientY - b.top) / H * 2 * TOP]) }}>
      {field.map((f, i) => <g key={i} transform={`translate(${X(f.at[0])},${Y(f.at[1])})`}><g className="li-needle" style={{ transform: `rotate(${f.a}deg)`, stroke: `color-mix(in oklab, var(--s1) ${Math.round(f.back * 100)}%, var(--li-needle))` }}><path d="M-8,0H8M4.5,-3L8,0L4.5,3" /></g></g>)}
      {demos.map((r, i) => <path key={i} d={d(r)} fill="none" stroke="var(--s1)" strokeWidth={2} opacity={.32} />)}
      {seen.filter(s => s.fix).map((s, i) => <circle key={i} cx={X(s.at[0])} cy={Y(s.at[1])} r={3} fill="var(--s1)" stroke="var(--surface)" strokeWidth={1} />)}
      <path d={d(ideal)} fill="none" stroke="var(--s1)" strokeWidth={2.5} strokeDasharray="7 6" />
      <path d={d(run)} fill="none" stroke="var(--surface)" strokeWidth={8} strokeLinejoin="round" opacity={.8} />
      <motion.path key={round} d={d(run)} fill="none" stroke="var(--s2)" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" initial={round ? { pathLength: 0 } : false} animate={{ pathLength: 1 }} transition={{ duration: .9, ease: 'easeOut' }} />
      <circle cx={X(push[0])} cy={Y(push[1])} r={9} fill="var(--s2)" stroke="var(--surface)" strokeWidth={3} />
    </svg></div>
    <p className="li-status"><b>{round === 0 ? 'No corrections yet' : `${round} ${round === 1 ? 'round' : 'rounds'} of corrections`}.</b> The student ends {miss.toFixed(2)} from the path. The teacher, from the same point, ends {goal.toFixed(2)} away.</p>
  </Figure>
}
