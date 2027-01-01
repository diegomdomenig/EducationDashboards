import { useState } from 'react'
import { Figure, Toggle } from '@/ui'
import './boundaries.css'

const READERS = [{ name: 'Organizer reports', cols: ['event_id', 'total'] }, { name: 'Refunds', cols: ['total', 'status'] }, { name: 'Emails', cols: ['buyer_id', 'total'] }]
const ROWS: [string, string][] = [['id', '9001'], ['event_id', '812'], ['buyer_id', 'Ana'], ['total', '£57'], ['status', 'paid']]
const TX = 236, TW = 146, TY = 44, RH = 46, y = (c: string) => TY + RH * (ROWS.findIndex(r => r[0] === c) + .5), ry = (i: number) => 86 + i * 76

function Table({ split }: { split: boolean }) {
  return <g className="bs-table"><text x={TX} y={TY - 14} className="h">orders</text>
    <rect x={TX} y={TY} width={TW} height={RH * 5} rx={9} className="body" />
    {ROWS.map(([c, v], i) => <g key={c}>{i > 0 && <line x1={TX} x2={TX + TW} y1={TY + RH * i} y2={TY + RH * i} />}
      {c === 'total' && split ? <><rect x={TX + 1.5} y={TY + RH * i + 1} width={TW - 3} height={RH - 2} className="new" />
        <text x={TX + 12} y={TY + RH * i + 19}>price</text><text x={TX + TW - 12} y={TY + RH * i + 19} textAnchor="end" className="v">£56</text>
        <text x={TX + 12} y={TY + RH * i + 38}>fee</text><text x={TX + TW - 12} y={TY + RH * i + 38} textAnchor="end" className="v">£1</text></>
        : <><text x={TX + 12} y={TY + RH * (i + .5) + 5}>{c}</text><text x={TX + TW - 12} y={TY + RH * (i + .5) + 5} textAnchor="end" className="v">{v}</text></>}</g>)}
  </g>
}
const Readers = ({ bad }: { bad: boolean }) => <>{READERS.map((r, i) => <g key={r.name} className={`bs-reader ${bad ? 'bad' : ''}`}><rect x={1} y={ry(i) - 23} width={92} height={46} rx={9} />{r.name.split(' ').map((w, j, a) => <text key={w} x={47} y={ry(i) + 5 + (j - (a.length - 1) / 2) * 17} textAnchor="middle">{w}</text>)}</g>)}</>

export function RoundTheWall() {
  const [split, setSplit] = useState(true)
  return <Figure title="Who knows the name of the column?" illustrative="Illustrative"
    caption="Both sides make the same change. What differs is how many parts of the program knew that a column called `total` existed. Switch the split off to see how each looked before."
    controls={<Toggle label="Split total into price and fee" checked={split} onChange={setSplit} />}>
    <div className="bs-two">
      <section><h5>Everyone reads the table</h5>
        <svg viewBox="0 -24 384 308" role="img" aria-label={`Reports, refunds and emails each read columns of the orders table directly.${split ? ' All three lines to total are broken.' : ''}`}>
          {READERS.map((r, i) => r.cols.map((c, j) => { const gone = c === 'total' && split, a = ry(i) + (j ? 8 : -8), b = y(c) + (c === 'total' ? (i - 1) * 13 : 0), ex = gone ? TX - 15 : TX
            return <g key={r.name + c}><path d={`M93 ${a}C165 ${a} 160 ${b} ${ex} ${b}`} className={`bs-wire ${gone ? 'gone' : ''}`} />{gone ? <path d={`M${ex - 4} ${b - 4}l8 8m0 -8l-8 8`} className="bs-x" /> : <circle cx={TX} cy={b} r={4} className="bs-end" />}</g> }))}
          <Readers bad={split} /><Table split={split} />
        </svg>
        <p>{split ? <><b className="bad">3 readers break</b> and have to be found and changed.</> : <><b>3 readers</b> know the columns.</>}</p></section>
      <section><h5>Only the owner reads the table</h5>
        <svg viewBox="0 -24 384 308" role="img" aria-label="Reports, refunds and emails ask the seats-and-orders module, which answers £57. Only that module reads the table. Nothing breaks.">
          <rect x={138} y={-23} width={245} height={306} rx={16} className="bs-own" /><text x={260} y={0} textAnchor="middle" className="bs-ownname">Seats and orders</text>
          {READERS.map((r, i) => <g key={r.name}><path d={`M93 ${ry(i)}H138`} className="bs-wire" /><text x={115.5} y={ry(i) - 8} textAnchor="middle" className="bs-answer">£57</text></g>)}
          {ROWS.map(([c]) => <path key={c} d={`M214 ${y(c)}H${TX}`} className="bs-wire own" />)}
          <rect x={134} y={TY} width={80} height={RH * 5} rx={8} className="bs-door" /><text x={174} y={155} textAnchor="middle" className="bs-doort">{split ? '£56 + £1' : 'total'}</text><text x={174} y={176} textAnchor="middle" className="bs-doort big">= £57</text>
          <Readers bad={false} /><g><Table split={split} /></g>
        </svg>
        <p>{split ? <><b>1 module changes.</b> It adds £56 and £1, and still answers £57.</> : <><b>1 module</b> knows the columns. It answers £57.</>}</p></section>
    </div>
  </Figure>
}
