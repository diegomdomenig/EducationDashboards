import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { Figure, Plot, Segmented, useColors, useWidth } from '@/ui'
import { remember } from './compute'
import './lca.css'

const N = 128, STRIDE = 2, RUNS = 8
export function Forgetting() {
  const [d, setD] = useState(32), c = useColors(), [box, W] = useWidth()
  const data = useMemo(() => [false, true].map(over => {
    const hits = Array.from({ length: N / STRIDE }, () => new Float32Array(N))
    for (let s = 0; s < RUNS; s++) remember(d, N, STRIDE, over, s * 77 + 1, hits)
    return hits.map(h => h.map(v => v / RUNS))
  }), [d])
  const pics = useMemo(() => { const ramp = d3.interpolateLab(c['seq-lo'], c['seq-hi'])
    return data.map(hits => { const cv = document.createElement('canvas'), k = 4; cv.width = hits.length * k; cv.height = N * k / 2; const g = cv.getContext('2d')!
      hits.forEach((h, x) => { for (let a = 0; a < (x + 1) * STRIDE; a++) { g.fillStyle = ramp(h[a]); g.fillRect(x * k, a * k / 2, k, k / 2) } }); return cv.toDataURL() }) }, [data, c])
  const sum = (h: Float32Array, a: number, b: number) => h.slice(a, b).reduce((x, y) => x + y, 0)
  const wide = W >= 620, ticks = [0, 32, 64, 96, 128]
  return <Figure title="Two ways to forget" illustrative="Simulated, average of 8 runs"
    caption="Read each picture left to right as the matrix fills. Adding fades everything at once. Overwriting keeps a band of recent pairs and drops the rest. A larger matrix delays both patterns."
    controls={<><Segmented label="Size of the matrix" options={[16, 32, 48].map(v => ({ value: v, label: `${v} × ${v}` }))} value={d} onChange={setD} />
      <ul className="lca-key" style={{ margin: '0 0 8px' }}><li>Never recalled<i className="lca-ramp" />always</li><li><i className="lca-dash" />Reach of a plain list of equal size ({d / 2} pairs)</li></ul></>}>
    <div className="lca-two" ref={box}>{data.map((hits, i) => { const last = hits[hits.length - 1]
      return <div key={i}><p className="lca-title">{i ? 'Overwrite what is similar' : 'Add every pair'}</p>
        <p className="lca-sub">After 128 pairs, {sum(last, 0, N).toFixed(0)} can be recalled: {sum(last, 0, 16).toFixed(0)} of the newest 16, {sum(last, 96, 128).toFixed(0)} of the oldest 32.</p>
        <Plot label={`Recall by age and number of pairs written, ${i ? 'overwriting' : 'adding'}. After 128 pairs ${sum(last, 0, N).toFixed(0)} are recalled.`} x={[0, N]} y={[N, 0]} xTicks={ticks} yTicks={ticks} height={wide ? 350 : 300} xLabel="Pairs written so far" yLabel="Pairs written since this one" margin={{ left: 40, right: 8 }}>
          {({ x, y, w, h }) => <><image href={pics[i]} width={w} height={h} preserveAspectRatio="none" style={{ imageRendering: 'pixelated' }} />
            <line x1={x(d / 2)} x2={w} y1={y(d / 2)} y2={y(d / 2)} stroke="var(--surface)" strokeWidth={5} />
            <line x1={x(d / 2)} x2={w} y1={y(d / 2)} y2={y(d / 2)} stroke="var(--ink)" strokeWidth={2.5} strokeDasharray="7 5" /></>}
        </Plot></div> })}</div>
  </Figure>
}
