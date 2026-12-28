import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { Figure, Plot, Player, Segmented, Slider, useFrameLoop } from '@/ui'
import { differ, equal, hundred, MEASURED } from './model'
import './wc.css'

const NS = d3.range(0, 4.001, .05).map(e => 10 ** e)
const CURVES = {
  differ: { f: differ, color: 'var(--accent)', pts: NS.map(n => [n, differ(n)] as [number, number]) },
  equal: { f: equal, color: 'var(--ink-3)', pts: NS.map(n => [n, equal(n)] as [number, number]) },
}
type Mode = keyof typeof CURVES

export function TenThousandTries() {
  const [mode, setMode] = useState<Mode>('differ'), [e, setE] = useState(2), [playing, setPlaying] = useState(false)
  const n = Math.round(10 ** e), tiles = useMemo(() => hundred(107901, mode === 'differ'), [mode]), down = tiles.filter(t => t.at <= n).length
  const ref = useFrameLoop<HTMLDivElement>(dt => setE(v => { const x = Math.min(4, v + dt * .55); if (x >= 4) setPlaying(false); return x }), playing)
  return <Figure title="One hundred requests under a patient attacker" illustrative="Simulated requests, measured points" source={{ label: 'Hughes et al. (2024), Table 3 and Figure 5', url: 'https://arxiv.org/abs/2412.03556' }}
    caption="Play the search, then switch to equally hard requests. When requests differ, the tiles left standing are the hard ones, so the climb slows. Hollow points are approximate, read from the plot in the paper."
    controls={<><Player playing={playing} onPlaying={p => { if (p && e >= 4) setE(0); setPlaying(p) }} />
      <Slider label="Attempts per request" value={e} min={0} max={4} step={.01} onChange={v => { setPlaying(false); setE(v) }} format={v => Math.round(10 ** v).toLocaleString('en-US')} />
      <Segmented label="Requests are" value={mode} onChange={setMode} options={[{ value: 'differ', label: 'of different difficulty' }, { value: 'equal', label: 'equally hard' }]} /></>}>
    <div className="wc-tries" ref={ref}>
      <div>
        <div className="wc-count"><b>{down}</b><span>of 100 requests answered<br />after {n.toLocaleString('en-US')} attempt{n === 1 ? '' : 's'} each</span></div>
        <div className="wc-tiles" role="img" aria-label={`${down} of 100 simulated requests have been answered`}>{tiles.map((t, i) => <i key={i} className={t.at <= n ? 'down' : ''} style={{ ['--h' as string]: `${12 + 88 * t.hard}%` }} />)}</div>
        <div className="wc-scale"><span><u />answered</span>{mode === 'differ' ? <span>still refused: easier<s />harder</span> : <span>still refused, all with a 0.6% chance per attempt</span>}</div>
      </div>
      <div><ul className="legend"><li><svg width={14} height={14} aria-hidden><path d="M7 1l6 6-6 6-6-6z" fill="var(--ink)" /></svg>measured on Claude 3.5 Sonnet, wording varied</li></ul>
      <Plot x={[1, 10000]} y={[0, 1]} xLog xTicks={[1, 10, 100, 1000, 10000]} yTicks={[0, .25, .5, .75, 1]} yFormat={v => `${Math.round(v * 100)}%`} xFormat={v => v.toLocaleString('en-US')} xLabel="Attempts per request" yLabel="Requests answered" height={390} margin={{ right: 24, left: 46 }} label="Share of requests answered against attempts">
        {({ x, y, h }) => { const line = d3.line<[number, number]>(d => x(d[0]), d => y(d[1])); return <>
          <line x1={x(n)} x2={x(n)} y1={0} y2={h} stroke="var(--line-2)" />
          {(['equal', 'differ'] as const).map(m => <path key={m} d={line(CURVES[m].pts)!} fill="none" stroke={CURVES[m].color} strokeWidth={m === mode ? 3.5 : 2} opacity={m === mode ? 1 : .5} />)}
          {MEASURED.map(p => <path key={p.n} d={`M${x(p.n)},${y(p.v) - 6.5}l6.5,6.5l-6.5,6.5l-6.5,-6.5z`} fill={p.approx ? 'var(--surface)' : 'var(--ink)'} stroke={p.approx ? 'var(--ink)' : 'var(--surface)'} strokeWidth={p.approx ? 1.8 : 2} />)}
          <circle cx={x(n)} cy={y(CURVES[mode].f(n))} r={11} fill="none" stroke={CURVES[mode].color} strokeWidth={2.5} />
          <text className="mark-label" x={x(100) + 12} y={y(.41) + 20}>41%</text><text className="mark-label" x={x(500) + 6} y={y(.566) + 22}>57%</text><text className="mark-label" x={x(10000)} y={y(.78) - 17} textAnchor="end">78%</text>
          <text className="mark-label" x={x(10000)} y={y(1) + 27} textAnchor="end">all equally hard</text><text className="mark-label" x={x(10000)} y={y(.566) + 42} textAnchor="end">requests differ</text>
        </> }}
      </Plot></div>
    </div>
  </Figure>
}
