import { useState } from 'react'
import { Figure, Segmented, Slider, useWidth } from '@/ui'
import { REPLAY, SIZE, span } from './model'
import './backups.css'

const STREAM = 270e12, DAY = 86400, DAYS = 20
const long = (s: number) => s < 48 * 3600 ? span(s) : `${s / DAY < 20 ? +(s / DAY).toFixed(1) : Math.round(s / DAY)} days`

export function CopyTime() {
  const [speed, setSpeed] = useState(200e6), [age, setAge] = useState(11.1), [many, setMany] = useState(1), [ref, W] = useWidth(), small = W < 600
  const copy = SIZE / speed, stream = STREAM / speed / many, total = speed * many, HOURS = speed < 1e8 ? 30 : 4, STEP = HOURS / (HOURS > 4 ? 3 : 4), replay = age * 3600 / REPLAY, right = W - 1
  const d = (s: number) => Math.min(right, s / (DAYS * DAY) * right), h = (s: number) => Math.min(right, s / (HOURS * 3600) * right)
  const S = 30, O = 104, Z = 226, H = 292, over = stream > DAYS * DAY, c = h(copy), e = h(copy + replay), three = d(HOURS * 3600)
  const arrow = (y: number) => <path d={`M${right - 14} ${y + 6}l7 6-7 6`} fill="none" stroke="var(--surface)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
  return <Figure title="Time to copy each store back" illustrative="Illustrative sizes and speeds, except GitLab’s"
    caption="Restore 1, 10, then 100 shards at once. Then change the age of the snapshot: once it is about ten hours old, replaying the log of the orders takes as long as copying them."
    controls={<><Segmented label="Speed of each copy" value={speed} onChange={setSpeed} options={[{ value: 7.5e6, label: '60 megabits/s, GitLab’s limit in 2017' }, { value: 200e6, label: '200 MB/s' }, { value: 1e9, label: '1 GB/s' }]} />
      <Segmented label="Activity shards copied at once" value={many} onChange={setMany} options={[1, 10, 100].map(n => ({ value: n, label: String(n) }))} />
      <Slider label="Hours since the last snapshot" value={age} min={0} max={24} step={.1} onChange={setAge} format={v => `${+v.toFixed(1)} h`} /></>}>
    <div ref={ref}><svg className="br-svg" width={W} height={H} role="img" aria-label={`At this speed the activity stream takes ${long(stream)} to copy and the orders ${long(copy)}, plus ${span(replay)} of replay.`}>
      {d3days(small).map(n => <text key={n} className="br-tick" x={d((n - .5) * DAY) + (n === 1 ? 5 : 0)} y={O + 46} textAnchor="middle">{n === 1 ? 'day 1' : n}</text>)}
      {Array.from({ length: DAYS + 1 }, (_, i) => <line key={i} x1={Math.max(.5, d(i * DAY))} x2={Math.max(.5, d(i * DAY))} y1={S - 4} y2={O + 30} stroke="var(--line)" />)}
      <text className="br-lab" x={0} y={16}><tspan>Activity stream, 270 TB</tspan><tspan className="val" dx={10}>{long(stream)}</tspan></text>{many > 1 && <text className="br-tick" x={right} y={16} textAnchor="end">{small ? '' : 'if the backup storage can deliver '}{total >= 1e9 ? `${total / 1e9} GB/s` : `${total / 1e6} MB/s`}{small ? '' : ' in total'}</text>}
      <rect x={0} y={S} width={Math.max(2, d(stream))} height={24} rx={Math.min(4, d(stream) / 2)} fill="var(--s3)" />{over && arrow(S)}
      <text className="br-lab" x={0} y={O - 12}><tspan>Orders, 700 GB</tspan><tspan className="val" dx={10}>{long(copy)}</tspan></text>
      <rect x={0} y={O} width={Math.max(2, d(copy))} height={24} rx={Math.min(4, d(copy) / 2)} fill="var(--seq-hi)" />
      {/* the first hours, opened out */}
      <path d={`M0 ${O + 24}V${Z}H${right}V${Z - 46}L${three} ${O + 54}V${O + 24}Z`} fill="var(--seq-hi)" opacity={.07} />
      <text className="br-lab" x={0} y={Z - 30}>Orders again, the first {HOURS === 4 ? 'four' : 'thirty'} hours</text>
      <text className="br-tick" x={4} y={Z - 9}>{c > 90 ? 'copying' : ''}</text>{e - c > 90 && <text className="br-tick" x={c + 6} y={Z - 9}>replaying the log</text>}{right - e > (small ? 74 : 150) && <text className="br-tick" x={e + 6} y={Z - 9}>{small ? 'checking' : 'checking: unknown until timed'}</text>}
      <rect x={0} y={Z} width={c} height={28} rx={4} fill="var(--seq-hi)" />
      {e > c + 2 && <rect x={c + 2} y={Z} width={e - c - 2} height={28} rx={4} fill="var(--s4)" />}
      {right > e + 6 && <path d={`M${right} ${Z + 1}H${e + 4}V${Z + 27}H${right}`} fill="none" stroke="var(--line-2)" strokeWidth={1.5} strokeDasharray="4 4" />}
      {Array.from({ length: HOURS / STEP + 1 }, (_, i) => i * STEP).map(n => <text key={n} className="br-tick" x={n ? h(n * 3600) : 0} y={Z + 48} textAnchor={n === 0 ? 'start' : n === HOURS ? 'end' : 'middle'}>{n ? `${n} h` : '0'}</text>)}
    </svg></div>
    <dl className="br-sum"><div><dt>Copying the orders</dt><dd>{long(copy)}</dd></div><div><dt>Replaying the log</dt><dd>{span(replay)}</dd></div><div className="all"><dt>Before any checking</dt><dd>{long(copy + replay)}</dd></div></dl>
  </Figure>
}
const d3days = (small: boolean) => small ? [1, 5, 10, 15, 20] : Array.from({ length: DAYS }, (_, i) => i + 1)
