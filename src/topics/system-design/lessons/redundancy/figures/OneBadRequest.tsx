import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Button, Figure, Segmented, prefersReducedMotion, useWidth } from '@/ui'
import './redundancy.css'

type Mode = 'pool' | 'cells' | 'pairs'
const N = 280, PAIRS = Array.from({ length: 8 }, (_, a) => Array.from({ length: 7 - a }, (_, k) => [a, a + 1 + k] as const)).flat()
const groupsOf = (i: number, m: Mode): number[] => m === 'pool' ? [0, 1, 2, 3, 4, 5, 6, 7] : m === 'cells' ? [Math.floor(i / 35)] : [...PAIRS[Math.floor(i / 10)]]
/** The order in which the balancer tries the groups. */
const routeOf = (i: number, m: Mode) => { const g = groupsOf(i, m), k = i % g.length; return [...g.slice(k), ...g.slice(0, k)] }

export function OneBadRequest() {
  const [mode, setMode] = useState<Mode>('pool'), [bad, setBad] = useState(87), [ref, w] = useWidth(860)
  // step: how many groups the request has crashed so far. run counts the replays, and 0 is the finished state shown at first.
  const [run, setRun] = useState(0), [step, setStep] = useState(8), timer = useRef(0)
  const route = routeOf(bad, mode), done = step >= route.length, dead = new Set(route.slice(0, step))
  const play = (m: Mode, b: number) => { setMode(m); setBad(b); if (prefersReducedMotion()) return setStep(8); setStep(-2); setRun(r => r + 1) }
  useEffect(() => { if (!run || step >= 8 || done) return; timer.current = window.setTimeout(() => setStep(step + 1), 300); return () => clearTimeout(timer.current) }, [run, step, done])
  const state = (i: number) => { const g = groupsOf(i, mode), k = g.filter(x => dead.has(x)).length; return k === g.length ? 'down' : k && mode === 'pairs' ? 'half' : 'up' }
  const all = Array.from({ length: N }, (_, i) => state(i)), down = all.filter(s => s === 'down').length, half = all.filter(s => s === 'half').length

  const W = Math.min(w, 860), small = W < 560, col = W / 8, boxY = 22, boxH = 34, lines = mode === 'pool' ? ['Organizers, all served by all groups'] : mode === 'cells' ? ['Organizers, each below the group that serves them'] : small ? ['Organizers: each block is served by the group', 'above it and the group at the left of its row'] : ['Organizers: each block is served by the group above it and the group at the left of its row']
  const top = boxY + boxH + 40 + (small ? 16 : 0), gap = small ? 1.6 : 3
  // Squares of each arrangement, sized so that all three fill about the same height.
  const clus = Math.min((col - 8) / 5, 17), rowH = 2 * clus + (small ? 10 : 7), H = top + 7 * rowH
  const poolN = small ? 24 : 28, pool = Math.min(W / poolN, (H - top) / Math.ceil(N / poolN)), cellN = 3, cell = Math.min((col - 10) / cellN, (H - top) / Math.ceil(35 / cellN))
  const at = (i: number): [number, number, number] => {
    if (mode === 'pool') return [(W - poolN * pool) / 2 + (i % poolN) * pool, top + Math.floor(i / poolN) * pool, pool - gap]
    if (mode === 'cells') { const g = Math.floor(i / 35), k = i % 35; return [g * col + (col - cellN * cell) / 2 + (k % cellN) * cell, top + Math.floor(k / cellN) * cell, cell - gap] }
    const [a, b] = PAIRS[Math.floor(i / 10)], k = i % 10; return [b * col + (col - 5 * clus) / 2 + (k % 5) * clus, top + a * rowH + Math.floor(k / 5) * clus, clus - gap]
  }
  const [bx, by, bz] = at(bad), ring = small ? 2 : 3.5
  // On a phone a whole block is one target; its middle organizer sends the request.
  const blocks = !small || mode === 'pool' ? [] : mode === 'cells' ? Array.from({ length: 8 }, (_, g) => ({ x: g * col, y: top, w: col, h: H - top, to: g * 35 + 16 })) : PAIRS.map(([a, b], i) => ({ x: b * col, y: top + a * rowH - 4, w: col, h: rowH, to: i * 10 + 7 }))
  const target = step < 0 ? [bx + bz / 2, by + bz / 2] : [(route[Math.min(step, route.length - 1)] + .5) * col, boxY + boxH + 1]
  return <Figure title="One bad request, 280 organizers" illustrative
    controls={<><Segmented label="Each organizer is served by" value={mode} onChange={m => play(m, bad)} options={[{ value: 'pool', label: 'Any of eight groups' }, { value: 'cells', label: 'One of eight' }, { value: 'pairs', label: 'Two of eight each' }]} /><div className="rd-acts"><Button onClick={() => play(mode, (bad + 108) % N)}>Another organizer sends it</Button><Button onClick={() => play(mode, bad)}>Replay</Button></div></>}
    caption="Each square is an organizer, and the outlined one sends the bad request. Switch the arrangement and follow the request from group to group.">
    <div className="rd-hit" aria-live={done ? 'polite' : 'off'}><div className="down"><b>{down}</b><span>organizers down, {(100 * down / N).toFixed(down % N ? 1 : 0)}%</span></div><div className={half ? 'half' : 'zero'}><b>{half}</b><span>on their one remaining group</span></div><div><b>{N - down - half}</b><span>{done ? 'not affected' : 'not affected so far'}</span></div></div>
    <div ref={ref}><svg width={W} height={H} className="rd-crowd" role="group" aria-label={`${down} of 280 organizers are down. ${dead.size} of 8 groups of servers have crashed.`}>
      <text x={0} y={13}>Groups of servers</text>
      {Array.from({ length: 8 }, (_, g) => { const x = g * col + (small ? 2 : 4), ww = col - (small ? 4 : 8), d = dead.has(g), cx = small ? x + ww - 11 : x + ww / 2 + 6, cy = boxY + boxH / 2, e = small ? 4.5 : 6; return <g key={g} className={d ? 'g-dead' : 'g-ok'}><rect x={x} y={boxY} width={ww} height={boxH} rx={5} /><text x={small && !d ? x + ww / 2 : x + (small ? 9 : 13)} y={cy + 5} textAnchor="middle" className="num">{g + 1}</text>{d && <path d={`M${cx - e} ${cy - e}l${2 * e} ${2 * e}m0 ${-2 * e}l${-2 * e} ${2 * e}`} />}{!d && !small && [0, 1, 2].map(k => <line key={k} x1={x + 27} x2={x + ww - 8} y1={boxY + 9 + k * 8} y2={boxY + 9 + k * 8} />)}</g> })}
      {lines.map((t, i) => <text key={i} x={0} y={boxY + boxH + 24 + i * 16}>{t}</text>)}
      {mode === 'pairs' && Array.from({ length: 7 }, (_, a) => <text key={a} x={(a + 1) * col - 6} y={top + a * rowH + clus + 3} textAnchor="end" className={dead.has(a) ? 'hot' : ''}>{small ? a + 1 : `with group ${a + 1}`}</text>)}
      {all.map((s, i) => { const [x, y, z] = at(i); return <rect key={i} width={z} height={z} rx={Math.min(3, z / 4)} className={`o ${s} ${i === bad && small ? 'src' : ''}`} style={{ transform: `translate(${x}px, ${y}px)` }} onClick={() => play(mode, i)} /> })}
      <rect width={bz + 2 * ring} height={bz + 2 * ring} rx={small ? 2.5 : 5} className={`ring ${small ? 'thin' : ''}`} style={{ transform: `translate(${bx - ring}px, ${by - ring}px)` }} />
      {blocks.map(k => <rect key={k.to} x={k.x} y={k.y} width={k.w} height={k.h} fill="transparent" style={{ cursor: 'pointer' }} onClick={() => play(mode, k.to)} />)}
      {run > 0 && !done && step > -2 && <motion.circle key={run} r={small ? 6 : 8} className="req" initial={{ x: bx + bz / 2, y: by + bz / 2 }} animate={{ x: target[0], y: target[1] }} transition={{ duration: .24, ease: 'easeInOut' }} />}
    </svg></div>
  </Figure>
}
