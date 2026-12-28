import { Figure, useWidth } from '@/ui'
import { FAST, SLOW, TRAFFIC } from './model'
import './dt.css'

const PIPES = [
  { name: 'Its own memory', sub: '80 GB, on the same package', speed: 3350, y: 100, time: '64 GB in 0.02 s' },
  { name: 'Another GPU in the server', sub: 'one of seven neighbours', speed: FAST, y: 218, time: '64 GB in 0.14 s' },
  { name: 'Another server', sub: 'over a 400 Gb/s network link', speed: SLOW, y: 294, time: '64 GB in 1.3 s' },
]
/** Linear scale: pixels of thickness per GB/s. */
const K = 118 / 3350

export function ThreePipes() {
  const [ref, W] = useWidth(), wide = W >= 640
  const chip = wide ? 190 : 8, end = wide ? W - 250 : W, H = wide ? 340 : 520, tx = wide ? chip + 16 : 0
  const ys = wide ? PIPES.map(p => p.y) : [210, 360, 470]
  return <Figure title="Each step away from the chip is about eight times slower" caption="Pipe thickness is drawn to scale. The weights of Olmo 3 32B are 64 GB. In the 1.3 seconds they need to reach another server, the chip could have done over a thousand trillion operations."
    source={{ label: 'How to Scale Your Model, on GPUs', url: 'https://jax-ml.github.io/scaling-book/gpus/' }}>
    <div className="dt-pipes" ref={ref}><svg width={W} height={H} role="img" aria-label="One H100 does 990 trillion operations per second. It reads its own memory at 3,350 GB per second, reaches a GPU in the same server at 450 and another server at 50.">
      {PIPES.map((p, i) => { const t = p.speed * K, y = ys[i]
        return <g key={p.name}>
          <rect x={chip - 8} y={y - t / 2} width={end - chip + 8} height={t} fill={TRAFFIC} />
          <text className="dt-n" x={tx} y={y - t / 2 - 9}>{p.speed.toLocaleString('en-US')} GB per second</text>
          {wide ? <g transform={`translate(${end + 18},${y})`}><text className="dt-h" y={-14}>{p.name}</text><text className="dt-s" y={6}>{p.sub}</text><text className="dt-n" y={28}>{p.time}</text></g>
            : <g transform={`translate(${tx},${y + t / 2})`}><text className="dt-n" y={22}>{p.name}</text><text className="dt-s" y={42}>{p.time}</text></g>}
        </g> })}
      <rect x={0} y={wide ? 8 : 0} width={wide ? chip : W} height={wide ? H - 16 : 96} rx={14} fill="var(--ink)" />
      {wide ? <g transform={`translate(22,${H / 2 - 34})`} style={{ fill: 'var(--surface)' }}>
        {[['One H100', 0, 'dt-h'], ['990', 44, 'dt-big'], ['trillion operations', 68, 'dt-s'], ['per second', 87, 'dt-s']].map(([t, y, c]) => <text key={t} className={c as string} y={y} style={{ fill: 'var(--surface)' }}>{t}</text>)}</g>
        : <g>{([['One H100', 16, 28, 'dt-n'], ['990', 16, 70, 'dt-big'], ['trillion operations per second', 78, 69, 'dt-s']] as const).map(([t, x, y, c]) => <text key={t} className={c} x={x} y={y} style={{ fill: 'var(--surface)' }}>{t}</text>)}</g>}
    </svg></div>
  </Figure>
}
