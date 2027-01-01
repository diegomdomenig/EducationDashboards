import { useMemo, useState } from 'react'
import { motion, MotionConfig } from 'motion/react'
import { Figure, Toggle, useWidth } from '@/ui'
import { lineAt, ORDERS, run, type World } from './orders'
import './workflows.css'

const split = (s: string) => { const i = s.indexOf(' '); return i < 0 ? [s] : [s.slice(0, i), s.slice(i + 1)] }
const seat: Record<World['seat'], [string, string]> = { free: ['On sale', 'for anyone'], held: ['Blocked', 'until the hold runs out'], sold: ['Ana’s', 'marked as sold'], other: ['Ben’s', 'he took it first'] }

function Track({ row, k, comp }: { row: number; k: number; comp: boolean }) {
  const [ref, width] = useWidth(860), steps = ORDERS[row].steps, r = run(steps, k, comp), small = width < 600
  const pad = small ? 42 : 84, gap = (width - 2 * pad) / 4, x = (i: number) => pad + i * gap, top = 68, low = 150, back = r.undone.length > 0, turn = Math.min(40, gap * .45), out = small ? 27 : 46
  const lx = x(lineAt(steps)) - gap / 2, stuck = !comp && k > 0, before = x(0) - out
  // forward to the refused step, then back past everything that is undone, or on to the end
  const bend = `C${x(k) + turn} ${top} ${x(k) + turn} ${low} ${x(k)} ${low}`, path = `M${before} ${top}H${r.onward ? x(k) + out : x(k)}` + (back ? bend + `H${before}` : '')
  const arc = [.2, .4, .6, .8].map(u => [x(k) + turn * 3 * u * (1 - u), top + (low - top) * u * u * (3 - 2 * u)])
  const way = back ? [[before, top], [x(k), top], ...arc, [x(k), low], [before, low]] : [[before, top], [r.onward ? x(k) + out : x(k) - out / (small ? 1.1 : 1.5), top]]
  const far = way.map((p, i) => i ? Math.hypot(p[0] - way[i - 1][0], p[1] - way[i - 1][1]) : 0), sum = far.reduce((m, v) => m + v, 0) || 1, times = far.map((_, i) => far.slice(0, i + 1).reduce((m, v) => m + v, 0) / sum), time = back ? 1.6 : .8
  const note = back ? '' : k === 0 ? 'Nothing to undo' : r.onward ? 'Repeated until it goes out' : r.finished ? 'Nobody tries again' : 'No way back'
  return <div ref={ref} className="wl-track"><svg width={width} height={204} role="img" aria-label={`${steps.map(s => s.name).join(', then ')}. ${r.failed.name} is refused. ${back ? `Undone: ${r.undone.map(s => s.undo).join(', ')}` : note}.`}>
    <line x1={x(0)} x2={x(steps.length - 1)} y1={top} y2={top} className="wl-rail" />
    {stuck && !r.finished && <path d={`M${x(k)} ${top}${bend}H${before}`} fill="none" className="wl-rail" />}
    <line x1={lx} x2={lx} y1={14} y2={back ? low + 44 : low - 26} className="wl-point" />
    <motion.path key={`${row}${k}${comp}`} d={path} className="wl-way" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: time, ease: 'linear' }} />
    {steps.map((s, i) => { const state = i < k ? 'done' : i === k ? 'no' : 'never', words = small ? split(s.name) : [s.name]
      return <g key={i} className={`wl-node ${state}`}><circle cx={x(i)} cy={top} r={i === k ? 15 : 10} />{i === k && (r.onward ? <path d={`M${x(i) - 5} ${top + 2}a5.5 5.5 0 1 1 3 3.4M${x(i) - 5.5} ${top - 3}v5h5`} className="again" /> : <path d={`M${x(i) - 4.5} ${top - 4.5}l9 9m0 -9l-9 9`} className="x" />)}
        <text x={x(i)} y={top - (words.length > 1 ? 39 : 25)} textAnchor="middle">{words.map((w, j) => <tspan key={j} x={x(i)} dy={j ? 15 : 0}>{w}</tspan>)}</text></g> })}
    {r.undone.map((s, i) => { const at = x(k - 1 - i), words = small ? split(s.undo!) : [s.undo!]
      return <motion.g key={`${row}${k}${s.id}`} className="wl-back" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .9 + .18 * i }}><circle cx={at} cy={low} r={10} className={s.free ? '' : 'costs'} /><text x={at} y={low + 29} textAnchor="middle">{words.map((w, j) => <tspan key={j} x={at} dy={j ? 15 : 0}>{w}</tspan>)}</text></motion.g> })}
    {note && <text x={before - 6} y={low + 29} className="wl-note">{note}</text>}
    <motion.circle key={`t${row}${k}${comp}`} r={small ? 9 : 11} className="wl-token" initial={{ cx: before, cy: top }} animate={{ cx: way.map(p => p[0]), cy: way.map(p => p[1]) }} transition={{ duration: time, ease: 'linear', times }} />
  </svg></div>
}

export function WhoLoses() {
  const [row, setRow] = useState(0), [k, setK] = useState(2), [comp, setComp] = useState(true)
  const all = useMemo(() => ORDERS.map(o => o.steps.map((_, i) => run(o.steps, i, comp))), [comp]), r = all[row][k], { w } = r
  const money = r.finished ? ['Has her ticket', 'paid £60'] : w.paid ? ['−£60', 'and no ticket'] : w.refunded ? ['£60 back', 'usually in 5 to 10 business days'] : w.reserved ? ['£60 set aside', w.ticket ? 'and she has a ticket' : 'for days, and no ticket'] : ['£0', r.released ? 'and no ticket. Her reservation is cancelled' : 'and no ticket']
  const mail = r.finished ? (w.told ? 'She is told, a little late.' : 'Nobody has told her.') : r.released && r.failed.id === 'take' ? 'She was told the seat was hers.' : w.sorry ? 'Told of a ticket, then sent an apology.' : w.told ? 'She was told she has one.' : ''
  const shop = w.fee ? ['−£1.50', 'the provider keeps its fee'] : w.ticket && !w.paid ? ['−£60', 'a ticket nobody paid for'] : w.paid && !w.ticket ? ['+£60', 'money it must give back'] : r.finished ? ['+£60', 'the sale is complete'] : ['£0', 'nothing lost']
  return <MotionConfig reducedMotion="user"><Figure title="If this step is refused for good, who is left with a loss?" illustrative="Computed; illustrative fee"
    caption="Choose a cell to follow that run, and compare the rows: only Balcony’s order leaves nobody out of pocket. Then switch the compensating actions off. Simplified: every compensating action succeeds."
    controls={<Toggle label="Run compensating actions" checked={comp} onChange={setComp} />}>
    <div className="wl-key"><span><i className="ana" />Ana loses</span><span><i className="balcony" />Balcony loses</span><span><i className="both" />both</span><span><i />nobody</span><span><i className="point" />from here on, undoing costs something</span><span><i className="token" />the purchase</span></div>
    <div className="wl-grid">{ORDERS.map((o, i) => <div className="wl-row" key={o.id} role="group" aria-label={o.name}><b data-on={i === row}>{o.name}</b>
      <div>{o.steps.map((s, j) => { const l = all[i][j].loss
        return <button type="button" key={j} data-line={j === lineAt(o.steps)} data-who={l.ana && l.balcony ? 'both' : l.ana ? 'ana' : l.balcony ? 'balcony' : 'nobody'} aria-pressed={i === row && j === k} aria-label={`${s.name} refused: ${l.long}`} onClick={() => { setRow(i); setK(j) }}><strong>{s.name}</strong><span>{l.text}</span></button> })}</div></div>)}</div>
    <p className="wl-say" aria-live="polite"><b>{ORDERS[row].name}, “{r.failed.name.toLowerCase()}” refused.</b> {r.loss.long}.</p>
    <Track row={row} k={k} comp={comp} />
    <dl className="wl-ends"><div data-c="ana" data-hit={r.loss.ana}><dt>Ana</dt><dd>{money[0]}</dd><dd>{money[1]}{mail && `. ${mail}`}</dd></div><div data-c="balcony" data-hit={r.loss.balcony}><dt>Balcony</dt><dd>{shop[0]}</dd><dd>{shop[1]}</dd></div><div><dt>Seat 14C</dt><dd>{seat[w.seat][0]}</dd><dd>{seat[w.seat][1]}</dd></div></dl>
  </Figure></MotionConfig>
}
