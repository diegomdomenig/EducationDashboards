import { memo, useId, useMemo, useState } from 'react'
import { Figure, Legend, Player, Slider, Toggle, useFrameLoop, useWidth } from '@/ui'
import { byArrival, byScan, clock, DOORS, END, MORNING, SCANS, WINDOWS, type Who } from './scans'
import './batch.css'

const FILL: Record<Who, string> = { other: 'var(--ink-3)', c: 'var(--s2)', hand: 'var(--s1)' }, ORDER: Who[] = ['other', 'c', 'hand']
const START = 55, TOP = 520

/** All dots once; the parts that have arrived are revealed by a clip, so moving "now" redraws nothing here. */
const Dots = memo(function Dots({ px, py }: { px: number; py: number }) {
  const Y = (m: number) => m >= MORNING ? 20 : 50 + (END - m) * py
  return <>{SCANS.map((s, i) => <circle key={i} cx={s.at * px} cy={Y(s.heard)} r={s.who === 'other' ? 1.9 : 2.5} fill={FILL[s.who]} fillOpacity={s.who === 'other' ? .4 : .75} />)}</>
})

export function TwoClocks() {
  const [now, setNow] = useState(START), [wait, setWait] = useState(5), [amend, setAmend] = useState(true), [playing, setPlaying] = useState(false)
  const [box, width] = useWidth(), id = useId(), small = width < 620, tight = width < 760
  const loop = useFrameLoop<HTMLDivElement>(dt => setNow(n => { const to = n + dt * 10; if (to >= END + 2) { setPlaying(false); return MORNING } return to }), playing)
  const t = now > END && now < MORNING ? END : Math.min(now, MORNING)
  const L = small ? 44 : 58, R = small ? 92 : 190, W = Math.max(150, width - L - R), H = small ? 400 : 480, px = W / 60, py = (H - 50) / END
  const X = (m: number) => m * px, Y = (m: number) => m >= MORNING ? 20 : 50 + (END - m) * py, line = t >= MORNING ? 6 : Y(t)
  const bars = useMemo(() => byScan(t, wait, amend), [t, wait, amend]), side = useMemo(() => byArrival(t), [t])
  const BH = small ? 150 : 180, B0 = H + 58 + BH, by = (v: number) => v / TOP * BH, sx = (v: number) => v / 480 * (R - (small ? 36 : 60))
  const missed = bars.reduce((a, b) => a + b.missed, 0), closed = bars.filter(b => b.closed), needed = WINDOWS.filter((n, w) => n > DOORS && bars[w].closed).length
  const steps = WINDOWS.map((_, w) => { const y = Y(10 * (w + 1) + wait); return `${w ? 'L' : 'M'}${X(10 * w)} ${y}H${X(10 * w + 10)}` }).join('')
  const drag = (e: React.PointerEvent<SVGGElement>) => { if (!e.buttons) return; const y = e.clientY - e.currentTarget.ownerSVGElement!.getBoundingClientRect().top - 24; setPlaying(false); setNow(y < 34 ? MORNING : Math.max(0, Math.min(END, END - (y - 50) / py))) }
  return <Figure title="When it happened, and when we heard" illustrative="Illustrative, one evening at Foundry Arena"
    caption="Press play and watch 20:12: a rush appears at the side, and three bars below grow. Faint dots have not arrived yet. The wait and the switch belong to the next section."
    controls={<><Slider label="Now (or drag the line)" value={t} min={0} max={MORNING} step={1} format={clock} onChange={v => { setPlaying(false); setNow(v) }} />
      <Slider label="Wait after a window ends" value={wait} min={0} max={60} step={1} format={v => `${v} min`} onChange={setWait} />
      <Toggle label="Late scans amend the total" checked={amend} onChange={setAmend} />
      <Player playing={playing} onPlaying={p => { if (p && now >= MORNING) setNow(0); setPlaying(p) }} onReset={() => { setPlaying(false); setNow(START); setWait(5); setAmend(true) }} /></>}>
    <div ref={loop}><div ref={box}>
      <Legend items={[{ label: 'other doors', color: FILL.other }, { label: 'door C, no signal 19:30 to 20:12', color: FILL.c }, { label: 'a handheld, off until morning', color: FILL.hand }, { label: 'window closes', color: 'var(--ink)', shape: 'line' }, { label: 'closed with scans missing', color: 'var(--bad)', shape: 'dash' }]} />
      <svg className="bs-plane" width={width} height={B0 + 74} role="img" aria-label={`At ${clock(t)}: totals by time of scan ${bars.map((b, w) => `${clock(10 * w)} ${b.sum} of ${WINDOWS[w]}`).join(', ')}. By time of arrival, ${side[7].sum} at 20:10.`}>
        <defs><clipPath id={`${id}a`}><rect x={-6} y={line} width={W + 12} height={H - line + 4} /></clipPath><clipPath id={`${id}p`}><rect x={-6} width={W + 12} height={H + 4} /></clipPath></defs>
        <g transform={`translate(${L},24)`}>
          <text className="axis-label" x={-L + 2} y={-10}>{small ? 'Heard at' : 'When Balcony heard of it'}</text>
          <text className="axis-label" x={W + (small ? 6 : 14)} y={-10}>{small ? 'by arrival' : 'Counted by arrival'}</text>
          <rect x={0} y={line} width={W} height={H - line} className="heard" />
          {[0, 20, 40, 60, 80, 100, 120].map(m => <g key={m}><line className="grid" x2={W} y1={Y(m)} y2={Y(m)} />{Math.abs(Y(m) - line) > 21 && <text className="tick" x={-9} y={Y(m)} dy=".32em" textAnchor="end">{clock(m)}</text>}</g>)}
          {t < MORNING && Math.abs(20 - line) > 21 && <text className="tick" x={-9} y={20} dy=".32em" textAnchor="end">09:00</text>}
          {!small && <text className="tick" x={90} y={24}>next morning</text>}
          <path className="brk" d={`M${-4} 40H${W}`} />
          {[1, 2, 3, 4, 5].map(k => <line key={k} className="grid" x1={X(10 * k)} x2={X(10 * k)} y1={44} y2={H} />)}
          <line className="axis" x2={W} y1={H} y2={H} />
          <path d={`M${X(30)} ${Y(30)}L${X(60)} ${Y(60)}V${Y(72)}H${X(30)}Z`} fill={FILL.c} opacity={.11} clipPath={`url(#${id}a)`} />
          <g opacity={.17}><Dots px={px} py={py} /></g>
          <g clipPath={`url(#${id}a)`}><Dots px={px} py={py} /></g>
          <path d={steps} className="close" clipPath={`url(#${id}p)`} />
          {/* the same dots, projected onto the arrival axis */}
          <line className="axis" x1={W + (small ? 6 : 14)} x2={W + (small ? 6 : 14)} y1={0} y2={H} />
          {side.map((b, k) => { let at = W + (small ? 6 : 14); const y = k === 13 ? 11 : Y(10 * k + 10) + 3, h = k === 13 ? 18 : Math.min(24, 10 * py - 6), off = k === 13 ? 0 : (10 * py - 6 - h) / 2
            return b.sum > 0 && <g key={k}>{ORDER.map(o => { const w = sx(b[o]), x = at; at += w; return w > 0 && <rect key={o} x={x} y={y + off} width={w} height={h} fill={FILL[o]} opacity={o === 'other' ? .55 : 1} /> })}<text className="val" x={at + 6} y={y + off + h / 2} dy=".34em">{b.sum}</text></g> })}
          {side[7].sum > 0 && <text className="tick" x={W + (small ? 10 : 20)} y={Y(80) - 3}>{small ? 'false rush' : 'a rush that never was'}</text>}
          <g className="now" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); drag(e) }} onPointerMove={drag}>
            <rect x={0} y={line - 14} width={W} height={28} fill="transparent" /><line x1={0} x2={W} y1={line} y2={line} />
            <g transform={`translate(${small ? -23 : -30},${line})`}><rect x={small ? -21 : -27} y={-12} width={small ? 42 : 54} height={24} rx={12} /><text dy=".34em" textAnchor="middle">{t >= MORNING ? '09:05' : clock(t)}</text></g></g>
          {!small && <text className="mark-label halo" x={X(30) - 6} y={Y(72) - 11} textAnchor="end">door C is back, 20:12</text>}
          {/* and onto the scan axis */}
          <text className="axis-label" x={-L + 2} y={H + 34}>{small ? "By time of scan (outline: true number)" : "Counted by time of scan, in ten-minute windows (outline: the true number)"}</text>
          {bars.map((b, w) => { let y = B0; const x = X(10 * w) + (small ? 4 : 10), bw = 10 * px - (small ? 8 : 20), true_ = by(WINDOWS[w]), begun = t > 10 * w
            return <g key={w}>
              {ORDER.map(o => { const h = by(b[o]); y -= h; return h > 0 && <rect key={o} x={x} y={y} width={bw} height={h} fill={FILL[o]} opacity={o === 'other' ? .55 : 1} /> })}
              <rect className="truth" data-short={b.missed > 0 || undefined} x={x} y={B0 - true_} width={bw} height={true_} />
              <text className="val" x={x + bw / 2} y={B0 - true_ - 8} textAnchor="middle">{!begun ? '–' : b.sum}{!small && begun && b.sum < WINDOWS[w] && <tspan className="of"> of {WINDOWS[w]}</tspan>}</text>
              <text className="tick" x={x + bw / 2} y={B0 + 19} textAnchor="middle">{small && w ? `:${w}0` : clock(10 * w)}</text>
              <text className="tick" x={x + bw / 2} y={B0 + 37} textAnchor="middle">{!begun ? '' : !b.closed ? (small ? 'open' : 'still open') : b.missed ? (tight ? `−${b.missed}` : `${b.missed} missing`) : small ? '' : 'closed'}</text>
            </g> })}
          <line className="axis" x2={W} y1={B0} y2={B0} />
          <line className="ref" x2={W} y1={B0 - by(DOORS)} y2={B0 - by(DOORS)} />
          <text className="mark-label" x={small ? 2 : W + 8} y={B0 - by(DOORS) + (small ? -7 : 4)}>{small ? '400' : '400: second entrance'}</text>
        </g>
      </svg>
      <div className="bs-read"><span><b>{closed.length} of 6</b> windows closed</span><span><b>{missed}</b> scans missing from them</span><span>{needed ? <>second entrance called for in <b>{closed.filter(b => b.sum > DOORS).length}</b> of the <b>{needed}</b> closed {needed > 1 ? 'windows' : 'window'} that needed it</> : 'no closed window has needed a second entrance'}</span></div>
    </div></div>
  </Figure>
}
