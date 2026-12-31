import { useMemo, useState } from 'react'
import { Figure, Player, Slider, rng, useFrameLoop, useWidth } from '@/ui'
import './tail.css'

// Arrivals of a stream with one arrival per unit on average. Dividing by the rate gives seconds, so changing the rate keeps the same requests on screen.
const STREAM = (() => { const r = rng(21), out: number[] = []; let t = 0; while (t < 4000) { t -= Math.log(1 - r()); out.push(t) } return out })()
const BACK = 3.5, START = 183.25, PITCH = 2.5

export function InProgress() {
  const [rate, setRate] = useState(30), [time, setTime] = useState(.1), [phase, setPhase] = useState(START), [playing, setPlaying] = useState(false), [box, W] = useWidth()
  const loop = useFrameLoop(dt => setPhase(v => v + dt * rate > 3900 ? START : v + dt * rate), playing)
  const small = W < 560, side = small ? 92 : 178, nowX = Math.max(10, W - side), x = (ago: number) => nowX - ago / BACK * nowX, H = 40 * BACK * PITCH + 6, top = 34
  const seen = useMemo(() => STREAM.filter(a => a <= phase && a > phase - (BACK + 3) * rate).reverse().map(a => (phase - a) / rate), [phase, rate])
  const inside = seen.filter(ago => ago < time).length, expected = rate * time, y1 = top + Math.max(1, inside) * PITCH, mid = Math.max(top + 24, (top + y1) / 2)
  // The same arrivals if each took 3 seconds: the area the blue lines grow into.
  const later = seen.filter(ago => ago < 3), y3 = top + later.length * PITCH, tagY = top + (y3 - top) * .74, wedge = `M${nowX},${top}` + later.map((ago, i) => `L${x(ago)},${top + i * PITCH}V${top + (i + 1) * PITCH}`).join('') + `H${nowX}Z`
  return <Figure title="Slower requests fill the server, with no extra visitors" illustrative="Simulated in your browser"
    controls={<><Slider label="Time each request takes" value={time} min={.05} max={3} step={.05} format={v => `${v.toFixed(2)} s`} onChange={setTime} /><Slider label="Requests arriving per second" value={rate} min={5} max={40} onChange={setRate} /><Player playing={playing} onPlaying={setPlaying} onReset={() => { setPlaying(false); setPhase(START); setRate(30); setTime(.1) }} /></>}
    caption="Newest request on top, each drawn from its arrival to its end. Raise the time to 3 seconds and leave the arrivals alone: the blue fills the dashed area. The model sets no limit on how many overlap.">
    <div ref={loop}><div ref={box}><svg className="lt-svg" width={W} height={top + H + 44} role="img" aria-label={`${rate} arrivals a second, ${time} seconds each. ${inside} in progress now, ${expected.toFixed(1)} on average.`}>
      <defs><clipPath id="lt-past"><rect x={0} y={0} width={nowX} height={top + H + 4} /></clipPath></defs>
      {[3, 2, 1].map(t => <g key={t}><line className="grid" x1={x(t)} x2={x(t)} y1={top} y2={top + H} /><text className="tick" x={x(t)} y={top + H + 20} textAnchor="middle">{t} s ago</text></g>)}
      {time < 3 && <path d={wedge} fill="color-mix(in oklab, var(--s1) 11%, var(--surface))" stroke="color-mix(in oklab, var(--s1) 55%, var(--surface))" strokeWidth={1.25} strokeDasharray="4 3" />}
      <g clipPath="url(#lt-past)">{seen.map((ago, i) => { const yy = top + i * PITCH + .4, on = ago < time, end = Math.max(0, ago - time); return yy < top + H && end < BACK && <rect key={phase - ago * rate} x={x(ago)} y={yy} width={Math.max(1.5, x(end) - x(ago))} height={PITCH - .8} fill={on ? 'var(--s1)' : 'color-mix(in oklab, var(--ink-3) 78%, var(--surface))'} /> })}</g>
      {tagY - 18 > y1 && y3 - top > 60 && (later[Math.floor(later.length * .66)] - time) / BACK * nowX > 112 && <text className="mark-label" x={nowX - 14} y={tagY} textAnchor="end">{`at 3 s each: ${later.length}`}</text>}
      {/* everything in progress arrived within this span */}
      <path d={`M${x(time)},${top - 6} v-6 H${nowX} v6`} fill="none" stroke="var(--ink-2)" strokeWidth={1.5} /><text className="mark-label" x={time > 1.2 ? (x(time) + nowX) / 2 : nowX} y={top - 19} textAnchor={time > 1.2 ? 'middle' : 'end'}>{`arrived in the last ${+time.toFixed(2)} s`}</text>
      <line x1={nowX} x2={nowX} y1={top - 6} y2={top + H} stroke="var(--ink)" strokeWidth={2} /><text className="mark-label" x={nowX} y={top + H + 20} textAnchor="middle">now</text>
      <path d={`M${nowX + 7},${top} h6 V${y1} h-6`} fill="none" stroke="var(--s1)" strokeWidth={2.5} />
      <text x={nowX + 24} y={mid + 8} style={{ font: `680 ${small ? 34 : 46}px var(--sans)`, letterSpacing: '-.03em', fill: 'var(--ink)' }}>{inside}</text>
      <text className="lt-soft" x={nowX + 24} y={mid + 28}>in progress</text>
    </svg></div></div>
    <div className="lt-sub" style={{ marginTop: 4 }}>On average: {rate} a second × {+time.toFixed(2)} s = <b style={{ color: 'var(--ink)' }}>{+expected.toFixed(1)} in progress</b>. Arrivals are random, so the count at any moment varies around this.</div>
  </Figure>
}
