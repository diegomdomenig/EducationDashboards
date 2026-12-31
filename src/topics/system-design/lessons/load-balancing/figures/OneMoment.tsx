import { useMemo, useState } from 'react'
import { Button, Figure, rng, Segmented, useWidth } from '@/ui'
import { many } from '../../../shared/queue/engine'
import './lb.css'

const CORES = 96, S = .05
const LAYOUTS = [{ groups: 1, name: 'One line for all 96 cores' }, { groups: 6, name: 'Six servers, a line at each' }, { groups: 96, name: 'A line at every core' }]
type Group = { busy: boolean[]; waiting: number }

/** One draw from the long-run state of a group of c cores: how many requests are inside, and which cores have them. */
function state(c: number, load: number, r: () => number): Group {
  const a = c * load, weight = [1]
  for (let n = 1; n < c + 600; n++) weight.push(weight[n - 1] * a / Math.min(n, c))
  let u = r() * weight.reduce((x, y) => x + y, 0), inside = 0
  while (inside < weight.length - 1 && (u -= weight[inside]) > 0) inside++
  const order = Array.from({ length: c }, (_, i) => [r(), i]).sort((x, y) => x[0] - y[0]).map(x => x[1]), on = new Set(order.slice(0, Math.min(inside, c)))
  return { busy: Array.from({ length: c }, (_, i) => on.has(i)), waiting: Math.max(0, inside - c) }
}

const draw = (groups: number, load: number, seed: number) => { const r = rng(seed * 97 + groups); return Array.from({ length: groups }, () => state(CORES / groups, load, r)) }

/** Dots above the cores of their group. At 60% the lines of the busy case stay visible as pale dots. */
function Row({ groups, name, load, seed }: { groups: number; name: string; load: number; seed: number }) {
  const c = CORES / groups, [box, W] = useWidth(), small = W < 560, servers = groups === 6
  const all = useMemo(() => draw(groups, load, seed), [groups, load, seed]), full = useMemo(() => draw(groups, .9, seed), [groups, seed])
  const waiting = all.reduce((s, g) => s + g.waiting, 0), free = all.reduce((s, g) => s + g.busy.filter(b => !b).length, 0), wasted = waiting > 0
  const gap = servers ? (small ? 6 : 14) : 0, cell = (W - 5 * gap) / CORES, pitch = servers ? (small ? cell * 2 : cell) : small ? cell : cell / 2
  const per = Math.max(1, Math.round(c * cell / pitch)), label = servers ? 20 : 0, room = groups === 96 ? (small ? 150 : 124) : servers ? 36 : 12, tile = small ? 15 : 20, H = label + room + 6 + tile
  const lines = Math.ceil(Math.max(...full.map(g => g.waiting), ...all.map(g => g.waiting)) / per), up = Math.min(pitch, room / Math.max(1, lines)), dot = Math.min(pitch, up * 1.25) * .4, floor = label + room
  const dots = (g: Group, i: number, fill: string) => Array.from({ length: g.waiting }, (_, k) => <circle key={k} cx={i * (c * cell + gap) + (k % per + .5) * pitch} cy={floor - (Math.floor(k / per) + .5) * up} r={dot} fill={fill} />)
  return <div className="lb-row"><div className="top"><div><h5>{name}</h5><p><b>{waiting}</b> waiting while <b>{free}</b> {free === 1 ? 'core is' : 'cores are'} free</p></div>
    <div className="lb-big">{Math.round(many(c, load * c / S, S).time * 1000)}<small>ms average</small></div></div>
    <div ref={box}><svg width={W} height={H} role="img" aria-label={`${name}: ${waiting} requests waiting while ${free} cores are free`}>
      {load < .9 && full.map((g, i) => <g key={i}>{dots(g, i, 'var(--line-2)')}</g>)}
      {all.map((g, i) => { const x0 = i * (c * cell + gap)
        return <g key={i}>{dots(g, i, 'var(--s2)')}
          {servers && g.waiting > 0 && <text className="mark-label" x={x0} y={floor - Math.ceil(g.waiting / per) * up - 6}>{g.waiting}{small ? '' : ' waiting'}</text>}
          {g.busy.map((b, k) => <rect key={k} x={x0 + k * cell + .5} y={floor + 6} width={Math.max(1, cell - (small ? .8 : 1.6))} height={tile} rx={small ? .8 : 2} fill={b ? 'color-mix(in oklab, var(--s1) 62%, var(--surface))' : 'var(--surface)'} stroke={b ? 'none' : wasted ? 'var(--ink)' : 'var(--line-2)'} strokeWidth={wasted ? (small ? .9 : 1.7) : 1} />)}
        </g> })}
    </svg></div></div>
}

export function OneMoment() {
  const [load, setLoad] = useState(.9), [seed, setSeed] = useState(1)
  return <Figure title="The same 96 cores at one moment, with one line, six or ninety-six" illustrative="Calculated from a model"
    controls={<><Segmented label="How busy the cores are" options={[{ value: .6, label: '60%' }, { value: .9, label: '90%' }]} value={load} onChange={setLoad} /><Button onClick={() => setSeed(s => s + 1)}>Show another moment</Button></>}
    caption="Each request takes 50 ms of work on average. With one line, a free core and a waiting request never occur together. In the middle row, find a server with a line and another with a free core. Then compare 60% with 90%.">
    {LAYOUTS.map(l => <Row key={l.groups} {...l} load={load} seed={seed} />)}
    <div className="lb-key"><span><i className="dot" style={{ background: 'var(--s2)' }} />request waiting</span><span><i style={{ background: 'color-mix(in oklab, var(--s1) 62%, var(--surface))' }} />busy core</span><span><i style={{ boxShadow: 'inset 0 0 0 1.7px var(--ink)' }} />free core while a request waits</span><span><i style={{ boxShadow: 'inset 0 0 0 1.2px var(--line-2)' }} />free core, nobody waiting</span><span style={{ visibility: load < .9 ? 'visible' : 'hidden' }}><i className="dot" style={{ background: 'var(--line-2)' }} />waiting at 90%</span></div>
  </Figure>
}
