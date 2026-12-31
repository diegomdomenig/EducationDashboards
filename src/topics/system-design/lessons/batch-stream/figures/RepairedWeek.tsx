import { useState } from 'react'
import { Figure, Plot, Slider } from '@/ui'
import './batch.css'

/** thousands of pounds */
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], SALES = [6200, 6500, 6900, 7800, 9900, 10400, 7300], REFUNDS = [300, 200, 300, 400, 500, 600, 400]
const WRONG = SALES.map((s, i) => s + REFUNDS[i]), RIGHT = SALES.map((s, i) => s - REFUNDS[i]), sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
const m = (k: number) => (k / 1000).toFixed(1), OLD = sum(WRONG), TRUE = sum(RIGHT)

const inPlace = (n: number) => sum(DAYS.map((_, i) => i < n ? RIGHT[i] : WRONG[i])), beside = (n: number) => n === 7 ? TRUE : OLD
const STEPS = [0, 1, 2, 3, 4, 5, 6, 7]

function Row({ name, fixed, live, empty }: { name: string; fixed: (i: number) => boolean; live: boolean; empty?: (i: number) => boolean }) {
  return <div className="bs-row" data-live={live || undefined}><span>{name}<em>{live ? 'readers see this' : 'not in use'}</em></span><ol>{DAYS.map((d, i) => <li key={d} data-fixed={fixed(i) || undefined} data-empty={empty?.(i) || undefined}><small>{d}</small><b>{empty?.(i) ? '\u00a0' : m(fixed(i) ? RIGHT[i] : WRONG[i])}</b></li>)}</ol></div>
}
const Head = ({ title, v }: { title: string; v: number }) => <div className="bs-head"><h5>{title}</h5><span>the week reads <b>£{m(v)} million</b></span></div>

export function RepairedWeek() {
  const [n, setN] = useState(4), done = n === 7
  return <Figure title="A week repaired in place, and a week repaired beside the old one" illustrative="Illustrative sales, £ million"
    caption="Move the slider from 0 to 7. In place, the week’s sum takes six values that were never right. Beside the old table, it changes once."
    controls={<Slider label="Days computed again" value={n} min={0} max={7} format={v => `${v} of 7`} onChange={setN} />}>
    <Plot x={[0, 7.5]} y={[51, 59]} height={250} xTicks={STEPS} yTicks={[52, 54, 56, 58]} xFormat={String} yFormat={String} yLabel="The week’s sum, £ million (axis from 51)" xLabel="Days computed again" label={`After ${n} of 7 days the week reads ${m(inPlace(n))} million in place and ${m(beside(n))} million with a second table. The true total is ${m(TRUE)} million.`}>
      {({ x, y, w }) => { const path = (f: (n: number) => number) => STEPS.map(k => `${k ? 'V' : `M${x(0)} `}${y(f(k) / 1000)}H${k < 7 ? x(k + 1) : w}`).join('')
        return <><line className="ref" x2={w} y1={y(TRUE / 1000)} y2={y(TRUE / 1000)} /><text className="mark-label" x={6} y={y(TRUE / 1000) - 7}>true total, {m(TRUE)}</text>
          <line x1={x(n)} x2={x(n)} y1={0} y2={y(51)} stroke="var(--line-2)" />
          <path d={path(beside)} fill="none" stroke="var(--s4)" strokeWidth={2.5} /><path d={path(inPlace)} fill="none" stroke="var(--s3)" strokeWidth={2.5} />
          <text className="mark-label" x={x(7) - 8} y={y(OLD / 1000) - 9} textAnchor="end">second table</text><text className="mark-label" x={x(3) - 8} y={y(inPlace(3) / 1000) + 18} textAnchor="end">in place</text>
          {[[beside(n), 'var(--s4)'], [inPlace(n), 'var(--s3)']].map(([v, c]) => <circle key={c} cx={x(n)} cy={y(+v / 1000)} r={6} fill={String(c)} stroke="var(--surface)" strokeWidth={2} />)}</> }}
    </Plot>
    <div className="bs-key"><span><i />refunds counted as sales</span><span><i data-fixed />refunds subtracted</span></div>
    <section className="bs-lane"><Head title="Replace each day as it is ready" v={inPlace(n)} /><Row name="The table" live fixed={i => i < n} /></section>
    <section className="bs-lane"><Head title="Fill a second table, then switch" v={beside(n)} /><Row name="Old table" live={!done} fixed={() => false} /><Row name="New table" live={done} fixed={() => true} empty={i => i >= n} /></section>
  </Figure>
}
