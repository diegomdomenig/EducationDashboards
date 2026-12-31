import { useEffect, useMemo, useRef, useState } from 'react'
import { Figure, Segmented, Slider, Toggle } from '@/ui'
import { byTime, Facts, Lanes, latest, PlayBar, usePlay, type Item, type Run, type StateRow, type Time } from '../../../shared/lanes'
import './failover.css'

type Cause = 'pause' | 'network'
type Fact = { at: Time; ana: string; ben: string; owner: string; highest: string }
const ANA = 'var(--s1)', BEN = 'var(--s2)', CHECK = 8, SEND = 8.4, HOP = .6, LEASE = 10, GRANT = 11, OPEN = 12.4, SELL = 15

/** One shared store of raw blocks, two leaders. Every outcome follows from the order in which writes reach the store. */
function scene(fence: boolean, cause: Cause, length: number): { run: Run; facts: Fact[] } {
  const lands = SEND + length + HOP, renewed = lands <= LEASE, takeover = !renewed, items: Item[] = [], facts: Fact[] = []
  let owner: 'Ana' | 'Ben' | null = null, highest = 7, ana = 'nothing yet', ben = 'nothing yet', seen: string | null = null
  const rows = (): StateRow[] => [{ label: '14C', cells: [owner ? { text: owner, tone: owner === 'Ana' ? ANA : BEN } : { text: 'free', look: 'hollow' }] }, ...(fence ? [{ label: 'Highest number', big: String(highest) }] : ['Ignores the numbers'])]
  const note = (at: Time) => facts.push({ at, ana, ben, owner: owner ?? 'nobody', highest: fence ? String(highest) : 'not kept' })
  const store = (at: Time) => { items.push({ kind: 'state', lane: 'store', at, rows: rows(), quiet: true }); if (owner) items.push({ kind: 'fill', lane: 'store', at, tone: owner === 'Ana' ? ANA : BEN, label: `sold to ${owner}`, quiet: true }); note(at) }
  const start = rows(); note(-Infinity)

  items.push({ kind: 'event', id: 'check', lane: 'n1', at: CHECK, mark: 'ring', label: 'checks: OK', say: 'N1 checks before writing: its lease runs for two more seconds, and 14C is free. Both are true.' })
  if (cause === 'pause' && length) items.push({ kind: 'status', lane: 'n1', at: SEND, status: 'paused', label: 'frozen', say: 'N1 freezes between the check and the write.' }, { kind: 'status', lane: 'n1', at: SEND + length, status: 'up', quiet: true })

  const todo: { at: Time; go: () => void }[] = []
  todo.push({ at: lands, go: () => {
    const refused = fence && highest > 7, over = owner as string | null
    items.push({ kind: 'message', id: 'ana', from: 'n1', to: 'store', at: cause === 'pause' ? SEND + length : SEND, arrive: lands, tone: ANA, label: '7: sell 14C to Ana', state: refused ? 'refused' : cause === 'network' && length ? 'late' : 'normal', note: refused ? 'refused, 7 < 8' : cause === 'network' && length ? 'delayed' : '',
      say: cause === 'pause' && length ? 'N1 wakes up and carries on with its next instruction, the write. It does not know that it slept.' : cause === 'network' && length ? 'N1 sends the write in time, but the network holds it up, and N1’s request to renew its lease with it.' : 'N1 writes at once.' })
    if (!refused) { owner = 'Ana'; ana = 'yes, 14C is yours' } else ana = 'no, the sale failed'
    items.push({ kind: 'event', id: 'ana-lands', lane: 'store', at: lands, mark: 'dot', say: refused ? 'The storage has seen 8. A write with 7 comes from a former leader, so it is refused.' : over ? 'The storage writes what it is told. Ana’s sale replaces Ben’s, and both buyers have been told yes.' : 'The storage records Ana’s sale.' })
    store(lands)
  } })
  if (takeover) {
    items.push({ kind: 'event', id: 'expired', lane: 'ref', at: LEASE, mark: 'cross', label: 'lease 7 runs out', say: 'N1 has not renewed its lease, so leadership 7 ends.' })
    items.push({ kind: 'message', id: 'grant', from: 'ref', to: 'n2', at: GRANT, arrive: GRANT + HOP, label: 'you lead, number 8', say: 'The referee has waited a second longer, to be safe. It makes N2 the leader and gives it the next number, 8.' })
    items.push({ kind: 'fill', lane: 'n2', at: GRANT + HOP, tone: BEN, label: 'leader, 8', quiet: true })
    items.push({ kind: 'message', id: 'open', from: 'n2', to: 'store', at: OPEN, arrive: OPEN + HOP, label: '8: what is sold?', say: `N2 announces number 8 and reads the seats.${fence ? ' The storage now knows that 8 is the highest.' : ' The storage pays no attention to the number.'}` })
    todo.push({ at: OPEN + HOP, go: () => { highest = 8; seen = owner; store(OPEN + HOP) } })
    todo.push({ at: SELL + HOP, go: () => {
      if (seen) { ben = 'no, the seat is sold'; items.push({ kind: 'event', id: 'ben-no', lane: 'n2', at: SELL + HOP, mark: 'dot', label: 'Ben: seat is sold', say: 'N2 has read that 14C is sold, so it turns Ben away.' }); note(SELL + HOP); return }
      const over = owner as string | null
      items.push({ kind: 'message', id: 'ben', from: 'n2', to: 'store', at: SELL, arrive: SELL + HOP, tone: BEN, label: '8: sell 14C to Ben', say: over ? 'N2 read the seat before Ana’s sale arrived, and now writes over it. Both buyers have been told yes.' : 'N2 sells 14C to Ben, who is told yes.' })
      owner = 'Ben'; ben = 'yes, 14C is yours'; store(SELL + HOP)
    } })
  } else {
    items.push({ kind: 'event', id: 'renew', lane: 'ref', at: LEASE - .3, mark: 'dot', label: 'lease 7 renewed', say: 'N1 is awake in time and renews its lease. Nobody takes over.' })
    todo.push({ at: SELL, go: () => { ben = 'no, the seat is sold'; items.push({ kind: 'event', id: 'ben-no', lane: 'n1', at: SELL, mark: 'dot', label: 'Ben: seat is sold', say: 'Ben asks N1, which still leads, and is told that the seat is sold.' }); note(SELL) } })
  }
  byTime(todo).forEach(t => t.go())
  return { facts, run: { label: 'A leader that is held up between a check and a write, and the leader that replaces it', scale: 'time', format: t => `${Math.round(t)} s`, ticks: [LEASE, 20], start: 4, end: Math.max(lands, SELL + HOP) + 2, items,
    lanes: [{ id: 'n1', name: 'N1', sub: 'was given number 7', fill: { tone: ANA } }, { id: 'store', name: 'Shared storage', fill: { label: '14C free' }, state: start }, { id: 'n2', name: 'N2', sub: 'the follower', fill: { label: 'follower' } }, { id: 'ref', name: 'Referee', sub: 'grants the lease', minor: true, look: 'line' }] } }
}

export function SleepingLeader() {
  const [fence, setFence] = useState(false), [cause, setCause] = useState<Cause>('pause'), [length, setLength] = useState(20)
  const { run, facts } = useMemo(() => scene(fence, cause, length), [fence, cause, length]), play = usePlay(run), f = latest(facts, play.now) ?? facts[0], both = f.ana.startsWith('yes') && f.ben.startsWith('yes'), box = useRef<HTMLDivElement>(null)
  // Lanes opens at the left edge. Whenever a finished run is shown, bring its end into view on narrow screens.
  useEffect(() => {
    if (!play.atEnd) return
    let live = true
    document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => { const v = box.current?.querySelector('.ln-scroll'); if (live && v) v.scrollLeft = v.scrollWidth })))
    return () => { live = false }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run])
  return <Figure title="N1 wakes up and finishes what it had started" illustrative="Invented timings, computed outcome"
    controls={<><Toggle label="Storage refuses lower numbers (fencing)" checked={fence} onChange={setFence} /><Segmented label="What holds N1’s write up" value={cause} onChange={setCause} options={[{ value: 'pause', label: 'N1 freezes' }, { value: 'network', label: 'A slow network' }]} /><Slider label="For how long" value={length} min={0} max={30} format={v => `${v} seconds`} onChange={setLength} /></>}
    caption="Turn fencing on and compare the last write. Then replace the freeze by a slow network. N1 does nothing wrong that it could notice, so the decision has to be made where the write lands.">
    <div ref={box}><Lanes run={run} play={play} /></div>
    <div className="fo-sleep"><PlayBar play={play} idle="N1 leads with number 7. Its lease runs until second 10." /></div>
    <Facts items={[{ label: 'Ana was told', value: f.ana, tone: ANA }, { label: 'Ben was told', value: f.ben, tone: BEN }, { label: 'The storage says 14C belongs to', value: f.owner, note: both ? 'Two people were promised this seat.' : '\u00a0', tone: both ? 'var(--bad)' : undefined }]} />
  </Figure>
}
