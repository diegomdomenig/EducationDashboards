import { useState } from 'react'
import { Check, CircleCheck, OctagonX, RotateCw } from 'lucide-react'
import { motion, MotionConfig } from 'motion/react'
import { Button, Figure, useWidth } from '@/ui'
import './agents.css'

const facts = [
  { t: 2, text: 'Inputs go up to 10¹²' },
  { t: 5, text: 'The function is in divisors.py' },
  { t: 9, text: 'Run tests with “make check”' },
  { t: 14, text: '36 gave 10 before the repair' },
  { t: 17, text: 'Using < loses the root' },
  { t: 22, text: 'Square roots now count once' },
  { t: 27, text: 'Pushing to main is blocked' },
  { t: 31, text: 'All three tests pass' },
  { t: 36, text: 'README example is outdated' },
]
const later = [
  { t: 44, need: 2, title: 'Runs the tests', ok: 'Uses the right command', lost: 'Wrong command, sees an error. 3 turns lost' },
  { t: 48, need: 1, title: 'Opens the function', ok: 'Goes straight to the file', lost: 'Has to search for it. 1 turn lost' },
  { t: 52, need: 0, title: 'Tidies up the loop', ok: 'Keeps the loop up to √n', lost: 'Tries every number up to n. Tests pass, nobody notices', fatal: true },
  { t: 56, need: 4, title: 'Asked: “why not use <?”', ok: 'Answers from experience', lost: 'Tries it again and sees 8. 3 turns lost' },
  { t: 59, need: 6, title: 'Pushes the work', ok: 'Pushes to a branch', lost: 'Push is refused, makes a branch. 2 turns lost' },
]
/** In the order chosen, oldest first: a fifth choice pushes out the first of these. */
const START = [7, 5, 1, 2], ROOM = 4, FH = 50, LH = 90, H = FH * 9
const curve = (x1: number, y1: number, x2: number, y2: number) => `M${x1},${y1}C${(x1 + x2) / 2},${y1} ${(x1 + x2) / 2},${y2} ${x2},${y2}`
export function SummaryGate() {
  const [kept, setKept] = useState(START), [ref, width] = useWidth()
  const W = width < 780 ? 116 : 190, GX = W / 2, order = [...kept].sort((a, b) => a - b)
  const flip = (i: number) => setKept(k => k.includes(i) ? k.filter(x => x !== i) : [...k, i].slice(-ROOM))
  const slot = (i: number) => H / 2 + (order.indexOf(i) - (ROOM - 1) / 2) * 26
  return <Figure title="Nine facts, room for four" illustrative="Scripted scenario"
    controls={<Button onClick={() => setKept(START)} disabled={kept.join() === START.join()}>Back to the first summary</Button>}
    caption="The first summary records what was done and leaves out what was asked. Click a fact to keep it; a fifth pushes out the one kept longest. You can see the later steps. A summarizer has to guess them.">
    <MotionConfig reducedMotion="user"><div ref={ref} className={`ag-gate ${width < 560 ? 'stack' : ''}`} style={{ ['--w' as string]: `${W}px` }}>
      <h5>Known at turn 40 ({kept.length} of {ROOM} kept)</h5><h5 className="mid">Summary</h5><h5 className="ag-later-h">What happens afterwards</h5>
      <div>{facts.map((f, i) => { const on = kept.includes(i); return <button type="button" key={i} aria-pressed={on} onClick={() => flip(i)}><i>{on && <Check size={14} strokeWidth={3} />}</i><span>{f.text}</span><small>turn {f.t}</small></button> })}</div>
      <svg width={W} height={H} aria-hidden>
        {facts.map((_, i) => !kept.includes(i) && <path key={i} d={curve(0, FH * (i + .5), GX - 22, H / 2 + (i - 4) * 34)} fill="none" stroke="var(--line-2)" strokeWidth={2} strokeDasharray="2 6" strokeLinecap="round" />)}
        <rect x={GX - 13} y={H / 2 - 62} width={26} height={124} rx={13} fill="var(--sunken)" stroke="var(--line-2)" />
        {order.map(i => { const l = later.findIndex(s => s.need === i), y = slot(i), a = curve(0, FH * (i + .5), GX, y), b = curve(GX, y, W - 4, LH * (l + .5)); return <g key={`${i}-${W}`} fill="none" stroke="var(--s1)" strokeWidth={3.5} strokeLinecap="round">
          <motion.path initial={{ d: a, opacity: 0 }} animate={{ d: a, opacity: 1 }} transition={{ duration: .35 }} />
          {l >= 0 && <motion.path initial={{ d: b, opacity: 0 }} animate={{ d: b, opacity: 1 }} transition={{ duration: .35 }} />}
          <motion.circle cx={GX} initial={{ cy: y }} animate={{ cy: y }} transition={{ duration: .35 }} r={5.5} fill="var(--s1)" stroke="var(--surface)" strokeWidth={2} /></g> })}
        {later.map((s, l) => !kept.includes(s.need) && <circle key={l} cx={W - 6} cy={LH * (l + .5)} r={5} fill="var(--surface)" stroke={s.fatal ? 'var(--bad)' : 'var(--ink-3)'} strokeWidth={2} />)}
      </svg>
      <div className="ag-later">{later.map(s => { const ok = kept.includes(s.need); return <div key={s.t} className={!ok && s.fatal ? 'fatal' : ''}><b>{s.title} <small>turn {s.t}</small></b><em>{ok ? <CircleCheck size={16} color="var(--good)" /> : s.fatal ? <OctagonX size={16} color="var(--bad)" /> : <RotateCw size={15} color="var(--ink-3)" />}{ok ? s.ok : s.lost}</em></div> })}</div>
    </div></MotionConfig>
  </Figure>
}
