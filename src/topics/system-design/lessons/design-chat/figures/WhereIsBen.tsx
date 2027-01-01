import { useState } from 'react'
import { Send } from 'lucide-react'
import { Button, Figure, rng, Segmented, useWidth } from '@/ui'
import './chat.css'

type When = 'before' | 'moved' | 'later'
type Way = 'registry' | 'meeting'
type P = { x: number; y: number }
const SERVERS = [1, 2, 3, 4]
/** What Ben's phone has of the two messages, once the push of this moment is over. */
const HAS: Record<When, string> = { before: '42 shown', moved: '42 missing', later: '43 shown, 42 missing' }

export function WhereIsBen() {
  const [when, setWhen] = useState<When>('moved'), [way, setWay] = useState<Way>('registry'), [sent, setSent] = useState(0)
  const [ref, W] = useWidth(), narrow = W < 560, ben = when === 'before' ? 2 : 4, known = when === 'later' ? 4 : 2, arrives = ben === known, meeting = way === 'meeting'
  const gap = narrow ? 8 : 22, sw = (W - 3 * gap) / 4, sx = (n: number) => (n - 1) * (sw + gap) + sw / 2
  const top = 34, bh = 78, storeW = narrow ? W * .4 : W * .31, findW = narrow ? W * .46 : W * .43, findX = W - findW, mid = top + bh / 2, x0 = storeW, x1 = findX
  const sy = 232, sh = 46, dots = sy + sh + 30, benY = dots + 62, H = benY + 44
  const from: P = meeting ? { x: findX + findW * .5, y: top + bh } : { x: storeW * .5, y: top + bh }, text = when === 'later' ? 'Come to the café' : 'Not at the station'
  const crowd = (n: number) => { const r = rng(40 + n), cols = Math.max(4, Math.floor(sw / 15)); return Array.from({ length: cols * 2 }, (_, i) => ({ x: (n - 1) * (sw + gap) + (i % cols + .5) * sw / cols + (r() - .5) * 3, y: dots + Math.floor(i / cols) * 15 + (r() - .5) * 3 })) }
  const change = (f: () => void) => { f(); setSent(n => n + 1) }
  const say = when === 'before' ? '42 is stored, and shown on Ben’s phone.' : when === 'moved' ? `42 is stored. The push went to server 2, which ${meeting ? 'is still subscribed for him' : 'the table still names'}, and Ben’s phone is no longer there.`
    : `${meeting ? 'The subscription' : 'The table'} is right again, so 43 arrives. 42 is stored and still missing on his phone.`
  /** a line with its head; the head appears when the line has reached it */
  const path = (d: string, to: P, dir: 'down' | 'right' | 'left', delay: number, cls = '') => { const a = { down: 0, right: -90, left: 90 }[dir]
    return <g style={{ ['--d' as string]: `${delay}s` }}><path pathLength={1} className={cls} d={d} /><path className={`tip ${cls}`} transform={`translate(${to.x} ${to.y}) rotate(${a})`} d="M0 1L-6 -10H6Z" /></g> }
  const bend = (n: number, delay: number) => { const b = { x: sx(n), y: sy - 3 }; return path(`M${from.x} ${from.y}C${from.x} ${from.y + 62} ${b.x} ${b.y - 62} ${b.x} ${b.y - 9}`, b, 'down', delay) }
  const drop = (n: number, delay: number) => path(`M${sx(n)} ${sy + sh + 3}V${benY - 22}`, { x: sx(n), y: benY - 13 }, 'down', delay)
  const second = meeting ? .4 : .8, old = arrives ? '' : narrow ? ' (old)' : ' (out of date)'
  return <Figure title="A push to where Ben was" illustrative
    controls={<><Segmented label="Ana sends" value={when} onChange={v => change(() => setWhen(v))} options={[{ value: 'before', label: '42, before he moves' }, { value: 'moved', label: '42, just after' }, { value: 'later', label: '43, if she writes again' }]} />
      <Segmented label="How he is found" value={way} onChange={v => change(() => setWay(v))} options={[{ value: 'registry', label: 'Registry' }, { value: 'meeting', label: 'Meeting point' }]} />
      <Button onClick={() => setSent(n => n + 1)}><Send size={15} />Send again</Button></>}
    caption="Ben’s phone moves from server 2 to 4. Just after that, either way of finding him sends the push to the old server. A next message would arrive, without the missed one. In the story none comes, and we return to that below.">
    <div ref={ref}><svg className="dc-map" width={W} height={H} role="img" aria-label={say}>
      <text className="lab" x={0} y={22}>{narrow ? 'Store' : 'Conversation store'}</text><text className="lab" x={findX} y={22}>{meeting ? narrow ? 'Meeting point, 88' : 'Meeting point for conversation 88' : 'Registry'}</text>
      <rect className="home" x={1} y={top} width={storeW - 2} height={bh} rx={12} /><rect className="find" x={findX + 1} y={top} width={findW - 2} height={bh} rx={12} />
      <text className="big" x={14} y={mid - 4}>{when === 'later' ? 43 : 42}</text><text className="sm" x={14} y={mid + 17}>{text}</text>
      {meeting ? <><text className="val" x={findX + 14} y={mid - 8}>server 1<tspan className="who" dx={6}>{narrow ? 'Ana' : 'Ana’s laptop'}</tspan></text><text className={`val ${old && 'old'}`} x={findX + 14} y={mid + 19}>server {known}<tspan className="who" dx={6}>{narrow ? 'Ben' : 'Ben’s phone'}{old}</tspan></text></>
        : <><text className="sm" x={findX + 14} y={mid - 6}>Ben’s phone</text><text className={`val ${old && 'old'}`} x={findX + 14} y={mid + 17}>server {known}{old}</text></>}
      {SERVERS.map(n => <g key={n}>{crowd(n).map((d, i) => <g key={i}><line x1={d.x} y1={d.y} x2={d.x} y2={sy + sh} /><circle cx={d.x} cy={d.y} r={3.2} /></g>)}
        <rect className={`srv ${n === known || (meeting && n === 1) ? 'hit' : ''}`} x={(n - 1) * (sw + gap) + 1} y={sy} width={sw - 2} height={sh} rx={10} /><text className="srvt" x={sx(n)} y={sy + 28} textAnchor="middle">{narrow ? n : `Server ${n}`}</text></g>)}
      <g key={`${sent}${way}${when}`} className="go">
        {meeting ? <>{path(`M${x0 + 4} ${mid}H${x1 - 13}`, { x: x1 - 4, y: mid }, 'right', 0)}{bend(1, .4)}{drop(1, .8)}</>
          : <>{path(`M${x0 + 4} ${mid - 9}H${x1 - 13}`, { x: x1 - 4, y: mid - 9 }, 'right', 0, 'look')}{path(`M${x1 - 4} ${mid + 11}H${x0 + 13}`, { x: x0 + 4, y: mid + 11 }, 'left', .4, 'look')}</>}
        {bend(known, second)}
        {arrives ? drop(known, second + .4) : <g style={{ ['--d' as string]: `${second + .4}s` }}><path pathLength={1} className="miss" d={`M${sx(known)} ${sy + sh + 3}V${dots + 34}`} /><path className="miss x" style={{ ['--d' as string]: `${second + .8}s` }} d={`M${sx(2) - 7} ${dots + 40}l14 14m0 -14l-14 14`} /></g>}
      </g>
      {!narrow && (meeting ? <text className="sm" x={(x0 + x1) / 2} y={mid - 11} textAnchor="middle">sent once</text> : <><text className="sm" x={(x0 + x1) / 2} y={mid - 20} textAnchor="middle">where is he?</text><text className="sm" x={(x0 + x1) / 2} y={mid + 32} textAnchor="middle">server {known}</text></>)}
      {meeting && <g><circle className="lap" cx={sx(1)} cy={benY} r={10} /><text className="lab" x={narrow ? 0 : sx(1)} y={benY + 30} textAnchor={narrow ? 'start' : 'middle'}>Ana’s laptop</text></g>}
      <g className="ben" style={{ transform: `translate(${sx(ben)}px, ${benY}px)` }}>{!arrives && <line className="tie" y1={-10} y2={-(benY - sy - sh)} />}<circle r={10} /><text x={ben === 4 ? -18 : 18} y={5} textAnchor={ben === 4 ? 'end' : 'start'}>Ben’s phone</text></g>
      <text className={`sm ${when === 'before' ? '' : 'lacks'}`} x={sx(ben) + (ben === 4 ? -18 : 18)} y={benY + 24} textAnchor={ben === 4 ? 'end' : 'start'}>{HAS[when]}</text>
      {!arrives && <text className="sm" x={sx(2)} y={dots + 74} textAnchor="middle">nobody here</text>}
    </svg></div>
    <p className={`dc-say ${arrives ? '' : 'bad'}`} aria-live="polite">{say}</p>
  </Figure>
}
