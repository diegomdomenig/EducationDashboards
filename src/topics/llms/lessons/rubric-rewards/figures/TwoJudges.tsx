import { useState } from 'react'
import * as d3 from 'd3'
import { DataTable, Figure, Legend, Plot, PlotTip, Segmented, Toggle, useWidth } from '@/ui'
import { MEDICAL, SCIENCE } from './dropoutData'
import './rub.css'

const at = (i: number) => i * 20
export function TwoJudges() {
  const [field, setField] = useState<'science' | 'medical'>('science'), [drop, setDrop] = useState(false), [hover, setHover] = useState<number | null>(null), [ref, W] = useWidth()
  const sci = field === 'science', d = sci ? SCIENCE : MEDICAL, dropped = sci && drop ? SCIENCE.dropped : null, small = W < 560
  const peak = sci ? 200 : 240, wide = sci ? 30 : 20, gap = d.cheap[wide] - d.strong[wide]
  return <Figure title="The judge that gives the reward does not see the turn" source={{ label: 'Yang et al. 2026, Figures 2, 3 and 8', url: 'https://arxiv.org/abs/2608.11669' }}
    controls={<><Segmented label="Questions" value={field} onChange={setField} options={[{ value: 'science', label: 'Science' }, { value: 'medical', label: 'Medical' }]} />{sci && <Toggle label="Show training with half the criteria dropped" checked={drop} onChange={setDrop} />}</>}
    caption={!sci ? 'The gap grows from 29 points to about 44 at step 400, then narrows to 37 as the cheap judge’s score falls too. Approximate, read from the plot.' : dropped ? 'The dashed run scores higher and falls later, but it still falls. The shading belongs to the run with all criteria. Approximate, read from the plots.' : 'Both judges mark the same answers. Compare the two curves after step 200. Approximate, read from the plots; the cheap judge’s curve is the stronger judge’s plus the published gap.'}>
    <div ref={ref}><Plot x={[0, 600]} y={sci ? [30, 100] : [10, 80]} height={small ? 370 : 420} margin={{ right: small ? 14 : 180 }} xTicks={[0, 200, 400, 600]} yTicks={sci ? [40, 60, 80, 100] : [20, 40, 60, 80]} yFormat={v => `${v}%`} xLabel="Training step" yLabel="Share of rubric points" onHover={p => setHover(p ? Math.max(0, Math.min(30, Math.round(p.x / 20))) : null)}
      label={`Scores during training on ${field} questions. The cheap judge goes from ${d.cheap[0]} to ${d.cheap[30]} percent. The stronger judge goes from ${d.strong[0]} to a peak near step ${peak} and ends at ${d.strong[30]} percent.`}
      overlay={({ x, w, h }) => hover !== null && <PlotTip x={x(at(hover))} y={h * .75} w={w}><b>Step {at(hover)}</b><span><i style={{ background: 'var(--s7)' }} />Cheap judge<em>{Math.round(d.cheap[hover])}%</em></span><span><i style={{ background: 'var(--s1)' }} />Stronger judge<em>{Math.round(d.strong[hover])}%</em></span>{dropped && <span><i style={{ background: 'var(--s1)', opacity: .5 }} />Stronger judge, half dropped<em>{Math.round(dropped[hover])}%</em></span>}</PlotTip>}>
      {({ x, y, w }) => { const line = d3.line<number>((_, k) => x(at(k)), v => y(v)).curve(d3.curveMonotoneX), area = d3.area<number>((_, k) => x(at(k)), (_, k) => y(d.strong[k]), v => y(v)).curve(d3.curveMonotoneX), lx = small ? w - 4 : w + 12, an = small ? 'end' : 'start' as const
        const gx = x(at(wide)) - 14, gy = (y(d.cheap[wide]) + y((dropped ?? d.strong)[wide])) / 2, py = y(d.strong[peak / 20])
        return <>
          <path d={area(d.cheap)!} fill="var(--s7)" opacity={.16} />
          {dropped && <><path d={line(dropped)!} fill="none" stroke="var(--s1)" strokeWidth={2.5} strokeDasharray="7 5" />{!small && <text className="mark-label" x={lx} y={y(dropped[30]) - 10}>Stronger judge, half the<tspan x={lx} dy={17}>criteria dropped: {Math.round(dropped[30])}%</tspan></text>}</>}
          <path d={line(d.cheap)!} fill="none" stroke="var(--s7)" strokeWidth={4} strokeLinecap="round" /><path d={line(d.strong)!} fill="none" stroke="var(--s1)" strokeWidth={4} strokeLinecap="round" />
          <circle cx={x(peak)} cy={py} r={7} fill="var(--s1)" stroke="var(--surface)" strokeWidth={2.5} />
          {small && !sci ? <text className="mark-label" x={x(peak) + 12} y={py + 29} textAnchor="end">Peak</text> : <text className="mark-label" x={x(peak)} y={py + (sci ? 27 : 33)} textAnchor="middle">{small ? 'Peak' : 'Stronger judge peaks'}<tspan x={x(peak)} dy={16} style={{ fontWeight: 450 }}>near step {peak}</tspan></text>}
          <path d={`M${x(at(wide)) - 5} ${y(d.cheap[wide]) + 5}h10M${x(at(wide))} ${y(d.cheap[wide]) + 5}V${y(d.strong[wide]) - 5}m-5 0h10`} stroke="var(--ink)" strokeWidth={1.5} fill="none" />
          {hover !== null && [d.cheap, d.strong].map((s, k) => <circle key={k} cx={x(at(hover))} cy={y(s[hover])} r={5} fill={k ? 'var(--s1)' : 'var(--s7)'} stroke="var(--surface)" strokeWidth={2} />)}
          <text className="mark-label" x={lx} y={small ? y(Math.max(...d.cheap.slice(15))) - 14 : y(d.cheap[30]) + 4} textAnchor={an}>Cheap judge: {Math.round(d.cheap[30])}%</text>
          <text className="mark-label" x={lx} y={y(d.strong[30]) + (small ? 26 : dropped ? 14 : 4)} textAnchor={an}>Stronger judge: {Math.round(d.strong[30])}%</text>
          {hover === null && <text x={gx} y={gy + 3} textAnchor="end" className="rb-gap" style={{ fontSize: small ? 28 : 42 }}>{Math.round(gap)}<tspan style={{ fontSize: 14, fontWeight: 500, letterSpacing: 0 }} dx={5}>points</tspan><tspan x={gx} dy={small ? 18 : 21} style={{ fontSize: 13, fontWeight: 500, letterSpacing: 0 }}>apart at {sci ? 'the end' : 'step 400'}</tspan></text>}
        </> }}
    </Plot>{dropped && small && <Legend items={[{ label: `Stronger judge, half the criteria dropped: ${Math.round(dropped[30])}%`, color: 'var(--s1)', shape: 'dash' }]} />}</div>
    <DataTable head={['Step', 'Cheap judge', 'Stronger judge', ...(sci ? ['Stronger judge, half dropped'] : [])]} rows={d3.range(0, 31, 2).map(k => [at(k), `${d.cheap[k]}%`, `${d.strong[k]}%`, ...(sci ? [`${SCIENCE.dropped[k]}%`] : [])])} />
  </Figure>
}
