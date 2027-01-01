import { useMemo, useState, type CSSProperties } from 'react'
import { Button, Figure, LessonLink, rng, Segmented, useWidth } from '@/ui'
import './requirements.css'

type Key = 'seats' | 'refunds' | 'resale' | 'cards' | 'onsale'
type Answers = Record<Key, boolean>
const LAUNCH: Answers = { seats: true, refunds: true, resale: false, cards: true, onsale: false }
const QUESTIONS: { key: Key; ask: string; yes: string; no: string; because: [yes: string, no: string] }[] = [
  { key: 'seats', ask: 'Are places numbered or standing?', yes: 'Numbered', no: 'Standing', because: ['numbered seats', 'standing places'] },
  { key: 'refunds', ask: 'Can tickets be refunded?', yes: 'Yes', no: 'No', because: ['allowing refunds', ''] },
  { key: 'resale', ask: 'Can buyers resell them?', yes: 'Yes', no: 'No', because: ['allowing resale', ''] },
  { key: 'cards', ask: 'How are they paid for?', yes: 'By card', no: 'They are free', because: ['payment by card', ''] },
  { key: 'onsale', ask: 'Is a huge on-sale expected?', yes: 'Yes', no: 'No', because: ['expecting a huge on-sale', ''] },
]
/** Which answers make each problem unavoidable. An empty list means it has gone; 'always' means no answer removes it. */
const PROBLEMS: { text: string; lesson: string; by: (a: Answers) => (Key | 'always')[] }[] = [
  { text: 'A purchase must not be left half done', lesson: 'transactions', by: () => ['always'] },
  { text: 'Two buyers want the same single seat', lesson: 'concurrency', by: a => a.seats ? ['seats'] : [] },
  { text: 'Many buyers at once must not pass one total', lesson: 'concurrency', by: a => a.seats ? [] : ['seats'] },
  { text: 'A card may be charged twice after a lost reply', lesson: 'idempotency', by: a => a.cards ? ['cards'] : [] },
  { text: 'The payment provider and Balcony must both finish, or both be undone', lesson: 'workflows', by: a => a.cards ? ['cards'] : [] },
  { text: '“Sold” can be reversed, so history must be kept', lesson: 'data-models', by: a => (['refunds', 'resale'] as const).filter(k => a[k]) },
  { text: 'Tickets change owner, so every action must check whose it is', lesson: 'login-permissions', by: a => a.resale ? ['resale'] : [] },
  { text: 'More people arrive in a minute than can be served', lesson: 'overload', by: a => a.onsale ? ['onsale'] : [] },
  { text: 'Programs buy tickets faster than people can', lesson: 'security', by: a => (['resale', 'onsale'] as const).filter(k => a[k]) },
]

type Pt = { x: number; y: number; r?: number; sold?: boolean; k?: number }
const near = (p: Pt, x: number, y: number, w: number, h: number) => Math.abs(p.x - x) < w && Math.abs(p.y - y) < h
const C14 = { x: 220, y: 207 }, F7 = { x: 337, y: 146 }
const SEATS: Pt[] = (() => {
  const rand = rng(8), out: Pt[] = []
  for (let i = 0; i < 9; i++) { const R = 124 + i * 26, n = Math.floor(R * 1.42 / 20.5); for (let j = 0; j < n; j++) { const t = -.71 + 1.42 * (j + .5) / n; out.push({ x: 220 + R * Math.sin(t), y: 382 - R * Math.cos(t), r: t * 180 / Math.PI, sold: rand() < .55 }) } }
  return out.filter(p => !near(p, C14.x, C14.y, 40, 24) && !near(p, F7.x + 3, F7.y + 3, 33, 25))
})()
const FLOOR: Pt[] = (() => {
  const rand = rng(4), out: Pt[] = []
  for (let n = 0; n < 9000 && out.length < 190; n++) { const R = 124 + rand() * 208, t = -.7 + 1.4 * rand(), p = { x: 220 + R * Math.sin(t), y: 382 - R * Math.cos(t), k: n }
    if (!near(p, 220, 172, 76, 46) && !near(p, F7.x, F7.y - 60, 70, 22) && out.every(q => Math.hypot(q.x - p.x, q.y - p.y) > 11.5)) out.push(p) }
  return out
})()
const REACH = [[78, 196], [116, 104], [222, 84], [322, 158], [306, 236], [150, 258]].map(([x, y]) => FLOOR.reduce((a, b) => Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a))

function Hall({ a }: { a: Answers }) {
  const back = a.refunds || a.resale
  return <svg viewBox="0 0 440 356" className="rq-hall" role="img" aria-label={a.seats ? 'A hall from above with numbered seats. Ana and Ben both reach for seat 14C.' : 'A standing hall from above. Many buyers reach for one counter that says 212 places left.'}>
    <path d="M140 356 L154 306 Q220 286 286 306 L300 356 Z" className="rq-platform" /><text x="220" y="336" textAnchor="middle" className="rq-t2">Stage</text>
    <g className="rq-layer" data-on={a.seats}>
      {SEATS.map((s, i) => <rect key={i} x={-7.5} y={-6.5} width={15} height={13} rx={3.5} transform={`translate(${s.x} ${s.y}) rotate(${s.r})`} className={s.sold ? 'rq-seat sold' : 'rq-seat'} />)}
      <path d={`M96 312 Q120 246 ${C14.x - 34} ${C14.y + 11}`} className="rq-reach" stroke="var(--s1)" /><path d={`M344 312 Q320 246 ${C14.x + 34} ${C14.y + 11}`} className="rq-reach" stroke="var(--s2)" />
      <rect x={C14.x - 31} y={C14.y - 17} width={62} height={34} rx={8} className="rq-prize" /><text x={C14.x} y={C14.y + 6} textAnchor="middle" className="rq-t1">14C</text>
      <g data-on={back} className="rq-layer"><rect x={F7.x - 18} y={F7.y - 8} width={48} height={28} rx={6} className="rq-seat sold" /></g>
      <rect x={F7.x - 25} y={F7.y - 15} width={48} height={28} rx={6} className={back ? 'rq-returned' : 'rq-seat sold'} /><text x={F7.x - 1} y={F7.y + 4} textAnchor="middle" className="rq-t2 dark">{back ? 'free' : 'sold'}</text>
      {[['Ana', 96, 'var(--s1)'], ['Ben', 344, 'var(--s2)']].map(([n, x, c]) => <g key={n as string}><circle cx={x as number} cy={324} r={11} fill={c as string} /><text x={(x as number) + (n === 'Ana' ? -18 : 18)} y={329} textAnchor={n === 'Ana' ? 'end' : 'start'} className="rq-t1">{n}</text></g>)}
    </g>
    <g className="rq-layer" data-on={!a.seats}>
      {FLOOR.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={4.6} className="rq-dot" />)}
      {REACH.map((p, i) => <g key={i}><line x1={p.x} y1={p.y} x2={220 + (p.x - 220) * .3} y2={172 + (p.y - 172) * .3} className="rq-reach" stroke="var(--ink-2)" /><circle cx={p.x} cy={p.y} r={7.5} fill="var(--ink-2)" /></g>)}
      <rect x={158} y={138} width={124} height={68} rx={12} className="rq-prize" /><text x={220} y={170} textAnchor="middle" className="rq-t0">212</text><text x={220} y={191} textAnchor="middle" className="rq-t2 dark">places left</text>
      <g data-on={back} className="rq-layer"><rect x={F7.x - 66} y={F7.y - 76} width={118} height={30} rx={8} className="rq-returned" /><text x={F7.x - 9} y={F7.y - 56} textAnchor="middle" className="rq-t2 dark">1 returned</text></g>
    </g>
  </svg>
}

/** Everyone a huge on-sale would bring, always drawn in outline; the people who do arrive are filled in. */
function Crowd({ on }: { on: boolean }) {
  const [ref, w] = useWidth(700), h = 74
  const pts = useMemo(() => { const rand = rng(11), out: (Pt & { bot: boolean })[] = []
    for (let y = 7; y < h - 4; y += 10.5) for (let x = 6; x < w - 4; x += 10.5) if (rand() < .95) out.push({ x: x + rand() * 4 - 2, y: y + rand() * 3 - 1.5, bot: rand() < .13 })
    return out }, [w])
  const few = useMemo(() => new Set([[0, 6], [-24, 20], [22, 30], [-6, 44]].map(([dx, dy]) => pts.reduce((a, b) => Math.hypot(b.x - w / 2 - dx, b.y - h + dy) < Math.hypot(a.x - w / 2 - dx, a.y - h + dy) ? b : a))), [pts, w])
  return <div ref={ref} className="rq-crowd"><svg width={w} height={h} role="img" aria-label={on ? 'A dense crowd outside the site, some of them programs' : 'A few people arriving, in front of the outline of a much larger crowd'}>
    {pts.map((p, i) => on && p.bot ? <rect key={i} x={p.x - 3.6} y={p.y - 3.6} width={7.2} height={7.2} className="rq-bot" /> : <circle key={i} cx={p.x} cy={p.y} r={!on && few.has(p) ? 5 : 3.7} className={few.has(p) ? 'rq-dot here' : on ? 'rq-dot' : 'rq-dot ghost'} />)}
  </svg></div>
}

export function AnswersDecide() {
  const [a, setA] = useState<Answers>(LAUNCH), [pick, setPick] = useState<number | null>(null), [inList, setInList] = useState(false), [ref, width] = useWidth(860)
  const by = PROBLEMS.map(p => p.by(a)), count = by.filter(b => b.length).length
  const sel = pick !== null && by[pick].length ? pick : null, forcing = sel === null ? [] : by[sel], underRow = width < 620 && inList && sel !== null
  const changed = (Object.keys(LAUNCH) as Key[]).some(k => a[k] !== LAUNCH[k])
  const choose = (i: number, list: boolean) => { setPick(sel === i ? null : i); setInList(list) }
  const pin = (n: number, style?: CSSProperties) => by[n - 1].length > 0 && <button type="button" key={n} className="rq-pin" style={style} aria-pressed={sel === n - 1} aria-label={`Problem ${n}: ${PROBLEMS[n - 1].text}`} onClick={() => choose(n - 1, false)}>{n}</button>
  const answer = (k: Key | 'always') => k === 'always' ? 'any sale, whatever the answers' : QUESTIONS.find(x => x.key === k)!.because[a[k] ? 0 : 1]
  const why = sel !== null && <><b>{sel + 1}. {PROBLEMS[sel].text}.</b> Comes with {forcing.map(answer).join(', and also with ')}. Taken up in <LessonLink id={PROBLEMS[sel].lesson} />.</>
  return <Figure title="Five short answers decide which problems the design has" illustrative="A simplified picture; other problems exist"
    caption="Change numbered places to standing: the contest for one seat becomes a contest for one number. Then allow resale, and see what one “yes” adds to the count.">
    <div ref={ref} className="rq-cq">
    <p className="rq-request">“Build us a ticketing site.”</p>
    <div className="rq-questions">{QUESTIONS.map(q => <div key={q.key} data-lit={forcing.includes(q.key) || undefined}><Segmented label={q.ask} options={[{ value: 'y', label: q.yes }, { value: 'n', label: q.no }]} value={a[q.key] ? 'y' : 'n'} onChange={v => setA({ ...a, [q.key]: v === 'y' })} /></div>)}
      <div className="rq-back"><Button disabled={!changed} onClick={() => setA(LAUNCH)}>Balcony’s answers</Button></div></div>
    <p className="rq-count" aria-live="polite"><b>{count} of 9</b> problems are unavoidable</p>
    <div className="rq-outside"><p><b>The first minute.</b> {a.onsale ? <>Far more people than fit in the hall, and some of them are programs (<i />)</> : 'A few people at a time. The outline is the crowd that a huge on-sale would bring.'}</p><div className="rq-rel"><Crowd on={a.onsale} />{pin(8, { left: '36%', top: '50%' })}{a.onsale && pin(9, { left: '64%', top: '50%' })}</div></div>
    <div className="rq-page">
      <div className="rq-bar"><i /><i /><i /><span>Friday at Varley Hall</span></div>
      <div className="rq-in">
        <div className="rq-rel"><Hall a={a} />{pin(2, { left: '58.5%', top: '52%' })}{pin(3, { left: '64%', top: '38.5%' })}{pin(6, a.seats ? { left: '82.5%', top: '35%' } : { left: '89.5%', top: '20%' })}</div>
        <div className="rq-buy">
          <div className="rq-line"><span>{a.seats ? 'Seat 14C' : 'One standing place'}</span><b>{a.cards ? '£60' : 'Free'}</b></div>
          <div className="rq-rel"><div className="rq-pay">{a.cards ? 'Pay by card' : 'Reserve'}</div>{pin(4, { left: '100%', top: '0%' })}</div>
          <div className="rq-rel rq-ticket-wrap"><div className="rq-ticket"><span>Confirmed</span><b>{a.seats ? '14C' : 'Standing'}</b><span>Ticket sent by email</span></div>{pin(1, { left: '100%', top: '24%' })}{pin(5, { left: '100%', top: '76%' })}</div>
          <div className="rq-rel rq-layer" data-on={a.resale}><div className="rq-pass">Pass on this ticket</div>{pin(7, { left: '100%', top: '50%' })}{!a.onsale && pin(9, { left: '0%', top: '50%' })}</div>
        </div>
      </div>
    </div>
    <p className="rq-why" aria-live="polite">{!underRow && why || 'Select a problem to see which answer brings it, and which lesson deals with it.'}</p>
    <ol className="rq-problems">{PROBLEMS.map((p, i) => <li key={i}><button type="button" disabled={!by[i].length} aria-pressed={sel === i} onClick={() => choose(i, true)}><i>{i + 1}</i><span>{p.text}</span></button>{underRow && sel === i && <p className="rq-under" aria-live="polite">Comes with {forcing.map(answer).join(', and also with ')}. Taken up in <LessonLink id={p.lesson} />.</p>}</li>)}</ol>
    </div>
  </Figure>
}
