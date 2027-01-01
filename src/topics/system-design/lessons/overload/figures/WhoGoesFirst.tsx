import { useState } from 'react'
import { Figure, Slider, useWidth } from '@/ui'
import './overload.css'

/** share of the arriving work, in order of importance (illustrative) */
const KINDS = [{ name: 'Health checks', part: .01 }, { name: 'Purchases', part: .09 }, { name: 'Pages inside', part: .5 }, { name: 'New visits', part: .4 }]
const FULL = 250, BAR = 50, pct = (v: number) => `${v > 0 && v < .01 ? '<1' : Math.round(v * 100)}%`
type Part = { name: string; from: number; asks: number; share: number }

/** One bar on the common scale. In every kind the served part comes first and the refused part is hatched. */
function Load({ parts, w, y, title }: { parts: Part[]; w: number; y: number; title: string }) {
  const x = (v: number) => v / FULL * w, room = w < 520 ? w / 4 : 124, size = w < 520 ? 12 : 14, top = y + 28, low = top + BAR
  // labels start under their own part where there is room, and are pushed apart where there is not
  let free = 0
  const at = parts.map((p, i) => { const v = Math.min(Math.max(x(p.from), free), w - (parts.length - i) * room + (i ? 8 : 0)); free = v + room + (i ? 0 : 8); return v })
  return <g>
    <text x={0} y={y + 14} className="ov-title">{title}</text>
    {parts.map((p, i) => { const a = x(p.from), full = Math.max(2, x(p.asks) - 2), ok = full * p.share, mid = a + Math.min(full / 2, 7)
      return <g key={p.name}>
        <rect x={a} y={top} width={full} height={BAR} fill="url(#ov-refused)" /><rect x={a} y={top} width={ok} height={BAR} fill="var(--s1)" />
        <path d={`M${mid} ${low + 3}V${low + 8}L${at[i] + 4} ${low + 18}V${low + 23}`} fill="none" stroke="var(--ink-3)" />
        <text x={at[i]} y={low + 38} style={{ fontSize: size }} className="ov-kind">{p.name}</text>
        <text x={at[i]} y={low + 58} className="ov-share">{pct(p.share)}</text></g> })}
  </g>
}

export function WhoGoesFirst() {
  const [load, setLoad] = useState(160), [ref, w] = useWidth(), even = Math.min(1, 100 / load)
  let room = 100, from = 0
  const order = KINDS.map(k => { const asks = k.part * load, gets = Math.min(asks, room), p = { name: k.name, from, asks, share: gets / asks }; room -= gets; from += asks; return p })
  const random = order.map(p => ({ ...p, share: even })), line = 100 / FULL * w, second = 196, H = second + 28 + BAR
  return <Figure title="Who bears the shortage" illustrative
    controls={<Slider label="Work arriving, against what can be done" value={load} min={60} max={FULL} step={5} format={v => `${v}%`} onChange={setLoad} />}
    caption="Raise the load slowly. With an order, new visits carry the whole shortage up to 167%, and purchases are safe throughout. Without one, every kind loses the same share, purchases and health checks included.">
    <div ref={ref}><svg width={w} height={H + 64} style={{ display: 'block' }} role="img" aria-label={`At ${load}% load. In order: ${order.map(p => `${p.name} ${pct(p.share)} served`).join(', ')}. At random: every kind ${pct(even)}.`}>
      <defs><pattern id="ov-refused" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="color-mix(in oklab, var(--bad) 14%, var(--surface))" /><rect width="2" height="7" fill="var(--bad)" /></pattern></defs>
      <Load parts={order} w={w} y={22} title={w < 520 ? 'In order' : 'In order of importance'} /><Load parts={random} w={w} y={second} title="At random" />
      <text x={line} y={12} textAnchor="middle" className="ov-limit">what can be done, 100%</text>
      {[22, second].map(y => <path key={y} d={`M${line} ${y === 22 ? 18 : y + 20}V${y + 28 + BAR + 6}`} stroke="var(--ink)" strokeWidth="2.5" />)}
    </svg></div>
    <div className="ov-foot"><span><i className="yes" />served</span><span><i className="no" />refused</span><span>The percentage is the share served.</span></div>
  </Figure>
}
