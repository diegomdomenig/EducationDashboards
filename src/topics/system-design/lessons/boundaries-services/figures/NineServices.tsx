import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Button, Figure, Segmented, Slider, prefersReducedMotion, useWidth } from '@/ui'
import './boundaries.css'

const PARTS = [
  { id: 'Events', asks: 'on sale?', short: 'on sale?', says: 'The show is on sale.' },
  { id: 'Pricing', asks: 'how much?', short: 'price?', says: 'The amount is £57.' },
  { id: 'Holds', asks: 'still hers?', short: 'hers?', says: '14C is still kept for Ana.' },
  { id: 'Payments', asks: 'reserve £57', short: '£57', says: '£57 is reserved on her card.' },
  { id: 'Seats', asks: 'mark sold', short: 'mark sold', says: '' },
] as const
const ALL = [0, 1, 2, 3, 4], ANG = ALL.map(i => (-90 + 72 * i) * Math.PI / 180)
const MIN = 43200, SEATS = 4, HOLDS = 2, WRITE = 5, END = 6

/** Each part's distance from the main program, 0 (inside) to 1 (apart), eased towards its target. */
function useApart(apart: number[]) {
  const [v, setV] = useState(() => ALL.map(i => +apart.includes(i))), now = useRef(v), key = ALL.map(i => +apart.includes(i)).join('')
  useEffect(() => {
    const to = [...key].map(Number), from = now.current, put = (x: number[]) => { now.current = x; setV(x) }
    if (from.join('') === key) return
    if (prefersReducedMotion()) return put(to)
    let raf = 0; const t0 = performance.now()
    const tick = (t: number) => { const p = Math.min(1, Math.max(0, (t - t0) / 550)), e = 1 - (1 - p) ** 3; put(p === 1 ? to : from.map((f, i) => f + (to[i] - f) * e)); if (p < 1) raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [key])
  return v
}

export function NineServices() {
  const [apart, setApart] = useState<number[]>(ALL), [step, setStep] = useState(-1), [one, setOne] = useState(99.9)
  const [ref, W] = useWidth(790), small = W < 560, size = small ? 78 : 98, a = useApart(apart)
  useEffect(() => { if (step < 0 || step >= END) return; const t = setTimeout(() => setStep(step + 1), step < SEATS ? 420 : 850); return () => clearTimeout(t) }, [step])
  const crash = step === END, playing = step >= 0 && !crash
  const near = small ? [84, 98] : [126, 114], far = [Math.min(286, (W - size) / 2 / .951), small ? 170 : 178]
  const H = far[1] * 1.81 + size + 16, cx = W / 2, cy = far[1] + size / 2 + 6, R = size / 2 + 13
  const at = (i: number, r: number[]) => [Math.cos(ANG[i]) * r[0], Math.sin(ANG[i]) * r[1]]
  const pos = ALL.map(i => at(i, [0, 1].map(k => near[k] + (far[k] - near[k]) * a[i])))
  const ring = small ? 72 : 96, arc = (i: number) => { const p = (d: number) => `${cx + ring * Math.cos(ANG[i] + d)} ${cy + ring * Math.sin(ANG[i] + d)}`; return `M${p(-.58)}A${ring} ${ring} 0 0 1 ${p(.58)}` }
  const n = apart.length, up = (n === 5 ? .999 : one / 100) * .999 ** n, lost = Math.round((1 - up) * MIN)
  const sale = !apart.includes(SEATS), hold = sale && !apart.includes(HOLDS), tx = sale ? hold ? [SEATS, HOLDS] : [SEATS] : []
  const change = (next: number[]) => { setStep(-1); setApart(next) }
  const word = (i: number) => {
    const inside = !apart.includes(i)
    if (crash && inside) return i === SEATS ? 'undone' : 'stopped'
    if (i === SEATS && (crash || step > SEATS)) return sale ? 'not final yet' : '14C is sold'
    return small ? PARTS[i].short : PARTS[i].asks
  }
  const [head, text] = crash
    ? sale ? ['No stranded seat', 'The program stopped, and the database undid the whole transaction. 14C is still on hold for Ana and £57 is still reserved, so a worker can finish the purchase from its stored progress.']
      : ['14C is sold, and nobody owns it', 'Seats had already saved its change. The order was never written. £57 is still reserved on Ana’s card.']
    : step === WRITE ? ['Orders: writing the order …', 'This is the last write of the purchase.']
      : step === SEATS ? ['5. Seats', sale ? 'Marks 14C sold, inside a transaction that is still open.' : 'Marks 14C sold, and saves it in its own database.']
        : playing ? [`${step + 1}. ${PARTS[step].id}`, PARTS[step].says]
          : [sale ? hold ? 'Both promises kept' : 'One promise lost' : 'Two promises lost', !sale ? 'Seats and Orders have separate databases, so no ordinary transaction covers both.' : hold ? 'Seats, Holds and Orders share one database, so one transaction covers them all.' : 'Holds has its own database, so the hold can end a moment before the seat is sold.']

  return <Figure title="One purchase, in six programs or in one" illustrative="Illustrative; the minutes are computed"
    caption="Crash the agent’s plan, then crash one main program, and compare what is left. The slider can make either design lose fewer minutes, but no setting of it brings a lost promise back."
    controls={<><Segmented<string> label="Arrangement" options={[{ value: 'plan', label: 'Agent’s plan' }, { value: 'one', label: 'One main program' }]} value={n === 5 ? 'plan' : n === 0 ? 'one' : 'mixed'} onChange={v => change(v === 'plan' ? ALL : [])} />
      <Button primary className="bs-crash" onClick={() => setStep(step >= 0 ? -1 : prefersReducedMotion() ? END : 0)}>{step >= 0 ? 'Undo the crash' : 'Crash before the order is written'}</Button></>}>
    <div ref={ref} className="bs-net" data-crash={crash || undefined} style={{ height: H, ['--size' as string]: `${size}px` }}>
      <svg width={W} height={H} aria-hidden>
        <defs><pattern id="bs-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" className="hb" /><rect width="2.5" height="7" className="hl" /></pattern></defs>
        {ALL.map(i => a[i] > 0 && <path key={i} opacity={a[i] ** 2} d={arc(i)} stroke="url(#bs-hatch)" strokeWidth={small ? 20 : 30} fill="none" />)}
        <g transform={`translate(${cx} ${cy})`}>
          <g className="bs-blob"><circle r={R + ((small ? 92 : 120) - R) * (1 - Math.max(...a))} />{ALL.map(i => { const k = 1 - a[i], [x, y] = at(i, near).map(v => v * k); return k > 0 && <g key={i}><circle cx={x} cy={y} r={R} /><line x2={x} y2={y} strokeWidth={size * .8} /></g> })}</g>
          {tx.length > 0 && <g className="bs-tx" strokeLinecap="round" opacity={1 - Math.max(...tx.map(i => a[i]))}>{[['o', 15], ['f', 11.5]].map(([c, w]) => tx.map(i => <line key={`${c}${i}`} className={`${c}`} x2={pos[i][0]} y2={pos[i][1]} strokeWidth={size + +w} />))}</g>}
        </g>
        {ALL.map(i => { const [dx, dy] = pos[i], L = Math.hypot(dx, dy), e = L - size / 2
          return a[i] > 0 && <g key={i} opacity={a[i] ** 2}><g transform={`translate(${cx} ${cy}) rotate(${Math.atan2(dy, dx) * 180 / Math.PI})`}><line x1={R} x2={Math.max(R, e)} className="bs-call" /></g></g> })}
        {step >= 0 && step <= SEATS && <circle key={step} className="bs-go" cx={cx} cy={cy} r={7} style={{ ['--dx' as string]: `${pos[step][0]}px`, ['--dy' as string]: `${pos[step][1]}px` }} />}
      </svg>
      <div className="bs-hub" style={{ left: cx, top: cy }}><b>Orders</b><span>{crash ? 'stopped' : step === WRITE ? 'writing …' : 'order, ticket'}</span></div>
      {PARTS.map((p, i) => { const out = apart.includes(i)
        return <button type="button" key={p.id} className="bs-part" data-apart={out || undefined} data-now={step === i || undefined} data-done={(step > i) || undefined} data-down={(crash && !out) || undefined} data-hurt={(out && i === SEATS && step > SEATS) || undefined} aria-pressed={out} aria-label={`${p.id}: ${out ? 'separate service' : 'inside the main program'}. Tap to move.`} style={{ left: cx + pos[i][0], top: cy + pos[i][1] } as CSSProperties} onClick={() => change(out ? apart.filter(x => x !== i) : [...apart, i])}>
          <em>{i + 1}</em><b>{p.id}</b><span>{word(i)}</span></button> })}
    </div>
    <p className="bs-key"><span><i className="in" />one program</span><span><i className="tx" />one transaction</span><span><i className="hatch" />network</span><span>Not needed during the purchase: Notifications, Search, Activity</span></p>
    <div className={`bs-after ${crash && !sale ? 'bad' : ''}`} aria-live={playing ? 'off' : 'polite'}><b>{head}</b>{text}</div>
    <ul className="bs-promises">
      <li data-kept={sale}><i />Seat sold and order written together<b>{sale ? 'kept' : 'lost'}</b></li>
      <li data-kept={hold}><i />Seat sold only while the hold lasts<b>{hold ? 'kept' : 'lost'}</b></li>
    </ul>
    <div className="bs-foot"><dl><div><dt>failed purchases in 30 days</dt><dd>{lost} min</dd></div><div><dt>added by the calls</dt><dd>{n} ms</dd></div></dl>
      <div className="bs-assume"><fieldset disabled={n === 5}><Slider label="The main program works" min={99} max={99.95} step={.05} value={one} onChange={v => setOne(Math.round(v * 100) / 100)} format={v => `${v.toFixed(2)}% of the time`} /></fieldset>
        <div className="bs-tie-at">{n === 0 ? <span>99.40%: 259 min, like the plan</span> : n === 5 && 'Applies once a part joins the main program.'}</div><p>Each separate service: 99.9%, failing independently. 1 ms per call.</p></div></div>
  </Figure>
}
