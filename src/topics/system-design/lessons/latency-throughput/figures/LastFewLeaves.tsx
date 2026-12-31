import { Figure, useWidth } from '@/ui'
import './tail.css'

const ROWS = [{ name: 'One leaf, chosen at random', v: [1, 5, 10] }, { name: '95% of the leaves', v: [12, 32, 70] }, { name: 'All leaves', v: [40, 87, 140] }]
const FILL = ['var(--surface)', 'color-mix(in oklab, var(--lt-slow) 50%, var(--surface))', 'var(--lt-slow)']

export function LastFewLeaves() {
  const [box, W] = useWidth(), small = W < 560, L = small ? 10 : 216, x = (v: number) => L + v / 145 * (W - L - 16), row = 74, H = ROWS.length * row + 26, at = (i: number) => i * row + 38
  return <Figure title="The typical whole answer is slower than a rare slow part" source={{ label: 'Dean and Barroso 2013, table 1', url: 'https://www.barroso.org/publications/TheTailAtScale.pdf' }}
    caption="Milliseconds until the answers are in, measured at the machine that asked. The thin line carries the rare slow time of one leaf down to the typical time of all of them.">
    <div className="lt-key"><span><Dot fill={FILL[0]} />median</span><span><Dot fill={FILL[1]} />95th percentile</span><span><Dot fill={FILL[2]} />99th percentile</span></div>
    <div ref={box}><svg className="lt-svg" width={W} height={H} role="img" aria-label={ROWS.map(r => `${r.name}: median ${r.v[0]} ms, 95th percentile ${r.v[1]} ms, 99th percentile ${r.v[2]} ms`).join('. ')}>
      {[0, 50, 100].map(t => <g key={t}><line className="grid" x1={x(t)} x2={x(t)} y1={small ? H - 30 : 4} y2={H - 24} /><text className="tick" x={x(t)} y={H - 6} textAnchor={t ? 'middle' : 'start'} dx={t ? 0 : -8}>{t} ms</text></g>)}
      {/* 10 ms for one leaf, carried down and compared with 40 ms for all */}
      <path d={`M${x(10)},${at(0)}V${at(2)}H${x(40) - 9}`} fill="none" stroke="var(--ink)" strokeWidth={1.5} /><path d={`M${x(40) - 15},${at(2) - 5}l6,5l-6,5`} fill="none" stroke="var(--ink)" strokeWidth={1.5} />
      <text className="mark-label" x={(x(10) + x(40) - 8) / 2} y={at(2) + 24} textAnchor="middle">{small ? '× 4' : '4 times'}</text>
      {ROWS.map((r, i) => { const y = at(i), tight = r.v[2] < 20
        return <g key={r.name}><text className="lt-name" x={small ? x(10) + 14 : 0} y={small ? y - 18 : y + 5}>{r.name}</text>
          <line x1={x(r.v[0])} x2={x(r.v[2])} y1={y} y2={y} stroke="color-mix(in oklab, var(--lt-slow) 38%, var(--surface))" strokeWidth={8} strokeLinecap="round" />
          {r.v.map((v, k) => <circle key={k} cx={x(v)} cy={y} r={tight && small ? 5.5 : 7.5} fill={FILL[k]} stroke={k === 2 ? 'var(--surface)' : 'var(--lt-slow)'} strokeWidth={2} />)}
          {tight ? <text className="mark-label" x={x(r.v[2]) + 16} y={y + 5}>{r.v.join(', ')}</text> : r.v.map((v, k) => <text key={k} className="mark-label" x={v === 12 ? x(10) + 5 : x(v)} y={y + 24} textAnchor={v === 12 ? 'start' : 'middle'}>{v}</text>)}</g> })}
    </svg></div>
  </Figure>
}
const Dot = ({ fill }: { fill: string }) => <svg width={14} height={14} aria-hidden><circle cx={7} cy={7} r={5.5} fill={fill} stroke="var(--lt-slow)" strokeWidth={2} /></svg>
