import { useState } from 'react'
import { Figure, Slider, useWidth } from '@/ui'
import './failover.css'

const EDITS = [{ machine: 'N1', who: 'The organizer', text: 'Doors open 18:30', at: 5, tone: 'var(--s1)' }, { machine: 'N2', who: 'The colleague', text: 'Doors open 19:00', at: 7, tone: 'var(--s2)' }]
const clock = (s: number) => { const t = 36000 + s, f = (v: number) => String(Math.floor(v)).padStart(2, '0'); return `${f(t / 3600)}:${f(t / 60 % 60)}:${f(t % 60)}${t % 1 ? '.5' : ''}` }

function Face({ cx, cy, r, shown, real, tone }: { cx: number; cy: number; r: number; shown: number; real: number; tone: string }) {
  const p = (s: number, q: number) => { const a = s / 60 * 2 * Math.PI; return [cx + Math.sin(a) * r * q, cy - Math.cos(a) * r * q] }, [ax, ay] = p(real, .8), [bx, by] = p(shown, .8), h = p(50, .5), m = p(0, .7)
  return <g>
    <circle cx={cx} cy={cy} r={r} fill="var(--sunken)" stroke="var(--line-2)" strokeWidth={2} />
    {Array.from({ length: 60 }, (_, k) => { const [x1, y1] = p(k, .94), [x2, y2] = p(k, k % 5 ? .9 : .84); return <line key={k} {...{ x1, y1, x2, y2 }} stroke="var(--ink-3)" strokeWidth={k % 5 ? 1 : 2} /> })}
    <line x1={cx} y1={cy} x2={h[0]} y2={h[1]} stroke="var(--ink-3)" strokeWidth={5} strokeLinecap="round" /><line x1={cx} y1={cy} x2={m[0]} y2={m[1]} stroke="var(--ink-3)" strokeWidth={3.5} strokeLinecap="round" />
    {shown !== real && <><path d={`M${cx} ${cy}L${ax} ${ay}A${r * .8} ${r * .8} 0 0 ${shown > real ? 1 : 0} ${bx} ${by}Z`} fill={tone} opacity={.22} /><line x1={cx} y1={cy} x2={ax} y2={ay} stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="4 4" /></>}
    <line x1={cx} y1={cy} x2={bx} y2={by} stroke={tone} strokeWidth={3} strokeLinecap="round" /><circle cx={cx} cy={cy} r={4.5} fill={tone} />
  </g>
}

export function OlderEditWins() {
  const [error, setError] = useState(3), [ref, W] = useWidth(), stamps = [EDITS[0].at + error, EDITS[1].at], tie = stamps[0] === stamps[1], win = stamps[0] > stamps[1] ? 0 : 1
  const small = W < 560, r = small ? 52 : 66, M = 14, x = (s: number) => M + (s + .5) / 11 * (W - 2 * M), cx = [W * .25, W * .75], cy = r + 30, y1 = cy + r + 108, y2 = y1 + 84
  return <Figure title="With a fast clock, a mistake can outlive its correction" illustrative="Invented example, computed"
    controls={<Slider label="N1’s clock is" value={error} min={-5} max={5} step={.5} format={v => v ? `${Math.abs(v)} s ${v > 0 ? 'fast' : 'slow'}` : 'exactly right'} onChange={setError} />}
    caption="Move N1’s clock. As soon as it is more than two seconds fast, the lines cross and the older edit wins. Dashed hands show the true time.">
    <div ref={ref}><svg width={W} height={y2 + 40} style={{ display: 'block', overflow: 'visible' }} role="img" aria-label={`The first edit is stamped ${clock(stamps[0])}, the second ${clock(stamps[1])}. ${tie ? 'They are equal.' : `${EDITS[win].text} is kept.`}`}>
      {EDITS.map((e, i) => <g key={e.machine}>
        <text className="mark-label strong" x={cx[i]} y={16} textAnchor="middle">{small ? `${e.machine}’s clock` : `${e.machine}’s clock when ${i ? 'the colleague corrects' : 'the organizer saves'}`}</text>
        <Face cx={cx[i]} cy={cy} r={r} shown={stamps[i]} real={e.at} tone={e.tone} />
        <text className="fo-stamp" x={cx[i]} y={cy + r + 26} textAnchor="middle">{clock(stamps[i])}</text></g>)}
      <text className="mark-label" x={0} y={y1 - 36}>When each edit was really made</text><line x1={0} x2={W} y1={y1} y2={y1} stroke="var(--line-2)" strokeWidth={2} />
      <text className="mark-label" x={0} y={y2 + 30}>The time written on it, which decides</text><line x1={0} x2={W} y1={y2} y2={y2} stroke="var(--line-2)" strokeWidth={2} />
      {EDITS.map((e, i) => <g key={i}><line x1={x(e.at)} y1={y1} x2={x(stamps[i])} y2={y2} stroke={e.tone} strokeWidth={3} /><circle cx={x(e.at)} cy={y1} r={7} fill={e.tone} stroke="var(--surface)" strokeWidth={2} /><text className="tick" x={x(e.at)} y={y1 - 14} textAnchor={small ? i ? 'start' : 'end' : 'middle'}>{clock(e.at)}</text></g>)}
      {tie ? <g>{EDITS.map((e, i) => <path key={i} d={`M${x(7)} ${y2 - 9}A9 9 0 0 ${i} ${x(7)} ${y2 + 9}`} fill="var(--surface)" stroke={e.tone} strokeWidth={4} />)}<text className="mark-label" x={x(7) + 16} y={y2 - 10}>same time</text></g>
        : EDITS.map((e, i) => <circle key={i} cx={x(stamps[i])} cy={y2} r={win === i ? 10 : 7} fill={win === i ? e.tone : 'var(--surface)'} stroke={e.tone} strokeWidth={3} />)}
    </svg></div>
    <div className="fo-edits">{EDITS.map((e, i) => { const lost = !tie && win !== i
      return <div key={i} data-lost={lost || undefined} style={{ ['--c' as string]: e.tone }}><small>{e.who}, {i ? 'second' : 'first'}</small><b>{e.text}</b><span>{tie ? 'Equal stamps: either may win' : lost ? 'Discarded. Nobody is told.' : 'Kept. This is what visitors see.'}</span></div> })}</div>
  </Figure>
}
