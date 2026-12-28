import { useState } from 'react'
import { Figure, Plot, PlotTip, Segmented, Slider } from '@/ui'
import { COMPUTE, P, RATE, secs, TRAFFIC } from './model'
import './dt.css'

const LINK = 25e9, X: [number, number] = [64, 65536], Y: [number, number] = [.15, 800]
const SEQS = 1024, BATCH = SEQS * 8192
const n0 = (v: number) => Math.round(v).toLocaleString('en-US')

export function TheWall() {
  const [how, setHow] = useState<'all' | 'once'>('all'), [k, setK] = useState(0), [hx, setHx] = useState<number | null>(null)
  const seqs = SEQS * 2 ** k, B = BATCH * 2 ** k, work = B / RATE, ex = 6 * P / LINK / (how === 'all' ? 1 : 8), wall = work / ex
  const first = wall < seqs, near = +wall.toPrecision(2)
  return <Figure title="Where adding chips stops helping" illustrative="Computed estimates"
    caption="A step can be no shorter than its computing (teal) or its exchange (orange). Change how the exchange is organized, then the batch. Watch which of the two limits comes first."
    controls={<>
      <Segmented label="Over the network" value={how} onChange={setHow} options={[{ value: 'all', label: 'Every GPU fetches everything' }, { value: 'once', label: 'Each server fetches once' }]} />
      <Slider label="Tokens per step" value={k} onChange={setK} min={-3} max={3} format={v => `${(BATCH * 2 ** v / 1e6).toFixed(1)} million`} />
    </>}>
    <dl className="dt-after dt-limits" aria-live="polite">
      <div className={first ? 'on' : ''}><dt><i style={{ background: TRAFFIC }} />Network limit</dt><dd>{near.toLocaleString('en-US')} GPUs{first && <small>comes first</small>}</dd></div>
      <div className={first ? '' : 'on'}><dt><i style={{ background: 'var(--ink)' }} />One sequence per GPU</dt><dd>{n0(seqs)} GPUs{!first && <small>comes first</small>}</dd></div>
    </dl>
    <Plot label={`Seconds per step against number of GPUs. Computing falls in proportion. The exchange takes ${secs(ex)} at any size, which gives a network limit of about ${near} GPUs. The text can be divided among at most ${seqs} GPUs.`} x={X} y={Y} xLog yLog height={410} yLabel="Seconds per step" xLabel="GPUs" xTicks={[64, 256, 1024, 4096, 16384, 65536]} yTicks={[1, 10, 100]} xFormat={n0} yFormat={String} clip
      onHover={p => setHx(p?.x ?? null)} overlay={({ x, y, w }) => hx !== null && <PlotTip x={x(hx)} y={y(Math.max(work / hx, ex))} w={w}><b>{n0(hx)} GPUs</b>{hx > seqs ? <span>More GPUs than sequences</span> : <><span><i style={{ background: COMPUTE }} />Computing<em>{secs(work / hx)}</em></span><span><i style={{ background: TRAFFIC }} />Exchange<em>{secs(ex)}</em></span></>}</PlotTip>}>
      {({ x, y, w, h }) => { const fy = y(ex), lx = x(seqs), wx = x(wall), pt = (n: number) => `${x(n)},${y(work / n)}`, ox = x(SEQS), oy = y(BATCH / RATE / SEQS), slim = w < 420
        return <>
          <rect y={fy} width={w} height={h - fy} fill={TRAFFIC} opacity={.13} />
          {first && <path d={`M${wx},${fy}L${lx},${fy}L${pt(seqs)}Z`} fill={TRAFFIC} opacity={.4} />}
          <rect x={lx} width={w - lx} height={h} fill="var(--ink)" opacity={.09} />
          <path d={`M0,${fy}L${w},${fy}`} stroke={TRAFFIC} strokeWidth={2} fill="none" />
          <path d={`M${pt(X[0])}L${pt(X[1])}`} stroke={COMPUTE} strokeWidth={2} strokeDasharray="6 5" fill="none" />
          <line x1={lx} x2={lx} y2={h} stroke="var(--ink)" strokeWidth={2} />
          <path d={`M${pt(X[0])}L${pt(Math.min(wall, seqs))}`} stroke={COMPUTE} strokeWidth={5} strokeLinecap="round" fill="none" />
          {first && <path d={`M${wx},${fy}L${lx},${fy}`} stroke={TRAFFIC} strokeWidth={5} fill="none" />}
          <text className="mark-label" x={lx + (slim && k > 0 ? -8 : 8)} y={16} textAnchor={slim && k > 0 ? 'end' : 'start'}>{slim ? 'No text left' : 'No text left to share out'}</text>
          <text className="mark-label" x={k > 0 ? 8 : w - 8} y={fy + (k > 0 ? 20 : -9)} textAnchor={k > 0 ? 'start' : 'end'}>{!slim && 'Exchange, '}{secs(ex)}</text>
          <circle cx={wx} cy={fy} r={7} fill={first ? TRAFFIC : 'var(--surface)'} stroke={first ? 'var(--surface)' : TRAFFIC} strokeWidth={3} />
          <path d={`M${ox},${oy - 8}l8,8l-8,8l-8,-8Z`} fill="var(--ink)" stroke="var(--surface)" strokeWidth={2} />
          <text className="mark-label" x={ox + (k < 0 ? 14 : -12)} y={oy + (k < 0 ? 5 : 20)} textAnchor={k < 0 ? 'start' : 'end'}>{slim ? 'Olmo, 4.2 s' : 'Olmo’s real step, 4.2 s'}</text>
        </> }}
    </Plot>
  </Figure>
}
