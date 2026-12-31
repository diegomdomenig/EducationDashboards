import { useState } from 'react'
import { Figure, Segmented, useWidth } from '@/ui'
import './hot.css'

const LIMIT = 20000, MAX = 32000, SLOTS = 8, BUSY = 1
type Block = { load: number; from: number; to: number; hot?: boolean }
const quiet = [0, 2, 3].flatMap(s => Array.from({ length: 6 }, (_, k): Block => ({ load: 900, from: s, to: k % 2 ? s + 4 : s })))
const many: Block[] = [...quiet, ...Array.from({ length: 10 }, (_, k): Block => ({ load: 3000, from: BUSY, to: k % 2 ? BUSY + 4 : BUSY, hot: true }))]
const single: Block[] = [...quiet, { load: 27000, from: BUSY, to: BUSY, hot: true }, ...Array.from({ length: 3 }, (_, k): Block => ({ load: 1000, from: BUSY, to: k % 2 ? BUSY : BUSY + 4 }))]

function Shards({ blocks, eight }: { blocks: Block[]; eight: boolean }) {
  const [box, W] = useWidth(370), step = W / SLOTS, H = W < 240 ? 170 : 250, pad = W < 240 ? 2 : 4, y = (v: number) => H - v / MAX * H, tops = Array(SLOTS).fill(0) as number[]
  const put = blocks.map(b => { const s = eight ? b.to : b.from; tops[s] += b.load; return { ...b, s, top: tops[s] } }), worst = Math.max(...tops)
  return <div ref={box}><svg className="hs-svg" width={W} height={H + 24} role="img" aria-label={`${eight ? 8 : 4} shards. The busiest is sent ${worst.toLocaleString('en-US')} records a second; the limit is 20,000.`}>
    {tops.map((_, s) => <g key={s}>{s > 3 && !eight ? <rect x={s * step + 3} y={y(LIMIT) + 6} width={step - 6} height={H - y(LIMIT) - 6} rx={3} fill="none" stroke="var(--line-2)" strokeDasharray="3 4" /> : <rect x={s * step + 2} y={y(LIMIT)} width={step - 4} height={H - y(LIMIT)} fill="var(--sunken)" opacity={.7} />}<text className="hs-small" x={(s + .5) * step} y={H + 19} textAnchor="middle" opacity={s > 3 && !eight ? .45 : 1}>{s + 1}</text></g>)}
    {put.map((b, i) => { const h = b.load / MAX * H; return <rect key={i} className="block" width={step - 2 * pad} height={Math.max(1, h - 1.5)} rx={Math.min(3, h / 4)} style={{ transform: `translate(${b.s * step + pad}px, ${y(b.top)}px)` }} fill={b.hot ? 'var(--s2)' : 'var(--hs-rest)'} /> })}
    <line x1={0} x2={W} y1={y(LIMIT)} y2={y(LIMIT)} stroke="var(--ink)" strokeWidth={1.75} /><text className="hs-mid hs-halo" x={W} y={y(LIMIT) - 9} textAnchor="end">one shard’s limit</text>
  </svg></div>
}

export function SameSymptom() {
  const [shards, setShards] = useState<4 | 8>(4), eight = shards === 8
  return <Figure title="Two shards with the same load and different trouble" illustrative
    controls={<Segmented label="Machines" options={[{ value: 4, label: '4 shards' }, { value: 8, label: '8 shards' }]} value={shards} onChange={setShards} />}
    caption="Each block is one key, as tall as the traffic it gets. Shard 2 is sent 30,000 records a second in both halves. Go to 8 shards and see which half recovers.">
    <div className="hs-two">
      <div><h5>A hot shard</h5><span className="sub">ten fairly popular keys live together</span><Shards blocks={many} eight={eight} /><p aria-live="polite">{eight ? <><b>15,000 on the busiest shard.</b> Five of the ten keys have moved to shard 6.</> : <><b>30,000 on shard 2.</b> Its busiest key is sent only 3,000.</>}</p></div>
      <div><h5>A hot key</h5><span className="sub">one key gets nearly everything</span><Shards blocks={single} eight={eight} /><p aria-live="polite">{eight ? <><b>28,000 on the busiest shard.</b> Two quiet keys got away. The hot one cannot be divided by moving it.</> : <><b>30,000 on shard 2.</b> One key alone is sent 27,000.</>}</p></div>
    </div>
  </Figure>
}
