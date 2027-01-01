import { useState } from 'react'
import { Figure, Segmented, Slider, useWidth } from '@/ui'
import './timeouts.css'

type Mode = 'own' | 'deadline' | 'both'
const LIB = .4, CALL = .5, SPAN = 20
const s = (v: number) => `${+v.toFixed(1)} s`

export function StillWorking() {
  const [mode, setMode] = useState<Mode>('own'), [takes, setTakes] = useState(12), [ref, W] = useWidth()
  const answer = CALL + takes, five = 5
  const library = Math.min(answer, mode === 'own' ? LIB + 15 : mode === 'deadline' ? five : LIB + 1)
  const server = mode === 'own' ? Math.min(10, library) : library, browser = Math.min(five, server), happy = answer <= browser + 1e-9
  const rows = [
    { name: 'Ben’s browser', sub: mode === 'own' ? 'gives up after 5 s' : 'waits until second 5', from: 0, to: browser, hand: mode === 'own' ? '' : '5.0 s left', color: 'var(--s2)' },
    { name: 'Balcony’s server', sub: mode === 'own' ? 'gives up after 10 s' : 'told: 5.0 s left', from: 0, to: server, color: 'var(--s2)' },
    { name: 'Payment library', sub: mode === 'own' ? 'gives up after 15 s' : mode === 'deadline' ? 'told: 4.6 s left' : '4.6 s left, but its limit is 1 s', from: LIB, to: library, color: 'var(--s2)' },
    { name: 'Payment provider', sub: mode === 'own' ? 'knows of no limit' : 'may ignore the deadline', from: CALL, to: answer, color: 'var(--ink-3)' },
  ]
  const small = W < 620, left = small ? 0 : 212, right = 14, w = W - left - right, rowH = small ? 66 : 58, top = 46, H = top + rows.length * rowH + 34, x = (t: number) => left + t / SPAN * w, bar = 24
  const worker = Math.max(0, server - browser), line = Math.max(0, library - browser)
  const told = happy ? 'Ben reads: “The seat is yours.”' : mode === 'own' ? 'Ben sees an error and leaves' : small ? '“We are confirming…”' : 'Ben reads: “We are confirming your payment.”'
  return <Figure title="Who is still working after Ben stops waiting?" illustrative
    controls={<><Segmented label="Time limits" value={mode} onChange={setMode} options={[{ value: 'own', label: 'Each its own' }, { value: 'deadline', label: 'One deadline of 5 s' }, { value: 'both', label: 'Deadline, and 1 s per call' }]} /><Slider label="The provider takes" value={takes} min={1} max={19} step={.5} format={s} onChange={setTakes} /></>}
    caption="Hatched time is spent for nobody. Switch to one deadline and it disappears from Balcony’s part of the chain. The provider goes on, because it is not Balcony’s to stop.">
    <div ref={ref}>
      <svg width={W} height={H} style={{ display: 'block' }} role="img" aria-label={rows.map(r => `${r.name}: from ${s(r.from)} to ${s(r.to)}`).join('. ')}>
        <defs><pattern id="to-hatch" width={7} height={7} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width={7} height={7} fill="var(--surface)" /><rect width={2.6} height={7} fill="var(--bad)" /></pattern></defs>
        {[0, 5, 10, 15, 20].map(t => <g key={t}><line x1={x(t)} x2={x(t)} y1={top - 6} y2={H - 28} stroke="var(--line)" /><text className="tick" x={x(t)} y={H - 10} textAnchor={t === 20 ? 'end' : t === 0 ? 'start' : 'middle'}>{t} s</text></g>)}
        {rows.map((r, i) => { const y = top + i * rowH + (small ? 30 : 10), split = Math.max(r.from, Math.min(r.to, browser)), mine = i < 3
          return <g key={r.name}>
            {small ? <text x={0} y={y - 9} className="to-name">{r.name}<tspan className="to-sub" dx={8}>{r.sub}</tspan></text> : <><text x={0} y={y + 9} className="to-name">{r.name}</text><text x={0} y={y + 27} className="to-sub">{r.sub}</text></>}
            <rect x={x(r.from)} y={y} width={Math.max(2, x(split) - x(r.from))} height={bar} rx={4} fill={r.color} />
            {r.to > split + .01 && <rect x={x(split) + 2} y={y + .75} width={Math.max(1, x(r.to) - x(split) - 2)} height={bar - 1.5} rx={4} fill={mine ? 'url(#to-hatch)' : r.color} fillOpacity={mine ? 1 : .3} stroke={mine ? 'var(--bad)' : r.color} strokeWidth={1.5} />}
          </g> })}
        {small ? rows.map((r, i) => <line key={r.name} x1={x(browser)} x2={x(browser)} y1={top + i * rowH + 26} y2={top + i * rowH + 58} stroke="var(--ink)" strokeWidth={2} />) : <line x1={x(browser)} x2={x(browser)} y1={26} y2={H - 28} stroke="var(--ink)" strokeWidth={2} />}
        <text x={Math.max(left, Math.min(x(browser) - 6, W - 300))} y={17} className="to-name">{told}</text>
      </svg>
      <div className="to-legend"><span><i className="sq" style={{ background: 'var(--s2)' }} />spent on Ben’s purchase</span><span><i className="sq nobody" />spent for nobody</span><span><i className="sq" style={{ background: 'var(--ink-3)' }} />outside Balcony’s control</span></div>
      <div className="to-two">
        <div className={worker > .01 ? 'bad' : ''}><b>{s(worker)}</b><span>a worker is held after Ben stops waiting</span></div>
        <div className={line > .01 ? 'bad' : ''}><b>{s(line)}</b><span>the connection is held after Ben stops waiting</span></div>
      </div>
      <div className="to-note">This server can abandon a call and free the worker. The short reserve for sending the page to Ben is left out.</div>
    </div>
  </Figure>
}
