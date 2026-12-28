import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { Figure, rng, Slider, Toggle, useWidth } from '@/ui'
import './horizon.css'

const draw = rng(62), Z = d3.sort(Array.from({ length: 64 }, () => draw.normal()), d3.descending)
/** Per-token log-ratios are independent with spread d, so the log-weight of L tokens has spread d√L. Weights are divided by the batch average, and the cap cuts each at that average. */
export function weights(d: number, L: number, cap: boolean) {
  const s = d * Math.sqrt(L), e = Z.map(z => Math.exp(s * z)), mean = d3.mean(e)!, raw = e.map(v => v / mean), w = cap ? raw.map(v => Math.min(1, v)) : raw, sum = d3.sum(w)
  return { share: w.map(v => v / sum), ess: sum ** 2 / d3.sum(w, v => v * v), lost: 1 - sum / d3.sum(raw) }
}

export function SixtyFourEpisodes() {
  const [e, setE] = useState(3), [d, setD] = useState(.03), [cap, setCap] = useState(false), [box, W] = useWidth()
  const L = Number((10 ** e).toPrecision(2)), { share, ess, lost } = useMemo(() => weights(d, L, cap), [d, L, cap]), H = W < 560 ? 320 : 400
  const tiles = useMemo(() => d3.treemap<{ v?: number; i?: number; children?: { v: number; i: number }[] }>().size([W, H]).tile(d3.treemapSquarify.ratio(1))(d3.hierarchy<{ v?: number; i?: number; children?: { v: number; i: number }[] }>({ children: share.map((v, i) => ({ v, i })) }).sum(n => n.v ?? 0)).leaves(), [share, W, H])
  return <Figure title="Sixty-four episodes share one update" illustrative="Simulated in your browser"
    caption="Drag only the length, from 1,000 to 10,000 tokens. The models are as similar as before, yet a few episodes take over. Then cap the weights: some episodes return, but most of the correction is thrown away."
    controls={<>
      <Slider label="Episode length" min={2.5} max={4.5} step={.05} value={e} onChange={setE} format={() => `${L.toLocaleString('en-US')} tokens`} />
      <Slider label="Typical log-ratio per token" min={.005} max={.06} step={.005} value={d} onChange={setD} format={v => v.toFixed(3)} />
      <Toggle label="Cap weights at the batch average" checked={cap} onChange={setCap} /></>}>
    <div ref={box} className="lh-tree" role="img" aria-label={`Share of the update per episode. The largest has ${Math.round(100 * share[0])} percent. Effective sample size ${ess.toFixed(1)} of 64.`}>
      {tiles.map(t => { const i = t.data.i!, s = share[i], w = t.x1 - t.x0, h = t.y1 - t.y0, big = w > 100 && h > 60
        return <i key={i} className={big ? 'huge' : ''} style={{ left: t.x0, top: t.y0, width: Math.max(0, w - Math.min(2, w / 4)), height: Math.max(0, h - Math.min(2, h / 4)), backgroundColor: `color-mix(in oklab, var(--seq-hi) ${Math.min(100, 12 + 88 * Math.sqrt(s / .16))}%, var(--seq-lo))` }}>{s > .045 && w > 44 && h > 24 ? `${Math.round(100 * s)}%` : ''}</i> })}
    </div>
    <div className="lh-big" style={{ minHeight: W < 560 ? 118 : 78 }}><b>{ess < 10 ? ess.toFixed(1) : Math.round(ess)}</b><div><div className="lh-share"><i style={{ width: `${100 * ess / 64}%` }} /><i /></div><strong>effective sample size</strong>, out of 64 episodes. {cap ? `The cap removed ${Math.round(100 * lost)}% of the weight: no longer right on average.` : 'Exact weights: right on average.'}</div></div>
  </Figure>
}
