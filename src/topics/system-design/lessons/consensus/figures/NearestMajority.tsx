import { useState } from 'react'
import { Button, Figure, prefersReducedMotion, useFrameLoop, useWidth } from '@/ui'
import { Facts } from '../../../shared/lanes'
import './consensus.css'

type Zone = 'near' | 'us' | 'far'
/** `ms`: there and back. `show`: how many seconds the figure takes over it. */
const ZONES: { id: Zone; name: string; ms: number; show: number }[] = [{ id: 'near', name: 'In the leader’s area', ms: 1, show: .7 }, { id: 'us', name: 'Across the US', ms: 50, show: 1.9 }, { id: 'far', name: 'Another continent', ms: 400, show: 3.6 }]
type Counts = Record<Zone, number>
const PRESETS: { name: string; at: Counts }[] = [{ name: 'Balcony: three nearby', at: { near: 3, us: 0, far: 0 } }, { name: 'Five, three nearby', at: { near: 3, us: 1, far: 1 } }, { name: 'Five, two nearby', at: { near: 2, us: 2, far: 1 } }]
/** Directions as seen from the leader, chosen so that no line passes through another member. */
const NEAR = [[], [.7], [-.8, .8], [-.9, -.55, .8]]
const US = [[], [.2], [-.24, .24], [-.28, 0, .28], [-.28, -.093, .093, .28]]
const FAR = [
  [[], [0], [-.09, .09], [-.16, 0, .16], [-.18, -.06, .06, .18]], [[], [-.12], [-.12, .07], [-.17, -.05, .08], [-.18, -.08, .02, .12]],
  [[], [0], [-.1, .1], [-.15, 0, .15], [-.165, -.055, .055, .165]], [[], [.14], [-.14, .14], [-.15, .09, .18]], [[], [0], [-.187, .187]],
]

export function NearestMajority() {
  const [at, setAt] = useState<Counts>(PRESETS[1].at), [box, width] = useWidth(860), [clock, setClock] = useState(Infinity)
  const n = at.near + at.us + at.far, need = Math.floor(n / 2) + 1, spare = n - need
  const members = ZONES.flatMap(z => Array.from({ length: at[z.id] }, (_, k) => z.id === 'near' && !k ? { zone: z.id, k: -1, ms: 0, show: 0 } : { zone: z.id, k: z.id === 'near' ? k - 1 : k, ms: z.ms, show: z.show }))
  const used = new Set(members.slice(0, need)), last = members[need - 1], ms = last.ms, end = members[n - 1].show
  const running = clock < end, heard = members.filter(m => m.show <= clock).length, decided = heard >= need
  const loop = useFrameLoop<SVGSVGElement>(dt => setClock(c => c + dt >= end ? Infinity : c + dt), running)
  const play = () => setClock(prefersReducedMotion() ? Infinity : 0), show = (c: Counts) => { setAt(c); play() }

  // what is left if everything near the leader is lost: the best remaining member leads
  const left = n - at.near, area = left >= need, after = at.us >= need ? 50 : 400
  const slim = width < 620, H = slim ? 260 : 320, CY = slim ? 128 : 165, LX = slim ? 26 : 54, S = slim ? 11 : 13
  const radius = slim ? { near: width * .23, us: width * .5, far: width * .82 } : { near: width * .17, us: (width * 1.17 - 95) / 2 - LX / 2, far: width - LX - 95 }
  const angle = (z: Zone, k: number) => z === 'near' ? NEAR[at.near - 1][k] * (slim ? 1.35 : 1) : (z === 'us' ? US[at.us] : FAR[at.us][at.far])[k] * (slim ? 1.7 : 1)
  const point = (r: number, t: number) => [LX + r * Math.cos(t), CY + r * Math.sin(t)] as const
  const spot = (m: typeof members[number]) => m.ms ? point(radius[m.zone], angle(m.zone, m.k)) : [LX, CY] as const
  const reach = (z: Zone) => Math.max(z === 'near' ? 1 : (slim ? 75 : 95) / radius[z], ...members.filter(m => m.zone === z && m.ms).map(m => Math.abs(angle(z, m.k)) + 22 / radius[z]))
  return <Figure title="The leader waits for the nearest majority" illustrative="Computed; the 1 ms is illustrative" source={{ label: 'etcd, typical 50 ms within the US, up to 400 ms between continents', url: 'https://etcd.io/docs/v3.5/op-guide/performance/' }}
    caption="Send one decision in each layout, then move members yourself. The layout that survives losing the leader’s area is the one that waits for distance. Travel time only; writing to disk comes on top."
    controls={<div className="cs-presets">{PRESETS.map(p => <Button key={p.name} aria-pressed={ZONES.every(z => p.at[z.id] === at[z.id])} onClick={() => show(p.at)}>{p.name}</Button>)}</div>}>
    <div className="cs-round"><Button primary onClick={play}>Send one decision</Button><p><b>{Math.min(heard, need)} of {need}</b> needed {decided ? <>have it. <b>Decided after {ms} ms.</b></> : 'have it.'}</p></div>
    <div ref={box} className="cs-far"><svg ref={loop} width={width} height={H} role="img" aria-label={`${n} members, ${need} needed. A decision takes ${ms} ms.`}>
      {ZONES.map(z => {
        const r = radius[z.id], t = reach(z.id), [x0, y0] = point(r, -t), [x1, y1] = point(r, t), on = decided && ms === z.ms
        return <g key={z.id}><path d={`M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}`} fill="none" stroke={on ? 'var(--accent)' : 'var(--line-2)'} strokeWidth={on ? 2 : 1.25} strokeDasharray={on ? undefined : '3 5'} />
          <text x={x0} y={y0 - 9} textAnchor="middle" className="mark-label">{z.ms} ms</text></g>
      })}
      {members.slice(1).map(m => { const [x, y] = spot(m), hit = used.has(m) && m.show <= clock; return <line key={m.zone + m.k} x1={LX} y1={CY} x2={x} y2={y} stroke={hit ? 'var(--accent)' : 'var(--line-2)'} strokeWidth={hit ? 5 : 1.5} strokeLinecap="round" /> })}
      {members.map(m => { const [x, y] = spot(m), hit = used.has(m) && m.show <= clock, s = m.ms ? S : 18; return <rect key={m.zone + m.k} x={x - s} y={y - s} width={2 * s} height={2 * s} rx={7} fill={hit ? 'var(--accent)' : 'var(--surface)'} stroke={hit ? 'var(--surface)' : 'var(--ink-3)'} strokeWidth={2} /> })}
      {running && members.slice(1).filter(m => clock < m.show).map(m => { const [x, y] = spot(m), u = clock / m.show, f = u < .5 ? 2 * u : 2 - 2 * u; return <circle key={m.zone + m.k} cx={LX + (x - LX) * f} cy={CY + (y - CY) * f} r={6} fill={decided ? 'var(--ink-3)' : 'var(--accent)'} stroke="var(--surface)" strokeWidth={2} /> })}
      <text x={slim ? 0 : LX} y={CY + 38} textAnchor={slim ? 'start' : 'middle'} className="mark-label">Leader</text>
      <text x={width} y={H - 4} textAnchor="end" className="cs-scale">Distance and speed not to scale</text>
    </svg></div>
    <div className="cs-zones" data-under={!slim || undefined}>{ZONES.map(z => <div key={z.id} style={slim ? undefined : { left: LX + radius[z.id] }}><b>{z.name}</b><span>{z.ms === 400 ? 'up to' : 'about'} {z.ms} ms there and back</span>
      <div><Button aria-label={`One fewer: ${z.name}`} disabled={at[z.id] <= (z.id === 'near' ? 1 : 0) || n <= 3} onClick={() => show({ ...at, [z.id]: at[z.id] - 1 })}>−</Button><output>{at[z.id]}</output><Button aria-label={`One more: ${z.name}`} disabled={at[z.id] >= 4 || n >= 7} onClick={() => show({ ...at, [z.id]: at[z.id] + 1 })}>+</Button></div></div>)}</div>
    <Facts items={[{ label: 'Each decision takes', value: `${ms} ms`, tone: 'var(--accent)', strong: true }, { label: 'Members needed', value: `${need} of ${n}`, note: `${spare} may be missing` }, { label: 'If one building is lost', value: 'carries on', tone: 'var(--good)' }, { label: 'If the leader’s whole area is lost', value: area ? 'carries on' : 'stops', note: area ? `at ${after === 400 ? 'up to ' : ''}${after} ms` : `${left} left, ${need} needed`, tone: area ? 'var(--good)' : 'var(--bad)' }]} />
  </Figure>
}
