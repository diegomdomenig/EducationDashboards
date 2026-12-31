import type { Cut, Fill, Item, Lane, Message, Run, StateRow, Status, Time } from './types'

/** When a message arrives (or would have), given the scale of the run. */
export const arrival = (m: Message, scale: Run['scale'] = 'order') => m.arrive ?? (scale === 'time' ? m.at : m.at + 1)

/** Items sorted by time. Items at the same moment keep the order in which they were written. */
export const byTime = <T extends { at: Time }>(items: readonly T[]) => items.map((x, i) => [x, i] as const).sort((a, b) => a[0].at - b[0].at || a[1] - b[1]).map(x => x[0])

const times = (it: Item, scale: Run['scale'], quiet: boolean): Time[] => {
  if (quiet && it.quiet) return []
  if (it.kind === 'message') return [it.at, arrival(it, scale)]
  if (it.kind === 'pin') return it.asked === undefined ? [it.at] : [it.asked, it.at]
  if ((it.kind === 'cut' || it.kind === 'wait') && it.until !== undefined) return [it.at, it.until]
  return [it.at]
}
const uniq = (a: Time[]) => [...new Set(a.filter(Number.isFinite))].sort((x, y) => x - y)
/** Every moment that has a place on the axis. */
export const allTimes = (run: Run) => uniq([...run.items.flatMap(i => times(i, run.scale, false)), ...run.lanes.flatMap(l => [l.start ?? NaN, l.end ?? NaN]), run.start ?? NaN, run.end ?? NaN, ...(run.ticks ?? [])])
/** The moments at which the player stops. */
export const moments = (run: Run) => uniq(run.items.flatMap(i => times(i, run.scale, true)))

/** The last entry at or before `t` of a list such as [{ at, ... }]; undefined before the first. */
export const latest = <T extends { at: Time }>(list: readonly T[], t: Time): T | undefined => {
  let best: T | undefined
  for (const x of list) if (x.at <= t && (!best || x.at >= best.at)) best = x
  return best
}
const of = <K extends Item['kind']>(run: Run, kind: K, lane: string) => run.items.filter((i): i is Extract<Item, { kind: K }> => i.kind === kind && (i as { lane?: string }).lane === lane)
const laneOf = (run: Run, id: string): Lane | undefined => run.lanes.find(l => l.id === id)
export const fillAt = (run: Run, lane: string, t: Time): Fill => latest(of(run, 'fill', lane), t) ?? laneOf(run, lane)?.fill ?? {}
export const stateAt = (run: Run, lane: string, t: Time): StateRow[] => latest(of(run, 'state', lane), t)?.rows ?? laneOf(run, lane)?.state ?? []
export const statusAt = (run: Run, lane: string, t: Time): Status => latest(of(run, 'status', lane), t)?.status ?? laneOf(run, lane)?.status ?? 'up'

/** Would a message between these lanes meet an open cut at time `t`? `lanes` is the top-to-bottom order of ids. */
export const isCut = (lanes: readonly string[], cuts: readonly Pick<Cut, 'below' | 'at' | 'until'>[], from: string, to: string, t: Time) => {
  const a = lanes.indexOf(from), b = lanes.indexOf(to)
  return cuts.some(c => { const k = lanes.indexOf(c.below); return t >= c.at && t < (c.until ?? Infinity) && Math.min(a, b) <= k && Math.max(a, b) > k })
}

export type Fate = 'arrives' | 'dropped' | 'late' | 'twice'
type Sending = Omit<Message, 'kind' | 'state' | 'arrive'> & { /** time under way */ takes?: Time }
/**
 * One message and what the network does to it. Returns the message(s) to draw and the times at which it lands.
 * `extra` is the added delay when late, or the distance of the second copy (id + '-2') when sent twice.
 */
export function send({ takes = 1, ...m }: Sending, fate: Fate = 'arrives', extra: Time = takes): { items: Message[]; arrivals: Time[] } {
  const base: Message = { ...m, kind: 'message', arrive: m.at + takes }, on = m.at + takes
  if (fate === 'dropped') return { items: [{ ...base, state: 'dropped' }], arrivals: [] }
  if (fate === 'late') return { items: [{ ...base, state: 'late', arrive: on + extra }], arrivals: [on + extra] }
  if (fate === 'twice') return { items: [base, { ...base, id: `${m.id}-2`, at: m.at + extra, arrive: on + extra, state: 'duplicate', label: undefined, say: undefined }], arrivals: [on, on + extra] }
  return { items: [base], arrivals: [on] }
}

/**
 * A list of things to do in time order, for lessons that work out their run by simulation.
 * const a = agenda(); a.at(0, () => ...); a.after(10, () => ...); a.run(until)
 */
export function agenda() {
  const queue: { at: Time; n: number; fn: () => void }[] = []
  let now: Time = 0, n = 0
  const at = (t: Time, fn: () => void) => { queue.push({ at: Math.max(t, now), n: n++, fn }) }
  return {
    get now() { return now },
    at, after: (dt: Time, fn: () => void) => at(now + dt, fn),
    run(until: Time = Infinity, limit = 20000) {
      while (queue.length && limit-- > 0) {
        let k = 0
        for (let i = 1; i < queue.length; i++) if (queue[i].at < queue[k].at || (queue[i].at === queue[k].at && queue[i].n < queue[k].n)) k = i
        if (queue[k].at > until) break
        const [next] = queue.splice(k, 1); now = next.at; next.fn()
      }
    },
  }
}

/** The run in words, one line per thing that happened. Used for screen readers and handy in tests. */
export function describe(run: Run): string[] {
  const name = (id: string) => laneOf(run, id)?.name ?? id, when = (t: Time) => run.format ? `${run.format(t)}: ` : ''
  const word: Partial<Record<string, string>> = { dropped: 'lost', late: 'arrives late', duplicate: 'second copy', refused: 'refused', 'in-flight': 'still under way' }
  return byTime(run.items).flatMap(i => {
    if (i.kind === 'message') return i.label ? [`${when(i.at)}${name(i.from)} to ${name(i.to)}: ${i.label}${i.state && word[i.state] ? `, ${word[i.state]}` : ''}`] : []
    if (i.kind === 'event') return i.label && i.mark !== 'spot' ? [`${when(i.at)}${name(i.lane)}: ${i.label}`] : []
    if (i.kind === 'fill') return i.label ? [`${when(i.at)}${name(i.lane)} now: ${i.label}`] : []
    if (i.kind === 'status') return [`${when(i.at)}${name(i.lane)}: ${i.label ?? i.status}`]
    if (i.kind === 'cut') return [`${when(i.at)}the network is cut below ${name(i.below)}${i.until === undefined ? '' : ', later mended'}`]
    if (i.kind === 'pin') return [`${when(i.at)}read from ${name(i.lane)}: ${i.label ?? fillAt(run, i.lane, i.at).label ?? ''}`]
    if (i.kind === 'wait') return [`${when(i.at)}${name(i.lane)} waits${i.for ? ` for ${name(i.for)}` : ''}`]
    return []
  })
}
