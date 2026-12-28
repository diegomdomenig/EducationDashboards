import { useId, useMemo, useRef, useState } from 'react'
import { Button, Figure, Plot, Slider, prefersReducedMotion, rng, useFrameLoop, useWidth } from '@/ui'
import './ts.css'

const MODEL = { label: 'measured for this lesson from Qwen2.5 1.5B base, December 2026', url: 'https://huggingface.co/Qwen/Qwen2.5-1.5B' }
const FIRST = [0, .3908, .3671, .2092, .0210, .0023, .0033, .0005, .0020, .0038]
const SECOND: Record<number, number[]> = {
  1: [.0024, .0011, .0174, .0134, .0028, .0051, .0380, .0066, .9071, .0059],
  2: [.0659, .0116, .0143, .0032, .8283, .0192, .0071, .0149, .0321, .0028],
  3: [.0674, .0168, .5305, .0103, .0028, .0058, .3534, .0027, .0069, .0029],
}
/** Temperature first, then top-p, as sampling code usually does. */
function reshape(p: number[], T: number, top: number) {
  const max = Math.max(...p)
  let q = p.map(v => T === 0 ? +(v === max) : v ? Math.exp(Math.log(v / max) / T) : 0)
  const norm = () => { const s = q.reduce((a, b) => a + b, 0); q = q.map(v => v / s) }
  norm(); let cum = 0
  for (const i of q.map((_, i) => i).sort((a, b) => q[b] - q[a])) { if (cum >= top - 1e-9) q[i] = 0; else cum += q[i] }
  norm(); return q
}
const LEAVES = [{ d: 1, s: 8 }, { d: 1 }, { d: 2, s: 4 }, { d: 2 }, { d: 3, s: 2 }, { d: 3, s: 6 }, { d: 3 }, { d: 4 }] as { d: number; s?: number }[]
const HUE = ['var(--s2)', '', 'var(--good)']
function leaves(T: number, top: number) {
  const f = reshape(FIRST, T, top), sec = [1, 2, 3].map(d => reshape(SECOND[d], T, top))
  const named = (d: number) => LEAVES.reduce((a, l) => a + (l.d === d && l.s !== undefined ? sec[d - 1][l.s] : 0), 0)
  return LEAVES.map(l => l.d === 4 ? f.slice(4).reduce((a, b) => a + b, 0) : f[l.d] * (l.s !== undefined ? sec[l.d - 1][l.s] : Math.max(0, 1 - named(l.d))))
}
const pct = (v: number) => v === 0 ? '0' : v < .005 ? '<1%' : v > .995 && v < 1 ? '>99%' : `${Math.round(100 * v)}%`

const GAP = 17, H = 474, TOP = 26, K = 296
type Drop = { leaf: number; v: number; at: number; dur: number }
/** share of a flight spent before, and up to the end of, the pause at the first digit */
const HALT = [.38, .6]
const digitOf = (d: number) => d === 4 ? '4–9' : String(d)
/** `cut` shows the first-digit distribution before top-p at the root, and the T = 1 size of 18 and 24 as dashed outlines. */
function River({ p, drops = [], now = 0, tally, cut }: { p: number[]; drops?: Drop[]; now?: number; tally?: boolean; cut?: { pre: number[]; kept: boolean[]; top: number } }) {
  const [ref, W] = useWidth(780), small = W < 520, uid = useId()
  const label = small ? 78 : 104, right = label + (tally ? small ? 46 : 150 : 0), rw = cut ? small ? 20 : 26 : 8, x0 = cut ? small ? 34 : 42 : 6, x2 = W - right, x1 = Math.round(x0 + (x2 - x0) * .43), nw = small ? 32 : 46
  const star = (i: number) => i === 0 || i === 2, alive = (i: number) => p[i] > .0005
  const slot = (i: number) => cut && star(i) ? Math.max(p[i], BASE[i]) * K : p[i] * K
  const shown = LEAVES.map((_, i) => i).filter(i => alive(i) || (cut && star(i))), gone = cut ? LEAVES.map((_, i) => i).filter(i => !shown.includes(i)) : []
  let y = TOP; const leaf = p.map((v, i) => { if (!shown.includes(i)) return y; const t = y + (slot(i) - v * K) / 2; y += slot(i) + GAP; return t })
  const nodes = [1, 2, 3, 4].flatMap(d => {
    const is = shown.filter(i => LEAVES[i].d === d); if (!is.length) return []
    const v = is.reduce((s, i) => s + p[i], 0), c = is.reduce((s, i) => s + leaf[i] + p[i] * K / 2, 0) / is.length
    const lo = leaf[is[0]] + p[is[0]] * K / 2, hi = leaf[is.at(-1)!] + p[is.at(-1)!] * K / 2
    const mid = is.length > 1 ? (leaf[is[0]] + leaf[is.at(-1)!] + p[is.at(-1)!] * K) / 2 : c
    return [{ d, is, v, h: v * K, y: Math.max(lo - v * K, Math.min(hi, mid - v * K / 2)) }]
  })
  // first digits at the root: probability before the cut, of which `keep` survives
  const pre = [1, 2, 3, 4].map(d => {
    const own = (_: number, i: number) => d === 4 ? i >= 4 : i === d
    if (!cut) { const v = p.reduce((s, q, i) => LEAVES[i].d === d ? s + q : s, 0); return { d, v, keep: v } }
    return { d, v: cut.pre.filter(own).reduce((a, b) => a + b, 0), keep: cut.pre.map((q, i) => cut.kept[i] ? q : 0).filter(own).reduce((a, b) => a + b, 0) }
  })
  const root0 = TOP + 44; let r = root0
  const root = pre.map(q => { const t = r; r += q.v * K; return t })
  const mid = p.map((_, i) => { const n = nodes.find(n => n.is.includes(i)); return n ? n.y + n.is.filter(j => j < i).reduce((s, j) => s + p[j], 0) * K : 0 })
  const band = (xa: number, ya: number, ha: number, xb: number, yb: number, hb: number) => { const m = (xa + xb) / 2; return `M${xa} ${ya}C${m} ${ya} ${m} ${yb} ${xb} ${yb}V${yb + hb}C${m} ${yb + hb} ${m} ${ya + ha} ${xa} ${ya + ha}Z` }
  const ease = (a: number, b: number, s: number) => { let u = s; for (let i = 0; i < 6; i++) u -= (1.5 * u * (1 - u) ** 2 + 1.5 * u * u * (1 - u) + u ** 3 - s) / (1.5 * (1 - u) ** 2 + 1.5 * u * u + .001); return a + (b - a) * (3 * u * u * (1 - u) + u ** 3) }
  const place = (d: Drop, s: number): [number, number] | null => {
    const off = (.15 + .7 * d.v) * p[d.leaf] * K, n = nodes.find(n => n.is.includes(d.leaf))!, start = root[n.d - 1] + mid[d.leaf] - n.y
    if (s < HALT[0]) { const u = s / HALT[0]; return [x0 + rw + u * (x1 - x0 - rw), off + ease(start, mid[d.leaf], u)] }
    if (s < HALT[1]) return null
    const u = (s - HALT[1]) / (1 - HALT[1]); return [x1 + nw + u * (x2 - x1 - nw), off + ease(mid[d.leaf], leaf[d.leaf], u)]
  }
  const pitch = small ? 7 : 11, per = Math.floor((right - label) / pitch), seen = LEAVES.map(() => 0), last = drops.length - 1
  const phase = (d: Drop) => (now - d.at) / d.dur, landed = drops.filter(d => phase(d) >= 1), solo = drops.at(-1)
  const lit = solo && solo.dur > 2 && phase(solo) >= HALT[0] && phase(solo) < HALT[1] ? LEAVES[solo.leaf].d : 0
  const line = cut ? root0 + cut.top * K : 0
  return <div className="ts-river" ref={ref}><svg width={W} height={H} role="img" aria-label={LEAVES.map((l, i) => `${l.s === undefined ? `other answers from ${l.d}` : `${l.d}${l.s}`}: ${pct(p[i])}`).join(', ')}>
    <defs><pattern id={uid} width={6} height={6} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width={6} height={6} fill="var(--surface)" /><line x1={0} x2={0} y1={0} y2={6} stroke="var(--ink-3)" strokeWidth={2.4} /></pattern></defs>
    <text className="ts-cap" x={x1 + nw / 2} y={12} textAnchor="middle">first digit</text>{!small && <text className="ts-cap" x={(x1 + nw + x2) / 2} y={12} textAnchor="middle">second digit</text>}<text className="ts-cap" x={x2 + 10} y={12}>answer</text>{tally && <text className="ts-cap" x={x2 + label} y={12}>draws</text>}
    {nodes.map(n => alive(n.is[0]) || n.v > .0005 ? <path key={n.d} d={band(x0 + rw, root[n.d - 1], pre[n.d - 1].keep * K, x1, n.y, n.h)} fill="var(--neutral)" fillOpacity={.5} /> : null)}
    {shown.map(i => alive(i) && <path key={i} d={band(x1 + nw, mid[i], p[i] * K, x2, leaf[i], p[i] * K)} fill={HUE[i] || 'var(--neutral)'} fillOpacity={HUE[i] ? .82 : .75} />)}
    {cut && [0, 2].map(i => { const h = BASE[i] * K, c = leaf[i] + p[i] * K / 2, m = alive(i) ? mid[i] + p[i] * K / 2 : c; return Math.abs(p[i] - BASE[i]) > .004 && <path key={i} d={band(x1 + nw, m - h / 2, h, x2, c - h / 2, h)} fill="none" stroke="var(--ink-2)" strokeWidth={1.5} strokeDasharray="5 4" /> })}
    {cut ? <g>{pre.map((q, j) => <g key={q.d}>
        <rect x={x0} y={root[j]} width={rw} height={Math.max(0, q.keep * K - 1.5)} fill="var(--ink-2)" />
        {q.v - q.keep > .001 && <rect x={x0 + .5} y={root[j] + q.keep * K} width={rw - 1} height={Math.max(1, (q.v - q.keep) * K - 1.5)} fill={`url(#${uid})`} stroke="var(--ink-3)" />}
        {q.v * K > 26 && q.keep > 0 && <text x={x0 + rw / 2} y={root[j] + q.v * K / 2 + 5} textAnchor="middle" style={{ font: '650 14px var(--sans)', fill: 'var(--surface)' }}>{digitOf(q.d)}</text>}</g>)}
        {cut.top < 1 && <><line x1={x0 - 6} x2={x0 + rw + 8} y1={line} y2={line} stroke="var(--accent)" strokeWidth={3} /><text className="ts-cap" x={x0 - 9} y={line + 5} textAnchor="end" style={{ fill: 'var(--ink)', fontWeight: 650 }}>{cut.top.toFixed(2)}</text></>}</g>
      : <rect x={x0} y={root0} width={rw} height={K} rx={2} fill="var(--ink)" />}
    {nodes.map(n => { const h = Math.max(24, n.h), top = n.y - (h - n.h) / 2; return <g key={n.d}><rect x={x1} y={top} width={nw} height={h} rx={6} fill="var(--surface)" stroke={lit === n.d ? 'var(--ink)' : 'var(--line-2)'} strokeWidth={lit === n.d ? 3 : 1} strokeDasharray={n.v > .0005 ? undefined : '4 3'} />
      <text className="ts-dig" x={x1 + nw / 2} y={n.y + n.h / 2 + (n.h > 56 ? 0 : 7)} style={n.d === 4 ? { fontSize: 13 } : undefined}>{digitOf(n.d)}</text>{n.h > 56 && <text className="ts-cap" textAnchor="middle" x={x1 + nw / 2} y={n.y + n.h / 2 + 18}>{pct(n.v)}</text>}</g> })}
    {[0, 2].map(i => { const n = nodes.find(n => n.is.includes(i)); if (!n || p[i] * K < 40) return null; const cx = (x1 + nw + x2) / 2, cy = (mid[i] + leaf[i] + p[i] * K) / 2, w = small ? 76 : 88
      return <g key={i}><rect x={cx - w / 2} y={cy - 12} width={w} height={24} rx={12} fill="var(--surface)" /><text x={cx} y={cy + 4.5} textAnchor="middle" className="ts-cap" style={{ fill: 'var(--ink)', fontWeight: 600, fontSize: small ? 12 : 13 }}>then {LEAVES[i].s}: {pct(Math.round(1e6 * p[i] / p.reduce((s, q, j) => LEAVES[j].d === n.d ? s + q : s, 0)) / 1e6)}</text></g> })}
    {shown.map(i => { const l = LEAVES[i], c = leaf[i] + p[i] * K / 2, n = landed.filter(d => d.leaf === i).length
      return <g key={i}><text className="ts-leaf" x={x2 + 10} y={c + (star(i) ? 6 : 5)}>{l.s !== undefined ? <><tspan className={star(i) ? 'big' : ''} style={{ fill: 'var(--ink)', fontWeight: 700 }}>{l.d}{l.s}</tspan><tspan dx={6}>{alive(i) ? pct(p[i]) : '0%'}</tspan></> : <>{l.d === 4 ? small ? '4–9…' : 'from 4–9' : small ? `${l.d}…` : `other ${l.d}_`}<tspan dx={6}>{pct(p[i])}</tspan></>}</text>
        {tally && star(i) && landed.length > 0 && <text className="ts-cap" x={x2 + 10} y={c + 25} style={{ fontSize: 12.5 }}>drawn {Math.round(100 * n / landed.length)}%</text>}</g> })}
    {gone.length > 0 && <text className="ts-cap" x={W} y={H - 6} textAnchor="end">under 0.1%: {gone.filter(i => LEAVES[i].s !== undefined).map(i => `${LEAVES[i].d}${LEAVES[i].s}, `).join('')}others</text>}
    {drops.map((d, i) => {
      const s = phase(d)
      if (s < 0) return null
      if (s < 1) { const at = place(d, s); return at && <circle key={i} cx={at[0]} cy={at[1]} r={d.dur > 2 ? 7 : 5.5} fill="var(--ink)" stroke="var(--surface)" strokeWidth={2} /> }
      const j = seen[d.leaf]++, rows = Math.ceil(landed.filter(e => e.leaf === d.leaf).length / per), cy = leaf[d.leaf] + p[d.leaf] * K / 2 - (rows - 1) * pitch / 2
      return <circle key={i} cx={x2 + label + pitch / 2 + (j % per) * pitch} cy={cy + Math.floor(j / per) * pitch} r={small ? 2.9 : 4.5} fill={HUE[d.leaf] || 'var(--ink-3)'} stroke={i === last ? 'var(--ink)' : 'none'} strokeWidth={1.5} />
    })}
  </svg></div>
}

const BASE = leaves(1, 1)
const roll = (r: () => number, at: number, dur: number): Drop => { let u = r(), leaf = 0; while (leaf < BASE.length - 1 && (u -= BASE[leaf]) > 0) leaf++; return { leaf, v: r(), at, dur } }
export function DrawTree() {
  const random = useRef(rng(10)), clock = useRef(0)
  const [drops, setDrops] = useState<Drop[]>(() => { const r = rng(21); return Array.from({ length: 20 }, () => roll(r, -5, 1)) }), [now, setNow] = useState(0)
  const end = drops.reduce((m, d) => Math.max(m, d.at + d.dur), -9), flying = now < end + .05 && end > 0
  const loop = useFrameLoop(dt => { clock.current += dt; setNow(clock.current) }, flying)
  const draw = (n: number) => {
    const dur = n === 1 ? 2.4 : 1.6, still = prefersReducedMotion(), t0 = still ? clock.current - 5 : clock.current
    setDrops([...drops, ...Array.from({ length: Math.min(n, 100 - drops.length) }, (_, i) => roll(random.current, t0 + (still ? 0 : i * .08), dur))])
  }
  const landed = drops.filter(d => now >= d.at + d.dur), of = (i: number) => landed.filter(d => d.leaf === i).length
  const solo = drops.at(-1), s = solo && solo.dur > 2 ? (now - solo.at) / solo.dur : 1, l = solo && LEAVES[solo.leaf]
  const first = l && (l.d === 4 ? 'a digit from 4 to 9' : l.d)
  return <Figure title="Two draws make an answer" source={MODEL}
    controls={<><Button primary disabled={drops.length >= 100} onClick={() => draw(1)}>Draw one answer</Button><Button disabled={drops.length >= 100} onClick={() => draw(20)}>Draw 20</Button><Button disabled={!drops.length} onClick={() => { setDrops([]); setNow(0); clock.current = 0 }}>Clear</Button></>}
    caption="Ribbon thickness is probability; green is right. Clear the dots and draw your own 20. About one time in three, 24 comes out ahead of 18.">
    <div ref={loop}><River p={BASE} drops={drops} now={now} tally /></div>
    <p className="ts-read" aria-live="polite" style={{ margin: '10px 0 0' }}>{s < HALT[0] ? 'Drawing the first digit …' : s < 1 ? <>First digit: <b>{first}</b>. Drawing the second …</> : landed.length ? <><b>{landed.length}</b> drawn: 18 came up <b>{of(0)}</b> times, 24 <b>{of(2)}</b> times, something else <b>{landed.length - of(0) - of(2)}</b>.</> : 'No answers drawn yet.'}</p>
  </Figure>
}

const TS = [...Array.from({ length: 40 }, (_, i) => i / 200), ...Array.from({ length: 111 }, (_, i) => .2 + i / 100)]
export function CoolTree() {
  const [T, setT] = useState(1), [top, setTop] = useState(1), p = leaves(T, top)
  const pre = reshape(FIRST, T, 1), kept = reshape(FIRST, T, top).map(v => v > 0)
  const curves = useMemo(() => TS.map(t => ({ t, q: leaves(t, top), sig: [FIRST, SECOND[1], SECOND[2]].map(d => reshape(d, t, top).filter(v => v > 0).length).join() })), [top])
  /** Top-p removes tokens one at a time as T falls, so the curve jumps there and the line is broken. */
  const path = (i: number, x: (v: number) => number, y: (v: number) => number) => curves.map((c, j) => { const b = curves[j - 1]; return `${!b || (top < 1 && b.sig !== c.sig && Math.abs(b.q[i] - c.q[i]) > .025) ? 'M' : 'L'}${x(c.t)} ${y(c.q[i])}` }).join('')
  return <Figure title="The same tree, cooled and cut" source={MODEL}
    controls={<><Slider label="Temperature" value={T} onChange={setT} min={0} max={1.3} step={.05} format={v => v.toFixed(2)} /><Slider label="Top-p" value={top} onChange={setTop} min={.3} max={1} step={.05} format={v => v.toFixed(2)} /></>}
    caption="Lower the temperature to 0 and follow green; dashed outlines keep the original size. Then return to 1 and lower top-p. Digits entirely below the line are cut and the rest are rescaled, at both draws.">
    <River p={p} cut={{ pre, kept, top }} />
    <div className="ts-sub"><Plot x={[0, 1.3]} y={[0, 1]} height={190} margin={{ right: 74 }} xLabel="Temperature" yLabel="Probability of the answer" yTicks={[0, .5, 1]} yFormat={v => `${Math.round(100 * v)}%`} xTicks={[0, .3, .5, 1, 1.3]} label="Probability of 18 and of 24 at each temperature">
      {({ x, y, w }) => { const e = curves.at(-1)!.q, ya = y(e[0]), yb = Math.max(y(e[2]), ya + 17), up = (yb - y(e[2])) / 2
        return <g>{[0, 2].map(i => <path key={i} fill="none" strokeWidth={2.5} stroke={HUE[i]} d={path(i, x, y)} />)}
          <line x1={x(T)} x2={x(T)} y1={y(1)} y2={y(0)} stroke="var(--ink-3)" strokeDasharray="3 3" />{[0, 2].map(i => <circle key={i} cx={x(T)} cy={y(p[i])} r={5.5} fill={HUE[i]} stroke="var(--surface)" strokeWidth={2} />)}
          <text className="mark-label" x={w + 11} y={ya - up + 4}>18</text><text className="mark-label" x={w + 11} y={yb - up + 4}>24, right</text></g> }}
    </Plot></div>
  </Figure>
}
