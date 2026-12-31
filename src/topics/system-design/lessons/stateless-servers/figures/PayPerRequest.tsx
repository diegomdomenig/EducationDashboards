import { useState } from 'react'
import { Figure, Legend, Plot, Slider } from '@/ui'
import './servers.css'

// List prices, December 2026: first tier of the basic form, and a server with 16 cores
const GB_SECOND = .0000166667, REQUEST = .2 / 1e6, GB_PER_CORE = 1769 / 1024, SERVER = .974, WORK = .05, CORES = 96
const MAX = 1200, TOP = 16, BALCONY = 230, fixed = 6 * SERVER
const busy = (r: number) => `${Math.round(r * WORK / CORES * 100)}% busy`, money = (v: number) => `$${v.toFixed(2)}`

export function PayPerRequest() {
  const [wait, setWait] = useState(50)
  const per = 3600 * ((WORK + wait / 1000) * GB_PER_CORE * GB_SECOND + REQUEST), end = Math.min(MAX, TOP / per), cross = fixed / per, here = BALCONY * per
  return <Figure title="Six servers cost the same all day; paying per request follows the traffic" illustrative="Calculated from list prices"
    source={{ label: 'AWS Lambda pricing, December 2026', url: 'https://aws.amazon.com/lambda/pricing/' }}
    caption="Each request needs 50 ms of processor time. Change how long it also waits: Lambda charges for that time too. Assumes 1,769 MB of memory, which Lambda counts as one processor, as fast as a server core. Compute only."
    controls={<Slider label="Waiting in each request" value={wait} min={0} max={150} step={10} format={v => `${v} ms`} onChange={setWait} />}>
    <p className="pp-now">Balcony, 230 requests a second: paying per request costs <b>{money(here)}</b> an hour. Six servers, {busy(BALCONY)}, cost <b>{money(fixed)}</b>.</p>
    <Legend items={[{ label: `Six servers of 16 cores, ${money(fixed)}`, color: 'var(--s1)', shape: 'line' }, { label: 'Paying per request', color: 'var(--s2)', shape: 'line' }]} />
    <Plot x={[0, MAX]} y={[0, TOP]} height={350} yFormat={v => `$${v}`} xFormat={v => v.toLocaleString('en')} yTicks={[0, 4, 8, 12, 16]} yLabel="Cost per hour" xLabel="Requests per second, averaged over the day" margin={{ right: 24 }}
      label={`Six servers cost ${money(fixed)} an hour at any load. Paying per request costs ${money(here)} at 230 requests a second and equals the servers at ${Math.round(cross)}.`}>
      {({ x, y, w, h }) => { const room = x(cross) + 135 < w
        return <>
          <line x1={0} x2={w} y1={y(fixed)} y2={y(fixed)} stroke="var(--s1)" strokeWidth={2.75} /><line x1={0} y1={h} x2={x(end)} y2={y(end * per)} stroke="var(--s2)" strokeWidth={2.75} strokeLinecap="round" />
          <line className="ref" x1={x(BALCONY)} x2={x(BALCONY)} y1={y(12.4)} y2={h} /><circle cx={x(BALCONY)} cy={y(here)} r={6} fill="var(--s2)" stroke="var(--surface)" strokeWidth={2} />
          <text className="mark-label" x={x(BALCONY)} y={y(12.4) - 7} textAnchor="middle">Balcony</text>
          {cross < MAX && <><circle cx={x(cross)} cy={y(fixed)} r={6} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2.25} /><text className="mark-label" x={x(cross) + (room ? 10 : -4)} y={y(fixed) + (room ? 20 : -14)} textAnchor={room ? 'start' : 'end'}>equal at {busy(cross)}</text></>}
        </> }}
    </Plot>
  </Figure>
}
