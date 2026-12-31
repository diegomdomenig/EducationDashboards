import { useState } from 'react'
import { Figure, Slider, Toggle, useWidth } from '@/ui'
import './caching.css'

const ANA = 5, EXPIRY = 30, JOB = 60
const clock = (s: number) => `12:0${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
const PROPOSAL = [
  'Checkout is slow because every purchase updates the seat’s row and waits for its lock.',
  'Seat availability is already cached for 30 seconds, so checkout can read it there.',
  'Save the purchase as a single insert into a new table, confirmed_orders, which the seat map will read as well, and answer the buyer at once.',
  'A scheduled job issues the tickets every minute.',
]
/** What each sentence means for the state shown: does the copy still say free, is the database asked, does it allow one ticket per seat. */
const notes = (ben: number, old: boolean, ask: boolean, rule: boolean) => [
  !old ? 'Ben is turned away because the copy has been fetched again and says “sold”. A few seconds earlier, only this update could have stopped him.'
    : ask ? 'With the update restored, the database is asked before Ben is answered, as it was before the proposal.'
    : 'That update is what refuses the second buyer. Without it, nobody asks the database whether 14C is still free.',
  old ? 'The copy is wrong from Ana’s purchase until it expires, 25 seconds later.' : 'The copy was wrong for 25 seconds. By now it has been fetched again and says “sold”.',
  !old ? 'By now the copy has been fetched again and says “sold”, so no order is saved for Ben.'
    : ask ? 'Ben is answered only after the database has compared his order with Ana’s.'
    : 'Ben gets his answer before anything has compared his order with Ana’s.',
  !old || ask ? 'Only Ana’s order reaches the job, so there is nothing to refuse.'
    : rule ? `Only here do the two orders for one seat meet, ${JOB - ben} seconds after Ben was told yes.`
    : 'Both orders reach the job, and no rule stops it from issuing two tickets for one seat.',
]

export function OneSeatTwoAnswers() {
  const [ben, setBen] = useState(20), [ask, setAsk] = useState(false), [rule, setRule] = useState(true), [part, setPart] = useState(1), [box, W] = useWidth(780)
  const old = ben < EXPIRY, yes = old && !ask, twice = yes && !rule
  const small = W < 690, END = small ? 76 : 72, L = small ? 0 : 140, x = (s: number) => L + s / END * (W - L - 2), said = old && ask || !ask && part === 0, step = small ? 92 : 84
  const yA = 34, yD = small ? 62 : 48, yC = yD + step, yB = yC + step, h = 38, H = yB + h + 34
  const name = (y: number, a: string, b: string) => small ? <text className="tick" x={0} y={y - 9}><tspan style={{ fontWeight: 620, fill: 'var(--ink)' }}>{a}</tspan> {b}</text>
    : <text className="ca-name" x={0} y={y + 16}>{a}<tspan className="tick" x={0} dy={17}>{b}</tspan></text>
  const bar = (y: number, a: number, b: number, fill: string, text: string, on = false, k = '') => <g key={k || `${y}${a}`}><rect x={x(a)} y={y} width={Math.max(2, x(b) - x(a) - 2)} height={h} rx={4} fill={fill} />
    {text && <text className={on ? 'ca-on' : 'ca-in'} x={x(a) + (x(b) - x(a) < 50 ? 6 : 9)} y={y + h / 2} dy=".34em">{text}</text>}</g>
  // labels keep clear of Ben's dots
  const sold = said && x(ben) - 12 < x(ANA) + 92 ? x(ben) + 18 : x(ANA) + 9, says = !old || x(EXPIRY) - x(ben) < 98 ? x(ANA) + 6 : x(ben) + 12
  const told = yes ? small ? 'told “it’s yours”' : 'told “14C is yours”' : ask && old ? 'told “just taken”' : 'told “sold”'
  const ring = [{ x: x(ben) - 13, y: yD - 5, w: 26, h: h + 10 }, { x: x(0) - 4, y: yC - 5, w: x(EXPIRY) - x(0) + 6, h: h + 10 }, { x: x(ben) - 4, y: yB - 5, w: x(JOB) - x(ben) + 6, h: h + 10 }, { x: x(JOB) - 6, y: yD - 9, w: W - x(JOB) + 4, h: yB + h - yD + 18 }][part]
  const end = twice ? { t: 'Two tickets for 14C', s: 'The job issues one to Ana and one to Ben. Nobody finds out until Friday.', bad: true }
    : yes ? { t: 'Ben’s ticket is refused', s: 'The database allows one ticket for each seat. The confirmation Ben already has cannot be kept.', bad: true }
    : { t: 'One ticket, for Ana', s: 'Ben was never promised the seat, so nothing has to be taken back.', bad: false }
  return <Figure title="One seat, and two sources that disagree about it" illustrative="Constructed example"
    controls={<><div className="ca-wide"><Slider label="Ben presses “Buy” at" value={ben} min={6} max={40} onChange={setBen} format={clock} /></div>
      <Toggle label="Conditional update before answering" checked={ask} onChange={setAsk} /><Toggle label="Database allows one ticket per seat" checked={rule} onChange={setRule} /></>}
    caption="Select a sentence of the proposal to see its part in the timeline. Then switch on the conditional update: Ben reads the same old copy, and it does no harm.">
    <div className="ca-proposal"><span className="who">The agent’s proposal</span>
      <p>{PROPOSAL.map((s, i) => <button type="button" key={i} aria-pressed={i === part} onClick={() => setPart(i)}>{s}</button>)}</p>
      <div className="ca-note" aria-live="polite">{notes(ben, old, ask, rule)[part]}</div></div>
    <div ref={box}><svg width={W} height={H} className="ca-time" role="img" aria-label={`Ana buys 14C at 12:00:05. The cached copy says free until 12:00:30. Ben buys at ${clock(ben)} and is ${told}. At 12:01:00: ${end.t}.`}>
      <defs><pattern id="ca-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="color-mix(in oklab, var(--bad) 20%, var(--surface))" /><rect width="2.5" height="7" fill="color-mix(in oklab, var(--bad) 50%, var(--surface))" /></pattern></defs>
      {bar(yD, 0, ANA, 'var(--sunken)', small ? '' : 'none')}{bar(yD, ANA, JOB, 'var(--s1)', '')}<text className="ca-on" x={sold} y={yD + h / 2} dy=".34em">sold to Ana</text>
      {bar(yC, 0, ANA, 'var(--sunken)', small ? '' : 'free')}{bar(yC, ANA, EXPIRY, 'url(#ca-hatch)', '')}{!small && <><rect x={says} y={yC + 8} width={82} height={22} rx={4} fill="var(--surface)" /><text className="ca-in" x={says + 7} y={yC + h / 2} dy=".34em">says “free”</text></>}
      {bar(yC, EXPIRY, JOB, 'var(--s1)', '')}<text className="ca-on" x={old ? x(EXPIRY) + 9 : x(ben) + 13} y={yC + h / 2} dy=".34em">sold</text>
      <line x1={x(JOB)} x2={x(JOB)} y1={yD - 6} y2={yB + h + 6} stroke="var(--ink)" strokeWidth={2} />
      {bar(yB, ben, JOB, yes ? 'var(--bad)' : 'color-mix(in oklab, var(--ink-3) 26%, var(--surface))', told, yes)}
      <g className="ca-asks"><line x1={x(ben)} x2={x(ben)} y1={yB} y2={yC + h + 3} /><circle cx={x(ben)} cy={yC + h / 2} r={6.5} />
        {ask && old && <><line x1={x(ben)} x2={x(ben)} y1={yC + h / 2 - 7} y2={yD + h + 3} /><circle cx={x(ben)} cy={yD + h / 2} r={6.5} /></>}
        {!ask && part === 0 && <circle cx={x(ben)} cy={yD + h / 2} r={6.5} className="not" />}</g>
      <Ticket x={x(JOB) + 7} y={yD + 5} w={W - x(JOB) - 11} who="Ana" />{yes && <Ticket x={x(JOB) + 7} y={yB + 5} w={W - x(JOB) - 11} who="Ben" k={rule ? 'off' : 'two'} />}
      {small && <rect x={0} y={yC - 22} width={232} height={18} fill="var(--surface)" />}
      {name(yD, 'Database', 'orders for 14C')}{name(yC, small ? 'Cached copy' : 'Copy in the cache', small ? 'says “free” until 12:00:30' : 'about 14C')}{small ? <text className="tick" x={x(ben) + 10} y={yB - 9}><tspan style={{ fontWeight: 620, fill: 'var(--ink)' }}>Ben</tspan> is told</text> : name(yB, 'Ben', 'what he was told')}
      <text className="tick" x={x(ben) + (small && !old ? -10 : 10)} y={yC + h + (small ? 17 : 27)} textAnchor={small && !old ? 'end' : 'start'}>{ask && old ? 'asks both' : 'asks the copy'}</text>
      <rect className="ca-ring" x={ring.x} y={ring.y} width={ring.w} height={ring.h} rx={7} />
      {[0, 30, 60].map(s => <text key={s} className="tick" x={x(s)} y={H - 8} textAnchor={s ? 'middle' : 'start'}>{clock(s)}</text>)}
      <text className="tick" x={x(ANA)} y={small ? 26 : yA - 4}>12:00:05, Ana buys</text>{!small && <line x1={x(ANA)} x2={x(ANA)} y1={yA} y2={yD} stroke="var(--ink-3)" />}
      <text className="tick" x={W} y={small ? 26 : yA - 4} textAnchor="end">tickets issued</text>
    </svg></div>
    <div className={`ca-end ${end.bad ? 'bad' : ''}`} aria-live="polite"><span>At 12:01:00</span><div><b>{end.t}</b><p>{end.s}</p></div></div>
  </Figure>
}

function Ticket({ x, y, w, who, k = '' }: { x: number; y: number; w: number; who: string; k?: '' | 'off' | 'two' }) {
  return <g className={`ca-ticket ${k}`}><rect x={x} y={y} width={w} height={28} rx={4} /><text className="no" x={x + w / 2} y={y + 14} dy=".34em" textAnchor="middle">14C {who}</text>
    {k === 'off' && <text x={x + w / 2} y={y - 12} textAnchor="middle">refused</text>}</g>
}
