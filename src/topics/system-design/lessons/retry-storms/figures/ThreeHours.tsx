import { useState } from 'react'
import { Figure } from '@/ui'
import './retry.css'

const at = (h: number, m: number) => h + m / 60, FROM = at(-1, 0), TO = at(15, 0)
type Kind = 'cause' | 'loop' | 'after' | 'limit'
type Bar = { from: number; to: number; kind: Kind; name: string; when: string; text: string }
const LANES: { name: string; bars: Bar[] }[] = [
  { name: 'Addresses of the database', bars: [{ from: at(0, -12), to: at(2, 25), kind: 'cause', name: 'The cause', when: '11:48 PM to 2:25 AM', text: 'The database’s public name leads nowhere, so programs that use it cannot open new connections. A temporary repair lets some internal services through by 1:15. All addresses are restored by 2:25, and by 2:40 everyone can connect again.' }] },
  { name: 'Leases on physical machines', bars: [
    { from: at(0, -12), to: at(2, 25), kind: 'after', name: 'Leases run out', when: '11:48 PM to 2:24 AM', text: 'Each lease is renewed every few minutes with the help of the database. Without it, leases slowly expire. Virtual machines already running are not affected.' },
    { from: at(2, 25), to: at(4, 14), kind: 'loop', name: 'The loop', when: '2:25 to 4:14 AM', text: 'The database is back and leases can be renewed. There are so many that attempts time out before they finish, and are queued again.' },
    { from: at(4, 14), to: at(5, 28), kind: 'after', name: 'The way out', when: '4:14 to 5:28 AM', text: 'Engineers limit incoming work and restart selected managing machines, which empties their queues. By 5:28 every lease is back.' }] },
  { name: 'Network settings', bars: [{ from: at(5, 28), to: at(10, 36), kind: 'after', name: 'A backlog', when: '5:28 to 10:36 AM', text: 'New virtual machines start again, but the settings that connect them to the network arrive late, because a large backlog of changes is waiting to be sent out.' }] },
  { name: 'Load balancer checks', bars: [{ from: at(5, 30), to: at(14, 9), kind: 'after', name: 'False alarms', when: '5:30 AM to 2:09 PM', text: 'New machines are put to work checking other servers before their own network settings arrive. Their checks fail, and good capacity is taken out of service. The automatic response is switched off at 9:36 and on again at 2:09 PM.' }] },
  { name: 'Limit on new requests', bars: [{ from: at(4, 14), to: at(13, 50), kind: 'limit', name: 'Admission held down on purpose', when: '4:14 AM to 1:50 PM', text: 'The limits that helped to end the loop stay while the rest catches up. Engineers begin to relax them at 11:23 and are finished by 1:50 PM.' }] },
]
const pos = (h: number) => 100 * (h - FROM) / (TO - FROM), hours = [0, 3, 6, 9, 12, 15], clock = (h: number) => h === 0 ? 'midnight' : h === 12 ? 'noon' : `${h % 12} ${h < 12 ? 'AM' : 'PM'}`

export function ThreeHours() {
  const [[l, b], pick] = useState([1, 1]), bar = LANES[l].bars[b]
  return <Figure title="Three hours of cause, twelve hours of consequences" source={{ label: 'AWS, summary of the disruption', url: 'https://aws.amazon.com/message/101925/' }}
    caption="AWS in northern Virginia, 19 and 20 October 2025, Pacific time. Select a bar to see what happened. Notice how early the first row ends.">
    <ul className="rs-key"><li><i className="bar cause" />the first cause</li><li><i className="bar loop" />the loop</li><li><i className="bar after" />damage and backlog</li><li><i className="bar limit" />limits set by engineers</li></ul>
    <div className="rs-lanes">
      <div className="rs-grid" aria-hidden>{hours.map(h => <i key={h} style={{ left: `${pos(h)}%` }} />)}<i className="end" style={{ left: `${pos(at(2, 25))}%` }} /><b style={{ left: `${pos(at(2, 25))}%` }}>cause repaired, 2:25 AM</b></div>
      {LANES.map((lane, i) => <div className="rs-lane" key={lane.name}><span>{lane.name}</span><div>{lane.bars.map((x, k) => <button type="button" key={k} className={`bar ${x.kind}`} aria-pressed={l === i && b === k} aria-label={`${lane.name}: ${x.name}, ${x.when}`} style={{ left: `${pos(x.from)}%`, width: `calc(${pos(x.to) - pos(x.from)}% - 2px)` }} onClick={() => pick([i, k])} />)}</div></div>)}
      <div className="rs-clock" aria-hidden>{hours.map(h => <span key={h} style={{ left: `${pos(h)}%` }}>{clock(h)}</span>)}</div>
    </div>
    <div className="rs-story" aria-live="polite"><p><b>{bar.name}</b> <span>{bar.when}</span></p><p>{bar.text}</p></div>
  </Figure>
}
