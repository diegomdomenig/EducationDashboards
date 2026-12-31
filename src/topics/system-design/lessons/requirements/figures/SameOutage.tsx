import { useRef, useState, type PointerEvent } from 'react'
import * as d3 from 'd3'
import { Figure, Plot, Slider } from '@/ui'
import './requirements.css'

/** Requests per second through one day: quiet nights, a daytime hill and a flat-topped evening peak, scaled to 500,000 a day. */
const DAY = 500_000, NIGHT = 1, PEAK = DAY / 86_400 * 5, bell = (d: number, s: number) => Math.exp(-d * d / (2 * s * s))
const evening = (h: number) => (PEAK - NIGHT) * (h < 19.4 ? bell(h - 19.4, .8) : h > 20.7 ? bell(h - 20.7, .8) : 1)
const hill = (h: number) => bell(h - 13.5, 2.5), MIN = d3.range(0, 1440).map(m => (m + .5) / 60)
const HILL = (DAY / 60 - d3.sum(MIN, h => NIGHT + evening(h))) / d3.sum(MIN, hill)
const rate = (h: number) => Math.min(PEAK, NIGHT + evening(h) + HILL * hill(h))
const LIMIT = { time: 43.2, requests: 15_000 }, clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const CURVE = d3.range(0, 24.01, .1).map(h => [h, rate(h)] as [number, number])
const MARGIN = { left: 40, right: 12 }

export function SameOutage() {
  const [start, setStart] = useState(19 * 60 + 40), [len, setLen] = useState(43), grab = useRef<number | null>(null)
  const failed = d3.sum(d3.range(start, start + len), m => rate((m + .5) / 60) * 60), latest = 1440 - len
  const place = (m: number) => setStart(Math.max(0, Math.min(latest, Math.round(m / 5) * 5)))
  const rows = [
    { name: 'Counted by time', got: `${len} minutes down`, may: '43 permitted', share: len / LIMIT.time },
    { name: 'Counted by requests', got: `${d3.format(',')(Math.round(failed / 100) * 100)} failed`, may: '15,000 permitted', share: failed / LIMIT.requests },
  ], TOP = 6
  return <Figure title="One outage, two verdicts" illustrative="Computed from an illustrative day of 500,000 requests"
    caption="Drag the outage from the evening peak into the night. The verdict by time never moves, and the one by requests does. Then find how short an outage at the peak must be to pass both."
    controls={<><Slider label="Outage begins at" value={start} min={0} max={1435} step={5} format={clock} onChange={place} /><Slider label="Length" value={len} min={5} max={120} step={1} format={v => `${v} minutes`} onChange={v => { setLen(v); setStart(Math.min(start, 1440 - v)) }} /></>}>
    <Plot x={[0, 24]} y={[0, 32]} height={270} margin={MARGIN} xTicks={[0, 4, 8, 12, 16, 20, 24]} yTicks={[0, 10, 20, 30]} xFormat={h => `${String(h).padStart(2, '0')}:00`} yLabel="Requests per second" label={`Requests per second over a day, with an outage from ${clock(start)} to ${clock(start + len)}`}>
      {p => {
        const x0 = p.x(start / 60), x1 = p.x((start + len) / 60), area = d3.area<[number, number]>(d => p.x(d[0]), p.y(0), d => p.y(d[1])), lost = d3.range(start / 60, (start + len) / 60 + .001, len / 60 / 24).map(h => [h, rate(h)] as [number, number])
        const at = (e: PointerEvent<SVGGElement>) => p.x.invert(e.clientX - e.currentTarget.ownerSVGElement!.getBoundingClientRect().left - MARGIN.left) * 60
        return <>
          <path d={area(CURVE)!} fill="color-mix(in oklab, var(--ink-3) 26%, var(--surface))" /><path d={d3.line<[number, number]>(d => p.x(d[0]), d => p.y(d[1]))(CURVE)!} fill="none" stroke="var(--ink-2)" strokeWidth={2} />
          <g className="rq-outage" onPointerDown={e => { grab.current = at(e) - start; e.currentTarget.setPointerCapture(e.pointerId) }} onPointerMove={e => grab.current !== null && place(at(e) - grab.current)} onPointerUp={() => grab.current = null} onPointerCancel={() => grab.current = null}>
            <rect x={(x0 + x1) / 2 - Math.max(22, (x1 - x0) / 2 + 6)} width={Math.max(44, x1 - x0 + 12)} y={-6} height={p.h + 6} fill="transparent" />
            <rect x={x0} width={x1 - x0} y={0} height={p.h} fill="color-mix(in oklab, var(--bad) 14%, transparent)" />
            <path d={area(lost)!} fill="var(--bad)" /><path d={`M${x0} 0V${p.h}M${x1} 0V${p.h}`} stroke="var(--bad)" strokeWidth={1.5} />
            <rect x={(x0 + x1) / 2 - 17} y={-9} width={34} height={18} rx={9} fill="var(--bad)" /><path d={`M${(x0 + x1) / 2 - 5} -3l-4 3l4 3M${(x0 + x1) / 2 + 5} -3l4 3l-4 3`} fill="none" stroke="var(--surface)" strokeWidth={1.75} strokeLinecap="round" />
          </g>
        </>
      }}
    </Plot>
    <div className="rq-meters" aria-live="polite">{rows.map((r, i) => { const ok = r.share <= 1; return <div key={r.name}>
      <p><b>{r.name}</b><span>{r.got}, {r.may}</span></p>
      <div className="rq-meter"><i className={`${ok ? 'ok' : 'over'}${r.share > TOP ? ' broken' : ''}`} style={{ width: `${100 * Math.min(r.share, TOP) / TOP}%` }} /><s style={{ left: `${100 / TOP}%` }} />{i === 0 && <span className="rq-limit" style={{ left: `${100 / TOP}%` }}>all that 30 days permit</span>}</div>
      <strong className={ok ? 'ok' : 'over'}>{ok ? 'within 99.9%' : `${r.share.toFixed(1)} times the limit`}</strong>
    </div> })}</div>
  </Figure>
}
