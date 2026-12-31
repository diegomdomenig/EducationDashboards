import { useMemo, useState, type PointerEvent } from 'react'
import { Figure, Legend, Player, prefersReducedMotion, Slider, Toggle, useFrameLoop, useWidth } from '@/ui'
import './transactions.css'

const N = 60, WORK = .01, END = 60
const secs = (s: number) => s < .1 ? `${Math.round(s * 1000)} ms` : s < 10 ? `${+s.toFixed(1)} s` : `${Math.round(s)} s`

/** One order arrives each second. Only one transaction can hold the row, first come first served. */
function run(call: number, outside: boolean) {
  const hold = WORK + (outside ? 0 : call); let free = 0
  return Array.from({ length: N }, (_, i) => { const start = Math.max(i, free), end = start + hold; free = end; return { arrive: i, start, end, paid: outside ? end + call : end } })
}

export function OneRow() {
  const [call, setCall] = useState(2), [outside, setOutside] = useState(false), [t, setT] = useState(END), [playing, setPlaying] = useState(false), [box, width] = useWidth(790)
  const orders = useMemo(() => run(call, outside), [call, outside])
  const loop = useFrameLoop<HTMLDivElement>(dt => setT(v => { const n = Math.min(END, v + dt * 6); if (n >= END) setPlaying(false); return n }), playing)
  const play = (p: boolean) => { if (p && prefersReducedMotion()) { setT(END); return } if (p && t >= END) setT(0); setPlaying(p) }
  const here = orders.filter(o => o.arrive < t), waiting = here.filter(o => o.start > t), holder = here.find(o => o.start <= t && o.end > t), done = here.filter(o => o.end <= t).length
  const longest = here.length ? Math.max(...here.map(o => Math.min(t, o.start) - o.arrive)) : 0
  const narrow = width < 560, L = narrow ? 50 : 58, R = 14, TOP = 12, H = narrow ? 300 : 330, w = Math.max(200, width - L - R), x = (s: number) => L + s / END * w, y = (i: number) => TOP + i / N * H, rh = H / N
  const seek = (e: PointerEvent<SVGSVGElement>) => { if (e.type === 'pointermove' && !e.buttons) return; const r = e.currentTarget.getBoundingClientRect(); setPlaying(false); setT(Math.max(0, Math.min(END, (e.clientX - r.left - L) / w * END))) }
  const wedge = waiting.length > 3
  return <Figure title="Sixty orders for one row" illustrative="Computed; one order a second, 10 ms of database work each"
    caption="Each line is one order, from the moment it arrives. Shorten the payment call, then move it out of the transaction. The database work stays at 10 ms throughout; only the time the row is held changes."
    controls={<><Slider label="The payment call takes" value={call} min={0} max={10} step={.5} format={v => `${v} s`} onChange={setCall} /><Toggle label="Make the call outside the transaction" checked={outside} onChange={setOutside} /><Player playing={playing} onPlaying={play} /></>}>
    <div ref={loop}><div ref={box}>
      <div className="to-scene" aria-hidden>
        <div className="to-line"><div>{waiting.map(o => <i key={o.arrive} />)}</div><span>{waiting.length ? `${waiting.length} waiting, the first for ${secs(t - waiting[0].arrive)}` : 'nobody waiting'}</span></div>
        <div className={`to-row ${holder ? 'held' : ''}`}><span><code>places_left</code> <b>{300 - done}</b></span><em>{holder ? `held by order ${holder.arrive + 1}` : 'free'}</em></div>
        <div className="to-done"><b>{done}</b><span>done with the row</span></div>
      </div>
      <svg className="to-plot" width={width} height={TOP + H + 44} onPointerDown={seek} onPointerMove={seek} role="img" aria-label={`After ${Math.round(t)} seconds: ${done} orders have finished with the row, ${waiting.length} are waiting, ${longest ? `longest wait ${secs(longest)}` : 'nobody has had to wait'}.`}>
        {[0, 10, 20, 30, 40, 50, 60].map(s => <g key={s}><path className="grid" d={`M${x(s)} ${TOP}V${TOP + H}`} /><text className="tick" x={x(s)} y={TOP + H + 18} textAnchor="middle">{s}</text></g>)}
        <text className="axis-label" x={L + w / 2} y={TOP + H + 38} textAnchor="middle">Seconds since the sale opened</text>
        {[1, 20, 40, 60].map(n => <text key={n} className="tick" x={L - 8} y={y(n - .5) + 4} textAnchor="end">{n === 1 ? 'order 1' : n}</text>)}
        {here.map(o => { const s = Math.min(t, o.start), e = Math.min(t, o.end), p = Math.min(t, o.paid), yy = y(o.arrive) + .5, h = rh - 1
          return <g key={o.arrive}>{s > o.arrive && <rect x={x(o.arrive)} y={yy} width={x(s) - x(o.arrive)} height={h} fill="var(--neutral)" />}
            {outside && p > o.end && <rect x={x(o.end)} y={yy} width={x(p) - x(o.end)} height={h} fill="var(--s3)" opacity={.55} />}
            {o.start < t && <rect x={x(o.start)} y={yy} width={Math.max(2.5, x(e) - x(o.start))} height={h} fill="var(--s1)" />}</g> })}
        {wedge && t > 30 && <text className="mark-label" x={x(t) - 10} y={y(here.length * .5 + (waiting[0]?.arrive ?? 0) * .5) + 4} textAnchor="end">waiting</text>}
        <path d={`M${x(t)} ${TOP - 6}V${TOP + H}`} stroke="var(--ink)" strokeWidth={1.5} /><circle cx={x(t)} cy={TOP - 6} r={5} fill="var(--ink)" />
      </svg>
      <Legend items={[{ label: 'waiting for the row', color: 'var(--neutral)' }, { label: 'holding the row', color: 'var(--s1)' }, ...outside ? [{ label: 'paying, row already free', color: 'var(--s3)' }] : []]} />
      <p className="to-note" aria-live="polite">{outside ? 'The place is now taken before the card has been charged. If the card is refused, somebody has to give the place back.' : call ? `Each order holds the row for ${(call + WORK).toFixed(2)} s, so at most ${Math.floor(60 / (call + WORK))} a minute can pass. 60 arrive.` : 'Each order holds the row for 10 ms and is gone long before the next arrives.'}</p>
    </div></div>
  </Figure>
}
