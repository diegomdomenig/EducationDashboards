import type { Item, Run, StateRow, Time } from '../../../shared/lanes'

export type Mode = 'now' | 'any' | 'both'
export type Trouble = 'none' | 'd10' | 'd100' | 'd1000' | 'n2'
export type Copy = 'n1' | 'n2' | 'n3'
export type Read = { lane: Copy; at: Time }
/** When each machine has entry 512, counted from the moment N1 has it. One number for sending, storing and showing. */
export const LAG: Record<Copy, number> = { n1: 0, n2: 80, n3: 900 }
/** How far beyond the crash a lost entry's dotted line runs. Only drawn, never labelled: the entry does not arrive. */
const GHOST = 70
/** Ana to N1 and back, a follower's report, and how long after the death a new leader takes over. */
const TRIP = 8, REPORT = 2, TAKEOVER = 500
const ANA = 'var(--s1)', BEN = 'var(--s2)', NAME: Record<Copy, string> = { n1: 'N1', n2: 'N2', n3: 'N3' }

const log = (last: 'none' | 'ana' | 'ben'): StateRow[] => [{ cells: [...(last === 'none' ? ['509'] : []), '510', '511'].map(text => ({ text, tone: 'var(--ink-3)' })).concat(last === 'none' ? [] : [{ text: '512', tone: last === 'ana' ? ANA : BEN }]) }]

export type Outcome = { tone: 'good' | 'bad' | 'plain'; head: string; text: string }
export function scene(mode: Mode, trouble: Trouble, promote: 'n2' | 'n3', read: Read): { run: Run; end: Outcome; told: Time | null } {
  const items: Item[] = [], dies = trouble === 'd10' ? 10 : trouble === 'd100' ? 100 : trouble === 'd1000' ? 1000 : Infinity
  const ups: ('n2' | 'n3')[] = trouble === 'n2' ? ['n3'] : ['n2', 'n3'], has = (m: Copy) => (m === 'n1' || ups.includes(m)) && (m === 'n1' || LAG[m] < dies)
  const sold = (lane: Copy, at: Time, who: 'ana' | 'ben', say?: string) => items.push({ kind: 'fill', lane, at, tone: who === 'ana' ? ANA : BEN, label: who === 'ana' ? 'sold to Ana' : 'sold to Ben', say }, { kind: 'state', lane, at, rows: log(who), quiet: true })

  items.push({ kind: 'message', id: 'buy', from: 'ana', to: 'n1', at: -TRIP, arrive: 0, label: 'buy 14C', tone: ANA, say: 'Ana asks for seat 14C. Every log ends at entry 511.' })
  sold('n1', 0, 'ana', 'N1 stores the sale as entry 512 and sends the entry to its followers.')

  // Which reports N1 waits for decides when it may answer.
  const reports = ups.map(m => LAG[m] + REPORT).sort((a, b) => a - b), needed = mode === 'now' ? 0 : mode === 'any' ? reports[0] : ups.length < 2 ? Infinity : reports[1]
  const told = needed + TRIP <= dies && needed < Infinity ? needed : null
  for (const m of ups) {
    const on = LAG[m] < dies
    items.push({ kind: 'message', id: `e-${m}`, from: 'n1', to: m, at: 0, arrive: on ? LAG[m] : dies + GHOST, label: m === 'n3' || !on ? undefined : 'entry 512', state: on ? undefined : 'dropped', lostAt: on ? undefined : dies, note: on ? undefined : '', quiet: !on })
    if (!on) continue
    sold(m, LAG[m], 'ana', `${NAME[m]} has entry 512, ${LAG[m]} ms after N1.`)
    if (LAG[m] + REPORT < dies) items.push({ kind: 'message', id: `r-${m}`, from: m, to: 'n1', at: LAG[m], arrive: LAG[m] + REPORT, label: mode === 'now' ? undefined : 'stored', tone: 'var(--ink-3)', quiet: true })
  }
  if (told !== null) items.push({ kind: 'message', id: 'told', from: 'n1', to: 'ana', at: told, arrive: told + TRIP, label: 'bought', tone: ANA, say: mode === 'now' ? 'N1 has not waited for anyone. It tells Ana at once that the seat is hers.' : `${mode === 'any' ? 'One follower has' : 'Both followers have'} stored the entry, so N1 tells Ana that the seat is hers.` })
  else items.push({ kind: 'wait', lane: 'ana', at: 0, until: dies < Infinity ? dies : undefined, label: 'waits', say: dies < Infinity ? undefined : 'N2 is off and will never report. N1 cannot answer Ana.' })

  let end: Outcome
  const sees = read.at >= LAG[read.lane]
  if (dies === Infinity) {
    if (ups.includes(read.lane as 'n2') || read.lane === 'n1') {
      items.push({ kind: 'pin', id: 'read', lane: read.lane, at: read.at, label: 'my tickets?', note: sees ? 'seat 14C' : 'none', drag: ['n1', ...ups], say: sees ? `Ana’s page is read from ${NAME[read.lane]} and shows her ticket.` : `Ana’s page is read from ${NAME[read.lane]}, which has not reached entry 512. It shows no ticket.` })
    }
    end = told === null ? { tone: 'bad', head: 'Sales have stopped', text: 'N1 works, and cannot confirm anything until N2 returns.' }
      : read.at >= told + TRIP ? { tone: 'plain', head: sees ? 'Confirmed, and shown' : 'Confirmed, and not shown yet', text: `At ${read.at.toLocaleString('en')} ms ${NAME[read.lane]} ${sees ? 'has entry 512, so Ana sees seat 14C' : 'has not reached entry 512, so Ana sees no tickets'}. N1 had answered her ${told ? `after ${told} ms` : 'at once'}.` }
      : { tone: 'plain', head: told ? `Confirmed after ${told} ms` : 'Confirmed at once', text: `When she opened “my tickets?”, at ${read.at.toLocaleString('en')} ms, Ana had no answer yet.` }
  } else {
    const p = dies + TAKEOVER, other = promote === 'n2' ? 'n3' : 'n2', kept = has(promote), ask = p + 200, got = ask + TRIP
    items.push({ kind: 'status', lane: 'n1', at: dies, status: 'crashed', label: 'dies', say: 'N1 is destroyed, disk included. Whatever only N1 had is gone.' })
    items.push({ kind: 'event', id: 'lead', lane: promote, at: p, mark: 'diamond', tone: 'var(--ink)', label: 'now leads', say: `${NAME[promote]} becomes the leader. Its log ${kept ? 'includes entry 512' : 'ends at entry 511'}.` })
    if (!kept && has(other)) items.push({ kind: 'fill', lane: other, at: p, label: 'free' }, { kind: 'state', lane: other, at: p, rows: log('none'), say: `${NAME[other]} had entry 512. It now has to match its new leader, and drops it.` })
    items.push({ kind: 'message', id: 'ben', from: 'ben', to: promote, at: ask, arrive: got, label: 'buy 14C', tone: BEN, say: 'Ben asks the new leader for the same seat.' })
    if (!kept) sold(promote, got, 'ben', 'The seat is free as far as this log goes. It is sold to Ben, as a new entry 512.')
    items.push({ kind: 'message', id: 'ben2', from: promote, to: 'ben', at: got, arrive: got + TRIP, label: kept ? 'already sold' : 'bought', tone: BEN, say: kept ? 'The new leader knows about Ana’s purchase and refuses.' : undefined })
    end = told !== null
      ? kept ? { tone: 'good', head: 'Confirmed and kept', text: `Ana was told yes, and ${NAME[promote]} has her order.` } : { tone: 'bad', head: 'Confirmed and lost', text: 'Ana was told yes. The seat has been sold to Ben.' }
      : kept ? { tone: 'plain', head: 'Stored, never confirmed', text: `Ana heard nothing, although ${NAME[promote]} has her order.` } : { tone: 'plain', head: 'Never confirmed', text: 'The order is gone, and Ana was never told yes.' }
  }
  const lane = (id: Copy, sub: string) => ({ id, name: NAME[id], sub, fill: { label: 'free' }, state: log('none'), status: trouble === 'n2' && id === 'n2' ? 'crashed' as const : undefined })
  return { end, told, run: {
    label: 'Ana buys seat 14C from the leader N1, and the entry travels to the followers N2 and N3', scale: 'time', items,
    format: t => t < 0 || t === dies + GHOST ? '' : `${t.toLocaleString('en')} ms`, ticks: [0, ...(dies < Infinity ? [dies] : []), ...ups.map(m => LAG[m]).filter(t => t < dies)],
    lanes: [{ id: 'ana', name: 'Ana', look: 'line' }, lane('n1', 'leader'), lane('n2', trouble === 'n2' ? 'switched off' : 'follower'), lane('n3', 'follower, slow'), { id: 'ben', name: 'Ben', look: 'line' }],
  } }
}
