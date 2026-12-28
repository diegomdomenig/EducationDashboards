import { useState, type ReactNode } from 'react'
import { Figure, useWidth } from '@/ui'
import './env.css'

const PARTS = [
  { id: 'task', name: 'Task', does: 'Says what should be true at the end.', miss: 'nothing says what to repair. The agent improves something else, and the tests call it a failure.', says: ['I tidied', 'the README.'], score: '0' },
  { id: 'state', name: 'Starting state', does: 'The project as it was before the fix, with everything installed.', miss: 'there is nothing to work on. The agent can only talk about a repair, as in plain question answering.', says: ['Which code', 'do you mean?'], score: '0' },
  { id: 'tools', name: 'Tools', does: 'Read, edit and run.', miss: 'the agent can only guess at a repair. It never finds out that its first guess returns 8.', says: ['Maybe skip', 'the root?'], score: '0' },
  { id: 'sandbox', name: 'Sandbox', does: 'Keeps every effect of the agent’s actions inside.', miss: 'a careless command changes files that another attempt is using, or deletes some on the training machine.', says: null, score: '1' },
  { id: 'limits', name: 'Limits', does: 'End the attempt after a set number of turns, tokens or minutes.', miss: 'an attempt that is stuck in a loop never ends. It never gets a score, and its machine is never freed.', says: ['Let me try', 'that again.'], score: '' },
  { id: 'reset', name: 'Reset', does: 'Gives every attempt an identical fresh copy.', miss: 'attempt 7 starts with the edits of attempt 6. If those were right, it is rewarded for work it did not do.', says: ['It already', 'works.'], score: '1' },
  { id: 'verifier', name: 'Verifier', does: 'Runs tests on the files left behind and returns one number.', miss: 'only the agent’s own message is left to go by. Reward that, and the model learns to report success.', says: ['I fixed', 'the bug.'], score: '1' },
] as const
type Id = typeof PARTS[number]['id']
type V = [number, number, number]
const S = 36, OX = 206, OY = 366, TOP = 5.9, WALL = TOP + 2.2, VW = 620, VH = 606
const pt = ([x, y, z]: V) => [OX + (x - y) * .866 * S, OY + ((x + y) * .5 - z) * S]
const poly = (...v: V[]) => v.map(p => pt(p).map(n => n.toFixed(1)).join(',')).join(' ')
/** A solid block seen from the front corner. A missing block leaves its outline. */
function Block({ at: [x, y, z], size: [w, d, h], c, gone }: { at: V; size: V; c: string; gone?: boolean }) {
  const X = x + w, Y = y + d, Z = z + h, mix = (p: number, to: string) => `color-mix(in oklab, ${c} ${p}%, ${to})`
  const faces: [string, string][] = [[poly([x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]), mix(78, 'white')], [poly([x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]), c], [poly([X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]), mix(80, 'black')]]
  return <g>{faces.map(([p, f], i) => <polygon key={i} points={p} style={{ fill: gone ? 'transparent' : f, stroke: gone ? 'var(--bad)' : f }} strokeWidth={gone ? 1.5 : .6} strokeDasharray={gone ? '4 4' : undefined} strokeLinejoin="round" />)}</g>
}
const FILES: [number, number][] = [[.6, .8], [2.2, .8], [.6, 2.4], [2.2, 2.4], [.6, 4], [2.2, 4]]
const SLAB = 'color-mix(in oklab, var(--ink-3) 45%, var(--surface))', EDIT = 'var(--s2)'

export function WorldParts() {
  const [out, setOut] = useState<Id | null>(null), [box, W] = useWidth(500), is = (id: Id) => out === id, fs = Math.max(15, 12.8 * VW / Math.min(W, VW))
  const quiet = (c: string) => out ? `color-mix(in oklab, ${c} 34%, ${SLAB})` : c
  const FILE = quiet('var(--s1)'), TEST = quiet('var(--s3)'), part = PARTS.find(p => p.id === out), pick = (id: Id) => setOut(is(id) ? null : id)
  const line = (a: V, b: V) => { const [x1, y1] = pt(a), [x2, y2] = pt(b); return { x1, y1, x2, y2 } }
  const edited = is('reset') ? [1, 2, 3, 5] : is('task') ? [0] : is('tools') || is('state') ? [] : [3]
  const [ax, ay] = pt([4.6, 1.3, TOP + .6]), [cx, cy] = [OX, 40], sx = 562, sy = 452
  const Part = ({ id, children }: { id: Id; children: ReactNode }) => <g className="ev-part" onClick={() => pick(id)}>{children}</g>
  const wall = (front: boolean, ...p: V[]) => <polygon points={poly(...p)} className={`ev-wall ${front ? 'front' : ''} ${is('sandbox') ? 'gone' : ''}`} />
  return <Figure title="Take one part away and training goes wrong" illustrative="Schematic"
    caption="One attempt at the divisor repair. Remove a part, by name or in the drawing, and see what the agent does and what reward it gets.">
    <div className="ev-world">
      <div ref={box}><svg viewBox={`0 0 ${VW} ${VH}`} role="img" aria-label={part ? `The environment without its ${part.name.toLowerCase()}: ${part.miss}` : 'A clean copy of the project below, a sandbox above it with files, tools and the agent, and the verifier outside the sandbox'} style={{ ['--fs' as string]: `${fs}px` }}>
        <Part id="state"><Block at={[0, 0, 0]} size={[6, 6, .35]} c={SLAB} gone={is('state')} /></Part>
        <Part id="reset">{([[0, 6], [6, 6], [6, 0]] as const).map(([x, y]) => <line key={`${x}${y}`} {...line([x, y, .45], [x, y, TOP - .3])} stroke={is('reset') ? 'var(--bad)' : FILE} strokeWidth={2} strokeDasharray="2 7" strokeLinecap="round" opacity={is('reset') ? .4 : 1} />)}</Part>
        <Part id="state">{!is('state') && FILES.map(([x, y], i) => <Block key={i} at={[x, y, .35]} size={[1.1, 1.2, .16]} c={FILE} />)}</Part>
        <Part id="sandbox">{wall(false, [0, 0, WALL], [6, 0, WALL], [6, 0, TOP], [0, 0, TOP])}{wall(false, [0, 0, WALL], [0, 6, WALL], [0, 6, TOP], [0, 0, TOP])}
          <Block at={[0, 0, TOP - .3]} size={[6, 6, .3]} c={SLAB} /></Part>
        {FILES.map(([x, y], i) => <Block key={i} at={[x, y, TOP]} size={[1.1, 1.2, .16]} c={edited.includes(i) ? out && !['task', 'reset', 'sandbox'].includes(out) ? quiet(EDIT) : EDIT : FILE} gone={is('state')} />)}
        {is('limits') && <g className="ev-in" fill="none" stroke={EDIT} strokeWidth={3} strokeLinecap="round">{[0, 1, 2].map(i => <ellipse key={i} cx={ax} cy={ay + 5 - i * 11} rx={42 - i * 4} ry={17 - i * 2} />)}</g>}
        <ellipse cx={ax} cy={ay + 24} rx={16} ry={7.5} fill="black" opacity={.18} /><circle cx={ax} cy={ay} r={19} fill="var(--ink)" />
        <Part id="tools"><Block at={[4.5, 3.1, TOP]} size={[1.3, 1.8, .7]} c={quiet('var(--s7)')} gone={is('tools')} /></Part>
        {is('sandbox') && <g className="ev-in"><Block at={[3.2, -7.4, TOP - .3]} size={[2.4, 2.4, .3]} c={SLAB} /><Block at={[3.8, -6.8, TOP]} size={[1.1, 1.2, .16]} c={EDIT} />
          <path d={`M${ax + 16},${ay - 16}Q${ax + 60},${ay - 118} ${pt([3.9, -5.7, TOP])[0] - 10},${pt([3.9, -5.7, TOP])[1] - 10}`} fill="none" stroke={EDIT} strokeWidth={3.5} strokeLinecap="round" />
          <text x={VW - 4} y={pt([3.2, -7.4, TOP])[1] - 12} textAnchor="end">Another attempt</text></g>}
        <g pointerEvents="none">{wall(true, [0, 6, WALL], [6, 6, WALL], [6, 6, TOP], [0, 6, TOP])}{wall(true, [6, 0, WALL], [6, 6, WALL], [6, 6, TOP], [6, 0, TOP])}</g>
        <Part id="limits"><circle cx={cx} cy={cy} r={23} fill={is('limits') ? 'transparent' : 'var(--surface)'} stroke={is('limits') ? 'var(--bad)' : 'var(--ink)'} strokeWidth={is('limits') ? 1.5 : 3.5} strokeDasharray={is('limits') ? '4 4' : undefined} />{!is('limits') && <path d={`M${cx},${cy - 13}V${cy}L${cx + 9},${cy + 6}`} fill="none" stroke="var(--ink)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />}</Part>
        {!is('verifier') && !is('limits') && <line {...line([6.2, 3.6, TOP], [9.4, 3.6, TOP])} stroke={TEST} strokeWidth={3} />}
        <Part id="verifier"><Block at={[9.4, 2.3, TOP - .3]} size={[1.9, 2.6, 1.5]} c={TEST} gone={is('verifier')} /></Part>
        {part?.says && <g className="ev-in" key={part.id}><path d={`M${ax + 15},${ay - 17}L${424},${106}`} stroke="var(--ink)" strokeWidth={2} /><rect x={408} y={34} width={200} height={78} rx={16} fill="var(--ink)" />
          {part.says.map((t, i) => <text key={t} x={508} y={73 + (i - .5) * fs * 1.2 + fs * .34} textAnchor="middle" className="ev-says">{t}</text>)}
          {is('verifier') && <path d={`M${sx},112V${sy - 98 - fs}m-8,-10l8,10l8,-10`} fill="none" stroke={EDIT} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />}</g>}
        <text x={sx} y={sy - 84} textAnchor="middle">Reward</text>
        {part?.score === '' ? <text x={sx} y={sy - 24} textAnchor="middle">none</text> : <text x={sx} y={sy} textAnchor="middle" className="ev-big">{part?.score ?? '1'}</text>}
        <Part id="task"><rect x={6} y={74} width={112} height={68} rx={8} fill={is('task') ? 'transparent' : 'var(--sunken)'} stroke={is('task') ? 'var(--bad)' : 'var(--line-2)'} strokeDasharray={is('task') ? '4 4' : undefined} />{!is('task') && [0, 1, 2].map(i => <rect key={i} x={19} y={90 + i * 15} width={[84, 72, 44][i]} height={6} rx={3} fill="var(--ink-3)" opacity={.6} />)}</Part>
        <text x={6} y={64}>Task</text><text x={cx + 33} y={cy + 6}>Limits</text><text x={pt([6, 0, 0])[0] + 10} y={pt([6, 0, WALL])[1] + 14}>Sandbox</text>
        <text x={ax + (fs > 19 ? 20 : 0)} y={ay + 25 + fs} textAnchor="middle">Agent</text>
        <text x={pt([5.2, 3.9, 0])[0]} y={pt([5.15, 4, TOP + .7])[1] + fs * .35} textAnchor="middle" className={is('tools') ? '' : 'ev-on'}>Tools</text>
        <text x={pt([9.4, 2.3, 0])[0]} y={pt([9.4, 2.3, TOP + 1.2])[1] - 12} textAnchor="middle">Verifier</text>
        <text x={pt([6, 3, 0])[0] + 8} y={pt([6, 3, 0])[1] + 20}>Starting state</text><text x={pt([0, 6, 0])[0] + 10} y={pt([0, 6, 2.9])[1]}>Reset</text>
      </svg></div>
      <div className="ev-side-panel">
        <div className="ev-parts">{PARTS.map(p => <button type="button" key={p.id} aria-pressed={is(p.id)} onClick={() => pick(p.id)}>{p.name}</button>)}</div>
        <div className="ev-stack" aria-live="polite">{[null, ...PARTS].map(p => <p key={p?.id ?? 'none'} className={(p?.id ?? null) === out ? '' : 'ghost'} aria-hidden={(p?.id ?? null) !== out}>{p ? <><b>{p.name}.</b> {p.does} <em>Without {p.id === 'limits' ? 'them' : 'it'},</em> {p.miss}</> : 'With every part in place, the agent edits one file inside the sandbox. The verifier tests the result and returns 1.'}</p>)}</div>
      </div>
    </div>
  </Figure>
}
