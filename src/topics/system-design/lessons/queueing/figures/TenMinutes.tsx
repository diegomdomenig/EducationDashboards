import { useState } from 'react'
import { Figure, Legend, Slider } from '@/ui'
import { Readouts, TimeStrip } from '../../../shared/queue/views'
import './queueing.css'

const CAP = 20, FROM = 300, TO = 900, END = 2400
const span = (s: number) => s < 300 ? `${Math.round(s)} s` : `${+(s / 60).toFixed(1)} min`
const minutes = (v: number) => String(Math.round(v / 60))

export function TenMinutes() {
  const [peak, setPeak] = useState(22), [usual, setUsual] = useState(14)
  const most = Math.max(0, peak - CAP) * (TO - FROM), clear = most / (CAP - usual), done = TO + clear, atEnd = Math.max(0, most - (END - TO) * (CAP - usual))
  const queue: [number, number][] = [[0, 0], [FROM, 0], [TO, most], ...(done < END ? [[done, 0], [END, 0]] : [[END, atEnd]]) as [number, number][]]
  const before: [number, number][] = [[0, 0], [FROM, 0], [TO, 1200], [TO + 200, 0], [END, 0]], changed = peak !== 22 || usual !== 14
  const flow: [number, number][] = [[0, usual], [FROM, usual], [FROM, peak], [TO, peak], [TO, usual], [END, usual]], ticks = [0, 600, 1200, 1800, 2400], band = { from: FROM, to: TO }
  return <Figure title="Ten bad minutes, and the time after them" illustrative="Calculated, randomness left out"
    controls={<><Slider label="Arrivals in the ten minutes" value={peak} min={18} max={28} step={.5} format={v => `${v} per second`} onChange={setPeak} /><Slider label="Arrivals before and after" value={usual} min={10} max={19} step={.5} format={v => `${v} per second`} onChange={setUsual} /></>}
    caption="Raise the usual traffic towards 19 and watch how long the line takes to clear. This chart leaves out randomness, so it shows no line below 20 a second. In reality the waits from the earlier figures are added to it.">
    <Readouts items={[{ label: 'longest line', value: Math.round(most).toLocaleString('en-US'), unit: 'requests', big: true }, { label: 'wait for whoever joins it then', value: span(most / CAP), big: true }, { label: 'to clear it after the peak ends', value: span(clear), big: true }]} />
    <div className="qg-stack" style={{ marginTop: 18 }}>
      <TimeStrip x={[0, END]} y={[0, 30]} height={142} label="Arrivals per second" yLabel="Requests arriving per second" xFormat={minutes} xTicks={ticks} yTicks={[0, 10, 20, 30]} bands={[{ ...band, label: '' }]} lines={[{ y: CAP, label: 'the worker can finish 20' }]} tracks={[{ name: 'arrivals', data: flow, color: 'var(--ink-2)' }]} />
      <TimeStrip x={[0, END]} y={[0, Math.max(1500, most * 1.12)]} height={230} label="Requests waiting" yLabel="Requests waiting" xLabel="Minutes" xFormat={minutes} xTicks={ticks} yTicks={4} bands={[band]} marks={most > 0 && done < END ? [{ x: done, label: `empty at minute ${+(done / 60).toFixed(1)}` }] : []}
        tracks={[...changed ? [{ name: 'at first', data: before, color: 'var(--ink-3)', width: 1.75 }] : [], { name: 'waiting', data: queue, area: true, color: 'var(--s1)' }]}>
        {a => atEnd > 0 && done > END && <text className="mark-label" x={a.w} y={a.y(atEnd) < a.h - 34 ? a.y(atEnd) + 26 : 16} textAnchor="end" style={{ stroke: 'none' }}>{`${a.w > 480 ? `${Math.round(atEnd).toLocaleString('en-US')} still waiting, ` : ''}empty at minute ${Math.round(done / 60)}`}</text>}
      </TimeStrip>
      <Legend items={[{ label: 'with these settings', color: 'var(--s1)', shape: 'line' }, ...changed ? [{ label: 'at first: 22 a second, then 14', color: 'var(--ink-3)', shape: 'line' as const }] : []]} />
    </div>
  </Figure>
}
