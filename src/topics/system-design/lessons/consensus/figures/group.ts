import { rng } from '@/ui'
import { agenda, type Item, type Run, type StateRow, type Time } from '../../../shared/lanes'

export type Fault = 'cut' | 'freeze' | 'crash2' | 'crash3'
export type Setup = { fault: Fault; below: 1 | 2 | 3 | 4; seed: number }
/** What is true at one moment, for the readouts. */
export type Fact = { at: Time; leaders: string[]; able: string | null; sold: string[]; gap: number }
export type Scene = { run: Run; facts: Fact[]; /** every term this run reaches, for the legend */ terms: number[]; /** the moment worth seeing first */ key: Time; /** for tests */ broken: string[] }

type Entry = { id: number; term: number; who: string | null }
type Node = { id: number; term: number; vote: number | null; role: 'leader' | 'candidate' | 'follower'; log: Entry[]; yes: Set<number>; deadline: number; alive: boolean; asleep: boolean; awaits: { who: string; id: number } | null }

const HOP = 10, BEAT = 50, MAJORITY = 3
/** One color per term: the leader strong, those who follow it pale, and every entry in the color of the term it was written in. */
export const termTone = (t: number) => ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s7)', 'var(--s5)'][(t - 7) % 5]
const pale = (t: number) => `color-mix(in oklab, ${termTone(t)} 34%, var(--surface))`
const N = (i: number) => `N${i}`

/**
 * Five machines that elect a leader and agree on a log, with the voting and log rules of Raft. Fixed membership, one purchase
 * per buyer, whole logs in every message. Times are multiples of 10 ms; the drawing keeps only their order.
 */
export function scene({ fault, below, seed }: Setup): Scene {
  const a = agenda(), random = rng(seed * 7919), items: Item[] = [], facts: Fact[] = [], sold: string[] = [], broken: string[] = []
  const wait = () => 150 + 10 * Math.floor(random() * 16)
  const first: Entry = { id: 512, term: 7, who: null }, safe = new Set<Entry>([first])
  const nodes: Node[] = [1, 2, 3, 4, 5].map(id => ({ id, term: 7, vote: 1, role: id === 1 ? 'leader' : 'follower', log: [first], yes: new Set(), deadline: wait(), alive: true, asleep: false, awaits: null }))
  const at = (id: number) => nodes[id - 1], up = (n: Node) => n.alive && !n.asleep
  let cut = false, flaky = false, k = 0, cutItem: Extract<Item, { kind: 'cut' }> | null = null, benAsked = 0, gap = 0, settled = 0, key: Time = 0, tried = false, mended = false
  const crosses = (x: number, y: number) => cut && (x <= below) !== (y <= below)

  /** messages that reach a frozen machine and are lost there */
  const unread = new Set<Item>()
  type Draw = { label?: string; say?: string; tone?: string; state?: 'refused'; note?: string }
  const line = (from: string, to: string, d: Draw, lost = false, sent = a.now) => {
    items.push({ kind: 'message', id: `m${k++}`, from, to, at: sent, arrive: sent + HOP, label: d.label, say: d.say, tone: d.tone, state: lost ? 'dropped' : d.state, note: d.note ?? '' })
  }
  /** Sends to another machine. A message is lost at an open cut, on a bad link, or if the receiver is down. */
  const post = (x: Node, y: Node, d: Draw | null, land: () => void) => {
    const lost = crosses(x.id, y.id) || !y.alive || (flaky && x.id === 1 && y.id > 3), unheard = !lost && y.asleep
    if (d) { line(N(x.id), N(y.id), d, lost || unheard); if (unheard) unread.add(items[items.length - 1]) }
    if (!lost) a.after(HOP, () => { if (up(y)) land() })
  }
  /** Buyers: what each one knows, under the name, and a dotted line while no answer has come. */
  const open = new Map<string, Extract<Item, { kind: 'wait' }>>()
  const knows = (who: string, row: string, t: number) => items.push({ kind: 'state', lane: who, at: t, rows: [row], quiet: true })
  const tell = (x: Node, who: string, d: Draw, row: string) => {
    line(N(x.id), who, d); knows(who, row, a.now + HOP)
    const w = open.get(who); if (w) { w.until = a.now + HOP; open.delete(who) }
  }
  const adopt = (n: Node, term: number) => {
    if (term <= n.term) return
    n.term = term; n.vote = null; n.yes.clear()
    if (n.role === 'leader') items.push({ kind: 'event', id: `down${k++}`, lane: N(n.id), at: a.now, mark: 'diamond', tone: termTone(term), say: `${N(n.id)} learns that term ${term} has begun. It stops leading.` })
    n.role = 'follower'; n.deadline = a.now + wait()
  }
  const last = (n: Node) => n.log[n.log.length - 1]
  const behind = (x: { term: number; len: number }, n: Node) => x.term < last(n).term || (x.term === last(n).term && x.len < n.log.length)

  // --- the log
  /** `fresh` marks the first sending of a new entry, which is always drawn. Regular messages are drawn only if they change something. */
  const share = (l: Node, fresh: Entry | null) => {
    const term = l.term, log = [...l.log], got = new Set([l.id])
    let shown = 0
    for (const y of nodes) {
      if (y === l) continue
      const sent = a.now, first = y.id === (l.id === 1 ? 2 : l.id === 5 ? 4 : l.id + 1)
      post(l, y, fresh ? { tone: termTone(term), label: first ? `${term}: 14C to ${fresh.who}` : undefined, say: first ? `${N(l.id)} has written the sale to ${fresh.who} in its own log and sends it to the others, marked with term ${term}.` : undefined } : null, () => {
        if (term < y.term) { // an out-of-date leader
          const n = shown++
          if (!fresh) line(N(l.id), N(y.id), { tone: termTone(term), label: n ? undefined : `still sending as ${term}`, say: n ? undefined : `${N(l.id)} still sends as leader of term ${term}.` }, false, sent)
          post(y, l, { state: 'refused', label: n ? undefined : `no, this is ${y.term}`, say: n ? undefined : `${N(y.id)} has seen term ${y.term} and refuses.` }, () => adopt(l, y.term))
          return
        }
        adopt(y, term)
        if (y.role === 'candidate') y.role = 'follower'
        y.deadline = a.now + wait()
        const news = log.length !== y.log.length || log.some((e, i) => e !== y.log[i])
        if (news) {
          const gone = y.log.filter(e => !log.includes(e))
          for (const e of gone) if (safe.has(e)) broken.push('a safe entry was removed')
          y.log = [...log]
          if (!fresh) line(N(l.id), N(y.id), { tone: termTone(term), label: gone.length ? 'my log, use this' : `${term}: my log`, say: gone.length ? `${N(l.id)} sends its log. ${N(y.id)} drops the entry for ${gone[0].who}, which never had a majority, and copies the rest.` : `${N(l.id)} sends its log, and ${N(y.id)} copies what it lacks.` }, false, sent)
          const p = y.awaits
          if (p && gone.some(e => e.who === p.who)) { y.awaits = null; tell(y, p.who, { label: 'no, 14C is sold', state: 'refused', say: `${p.who} was never told yes, so no promise is broken.` }, 'told: sold') }
        }
        const mine = log.filter(e => e.term === term && !safe.has(e))
        post(y, l, fresh ? { tone: termTone(term), label: undefined } : null, () => {
          if (l.role !== 'leader' || l.term !== term) return
          got.add(y.id)
          if (got.size >= MAJORITY && mine.some(e => !safe.has(e))) {
            log.forEach(e => safe.add(e))
            const p = l.awaits
            if (p) { l.awaits = null; sold.push(p.who); if (!key) key = a.now + HOP; tell(l, p.who, { label: 'yes, it is yours', tone: termTone(term), say: `A majority now has the entry. It is settled, and ${N(l.id)} tells ${p.who} yes.` }, 'has 14C') }
          }
        })
      })
    }
  }
  const beat = () => { for (const n of nodes) if (up(n) && n.role === 'leader') share(n, null); a.after(BEAT, beat) }

  // --- elections
  const stand = (n: Node) => {
    n.term++; n.vote = n.id; n.role = 'candidate'; n.yes = new Set([n.id]); n.deadline = a.now + wait(); tried = true
    const term = n.term, mine = { term: last(n).term, len: n.log.length }
    items.push({ kind: 'event', id: `stand${k++}`, lane: N(n.id), at: a.now, mark: 'ring', tone: termTone(term), say: `${N(n.id)} has heard nothing from a leader for too long. It moves to term ${term}, votes for itself and asks the others.` })
    let no = 0
    for (const y of nodes) if (y !== n) post(n, y, { tone: termTone(term), label: y.id === (n.id === 5 ? 4 : n.id + 1) ? `vote for me in ${term}?` : undefined }, () => {
      const old = term < y.term; adopt(y, term)
      const lag = behind(mine, y), yes = !old && !lag && (y.vote === null || y.vote === n.id)
      if (yes) { y.vote = n.id; y.deadline = a.now + wait() }
      const n1 = yes || no++
      post(y, n, yes ? { tone: termTone(term) } : { state: 'refused', label: n1 ? undefined : lag ? 'no, your log is behind' : 'no', say: n1 ? undefined : lag ? `${N(y.id)} has an entry that ${N(n.id)} lacks, so it refuses its vote.` : `${N(y.id)} has already voted in term ${y.term}.` }, () => {
        if (!yes) { adopt(n, y.term); return }
        if (n.role !== 'candidate' || n.term !== term) return
        n.yes.add(y.id)
        if (n.yes.size >= MAJORITY) {
          n.role = 'leader'
          if (nodes.some(z => z !== n && z.role === 'leader' && z.term === term)) broken.push('two leaders in one term')
          items.push({ kind: 'event', id: `lead${k++}`, lane: N(n.id), at: a.now, mark: 'square', tone: termTone(term), say: `${N(n.id)} has three votes, its own among them, and leads term ${term}.` })
          share(n, null)
        }
      })
    })
  }

  // --- buyers
  const buy = (who: string, n: Node, then?: () => void) => {
    line(who, N(n.id), { label: 'Buy 14C', say: `${who} asks ${N(n.id)} for 14C.` })
    const w = { kind: 'wait' as const, lane: who, at: a.now, until: undefined as number | undefined, quiet: true }; items.push(w); open.set(who, w); knows(who, `asked ${N(n.id)}, no answer`, a.now)
    a.after(HOP, () => {
      if (!up(n)) return
      if (n.role !== 'leader') { tell(n, who, { label: 'cannot sell now', state: 'refused', say: `${N(n.id)} knows of no leader that it can reach, so it turns ${who} away.` }, 'turned away'); return }
      if (n.log.some(e => e.who && safe.has(e))) { tell(n, who, { label: 'no, 14C is sold', state: 'refused', say: `${N(n.id)} has the earlier sale in its log and tells ${who} that the seat is gone.` }, 'told: sold'); return }
      const e: Entry = { id: 513, term: n.term, who }
      n.log = [...n.log, e]; n.awaits = { who, id: 513 }
      if (then) then(); else share(n, e)
    })
  }
  const able = () => nodes.find(l => up(l) && l.role === 'leader' && nodes.filter(y => up(y) && !crosses(l.id, y.id) && y.term <= l.term).length >= MAJORITY)

  // --- the story
  a.at(BEAT, beat)
  if (fault === 'cut') {
    a.at(20, () => { cut = true; cutItem = { kind: 'cut', below: N(below), at: a.now, label: 'cut', say: `The network breaks between ${N(below)} and ${N(below + 1)}. Every machine keeps running.` }; items.push(cutItem) })
    a.at(30, () => buy('Ana', at(1)))
  } else if (fault === 'freeze') a.at(20, () => buy('Ana', at(1), () => a.after(HOP, () => {
    at(1).asleep = true; items.push({ kind: 'status', lane: 'N1', at: a.now, status: 'paused', label: 'frozen', say: 'N1 has written the sale to Ana in its own log. Before it can send the entry to anyone, it freezes. Messages that reach it now are lost.' })
  })))
  else {
    a.at(20, () => { flaky = fault === 'crash2'; buy('Ana', at(1)) })
    a.at(90, () => { for (const i of fault === 'crash2' ? [1, 2] : [1, 2, 3]) { at(i).alive = false; items.push({ kind: 'status', lane: N(i), at: a.now, status: 'crashed', say: i === 1 ? (fault === 'crash2' ? 'N1 and N2 crash. Of the three machines that stored Ana’s purchase, only N3 is left.' : 'N1, N2 and N3 crash. Two of five machines are left.') : undefined }) } })
  }
  const mend = () => {
    mended = true
    if (fault === 'cut') { cut = false; cutItem!.until = a.now; items.push({ kind: 'event', id: 'mend', lane: N(below), at: a.now, mark: 'dot', say: 'The network is mended.' }) }
    if (fault === 'freeze') { const n = at(1); n.asleep = false; items.push({ kind: 'status', lane: 'N1', at: a.now, status: 'up', label: 'awake', say: 'N1 wakes up and carries on where it stopped.' }); share(n, last(n)) }
    if (fault === 'crash3') { const n = at(3); n.alive = true; n.role = 'follower'; n.deadline = a.now + wait(); items.push({ kind: 'status', lane: 'N3', at: a.now, status: 'up', label: 'back', say: 'N3 is repaired and returns with everything that was on its disk.' }) }
  }

  // --- after every 10 ms: act on timers, then record what changed
  const shownState = new Map<number, string>(), shownFill = new Map<number, string>()
  const rows = (n: Node): StateRow[] => [n.role === 'leader' ? `Leads term ${n.term}` : n.role === 'candidate' ? `Stands for term ${n.term}` : `Term ${n.term}, ${n.vote ? `voted ${N(n.vote)}` : 'no vote yet'}`, { cells: n.log.map(e => ({ text: e.who ? `513 ${e.who}` : '512', tone: e.who ? termTone(e.term) : 'var(--ink-3)', look: safe.has(e) ? 'solid' as const : 'hollow' as const })) }]
  const fill = (n: Node) => n.role === 'leader' ? { tone: termTone(n.term), label: `leads ${n.term}` } : n.role === 'candidate' ? { tone: `color-mix(in oklab, ${termTone(n.term)} 60%, var(--surface))`, label: `stands for ${n.term}` } : { tone: pale(n.term), label: `in ${n.term}` }
  const record = (t: number) => {
    for (const n of nodes) {
      const s = rows(n), f = fill(n), js = JSON.stringify(s), jf = JSON.stringify(f)
      if (t >= 0 && shownState.get(n.id) !== js) items.push({ kind: 'state', lane: N(n.id), at: t, rows: s, quiet: true })
      if (t >= 0 && shownFill.get(n.id) !== jf) items.push({ kind: 'fill', lane: N(n.id), at: t, ...f, quiet: true })
      shownState.set(n.id, js); shownFill.set(n.id, jf)
    }
    const now = able(); if (!now) gap += 10
    facts.push({ at: t, leaders: nodes.filter(n => n.alive && n.role === 'leader').map(n => `${N(n.id)} in ${n.term}`), able: now ? N(now.id) : null, sold: [...sold], gap })
    if (sold.length > 1) broken.push('sold twice')
  }
  record(-Infinity); facts[0].gap = 0; gap = 0
  const lanes: Run['lanes'] = [{ id: 'Ana', name: 'Ana', look: 'line', state: ['wants 14C'] }, ...nodes.map(n => ({ id: N(n.id), name: N(n.id), state: rows(n), fill: fill(n) })), { id: 'Ben', name: 'Ben', look: 'line', state: ['wants 14C'] }]

  /** Ben's side of the group is too small to decide anything until the fault is over. */
  const stuck = fault === 'crash3' || (fault === 'cut' && 5 - below < MAJORITY)
  let benAt = 0, mendAt = 0, retryAt = 0
  for (let t = 0; t <= 6000; t += 10) {
    a.at(t, () => 0); a.run(t)
    for (const n of nodes) if (up(n) && n.role !== 'leader' && n.deadline <= t) stand(n)
    // Ben asks once somebody on his side can sell, or once an election there has failed
    const lead = able()
    if (!benAsked && t > 100) {
      if (!stuck && lead && lead.id !== 1 && !crosses(lead.id, 5)) { benAt ||= t + 20; if (t >= benAt) { benAsked = 1; buy('Ben', lead); mendAt = fault === 'crash2' ? 0 : fault === 'freeze' ? Math.ceil((t + 40) / BEAT) * BEAT + 10 : t + 80 } }
      if (stuck && tried) { benAt ||= t + 40; if (t >= benAt) { benAsked = 1; buy('Ben', at(5)); key = t + 2 * HOP; mendAt = t + 50 } }
    }
    if (mendAt && t === mendAt) mend()
    if (!lead) retryAt = 0
    if (stuck && mended && benAsked === 1 && lead && t > mendAt + 40) { retryAt ||= t + 30; if (t >= retryAt) { benAsked = 2; buy('Ben', lead) } }
    a.run(t); record(t)
    const even = nodes.filter(n => n.alive).every(n => n.log.length === 2 && n.log[1] === at(3).log[1] && n.role !== 'candidate' && !n.awaits), finished = benAsked === (stuck ? 2 : 1) && (fault === 'crash2' || mended) && even && nodes.filter(n => n.alive && n.role === 'leader').length === 1
    if (finished) { settled ||= t; if (t >= settled + 20) break } else settled = 0
  }
  if (!settled) broken.push('never settled')

  // Only the order counts from here on: every distinct moment becomes one step.
  const times = [...new Set(items.flatMap(i => i.kind === 'message' ? [i.at, i.arrive!] : (i.kind === 'cut' || i.kind === 'wait') && i.until !== undefined ? [i.at, i.until] : [i.at]))].sort((x, y) => x - y)
  const step = (t: Time) => t === -Infinity ? t : times.findLastIndex(x => x <= t)
  for (const i of items) { if (i.kind === 'message') i.arrive = step(i.arrive!); if ((i.kind === 'cut' || i.kind === 'wait') && i.until !== undefined) i.until = step(i.until); i.at = step(i.at); if (i.kind === 'message' && unread.has(i)) i.lostAt = i.arrive }
  const byStep = facts.map(f => ({ ...f, at: step(f.at) }))
  return { key: step(fault === 'crash2' ? times[times.length - 1] : key), facts: byStep, broken, terms: Array.from({ length: Math.max(...nodes.map(n => n.term)) - 6 }, (_, i) => 7 + i), run: { label: 'Five machines in one group, with Ana and Ben as buyers', lanes, items, format: t => `${times[Math.round(t)] ?? 0} ms` } }
}
