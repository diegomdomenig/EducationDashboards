import { useMemo, useState } from 'react'
import { Figure, Plot, Segmented, Slider } from '@/ui'
import { type Finish, MAIN, MID, PEAK, rate, steps } from './olmo'
import './mid.css'

const MEMORY = [2, 5, 10, 20, 50, 100, 200, 500, 1000], FROM = 5200, DT = .1
/** Weight of each token's pull in the final position, for a quadratic loss: own step times what later steps leave of it. */
function influence(memory: number, finish: Finish) {
  let faded = 0, late = 0, early = 0, all = 0, square = 0
  const pts: [number, number][] = []
  for (let i = 0, t = MID - DT / 2; t > 0; i++, t -= DT) {
    const pull = steps(t) * rate(t, finish) / PEAK / memory, w = pull * Math.exp(-faded - pull * DT / 2)
    faded += pull * DT; all += w * DT; square += w * w * DT; if (t > MAIN) late += w * DT; if (t < FROM) early += w * DT
    if (t > FROM && i % 10 === 0) pts.push([t, w * MID])
  }
  return { late: 100 * late / all, early: 100 * early / all, spread: all * all / square, pts: pts.reverse() }
}
const pct = (v: number) => `${v < .05 || v > 99.95 || (v > 10 && v < 90) ? v.toFixed(0) : v.toFixed(1)}%`

export function WhoSetsTheWeights() {
  const [i, setI] = useState(3), [finish, setFinish] = useState<Finish>('run'), memory = MEMORY[i]
  const { late, early, spread, pts } = useMemo(() => influence(memory, finish), [memory, finish])
  const max = Math.max(...pts.map(p => p[1])) * 1.12
  const area = (part: [number, number][], x: (v: number) => number, y: (v: number) => number, h: number) => part.length ? `M${x(part[0][0])},${h}L${part.map(p => `${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join('L')}L${x(part[part.length - 1][0])},${h}Z` : ''
  return <Figure title="How much of the final position the last stage sets" illustrative="Toy model on Olmo's real schedule"
    caption="Lengthen the memory. The last stage goes from setting almost everything to setting a few percent, close to its share of the tokens. Then compare the three finishes at a memory of 20B."
    controls={<><Slider label="Memory of this direction" value={i} onChange={setI} min={0} max={MEMORY.length - 1} format={v => `${MEMORY[v] >= 1000 ? '1T' : `${MEMORY[v]}B`} tokens`} /><Segmented label="Learning rate in the last stage" value={finish} onChange={setFinish} options={[{ value: 'run', label: 'Raised, then to zero' }, { value: 'low', label: 'Not raised' }, { value: 'held', label: 'Raised and held' }]} /></>}>
    <div className="mt-split"><div><b>{pct(100 - late)}</b>set by the main run,<br />98.2% of the tokens</div><div className="hot"><b>{pct(late)}</b>set by mid-training,<br />1.8% of the tokens</div></div>
    <div className="mt-bar" role="img" aria-label={`Main run ${pct(100 - late)}, mid-training ${pct(late)}`}><i style={{ flexGrow: 100 - late }} /><i className="hot" style={{ flexGrow: late }} /></div>
    <p className="mt-line">The final position averages about <b>{spread >= 1000 ? `${(spread / 1000).toFixed(1)} trillion` : `${spread.toFixed(0)} billion`}</b> tokens. More tokens cancel more noise.</p>
    <Plot label={`Weight of each token in the final position. The last stage holds ${late.toFixed(0)} percent.`} x={[FROM, MID]} y={[0, max]} height={310} xTicks={[5200, 5300, 5400, 5500, 5600]} xFormat={v => `${(v / 1000).toFixed(1)}T`} xLabel="Tokens read (the last 400B)" yLabel="Weight of each token (1× is an equal share)" yFormat={v => `${v}×`} margin={{ left: 54 }}
      overlay={() => <div className="mt-off">← 5.2T earlier tokens,<br />not drawn: {early < .05 ? 'under 0.1%' : pct(early)} of the total</div>}>
      {({ x, y, w, h }) => <>
        <path d={area(pts.filter(p => p[0] <= MAIN), x, y, h)} fill="var(--ink-3)" opacity={.5} /><path d={area(pts.filter(p => p[0] >= MAIN), x, y, h)} fill="var(--accent)" />
        <line className="ref" x2={w} y1={y(1)} y2={y(1)} />
      </>}
    </Plot>
  </Figure>
}
