import { useState } from 'react'
import { Figure, Segmented, Slider, useWidth } from '@/ui'
import './hot.css'

const ROOM = 200, HOLD = .005, SCREENS = 50, H = 300, n = (v: number) => Math.round(v).toLocaleString('en-US')
type Refresh = 0 | 1 | 10

export function CounterInPieces() {
  const [parts, setParts] = useState(30), [rate, setRate] = useState(8300), [every, setEvery] = useState<Refresh>(0), [box, W] = useWidth(820)
  const load = rate / parts, busy = load / ROOM, full = busy >= 1, time = HOLD / (1 - busy), rows = every ? parts / every + SCREENS : parts * SCREENS
  const small = W < 560, slow = busy >= .9
  // left to right: the bars (with room for an overload up to OVER times the limit), then the reading, in a column of its own
  const OVER = small ? 1.7 : 2.2, limit = W * (small ? .28 : .26), off = busy > OVER, end = limit * Math.min(OVER, busy), FX = limit * OVER + (small ? 8 : 24), TX = W - (small ? 70 : 84), NX = FX + (TX - FX) * .55
  const row = H / parts, h = Math.min(26, Math.max(1.2, row - (row > 5 ? 2 : .8))), TY = 34 + H / 2, y = (i: number) => 34 + (i + .5) * row, goal = every ? NX : TX - 8, bend = (FX + goal) / 2
  return <Figure title="One count in many rows" illustrative
    controls={<><div className="hs-wide"><Slider label="Rows the count is divided into" value={parts} min={1} max={128} onChange={setParts} /></div><div className="hs-wide"><Slider label="Page openings per second" value={rate} min={500} max={16000} step={100} format={n} onChange={setRate} /></div>
      <Segmented label="The rows are added up" options={[{ value: 0, label: 'For every reader' }, { value: 1, label: 'Once a second' }, { value: 10, label: 'Every 10 seconds' }]} value={every} onChange={setEvery} /></>}
    caption="Each bar is one row of the count. Add rows until the waits are short, then go on: only the reading grows, unless the total is stored. The time assumes random arrivals and uneven durations, as in the queueing lesson.">
    <div className="hs-nums">
      <div><b className={full ? 'over' : ''}>{busy >= 2 ? `${busy.toFixed(busy < 10 ? 1 : 0)}×` : `${Math.round(100 * busy)}%`}</b><span>of what a row can take</span></div>
      <div><b className={slow ? 'over' : ''}>{full ? 'Grows' : <>{Math.round(time * 1000)}<small>ms</small></>}</b><span>{full ? 'the line for each row, without end' : slow ? 'for one update: long waits' : 'for one update, waiting included'}</span></div>
      <div><b>{n(rows)}</b><span>rows read a second in all</span></div>
      <div><b>{every}<small>s</small></b><span>{every ? 'is the greatest age of the total' : 'is the age of the total when it is read'}</span></div></div>
    <div ref={box}><svg className="hs-svg" width={W} height={H + 44} role="img" aria-label={`${parts} rows, each with ${n(load)} updates a second against a limit of 200. ${n(rows)} rows are read each second.`}>
      <defs><linearGradient id="hs-run-off" x1={limit} x2={end} y1="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset=".45" stopColor="var(--hs-over)" /><stop offset="1" stopColor="var(--hs-over)" stopOpacity="0" /></linearGradient></defs>
      <text className="hs-mid" x={0} y={14}>{small ? '200 a second' : 'limit of one row: 200 a second'}</text>
      <text className="hs-mid" x={FX} y={14}>{small ? 'reading' : 'reading the rows'}</text>
      <rect x={0} y={24} width={limit} height={H + 20} fill="var(--sunken)" opacity={.6} />
      {Array.from({ length: parts }, (_, i) => <path key={i} d={`M${FX} ${y(i)}C${bend} ${y(i)} ${bend} ${TY} ${goal} ${TY}`} fill="none" stroke="var(--s1)" strokeWidth={every ? .9 : Math.min(2.4, Math.max(1, row / 4))} strokeOpacity={every ? .45 : .6} strokeDasharray={every === 10 ? '4 14' : undefined} strokeDashoffset={i * 7.3} />)}
      {Array.from({ length: parts }, (_, i) => <g key={i}><rect x={0} y={y(i) - h / 2} width={Math.min(end, limit)} height={h} rx={Math.min(4, h / 3)} fill="var(--s2)" />{full && <rect x={limit} y={y(i) - h / 2} width={end - limit} height={h} fill={off ? 'url(#hs-run-off)' : 'var(--hs-over)'} />}</g>)}
      <line x1={limit} x2={limit} y1={22} y2={H + 44} stroke="var(--ink)" strokeWidth={1.75} />
      {off && <text className="hs-mid" x={limit + 8} y={y(0) - h / 2 - 8}>{busy.toFixed(busy < 10 ? 1 : 0)}× the limit</text>}
      {every > 0 && <>{Array.from({ length: SCREENS }, (_, i) => <line key={i} x1={NX} y1={TY} x2={TX - 8} y2={TY + (i - (SCREENS - 1) / 2) * 1.5} stroke="var(--s1)" strokeWidth={.7} />)}<rect x={NX - 4} y={TY - 16} width={8} height={32} rx={3} fill="var(--s1)" />
        <text className="hs-big" x={NX - 4} y={TY - 48}>Total</text><text className="hs-small" x={NX - 4} y={TY + 60}>{small ? '' : 'stored '}{every === 1 ? 'every second' : 'every 10 seconds'}</text></>}
      <text className="hs-big" x={TX} y={TY - 1}>50</text><text className="hs-small" x={TX} y={TY + 16}>screens</text>
    </svg></div>
    <div className="hs-key"><span><i style={{ background: 'var(--s2)' }} />updates to one row</span><span><i style={{ background: 'var(--hs-over)' }} />more than the row can take</span><span><i style={{ background: 'var(--s1)' }} />{every ? 'reading: one job adds up the rows, and screens read its total' : 'reading: every screen reads every row, each second'}</span></div>
  </Figure>
}
