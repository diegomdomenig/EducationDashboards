import { useMemo, useState } from 'react'
import { Figure, Legend, Plot, PlotTip, Slider } from '@/ui'
import { softmax } from './explanations'
import { dot, P0, R, RANKED } from './shared'
import './policy.css'

const END = 1e7, STOP = 200, iA = RANKED.findIndex(e => e.id === 'A'), iB = RANKED.findIndex(e => e.id === 'B')
type P = { t: number; a: number; b: number }
/** Exact gradient ascent with step 0.1. Past the first 1,000 updates, blocks of updates over which little changes are taken together. */
function race(pb: number) {
  let z = P0.map((p, i) => Math.log(i === iB ? pb : p * (1 - pb) / (1 - P0[iB]))), t = 0, cross: number | null = null
  const out: P[] = []
  while (true) {
    const pi = softmax(z), j = dot(pi, R), g = pi.map((p, i) => p * (R[i] - j)), biggest = Math.max(...g.map(Math.abs))
    out.push({ t, a: pi[iA], b: pi[iB] })
    if (cross === null && pi[iB] > pi[iA]) cross = t
    if (t >= END) return { out, cross }
    const h = Math.min(END - t, t < 1000 ? 1 : Math.max(1, Math.min(.2 / biggest, t * .02)))
    z = z.map((v, i) => v + .1 * h * g[i]); t += h
  }
}
/** Drop points too close to the last kept one to be told apart on screen. */
const thin = (ps: P[]) => ps.reduce<P[]>((kept, p, i) => { const q = kept.at(-1); if (!q || i === ps.length - 1 || p.t > q.t * 1.05 || Math.abs(p.b - q.b) > .02 || Math.abs(p.a - q.a) > .02) kept.push(p); return kept }, [])
const say = (n: number) => n >= 1e6 ? `${(n / 1e6).toFixed(1)} million` : n >= 1000 ? (+n.toPrecision(2)).toLocaleString('en-US') : String(Math.round(n))

export function RareAnswer() {
  const [pb, setPb] = useState(.08), [hover, setHover] = useState<number | null>(null)
  const { out, cross } = useMemo(() => race(pb), [pb]), pts = useMemo(() => thin(out.filter(p => p.t >= 1)), [out])
  const at = hover === null ? null : pts.reduce((m, p) => Math.abs(Math.log(p.t / hover)) < Math.abs(Math.log(m.t / hover)) ? p : m)
  const late = out.find(p => p.t >= STOP)!.b, share = late < .01 ? 'under 1%' : `${Math.round(100 * late)}%`
  const text = cross === null ? null : cross < 1 ? 'Ahead from the start' : `Overtakes after ${say(cross)} updates`
  return <Figure title="With luck removed, the best answer still has to outgrow a more common rival" illustrative="Computed from the invented ratings"
    caption="Lower the starting share of small case first and watch the overtaking point move right. Each small cut multiplies the wait, because the rival fills the space first and leaves the better answer rarely seen."
    controls={<Slider label="Small case first, share at the start" value={pb} onChange={setPb} min={.03} max={.2} step={.01} format={v => `${Math.round(100 * v)}%`} />}>
    <Legend items={[{ label: 'Small case first, rated 9', color: 'var(--s4)' }, { label: 'Count choices, rated 8', color: 'var(--s3)' }, { label: 'Other six', color: 'var(--neutral)' }]} />
    <Plot label="Shares of answers over exact updates" x={[1, END]} y={[0, 1]} xLog xTicks={8} yTicks={[0, .25, .5, .75, 1]} yFormat={v => `${Math.round(100 * v)}%`} xFormat={v => v < 1e4 ? v.toLocaleString('en-US') : v < 1e6 ? `${v / 1e3}K` : `${v / 1e6}M`} height={390} margin={{ top: 56 }} xLabel="Exact updates (log scale)" onHover={p => setHover(p?.x ?? null)}
      overlay={({ x, w, h }) => at && <PlotTip x={x(at.t)} y={h * .5} w={w}><b>After {say(at.t)} updates</b><span><i style={{ background: 'var(--neutral)' }} />Other six<em>{(100 * (1 - at.a - at.b)).toFixed(1)}%</em></span><span><i style={{ background: 'var(--s3)' }} />Count choices<em>{(100 * at.a).toFixed(1)}%</em></span><span><i style={{ background: 'var(--s4)' }} />Small case first<em>{(100 * at.b).toFixed(at.b < .001 ? 3 : 1)}%</em></span></PlotTip>}>
      {({ x, y, w, h }) => {
        const band = (lo: (p: P) => number, hi: (p: P) => number) => `M${pts.map(p => `${x(p.t)},${y(hi(p))}`).join('L')}L${[...pts].reverse().map(p => `${x(p.t)},${y(lo(p))}`).join('L')}Z`
        const c = cross === null ? null : x(Math.max(1, cross)), early = cross !== null && cross < STOP
        return <>
          <path d={band(() => 0, p => p.b)} fill="var(--s4)" fillOpacity={.75} /><path d={band(p => p.b, p => p.a + p.b)} fill="var(--s3)" fillOpacity={.65} /><path d={band(p => p.a + p.b, () => 1)} fill="var(--neutral)" fillOpacity={.55} />
          {[(p: P) => p.b, (p: P) => p.a + p.b].map((f, i) => <path key={i} d={`M${pts.map(p => `${x(p.t)},${y(f(p))}`).join('L')}`} fill="none" stroke="var(--surface)" strokeWidth={2} strokeLinejoin="round" />)}
          <rect x={x(STOP)} width={w - x(STOP)} height={h} fill="var(--surface)" opacity={.3} />
          <line className="ref" x1={x(STOP)} x2={x(STOP)} y1={-6} y2={h} />
          <text className="tick" x={x(STOP) + (early ? 6 : 0)} y={-12} textAnchor={early ? 'start' : 'end'}>{w > 500 ? `Runs above stop: small case first ${share}` : 'Runs above stop'}</text>
          {c !== null && <line x1={c} x2={c} y1={-28} y2={h} stroke="var(--ink)" strokeWidth={2} />}
          {c !== null && text && <text className="pg-cond" x={Math.min(c, w - text.length * 7.6)} y={-35}>{text}</text>}
          {at && <line x1={x(at.t)} x2={x(at.t)} y2={h} stroke="var(--ink-2)" />}
        </>
      }}
    </Plot>
  </Figure>
}
