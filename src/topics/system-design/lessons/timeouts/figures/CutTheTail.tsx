import { useMemo, useState } from 'react'
import { Figure, Plot, Segmented, useWidth } from '@/ui'
import './timeouts.css'

const MEDIAN = 100, N = 2000, DAY = 200000, RATE = 50, ALL = 896, BASE = 575, FREE = ALL - BASE, FULL = 1000 * FREE / RATE, X: [number, number] = [20, 100000], KNEE = Math.log(8)
// A smooth curve through the three measured points: median 100 ms, 99% by 400 ms, 99.9% by 800 ms.
const B = .2767, A = 2.0615
const z = (ms: number) => { const u = Math.log(ms / MEDIAN); return u < 0 ? A * u : u < KNEE ? A * u - B * u * u : A * KNEE - B * KNEE ** 2 + (A - 2 * B * KNEE) * (u - KNEE) }
const tail = (v: number): number => { if (v < 0) return 1 - tail(-v); const t = 1 / (1 + .2316419 * v); return Math.exp(-v * v / 2) / Math.sqrt(2 * Math.PI) * t * (.31938153 + t * (-.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))) }
const over = (ms: number) => tail(z(ms))
/** the time by which a share of calls has finished, by bisection */
const at = (share: number) => { let a = 1, b = 1e6; for (let i = 0; i < 50; i++) { const m = Math.sqrt(a * b); if (1 - over(m) < share) a = m; else b = m } return a }
const TIMES = Array.from({ length: N }, (_, i) => at((i + .5) / N))
const name = (ms: number) => ms < 995 ? `${Math.round(ms / 10) * 10} ms` : `${+(ms / 1000).toPrecision(2)} s`
const count = (v: number) => v.toLocaleString('en-US')
/** right end of the bar of workers; longer bars are drawn as broken off */
const SCALE = 1150
const PRESETS = [{ value: 400, label: '400 ms' }, { value: 1000, label: '1 s' }, { value: 10000, label: '10 s' }, { value: 80000, label: '80 s' }]

function Dots({ w, h, x, limit }: { w: number; h: number; x: (v: number) => number; limit: number }) {
  const { size, dots } = useMemo(() => {
    const perLn = w / Math.log(X[1] / X[0]), size = Math.sqrt((h - 34) * perLn / (.84 * N)), stack = new Map<number, number>()
    return { size, dots: TIMES.map(t => { const col = Math.floor(x(t) / size), n = stack.get(col) ?? 0; stack.set(col, n + 1); return { t, col, cx: (col + .5) * size, cy: h - (n + .5) * size - 1 } }) }
  }, [w, h])
  // Single cut-off dots with no neighbour are drawn larger, or nobody would find them.
  const r = size * .43, cols = new Map<number, number>(); dots.forEach(d => cols.set(d.col, (cols.get(d.col) ?? 0) + 1))
  const alone = (c: number) => cols.get(c) === 1 && !cols.has(c - 1) && !cols.has(c + 1)
  const path = (cut: boolean) => dots.filter(d => d.t > limit === cut).map(d => { const q = cut && alone(d.col) ? Math.max(r, 2.6) : r; return `M${(d.cx - q).toFixed(1)} ${Math.min(d.cy, h - q - 1).toFixed(1)}a${q} ${q} 0 1 0 ${2 * q} 0a${q} ${q} 0 1 0 ${-2 * q} 0` }).join('')
  return <><path d={path(false)} fill="var(--s2)" /><path d={path(true)} fill="var(--bad)" /></>
}

export function CutTheTail() {
  const [limit, setLimit] = useState(1000), [box, W] = useWidth(), lost = DAY * over(limit), held = RATE * limit / 1000, total = BASE + held, excess = Math.round(total - ALL), full = held > FREE, part = (v: number) => `${100 * v / SCALE}%`
  const cut = lost < 1 ? 'almost no' : count(lost < 45 ? Math.round(lost) : Math.round(lost / 10) * 10), small = W < 560
  return <Figure title="What a time limit cuts off, and what it can cost" illustrative
    controls={<Segmented label="Time limit" value={limit} onChange={setLimit} options={PRESETS} />}
    caption="Drag the line, or pick a limit. Going from 1 s to 10 s saves about 100 calls a day, and ten times as many workers can be held.">
    <div ref={box}>
      <div className="to-cut"><b>{name(limit)}</b><span><strong>{cut} good calls a day</strong> cut off, of {count(DAY)}</span></div>
      <Plot x={X} y={[0, 1]} xLog yTicks={[]} height={330} xTicks={small ? [100, 1000, 10000, 100000] : [20, 50, 100, 200, 400, 800, 2000, 5000, 10000, 30000, 100000]} xFormat={v => v < 1000 ? `${v} ms` : `${v / 1000} s`} xLabel="Time the provider takes, on an ordinary day" margin={{ left: 22, right: 18, top: 12 }}
        label={`Two thousand dots, each 100 of a day's payment calls, by time taken. With a limit of ${name(limit)}, ${cut} good calls a day are cut off.`}
        overlay={() => <input type="range" className="qs-cursor to-handle" aria-label="Time limit" min={Math.log(X[0])} max={Math.log(X[1])} step={.01} value={Math.log(limit)} aria-valuetext={name(limit)} onChange={e => { const v = Math.exp(+e.target.value); setLimit(v < 1000 ? Math.max(20, Math.round(v / 10) * 10) : +v.toPrecision(2)) }} />}>
        {({ x, w, h }) => { const px = x(limit), left = limit > FULL * .9, fx = x(FULL) + (left ? -8 : 8), side = left ? 'end' as const : 'start' as const
          return <g>
            <rect x={px} width={Math.max(0, w - px)} height={h} fill="var(--bad)" opacity={.055} />
            <line x1={x(FULL)} x2={x(FULL)} y1={h * .5} y2={h} stroke="var(--ink-3)" strokeWidth={1.5} strokeDasharray="4 4" /><text className="mark-label" x={fx} textAnchor={side} y={h * .5 + 11} style={{ fill: 'var(--ink-2)' }}>{small ? 'every free' : 'from here, a silent provider'}</text><text className="mark-label" x={fx} textAnchor={side} y={h * .5 + 29} style={{ fill: 'var(--ink-2)' }}>{small ? 'worker held' : 'can hold every free worker'}</text>
            <Dots {...{ w, h, limit }} x={v => x(v)} />
            <line x1={px} x2={px} y1={0} y2={h} stroke="var(--accent)" strokeWidth={2} />
          </g> }}
      </Plot>
      <div className="to-legend"><span><i style={{ background: 'var(--s2)' }} />100 calls a day that finish in time</span><span><i style={{ background: 'var(--bad)' }} />100 good calls cut off</span></div>
      <div className="to-hold">
        <div className="line"><b>{count(Math.round(held))}</b> <span>{held < 1.5 ? 'worker' : 'workers'} held if the provider stops answering, at 50 purchases a second.</span> <strong className={full ? 'bad' : ''}>{full ? `${count(excess)} more than exist.` : `${FREE - Math.round(held)} stay free.`}</strong></div>
        <div className={total > SCALE ? 'to-bar broken' : 'to-bar'} role="img" aria-label={`${ALL} workers exist. ${BASE} serve ordinary pages, and the provider would hold ${count(Math.round(held))}${full ? `, ${count(excess)} more than exist` : ''}.`}>
          <i className="room" style={{ width: part(ALL) }} /><i className="base" style={{ width: part(BASE) }} />
          <i className="held" style={{ left: part(BASE), width: part(Math.min(held, FREE)) }} />{full && <i className="more" style={{ left: part(ALL), width: part(Math.min(total, SCALE) - ALL) }} />}
          <i className="end" style={{ left: part(ALL) }} /></div>
        <div className="to-ends"><span>{BASE} busy with ordinary pages</span><span style={{ right: `${100 - 100 * ALL / SCALE}%` }}>{ALL} exist</span></div>
      </div>
    </div>
  </Figure>
}
