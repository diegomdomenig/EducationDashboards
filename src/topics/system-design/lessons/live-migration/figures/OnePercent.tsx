import { useState } from 'react'
import { Figure, Segmented, useWidth } from '@/ui'
import './migration.css'

type Who = 'ana' | 'ben'
const NAME = { ana: 'Ana', ben: 'Ben' }, OTHER = { ana: 'ben', ben: 'ana' } as const

/** One scene at its real width: two buyers above, two databases below. */
function Scene({ by, first, at }: { by: 'buyer' | 'show'; first: Who; at: number }) {
  const [ref, full] = useWidth(), w = Math.min(full, 420), q = w / 4, x0 = (full - w) / 2, X = { old: x0 + q, new: x0 + 3 * q }, BX = { ben: X.old, ana: X.new }, dw = 2 * q - 10
  const second = OTHER[first], goes = (b: Who): 'old' | 'new' => by === 'show' || b === 'ana' ? 'new' : 'old', bad = by === 'buyer' && at >= 2
  const owner = (db: 'old' | 'new') => at >= 1 && goes(first) === db ? first : at >= 2 && goes(second) === db ? second : null
  const buyer = (b: Who) => { const done = at >= (b === first ? 1 : 2), won = by === 'buyer' || b === first, x1 = BX[b], x2 = X[goes(b)] + (by === 'show' ? (b === 'ana' ? 26 : -26) : 0), k = done ? 1 : .36
    return <g key={b}><path d={`M${x1} 72L${x1 + (x2 - x1) * k} ${72 + 82 * k}`} className={`go ${b} ${done && !won ? 'no' : ''}`} markerEnd={`url(#lm-${done && !won ? 'no' : b})`} />
      <circle cx={x1} cy={46} r={22} className={b} /><text x={x1} y={51} textAnchor="middle" className="who">{NAME[b]}</text><text x={x1} y={14} textAnchor="middle" className="out">{done ? won ? 'has 14C' : 'refused' : ''}</text></g> }
  const db = (d: 'old' | 'new') => { const o = owner(d), has = by === 'buyer' || d === 'new', x = X[d]
    return <g key={d}><rect x={x - dw / 2} y={160} width={dw} height={122} rx={14} className={`db ${d}`} /><text x={x} y={271} textAnchor="middle" className="dbn">{d === 'old' ? 'Old database' : 'New database'}</text>
      <rect x={x - 42} y={171} width={84} height={52} rx={9} className={`seat ${has ? o ?? '' : 'other'} ${bad ? 'double' : ''}`} /><text x={x} y={194} textAnchor="middle" className="sn">{has ? '14C' : '7F'}</text><text x={x} y={213} textAnchor="middle" className="ss">{has ? o ? `sold: ${NAME[o]}` : 'free' : 'sold'}</text>
      <text x={x} y={245} textAnchor="middle">{has ? 'show 812' : 'show 640'}</text></g> }
  const m = x0 + w / 2
  return <section className="lm-scene"><h5>{by === 'buyer' ? '1% of buyers moved' : '1% of shows moved'}<span>{by === 'buyer' ? 'Ana is one of them, Ben is not' : 'Show 812 is one of them, 640 is not'}</span></h5>
    <div ref={ref}><svg width={full} height={338} role="img" aria-label={by === 'buyer' ? 'Ana buys in the new database and Ben in the old' : 'Both buy in the new database'}>
      <defs>{['ana', 'ben', 'no', 'pass'].map(k => <marker key={k} id={`lm-${k}`} viewBox="0 0 8 8" refX="6" refY="4" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0 0L8 4L0 8Z" className={`mk ${k}`} /></marker>)}</defs>
      {db('old')}{db('new')}{(['ana', 'ben'] as const).map(buyer)}
      {at >= 3 && <><path d={`M${m - 48} 287C${m - 25} 299 ${m + 25} 299 ${m + 48} 289`} className="pass" markerEnd="url(#lm-pass)" /><path d={`M${m + 62} 289C${m + 35} 316 ${m - 35} 316 ${m - 62} 290`} className="pass" markerEnd="url(#lm-pass)" /><text x={m} y={331} textAnchor="middle">{by === 'buyer' ? 'each now hears of the other’s sale' : 'each passes on what it decided'}</text></>}
    </svg></div>
    <p className={bad ? 'bad' : at >= 2 ? 'good' : ''}>{at < 1 ? 'Nobody has the seat yet.' : at < 2 ? `${NAME[first]} has bought 14C.` : by === 'buyer' ? '14C is sold twice.' : `14C is sold once. ${NAME[second]} is refused.`}</p></section>
}

export function OnePercent() {
  const [first, setFirst] = useState<Who>('ana'), [at, setAt] = useState(3)
  return <Figure title="Ana and Ben both want 14C for show 812" illustrative="Illustrative"
    controls={<><Segmented label="Moment" value={at} onChange={setAt} options={[{ value: 0, label: 'both press “Buy”' }, { value: 1, label: 'first arrives' }, { value: 2, label: 'second arrives' }, { value: 3, label: 'changes passed on' }]} /><Segmented label="Who arrives first" value={first} onChange={setFirst} options={[{ value: 'ana', label: 'Ana' }, { value: 'ben', label: 'Ben' }]} /></>}
    caption="Go back to the first moment and step forward. On the left, passing the changes across comes too late to help. On the right, the order of arrival decides who gets the seat, and never how often it is sold.">
    <div className="lm"><div className="lm-scenes"><Scene by="buyer" first={first} at={at} /><Scene by="show" first={first} at={at} /></div></div>
  </Figure>
}
