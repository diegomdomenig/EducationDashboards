import { useEffect, useMemo, useRef, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Button, Figure, Legend, prefersReducedMotion, rng, Segmented, useFrameLoop, useWidth } from '@/ui'
import './verifying.css'

type Meet = 'after' | 'random' | 'held'
type Guard = 'none' | 'update' | 'constraint'
/** Arrival times in ms within one second. `gap` is the time from reading that the seat is free to saving the hold. `double`: both got the hold and nothing refuses the second ticket. */
type Try = { ana: number; ben: number; double: boolean }
const N = 400, GAP = 5, SECOND = 1000
function attempts(meet: Meet, guard: Guard, seed: number): Try[] {
  const r = rng(seed)
  return Array.from({ length: N }, () => {
    let ana = r() * SECOND, ben = r() * SECOND
    if (meet === 'after') { ana *= .5; ben = ana + 60 + ben * (.94 - ana / SECOND) }
    // Both must have read "free": the second check comes before the first hold is saved. When held, nobody commits until both have checked.
    return { ana, ben, double: guard === 'none' && (meet === 'held' || Math.abs(ana - ben) < GAP) }
  })
}
const chanceOf = (meet: Meet, guard: Guard) => guard !== 'none' || meet === 'after' ? 0 : meet === 'held' ? 1 : 1 - (1 - GAP / SECOND) ** 2

/** One attempt under the microscope: milliseconds, with a cut where nothing happens. */
function Close({ t, meet, guard, width }: { t: Try; meet: Meet; guard: Guard; width: number }) {
  const first = t.ana <= t.ben ? 'ana' : 'ben', d = Math.abs(t.ana - t.ben), narrow = width < 560
  const left = narrow ? 44 : 64, right = narrow ? 92 : 150, W = width - left - right, held = meet === 'held', go = d + 2
  const end1 = held ? go + GAP : GAP, free2 = held || d < GAP, far = d > 11
  const spans: [number, number][] = far ? [[-1.5, 6.5], [d - 3, d + (held ? 8.5 : 7)]] : [[-1.5, Math.max(13, d + (held ? 8.5 : 7))]]
  const cutW = narrow ? 54 : 74, total = spans.reduce((s, [a, b]) => s + b - a, 0), px = (W - (far ? cutW : 0)) / total
  const x = (v: number) => { const [a, b] = spans[0]; return !far || v <= b ? left + (v - a) * px : left + (b - a) * px + cutW + (v - spans[1][0]) * px }
  const cut = far ? [x(spans[0][1]), x(spans[0][1]) + cutW] : null
  const H = 198, Y = { ana: 50, ben: 118 }, second = first === 'ana' ? 'ben' : 'ana'
  const TONE = { ana: 'var(--s1)', ben: 'var(--s2)' }, NAME = { ana: 'Ana', ben: 'Ben' }
  // When held, the first to arrive is taken to be the first to write.
  const reads = guard !== 'update'
  const bar = (who: 'ana' | 'ben', a: number, b: number, kind: 'work' | 'wait') => { const y = Y[who]; const seg = cut && x(a) < cut[0] && x(b) > cut[1] ? [[x(a), cut[0]], [cut[1], x(b)]] : [[x(a), x(b)]]; return seg.map(([p, q], i) => <rect key={`${who}${kind}${i}`} x={p} y={y - 9} width={Math.max(0, q - p)} height={18} rx={kind === 'work' ? 4 : 0} fill={kind === 'work' ? TONE[who] : 'url(#vr-hatch)'} opacity={kind === 'work' ? .9 : 1} />) }
  // Only the conditional update waits for the other's row. With the constraint both holds are saved, and the second ticket is refused later.
  const wait2 = guard === 'update' && free2, both = guard !== 'update' && free2, stops = !free2
  const end2 = stops ? d : both ? (held ? go + GAP : d + GAP) : end1
  const wins = (who: 'ana' | 'ben') => who === first || guard === 'none' && free2
  return <svg width={width} height={H} role="img" aria-label={`Enlarged attempt: the buyers arrive ${d.toFixed(0)} milliseconds apart. ${t.double ? 'Both get a ticket.' : both ? 'Both take the hold, and the second ticket is refused.' : 'One gets the hold and the ticket, the other is told that the seat is taken.'}`}>
    <defs><pattern id="vr-hatch" width={7} height={7} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width={7} height={7} fill="var(--sunken)" /><rect width={2.5} height={7} fill="var(--ink-3)" opacity={.6} /></pattern></defs>
    <rect x={x(0)} y={22} width={x(end1) - x(0)} height={134} className="vr-gap" data-bad={t.double} />
    <text x={x(0) + 6} y={16} className="vr-t">{held ? reads ? `${NAME[first]} has checked, not yet written` : `${NAME[first]} is held before the update` : `${NAME[first]}’s ${GAP} ms`}</text>
    {(['ana', 'ben'] as const).map(w => <text key={w} x={0} y={Y[w] + 5} className="vr-name">{NAME[w]}</text>)}
    {[spans[0], ...(far ? [spans[1]] : [])].map(([a, b], i) => <line key={i} x1={x(a)} x2={x(b)} y1={164} y2={164} stroke="var(--line-2)" />)}
    {held ? <>{bar(first, 0, go, 'wait')}{bar(first, go, go + GAP, 'work')}{bar(second, d, go, 'wait')}{bar(second, go, go + GAP, wait2 ? 'wait' : 'work')}</> : <>{bar(first, 0, GAP, 'work')}{!stops && bar(second, d, wait2 ? Math.max(end1, d + .4) : d + GAP, wait2 ? 'wait' : 'work')}</>}
    {cut && <g><rect x={cut[0]} y={20} width={cut[1] - cut[0]} height={150} fill="var(--surface)" /><line x1={cut[0]} x2={cut[0]} y1={22} y2={162} className="vr-cut" /><line x1={cut[1]} x2={cut[1]} y1={22} y2={162} className="vr-cut" /><text x={(cut[0] + cut[1]) / 2} y={84} textAnchor="middle" className="vr-t">{Math.round(d)} ms</text><text x={(cut[0] + cut[1]) / 2} y={100} textAnchor="middle" className="vr-t">apart</text></g>}
    {([[first, 0, 'free'], [second, d, free2 ? 'free' : 'taken']] as const).map(([w, v, says]) => <g key={w}><circle cx={x(v)} cy={Y[w]} r={7} fill="var(--surface)" stroke={TONE[w]} strokeWidth={3} />{reads && <text x={x(v)} y={Y[w] + 27} textAnchor="middle" className="vr-t">reads “{says}”</text>}</g>)}
    {(['ana', 'ben'] as const).map(w => { const ok = wins(w), e = w === first ? end1 : end2; return <g key={w}>{!reads && <text x={x(e)} y={Y[w] + 27} textAnchor="middle" className="vr-t">{ok ? 'changes 1 row' : 'changes 0 rows'}</text>}{(ok || both) && <circle cx={x(e)} cy={Y[w]} r={7} fill={TONE[w]} stroke="var(--surface)" strokeWidth={2} />}<text x={width - right + 14} y={Y[w] + 5} className="vr-end" data-bad={t.double}>{ok ? narrow ? 'Ticket' : 'Ticket for 14C' : narrow ? 'Refused' : both ? 'Ticket refused' : 'Already taken'}</text></g> })}
    {(far ? [0, GAP, Math.round(d)] : [0, 5, 10]).map(v => <g key={v} transform={`translate(${x(v)} 164)`}><line y2={5} stroke="var(--ink-3)" /><text y={20} textAnchor="middle" className="vr-t">{v}{v === 0 ? ' ms' : ''}</text></g>)}
  </svg>
}

export function RaceWall() {
  const [meet, setMeet] = useState<Meet>('random'), [guard, setGuard] = useState<Guard>('none'), [round, setRound] = useState(0), [shown, setShown] = useState(N), [picked, setPicked] = useState<number | null>(null)
  const all = useMemo(() => attempts(meet, guard, 19 + round), [meet, guard, round]), [box, measured] = useWidth(790), width = Math.max(240, measured), running = shown < N, part = useRef(0), pace = useRef(170)
  const loop = useFrameLoop(dt => { part.current += dt * pace.current; if (part.current >= 1) { const k = Math.floor(part.current); part.current -= k; setShown(s => Math.min(N, s + k)) } }, running)
  const firstBad = all.findIndex(t => t.double), sel = Math.min(picked ?? (firstBad < 0 ? 0 : firstBad), N - 1), bad = all.slice(0, shown).filter(t => t.double).length, p = chanceOf(meet, guard)
  const cols = width < 560 ? 16 : 25, rows = N / cols, cw = width / cols, ch = width < 560 ? 17 : 21, mark = (v: number) => 4 + v / SECOND * (cw - (meet === 'held' ? 15 : 10))
  useEffect(() => setPicked(null), [meet, guard, round])
  const refill = (perSecond: number) => { if (prefersReducedMotion()) return; pace.current = perSecond; part.current = 0; setShown(0) }
  const held = meet === 'held', release = cw - 6
  const need = p === 0 ? 'never' : p === 1 ? '1' : String(Math.ceil(Math.log(.05) / Math.log(1 - p)))
  return <Figure title="The same fault, tested 400 times" illustrative="Simulated in your browser"
    caption="Change how the buyers meet and watch the wall. Then hold them together and add a protection: every attempt now ends with one sale and one refusal. Select any cell to enlarge it above."
    controls={<><Segmented label="How the buyers meet" value={meet} onChange={v => { if (v === meet) return; setMeet(v); refill(400) }} options={[{ value: 'after', label: 'One after the other' }, { value: 'random', label: 'Random within a second' }, { value: 'held', label: 'Held, then released together' }]} />
      <Segmented label="What protects the seat" value={guard} onChange={setGuard} options={[{ value: 'none', label: 'Nothing' }, { value: 'update', label: 'Conditional update' }, { value: 'constraint', label: 'Constraint' }]} /></>}>
    <div ref={box} className="vr"><div ref={loop}>
      <p className="vr-head">Attempt {sel + 1}, enlarged: taking the hold, and how each purchase ends</p>
      <Close t={all[sel]} meet={meet} guard={guard} width={width} />
      <div className="vr-top"><p><b data-bad={bad > 0}>{bad} of {shown}</b> attempts sold 14C twice</p>
        <Button onClick={() => { setRound(r => r + 1); refill(170) }} disabled={running}><RefreshCw size={15} />Run 400 more</Button></div>
      <svg className="vr-wall" width={width} height={rows * ch} role="application" tabIndex={0} aria-label={`Wall of 400 attempts, ${bad} with a double sale. Attempt ${sel + 1} selected. Use the arrow keys to select another.`}
        onClick={e => { const r = e.currentTarget.getBoundingClientRect(), i = Math.floor((e.clientY - r.top) / ch) * cols + Math.floor((e.clientX - r.left) / cw); if (i >= 0 && i < N) setPicked(i) }}
        onKeyDown={e => { const k = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key]; if (k) { e.preventDefault(); setPicked(Math.max(0, Math.min(N - 1, sel + k))) } }}>
        {all.slice(0, shown).map((t, i) => <g key={i} transform={`translate(${i % cols * cw} ${Math.floor(i / cols) * ch})`}>
          <rect x={1} y={1} width={cw - 2} height={ch - 2} rx={3} className="vr-cell" data-bad={t.double} />
          <rect x={mark(t.ana)} y={4} width={2.5} height={ch / 2 - 4} fill={t.double ? 'var(--surface)' : 'var(--s1)'} /><rect x={mark(t.ben)} y={ch / 2} width={2.5} height={ch / 2 - 4} fill={t.double ? 'var(--surface)' : 'var(--s2)'} />
          {held && <><path d={`M${mark(t.ana) + 2} ${ch / 4 + 2}H${release}M${mark(t.ben) + 2} ${ch * .75 - 2}H${release}`} stroke={t.double ? 'var(--surface)' : 'var(--ink-3)'} strokeWidth={1} opacity={.5} /><path d={`M${release} 4V${ch - 4}`} stroke={t.double ? 'var(--surface)' : 'var(--ink-2)'} strokeWidth={2} /></>}
        </g>)}
        <rect x={sel % cols * cw} y={Math.floor(sel / cols) * ch} width={cw} height={ch} rx={4} fill="none" stroke="var(--ink)" strokeWidth={2} />
      </svg>
      <div className="vr-foot"><Legend items={[{ label: 'Ana arrives', color: 'var(--s1)' }, { label: 'Ben arrives', color: 'var(--s2)' }, { label: 'seat sold twice', color: 'var(--bad)' }]} />
        <dl><div><dt>Chance that one attempt shows it</dt><dd>{p === 0 ? '0%' : p === 1 ? '100%' : `${(100 * p).toFixed(1)}%`}</dd></div><div><dt>Attempts for a 95% chance to see it</dt><dd>{need}</dd></div></dl></div>
    </div></div>
  </Figure>
}
