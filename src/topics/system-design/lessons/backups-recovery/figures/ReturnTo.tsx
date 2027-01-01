import { useMemo, useRef, useState } from 'react'
import { Button, Figure, Segmented, Toggle, useWidth } from '@/ui'
import { at, clock, COPY, DELETED, NOTICED, OPEN, rate, restore, span, type Way } from './model'
import './backups.css'

const ANA = at(14, 3), BEN = at(14, 15), SPLIT = at(14), LAST = NOTICED - 1
/** one dot for every `per` orders, at the time they were placed, each put where it has most room among its neighbours */
function scatter(per: number, x: (t: number) => number, top: number, high: number) {
  const out: { t: number; x: number; y: number }[] = []; let have = 0, n = 0
  for (let t = OPEN; t < NOTICED; t++) { have += rate(t + .5); if (have < per) continue
    have -= per; const px = x(t), near = out.slice(-60); let best = top, room = -1
    for (let k = 0; k < 24; k++) { const y = top + (++n * .61803) % 1 * high, d = near.reduce((m, o) => Math.min(m, (o.x - px) ** 2 + (o.y - y) ** 2), 1e9); if (d > room) room = d, best = y }
    out.push({ t, x: px, y: best }) }
  return out
}
const about = (n: number) => n >= 1e6 ? `${Math.round(n / 1e6)} million` : n < 1 ? '0' : (+n.toPrecision(2)).toLocaleString('en')

export function ReturnTo() {
  const [wanted, setWanted] = useState(at(14, 10)), [every, setEvery] = useState<6 | 24>(24), [log, setLog] = useState(true), [way, setWay] = useState<Way>('replace')
  const [ref, W] = useWidth(), svg = useRef<SVGSVGElement>(null), small = W < 600
  const r = restore(wanted, every, log, way), lost = r.oldLost + r.newLost
  const stub = small ? 34 : 50, x0 = stub + (small ? 14 : 22), xs = x0 + (W - x0) * (small ? .4 : .46), slice = (xs - x0) * (NOTICED - SPLIT) / (SPLIT - OPEN), gap = slice + (small ? 10 : 22), xm = xs + gap, xe = W - 1
  const x = (t: number) => t <= SPLIT ? x0 + (t - OPEN) / (SPLIT - OPEN) * (xs - x0) : xm + (t - SPLIT) / (NOTICED - SPLIT) * (xe - xm)
  const per = small ? 80 : 40, F0 = 76, FH = small ? 170 : 190, F1 = F0 + FH, L = F1 + 34, H = L + 62
  const snaps = every === 6 ? [OPEN, at(9)] : [OPEN], fixed = !log && every === 24
  // without the log only a snapshot can be chosen, so the control snaps to the nearest one
  const set = (t: number) => setWanted(!log ? snaps.reduce((a, b) => Math.abs(b - t) < Math.abs(a - t) ? b : a) : Math.max(OPEN, Math.min(LAST, Math.round(t))))
  const drag = (clientX: number) => { if (fixed) return; const p = clientX - svg.current!.getBoundingClientRect().left
    set(p <= xs + gap / 2 ? Math.round(Math.min(SPLIT, OPEN + (p - x0) / (xs - x0) * (SPLIT - OPEN)) / 60) * 60 : SPLIT + (p - xm) / (xe - xm) * (NOTICED - SPLIT)) }
  const dots = useMemo(() => scatter(per, x, F0 + 5, FH - 10), [W])
  const [kept, gone] = useMemo(() => { const d = ['', '']; for (const o of dots) d[r.has(o.t) ? 0 : 1] += `M${o.x.toFixed(1)} ${o.y.toFixed(1)}h0`; return d }, [dots, r.r, r.late, way, log])
  const person = (name: string, t: number) => { const ok = r.has(t); return <g key={name}><text className="br-name" x={x(t)} y={55} textAnchor="middle">{name}</text><circle cx={x(t)} cy={65} r={5} fill={ok ? 'var(--s1)' : 'var(--surface)'} stroke={ok ? 'var(--s1)' : 'var(--bad)'} strokeWidth={2} /></g> }
  const knob = x(r.r), onSnap = r.r === r.snap, ticks = small ? [OPEN, at(9), SPLIT, BEN] : [OPEN, at(6), at(9), at(12), SPLIT, BEN]
  return <Figure title="Which moment should Balcony return to?" illustrative="Invented orders, calculated"
    caption="It opens at 14:10, which is too late. Go back to 14:06:59 and compare the two ways to use the copy. Then turn the saved log off: only snapshots can be chosen."
    controls={<><Segmented label="What to do with the restored copy" value={way} onChange={setWay} options={[{ value: 'replace', label: 'Replace everything' }, { value: 'merge', label: 'Move the lost rows back' }]} />
      <Segmented label="Snapshot" value={every} onChange={v => { setEvery(v); if (!log) setWanted(v === 6 ? at(9) : OPEN) }} options={[{ value: 24, label: 'Every 24 h' }, { value: 6, label: 'Every 6 h' }]} /><Toggle label="Log saved" checked={log} onChange={v => { setLog(v); if (!v) setWanted(r.snap) }} /></>}>
    <ul className="br-key"><li><i className="kept" />in the orders table afterwards</li><li><i className="gone" />paid for, but no order</li><li>one dot is {per} orders</li></ul>
    <div ref={ref} className="br-time">
      <svg ref={svg} className={fixed ? 'fixed' : ''} width={W} height={H} role="img" aria-label={`Orders by time. Returning to ${clock(r.r, true)} leaves ${about(lost)} paid orders without a record.`}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); drag(e.clientX) }} onPointerMove={e => { if (e.buttons) drag(e.clientX) }}>
        <text className="br-tick" x={x0} y={12}>03:00 to 14:00</text><text className="br-tick" x={xe} y={12} textAnchor="end">14:00 to 14:31, magnified</text>
        <path d={`M${xs + 1} ${F0 + 34}H${xs + slice}L${xm - 5} ${F0 - 2}V${F1 + 2}L${xs + slice} ${F1 - 34}H${xs + 1}Z`} fill="var(--line-2)" opacity={.55} />
        <rect x={xm - 5} y={F0 - 5} width={xe - xm + 6} height={FH + 10} rx={6} fill="var(--sunken)" />
        <rect x={1.5} y={F0} width={stub - 3} height={FH} rx={4} fill={r.late ? 'none' : 'var(--s1)'} stroke={r.late ? 'var(--bad)' : 'var(--s1)'} strokeWidth={2} />
        <path d={kept} stroke="var(--s1)" strokeWidth={small ? 2.6 : 3.8} strokeLinecap="round" /><path d={gone} stroke="var(--bad)" strokeWidth={small ? 2.2 : 3.2} strokeLinecap="round" opacity={.55} />
        <line x1={x(DELETED)} x2={x(DELETED)} y1={41} y2={F1 + 5} stroke="var(--bad)" strokeWidth={2} /><text className="br-event" x={x(DELETED) + 3} y={35} textAnchor="end">deleted 14:07</text><text className="br-event" x={xe} y={35} textAnchor="end">noticed 14:31</text>
        {person('Ana', ANA)}{person('Ben', BEN)}
        {/* the archive is the track of the control: a snapshot, then the log */}
        {([[x0, xs], [xm, xe]] as const).map(([a, b]) => <line key={a} x1={a} x2={b} y1={L} y2={L} stroke="var(--line-2)" strokeWidth={log ? 14 : 2} strokeDasharray={log ? '2 3' : '2 6'} />)}
        {log && r.r > r.snap && <><line x1={x(r.snap)} x2={Math.min(knob, xs)} y1={L} y2={L} stroke="var(--s4)" strokeWidth={14} strokeDasharray="2 3" />{r.r > SPLIT && <line x1={xm} x2={knob} y1={L} y2={L} stroke="var(--s4)" strokeWidth={14} strokeDasharray="2 3" />}</>}
        {snaps.map(s => <rect key={s} x={x(s) - (small ? 8 : 9)} y={L - 17} width={small ? 16 : 18} height={34} rx={4} fill={s === r.snap ? 'var(--seq-hi)' : 'var(--line-2)'} />)}
        {ticks.map(t => <text key={t} className="br-tick" x={x(t)} y={L + 32} textAnchor={t === SPLIT ? 'start' : 'middle'}>{clock(t)}</text>)}<text className="br-tick" x={xe} y={L + 32} textAnchor="end">14:31</text>
        {!log && <text className="br-tick" x={xm} y={L - 9}>{small ? 'no log, snapshots only' : 'no saved log: only a snapshot can be restored'}</text>}
        {snaps.filter(s => !small || s === r.snap).map(s => <text key={s} className="br-tick strong" x={x(s)} y={L + 49} textAnchor="middle">snapshot</text>)}
        <text className="br-tick" x={0} y={F1 + 18}>140 M</text><text className="br-tick" x={0} y={F1 + 33}>older</text>
        <line x1={knob} x2={knob} y1={F0 - 5} y2={L} stroke="var(--ink)" strokeWidth={2} />
        <circle className="br-knob" cx={knob} cy={L} r={fixed ? 4 : onSnap ? 6 : 11} tabIndex={fixed ? -1 : 0} role="slider" aria-disabled={fixed} aria-label="Moment to return to" aria-valuemin={OPEN} aria-valuemax={LAST} aria-valuenow={r.r} aria-valuetext={clock(r.r, true)}
          onKeyDown={e => { const d = { ArrowLeft: -1, ArrowRight: 1, PageDown: -60, PageUp: 60 }[e.key]; if (d) { e.preventDefault(); log ? set(wanted + d) : !fixed && setWanted(d < 0 ? OPEN : at(9)) } }} />
      </svg>
    </div>
    <div className="br-read" aria-live="polite">
      <div><span>Return to</span><b>{clock(r.r, true)}</b><div className="br-nudge"><Button disabled={!log} onClick={() => set(wanted - 1)}>−1 s</Button><Button disabled={!log} onClick={() => set(wanted + 1)}>+1 s</Button><Button disabled={!log} onClick={() => set(DELETED - 1)}>14:06:59</Button></div><p>{log ? `the ${clock(r.snap)} snapshot, then ${span(r.r - r.snap)} of log` : "without the log, only the snapshot itself"}</p></div>
      <div><span>Paid for, but no order</span><b className={lost >= 1 ? 'bad' : ''}>{about(lost)}</b><p>{about(r.oldLost)} from before the deletion, {about(r.newLost)} from after it</p></div>
      <div><span>Restored copy ready after</span><b>{span(r.total)}</b><div className="br-bar"><i style={{ flex: COPY, background: 'var(--seq-hi)' }} />{r.replay > 0 && <i style={{ flex: r.replay, background: 'var(--s4)' }} />}<i className="open" style={{ flex: way === 'merge' ? 4400 : 1900 }} /><i style={{ flex: Math.max(0, 7800 - r.total) + (way === 'merge' ? 0 : 2500) }} /></div><p>copying {span(COPY)}, replaying {span(r.replay)}. Then {way === 'merge' ? 'moving and checking the rows' : 'comparing with the charges, sales closed'}: time unknown until tried.</p></div>
    </div>
  </Figure>
}
