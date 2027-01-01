import { useState } from 'react'
import * as d3 from 'd3'
import { Figure, Slider, useWidth } from '@/ui'
import { cores, GUESSES, num, SPARE } from './load'
import './estimating.css'

const VISITS = GUESSES[0].r, PEAK = GUESSES[1].r, PAGES = GUESSES[3].r, three = (f: (i: number) => number) => [0, 1, 2].map(f)
const NINE = 9 * 16 * SPARE, busy = three(i => cores(GUESSES.map(g => g.r[i]))), rows = three(i => VISITS[i] * .02 * 5 * PEAK[i] / 86400), link = (mb: number) => three(i => VISITS[i] * (PAGES[i] * .05 + mb) * PEAK[i] * 8 / 86400)
const mbit = (v: number) => v < 100 ? String(Math.round(v)) : (Math.round(v / 10) * 10).toLocaleString('en-US')

export function ThreeClaims() {
  const [mb, setMb] = useState(20)
  const claims = [
    { text: 'The traffic needs ten servers.', need: 'True only above 94 busy cores. Up to there, nine servers are enough.', v: busy.map(v => v / NINE), said: busy.map((v, i) => i === 1 ? v.toFixed(2) : num(v)) },
    { text: 'Orders need a storage system of their own.', need: 'True only above 100 rows written per second, a cautious limit for one database.', v: rows.map(v => v / 100), said: rows.map(num) },
    { text: 'The trailer will fill the network link.', need: 'True only above 1,000 megabits per second, pages included.', v: link(mb).map(v => v / 1000), said: link(mb).map(mbit) },
  ]
  return <Figure title="Where each range lies decides the claim" illustrative controls={<div className="el-wide"><Slider label="Trailer sent per visit, on average" value={mb} min={1} max={50} step={.25} format={v => `${v} MB`} onChange={setMb} /></div>}
    caption="Each bar runs from the lowest to the highest estimate, with the best guess as a dot. A claim is true only to the right of the line. Lower the trailer to 2.5 MB and then to 1.25, and watch where the third range ends.">
    <div className="el-claims">{claims.map((c, i) => <Claim key={c.text} {...c} last={i === 2} first={i === 0} />)}</div>
  </Figure>
}

function Claim({ text, need, v, said, first, last }: { text: string; need: string; v: number[]; said: string[]; first: boolean; last: boolean }) {
  const [box, width] = useWidth(), W = Math.max(60, width), x = d3.scaleLog([.0004, 20], [0, W]), H = 122 + (last ? 48 : 0), y = 78, line = x(1), open = v[2] > 1 && v[0] <= 1, right = v[0] > 1
  const words = right ? 'True for the whole range' : open ? 'Open: find out more' : 'False for the whole range', end = Math.min(x(v[2]), line)
  return <><div className="el-claim"><h5>“{text}”</h5><div className="el-small">{need}</div></div>
    <div className="el-strip" ref={box}><svg className="el-svg" width={W} height={H} role="img" aria-label={`${text} ${words}. Range ${said[0]} to ${said[2]}, best guess ${said[1]}.`}>
      <rect x={line} y={0} width={W - line} height={122} fill="var(--sunken)" /><line x1={line} x2={line} y1={0} y2={122} stroke="var(--ink)" strokeWidth={2} />
      {first && <text className="tick" x={line + 8} y={18}>{W > 420 ? 'claim is true' : 'true'}</text>}
      <text className="el-verdict" x={0} y={28}>{words}</text>
      {!right && <rect x={x(v[0])} y={y - 7} width={end - x(v[0])} height={14} rx={4} fill="var(--s1)" opacity={open ? 1 : .55} />}
      {v[2] > 1 && <rect x={Math.max(line + 2, x(v[0]))} y={y - 7} width={x(v[2]) - Math.max(line + 2, x(v[0]))} height={14} rx={4} fill="var(--ink-2)" />}
      <circle cx={x(v[1])} cy={y} r={6.5} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2.5} />
      {said.map((s, i) => { const p = x(v[i]), near = Math.abs(p - line) < 24, edge = p > W - 26
        const [lx, anchor] = i === 0 ? [p, 'start'] as const : i === 1 ? near ? p < line ? [line - 7, 'end'] as const : [line + 7, 'start'] as const : [p, 'middle'] as const : v[2] <= 1 ? [Math.min(p, line - 8), 'end'] as const : edge ? [W, 'end'] as const : near ? [line + 7, 'start'] as const : [p, 'middle'] as const
        return <text key={i} className="mark-label" x={lx} y={y + (i === 1 ? -15 : 27)} textAnchor={anchor}>{s}</text> })}
      {last && <>{[.001, .01, .1, 1, 10].map(t => <text key={t} className="tick" x={x(t)} y={H - 28} textAnchor="middle">{t === 1 ? 'the line' : t < 1 ? `1/${(1 / t).toLocaleString('en-US')}` : `${t}×`}</text>)}<text className="axis-label" x={0} y={H - 5}>Load compared with the line (each step is ten times)</text></>}
    </svg></div></>
}
