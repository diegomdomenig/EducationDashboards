import { useMemo, useState } from 'react'
import { Figure, Plot, Slider } from '@/ui'
import { fitPool, fitReader, fixed, PAIRS, useChoices } from './model'
import './reward.css'

const X: [number, number] = [-1, 2.8], Y: [number, number] = [-.5, 2.9], TIE = 1.6 // padded has 80 more words than small case first
const CARE = 'var(--s1)', HURRY = 'var(--s7)'
/** Dots packed in a spiral, one per 5% of the labels. */
const spiral = (i: number) => { const a = i * 2.39996, r = 7.6 * Math.sqrt(i + .3); return [r * Math.cos(a), r * Math.sin(a)] }

export function TastePlane() {
  const [share, setShare] = useState(50), { own, choices } = useChoices()
  const path = useMemo(() => Array.from({ length: 41 }, (_, i) => fitPool(i / 40)), []), [len, small] = path[Math.round(share / 2.5)]
  const me = useMemo(() => fitReader(choices), [choices]), n = share / 5, padded = TIE * len > small
  const done = own && choices.length === PAIRS.length, cx = Math.max(X[0] + .12, Math.min(X[1] - .12, me[0])), cy = Math.max(Y[0] + .12, Math.min(Y[1] - .12, me[1])), out = cx !== me[0] || cy !== me[1]
  return <Figure title="The pooled scorer holds a taste that none of its raters has" illustrative="Invented raters, live fit"
    caption={`Each dot is a twentieth of the labels, placed at its rater's own taste. Raise the hurried rater's share: the scorer moves along the dotted line, where no rater sits. Near one half it starts to rank the padded answer above the small case.${done ? ' The diamond is your own taste, from your eight choices, and is not in the pool.' : ''}`}
    controls={<Slider label="Labels from the hurried rater" value={share} onChange={setShare} min={0} max={100} step={5} format={v => `${v}%`} />}>
    <Plot label={`Pooled scorer values fifty extra words at ${len.toFixed(2)} and a worked small case at ${small.toFixed(2)}`} x={X} y={Y} height={460} margin={{ left: 34, right: 12 }} xTicks={[-1, 0, 1, 2]} yTicks={[0, 1, 2]} xFormat={v => fixed(v, 0)} xLabel="Score added by 50 extra words" yLabel="Score added by a worked small case">
      {({ x, y, w, h }) => { const tiny = w < 480, end = [x(path[0][0]), y(path[0][1])], far = [x(path[40][0]), y(path[40][1])]
        const a = [x(Y[0] / TIE), h], b = [x(Y[1] / TIE), 0], flip = x(len) > w * .7, under = tiny && share < 15, off = share < 15 || share > 85 ? 46 : 26
        return <>
          <path d={`M0,0H${b[0]}L${a[0]},${h}H0Z`} fill="var(--s4)" opacity={padded ? .07 : .2} style={{ transition: 'opacity .3s' }} /><path d={`M${w},0H${b[0]}L${a[0]},${h}H${w}Z`} fill="var(--s2)" opacity={padded ? .2 : .06} style={{ transition: 'opacity .3s' }} />
          <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="var(--surface)" strokeWidth={3} />
          <text className="tick" x={12} y={22}>{tiny ? 'Small case first' : 'Small case first scores higher'}</text>{tiny && <text className="tick" x={12} y={38}>scores higher</text>}
          <text className="tick" x={w - 12} y={tiny ? 76 : 22} textAnchor="end">{tiny ? 'Padded' : 'Padded scores higher'}</text>{tiny && <text className="tick" x={w - 12} y={92} textAnchor="end">scores higher</text>}
          <path d={path.map((p, i) => `${i ? 'L' : 'M'}${x(p[0])},${y(p[1])}`).join('')} fill="none" stroke="var(--ink-2)" strokeWidth={1.5} strokeDasharray="2 5" />
          {Array.from({ length: 20 }, (_, i) => { const hurried = i < n, k = hurried ? i : i - n, [dx, dy] = spiral(k), o = hurried ? far : end; return <circle key={i} cx={o[0] + dx} cy={o[1] + dy} r={5} fill={hurried ? HURRY : CARE} stroke="var(--surface)" strokeWidth={1} /> })}
          <text className="mark-label" x={end[0] - (tiny ? 36 : 46)} y={end[1] + 4} textAnchor="end">{tiny ? 'Careful' : 'Careful rater'}</text>
          <text className="mark-label" x={far[0]} y={far[1] - 46} textAnchor="middle">{tiny ? 'Hurried' : 'Hurried rater'}</text>
          {done && <g transform={`translate(${x(cx)},${y(cy)})`}>
            {out ? <path d="M-6,-6L9,0L-6,6Z" transform={`rotate(${Math.atan2(y(me[1]) - y(cy), x(me[0]) - x(cx)) * 180 / Math.PI})`} fill="var(--ink)" /> : <rect x={-6} y={-6} width={12} height={12} transform="rotate(45)" fill="var(--surface)" stroke="var(--ink)" strokeWidth={2} />}
            <text className="mark-label" y={cy < .3 ? -16 : 26} textAnchor={x(cx) < 60 ? 'start' : x(cx) > w - 90 ? 'end' : 'middle'}>{out ? `You: ${fixed(me[0])}, ${fixed(me[1])}` : 'You'}</text></g>}
          <g key={w} style={{ transform: `translate(${x(len)}px,${y(small)}px)`, transition: 'transform .25s' }}><circle r={17} fill="var(--accent)" stroke="var(--surface)" strokeWidth={3} /><circle r={6} fill="var(--surface)" /><text className="rm-big" x={under ? 0 : flip ? -off : off} y={under ? 58 : 6} textAnchor={under ? 'middle' : flip ? 'end' : 'start'}>{tiny ? 'Scorer' : 'Pooled scorer'}</text></g>
        </> }}
    </Plot>
  </Figure>
}
