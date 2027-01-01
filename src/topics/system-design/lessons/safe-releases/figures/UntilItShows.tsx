import { useState } from 'react'
import * as d3 from 'd3'
import { Figure, Plot, Segmented, Slider } from '@/ui'
import { duration, needed, PURCHASES } from './release'
import './releases.css'

const FAULTS = [5, 50, 500, 5000], MIN = .2, MAX = 525600 * 5
const tone = (i: number) => `color-mix(in oklab, var(--seq-hi) ${[38, 58, 80, 100][i]}%, var(--seq-lo))`
const name = (n: number) => `1 in ${n.toLocaleString('en-US')}`

/** a little wider than the slider's range, so that no marker is cut at the edge */
const X: [number, number] = [.0008, .62], PLACES = Array.from({ length: 160 }, (_, i) => .001 * 1.035 ** i)
const STOPS = [.1, .2, .5, 1, 2, 5, 10, 20, 30, 40, 50]

export function UntilItShows() {
  const [b, setB] = useState(.001), [at, setAt] = useState(6), share = STOPS[at] / 100
  const time = (n: number, s: number) => needed(1 / n, b) / (PURCHASES * s)
  const line = d3.line<number>()
  return <Figure title="How long until the fault can be told from chance" illustrative="Calculated from the rule in the text"
    controls={<><div className="sr-wide"><Slider label="Share of purchases on the new version" value={at} min={0} max={STOPS.length - 1} onChange={setAt} format={i => `${STOPS[i]}%`} /></div>
      <Segmented label="Purchases that fail anyway" value={b} onChange={setB} options={[{ value: 0, label: 'none' }, { value: .0001, label: '1 in 10,000' }, { value: .001, label: '1 in 1,000' }, { value: .01, label: '1 in 100' }]} /></>}
    caption="Both scales grow by factors of ten. Raise the ordinary failures to 1 in 100: the frequent fault hardly notices, and the rare ones move up out of reach.">
    <Plot x={X} y={[MIN, MAX]} xLog yLog clip height={400} margin={{ left: 76, right: 16 }} xTicks={[.001, .01, .1, .5]} xFormat={v => `${+(v * 100).toFixed(1)}%`} yTicks={[1, 10, 60, 720, 10080, 43200, 525600]} yFormat={v => ({ 1: '1 min', 10: '10 min', 60: '1 hour', 720: '12 hours', 10080: '1 week', 43200: '1 month', 525600: '1 year' } as Record<number, string>)[v]} xLabel="Share of purchases on the new version" yLabel="Time until the fault shows"
      label={`Time until a fault shows against group size. At ${STOPS[at]}%: ${FAULTS.map(n => `${name(n)}, ${duration(time(n, share))}`).join('; ')}.`}>
      {({ x, y, w, h }) => <>
        <line x1={x(share)} x2={x(share)} y2={h} stroke="var(--accent)" strokeWidth={2} />
        {FAULTS.map((n, i) => { line.x(s => x(s)).y(s => y(time(n, s)))
          // the first place where the name fits below the top edge and beside the vertical line; on a phone it sits in a gap of its line
          const steep = w < 420, at = PLACES.find(s => steep ? y(time(n, s)) > 14 && x(s) > 34 && Math.abs(x(s) - x(share)) > 42 : y(time(n, s)) > 27 && (x(share) < x(s) - 9 || x(share) > x(s) + 100)) ?? .02
          return <g key={n}><path d={line(X)!} fill="none" stroke={tone(i)} strokeWidth={3} />
            <text className={`mark-label ${steep ? 'sr-halo' : ''}`} x={x(at)} y={y(time(n, at)) + (steep ? 4 : -11)} textAnchor={steep ? 'middle' : 'start'}>{name(n)}</text>
            <circle cx={x(share)} cy={y(Math.max(MIN, time(n, share)))} r={6} fill={tone(i)} stroke="var(--surface)" strokeWidth={2} /></g> })}
      </>}
    </Plot>
    <div className="sr-rows" aria-live="polite"><div className="head"><span>The fault breaks</span><span>With {STOPS[at]}% it shows after</span><span>Buyers harmed by then</span></div>
      {FAULTS.map((n, i) => <div key={n}><span><i style={{ background: tone(i) }} />{name(n)} purchases</span><b>{duration(time(n, share))}</b><span>{Math.round(needed(1 / n, b) / n).toLocaleString('en-US')}</span></div>)}</div>
  </Figure>
}
