// The rules of the three demo scenes: pure functions from settings and faults to a Run.
import { agenda, isCut, type Item, type Lane, type Run, type StateRow, type Time } from './index'
import { rng } from '@/ui'

const SOLD = 'var(--s1)', UNSURE = 'var(--s4)'

// ---------- 1. One purchase (order only)
export type PurchaseFault = 'm1' | 'm2' | 'm3' | 'm4' | 'm6' | 'm7' | 'crash' | null
type Belief = 'sold' | 'not sold' | 'does not know' | 'has heard nothing' | 'gone, remembers nothing'
export function purchase(fault: PurchaseFault): { run: Run; truth: 'sold' | 'not sold'; browser: Belief; server: Belief; database: Belief; screen: string } {
  const items: Item[] = [], failed = 'Something went wrong. We could not confirm your order.'
  const msg = (id: string, from: string, to: string, at: Time, label: string, say?: string, cut = false) => items.push({ kind: 'message', id, from, to, at, label, say, pick: true, state: cut ? 'dropped' : 'normal' })
  const plain = (id: string, from: string, to: string, at: Time, label: string) => items.push({ kind: 'message', id, from, to, at, label })
  const says = (lane: string, at: Time, label: string, tone?: string) => items.push({ kind: 'fill', lane, at, label, tone })
  const lanes: Lane[] = [
    { id: 'dns', name: 'Name lookup', look: 'line', minor: true, end: 2 },
    { id: 'browser', name: 'Browser', fill: { label: 'not sold' } },
    { id: 'server', name: 'Balcony server', fill: { label: 'has heard nothing' } },
    { id: 'db', name: 'Database', fill: { label: 'not sold' }, state: [{ label: '14C', big: 'free' }] },
  ]
  const out = (truth: 'sold' | 'not sold', browser: Belief, server: Belief, screen = failed) => ({ run: { label: 'One purchase as messages between browser, server and database', lanes, items }, truth, browser, server, database: truth as Belief, screen })
  const giveUp = (at: Time) => { items.push({ kind: 'event', id: 'silence', lane: 'browser', at, label: 'gives up waiting', mark: 'ring', say: 'No answer comes. The browser cannot tell why.' }); says('browser', at, 'does not know', UNSURE) }

  msg('m1', 'browser', 'dns', 0, 'Where is balcony.example?', 'The browser asks for the address of the server.', fault === 'm1')
  if (fault === 'm1') { items.push({ kind: 'event', id: 'silence', lane: 'browser', at: 2, label: 'no address', mark: 'ring', say: 'Without an address the purchase is never sent.' }); return out('not sold', 'not sold', 'has heard nothing', 'This site can’t be reached.') }
  plain('a1', 'dns', 'browser', 1, 'its address')
  msg('m2', 'browser', 'server', 2, 'Open a connection', 'The browser opens a connection.', fault === 'm2')
  if (fault === 'm2') { items.push({ kind: 'event', id: 'silence', lane: 'browser', at: 4, label: 'no connection', mark: 'ring', say: 'Without a connection the purchase is never sent.' }); return out('not sold', 'not sold', 'has heard nothing', 'This site can’t be reached.') }
  plain('a2', 'server', 'browser', 3, 'ready')
  msg('m3', 'browser', 'server', 4, 'Buy seat 14C', 'The purchase itself.', fault === 'm3')
  if (fault === 'm3') { giveUp(7); return out('not sold', 'does not know', 'has heard nothing') }
  says('server', 5, 'does not know', UNSURE)
  msg('m4', 'server', 'db', 5, 'Record order 1001, mark 14C sold', 'The server asks the database to write.', fault === 'm4')
  const serverFails = (at: Time) => {
    items.push({ kind: 'event', id: 'timeout', lane: 'server', at, label: 'gives up', mark: 'ring', say: 'The server waited for the database and gives up.' }, { kind: 'message', id: 'e7', from: 'server', to: 'browser', at, label: '500, something went wrong', tone: 'var(--bad)' })
    says('browser', at + 1, 'does not know', UNSURE)
  }
  if (fault === 'm4') { serverFails(8); return out('not sold', 'does not know', 'does not know') }
  items.push({ kind: 'event', id: 'save', lane: 'db', at: 6.5, mark: 'square', label: 'saves', say: 'The database saves. From here on the seat is sold, whatever happens to the messages.' })
  says('db', 6.5, 'sold', SOLD); items.push({ kind: 'state', lane: 'db', at: 6.5, rows: [{ label: '14C', big: 'sold', tone: SOLD }, 'order 1001'] })
  if (fault === 'crash') items.push({ kind: 'status', lane: 'server', at: 7, status: 'crashed', say: 'The server crashes after the database saved.' })
  else items.push({ kind: 'event', id: 'crash', lane: 'server', at: 7, mark: 'spot', label: 'crash here', pick: true, quiet: true })
  msg('m6', 'db', 'server', 7, 'Saved', undefined, fault === 'm6' || fault === 'crash')
  if (fault === 'crash') { giveUp(10); return out('sold', 'does not know', 'gone, remembers nothing') }
  if (fault === 'm6') { serverFails(10); return out('sold', 'does not know', 'does not know') }
  says('server', 8, 'sold', SOLD)
  msg('m7', 'server', 'browser', 8, 'Order 1001 confirmed', undefined, fault === 'm7')
  if (fault === 'm7') { giveUp(11); return out('sold', 'does not know', 'sold') }
  says('browser', 9, 'sold', SOLD)
  return out('sold', 'sold', 'sold', 'Order 1001 confirmed. Seat 14C.')
}

// ---------- 2. Buy, read, kill (time scale)
export type Mode = 'now' | 'any' | 'both'
export type Buy = { n2: number; n3: number; mode: Mode; kill: Time | null; promote: 'N2' | 'N3' | null; read: { at: Time; lane: string } }
export function buyReadKill({ n2, n3, mode, kill, promote, read }: Buy) {
  const items: Item[] = [], dead = (t: Time) => kill !== null && t > kill, log = (...e: string[]): StateRow[] => [{ cells: e.map((text): { text: string; tone?: string } => text === '512' ? { text, tone: SOLD } : { text }) }]
  const before = log('509', '510', '511'), after = log('510', '511', '512')
  const lanes: Lane[] = [{ id: 'Ana', name: 'Ana', look: 'line' }, ...([['N1', 'leader'], ['N2', 'follower'], ['N3', 'follower']] as const).map(([id, sub]): Lane => ({ id, name: id, sub, fill: { label: 'free' }, state: before }))]
  const lands = (lane: string, at: Time) => items.push({ kind: 'fill', lane, at, label: 'sold', tone: SOLD }, { kind: 'state', lane, at, rows: after })
  items.push({ kind: 'message', id: 'buy', from: 'Ana', to: 'N1', at: -20, arrive: 0, label: 'buy 14C', say: 'Ana buys 14C from the leader.' })
  lands('N1', 0)
  const has: string[] = ['N1'], got: [string, Time][] = [['N2', n2], ['N3', n3]]
  for (const [id, d] of got) {
    const ok = !dead(d)
    items.push({ kind: 'message', id: `to${id}`, from: 'N1', to: id, at: 0, arrive: d, label: 'entry 512', state: ok ? 'normal' : 'dropped', lostAt: ok ? undefined : kill!, say: id === 'N2' ? 'N1 writes entry 512 and sends it to both followers.' : undefined })
    if (ok) { has.push(id); lands(id, d); if (mode !== 'now') items.push({ kind: 'message', id: `ack${id}`, from: id, to: 'N1', at: d, arrive: d + 5, label: 'have it', tone: 'var(--ink-3)' }) }
  }
  const at = mode === 'now' ? 0 : mode === 'any' ? Math.min(n2, n3) : Math.max(n2, n3), confirmed = dead(at) ? null : at
  if (confirmed !== null) items.push({ kind: 'message', id: 'yes', from: 'N1', to: 'Ana', at: at ? at + 5 : 0, arrive: at + 10, label: 'bought', tone: SOLD, say: 'N1 tells Ana that the seat is hers.' })
  let verdict = ''
  if (kill !== null) {
    items.push({ kind: 'status', lane: 'N1', at: kill, status: 'crashed', label: 'killed', say: 'N1 is gone, and so is everything it had not yet delivered.' })
    if (promote) { items.push({ kind: 'event', id: 'promote', lane: promote, at: kill + 60, mark: 'diamond', label: 'now leader', say: `${promote} becomes the leader. Its log is now the truth.` }); verdict = confirmed === null ? 'Never confirmed' : has.includes(promote) && (promote === 'N2' ? n2 : n3) <= kill + 60 ? 'Confirmed and kept' : 'Confirmed and lost' }
  }
  const sees = read.lane === 'N1' ? 0 : read.lane === 'N2' ? n2 : n3, up = has.includes(read.lane) && read.at >= sees
  if (read.lane !== 'N1' || !dead(read.at)) items.push({ kind: 'pin', id: 'read', lane: read.lane, at: read.at, label: 'my tickets?', note: up ? '14C' : 'none', drag: ['N1', 'N2', 'N3'] })
  const run: Run = { label: 'A purchase copied from the leader N1 to two followers', lanes, items, scale: 'time', end: Math.max(1000, n3 + 80), ticks: [0, n2, n3, ...(kill === null ? [] : [kill])], format: t => t < 0 ? '' : `${Math.round(t)} ms` }
  return { run, confirmed, has, verdict }
}

// ---------- 3. Try to make two leaders (small simulation of election and log rules)
export type Trouble = 'none' | 'cut' | 'pause' | 'crash2' | 'crash3'
type Entry = { n: number; term: number; who: string }
type Node = { id: string; term: number; role: 'leader' | 'candidate' | 'follower'; vote?: string; log: Entry[]; commit: number; votes: Set<string>; stored: Map<string, number>; heard: Time; wait: number; up: boolean; paused: boolean }
export type Fact = { at: Time; leaders: { id: string; term: number; can: boolean }[]; sold: string[] }
const ROLE = { leader: SOLD, candidate: UNSURE, follower: undefined }

export function twoLeaders(trouble: Trouble, seed: number, mended: boolean): { run: Run; facts: Fact[] } {
  const ids = ['N1', 'N2', 'N3', 'N4', 'N5'], order = ['Ana', ...ids, 'Ben'], items: Item[] = [], facts: Fact[] = [], rand = rng(seed), a = agenda()
  const START = 20, MEND = 620, END = 900, D = 10, sold: string[] = []
  const cuts = trouble === 'cut' ? [{ below: 'N2', at: START, until: mended ? MEND : undefined }] : []
  cuts.forEach(c => items.push({ kind: 'cut', ...c, say: 'The network splits. N1 and N2 are on one side, the other three on the other.' }))
  const timeout = () => 150 + rand() * 150, nodes = ids.map((id): Node => ({ id, term: 7, role: id === 'N1' ? 'leader' : 'follower', vote: 'N1', log: [], commit: 512, votes: new Set(), stored: new Map(), heard: 0, wait: timeout(), up: true, paused: false }))
  const get = (id: string) => nodes.find(n => n.id === id)!, live = (n: Node) => n.up && !n.paused
  const rows = (n: Node): StateRow[] => [`term ${n.term}${n.vote ? `, voted ${n.vote}` : ''}`, { cells: [510, 511, 512, ...n.log.map(e => e.n)].slice(-3).map(k => ({ text: String(k), look: k <= n.commit ? 'solid' as const : 'hollow' as const, tone: k > 512 ? SOLD : undefined })) }]
  const roles = new Map<string, string>()
  const show = (n: Node) => {
    items.push({ kind: 'state', lane: n.id, at: a.now, rows: rows(n) })
    const label = n.role === 'leader' ? `leads ${n.term}` : n.role === 'candidate' ? `asks for ${n.term}` : 'follows'
    if (roles.get(n.id) !== label) { roles.set(n.id, label); items.push({ kind: 'fill', lane: n.id, at: a.now, tone: ROLE[n.role], label }) }
    const reach = (l: Node) => nodes.filter(m => m.up && !m.paused && !isCut(order, cuts, l.id, m.id, a.now) && m.term <= l.term).length
    facts.push({ at: a.now, leaders: nodes.filter(l => l.up && l.role === 'leader').map(l => ({ id: l.id, term: l.term, can: !l.paused && reach(l) >= 3 })), sold: [...sold] })
  }
  const shown = new Set<string>()
  let k = 0; const told = new Set<number>()
  /** Sends and, if it is worth showing, draws. Silent messages are the regular "still here" ones. */
  const post = (from: string, to: string, act: () => void, draw?: { label?: string; say?: string; tone?: string }) => {
    const at = a.now, lost = isCut(order, cuts, from, to, at) || (ids.includes(to) && (!get(to).up || (get(to).paused)))
    if (draw) items.push({ kind: 'message', id: `x${k++}`, from, to, at, arrive: at + D, state: lost ? 'dropped' : 'normal', lostAt: lost && !isCut(order, cuts, from, to, at) ? at + D * .9 : undefined, note: '', ...draw })
    if (!lost) a.after(D, () => { if (!ids.includes(to) || live(get(to))) act() })
  }
  const down = (n: Node, term: number, say?: string) => { const led = n.role === 'leader'; n.term = term; n.vote = undefined; n.role = 'follower'; if (led) items.push({ kind: 'event', id: `down${k++}`, lane: n.id, at: a.now, mark: 'ring', label: 'steps down', say }) }
  const news = (l: Node, m: Node) => m.term < l.term || l.log.some((e, i) => m.log[i]?.term !== e.term) || m.log.length > l.log.length
  const sync = (l: Node, first?: string) => nodes.filter(m => m !== l).forEach((m, i, all) => {
    const key = `${l.id}${m.id}${l.term}.${l.log.length}`, open = live(m) && !isCut(order, cuts, l.id, m.id, a.now), worth = first !== undefined || (news(l, m) && open && !shown.has(key)), term = l.term, log = [...l.log], commit = l.commit
    const label = !worth ? undefined : first !== undefined ? (i === (all.length > 2 ? all.length - 1 : 0) ? first : undefined) : shown.has(`${l.id}${term}.${log.length}`) ? undefined : log.length ? `entry ${log.at(-1)!.n}, term ${term}` : `I lead ${term}`
    if (worth) { if (open) shown.add(key); if (label && first === undefined) shown.add(`${l.id}${term}.${log.length}`) }
    post(l.id, m.id, () => {
      if (term < m.term) { post(m.id, l.id, () => { if (l.term < m.term) { down(l, m.term); show(l) } }, l.term === term ? { label: told.has(term) ? undefined : (told.add(term), `${m.term} is newer`), tone: 'var(--bad)' } : undefined); return }
      const changed = m.term !== term || m.role !== 'follower' || m.log.length !== log.length || m.log.some((e, j) => e.term !== log[j].term) || m.commit !== Math.max(m.commit, commit)
      const wasStored = m.log.length
      if (m.term !== term) down(m, term, `${m.id} hears of term ${term}, stops leading, and drops the entry it could never confirm.`)
      m.role = 'follower'; m.log = log; m.commit = Math.max(m.commit, commit); m.heard = a.now
      if (changed) show(m)
      const stored = log.length
      post(m.id, l.id, () => { if (l.role === 'leader' && l.term === term) { l.stored.set(m.id, stored); tally(l) } }, stored > wasStored && stored && l.commit < 512 + stored ? { tone: 'var(--ink-3)', label: undefined } : undefined)
    }, worth ? { label } : undefined)
  })
  const tally = (l: Node) => {
    for (let j = l.log.length; j > l.commit - 512; j--) if (l.log[j - 1].term === l.term && 1 + [...l.stored.values()].filter(s => s >= j).length >= 3) {
      const fresh = l.log.slice(l.commit - 512, j); l.commit = 512 + j
      for (const e of fresh) if (!sold.length) { sold.push(e.who); post(l.id, e.who, () => {}, { label: '14C is yours', tone: SOLD, say: `Three machines hold the entry, so ${l.id} can confirm the sale to ${e.who}.` }) }
      show(l); return
    }
  }
  const elect = (n: Node) => {
    n.role = 'candidate'; n.term++; n.vote = n.id; n.votes = new Set([n.id]); n.heard = a.now; n.wait = timeout()
    items.push({ kind: 'event', id: `el${k++}`, lane: n.id, at: a.now, mark: 'diamond', label: 'nothing heard', say: `${n.id} has heard no leader for a while. It moves to term ${n.term}, votes for itself and asks the others.` }); show(n)
    nodes.filter(m => m !== n).forEach((m, i) => { const term = n.term, len = n.log.length, lt = n.log.at(-1)?.term ?? 0
      post(n.id, m.id, () => {
        if (term > m.term) down(m, term)
        const mine = m.log.at(-1)?.term ?? 0, ok = term === m.term && (!m.vote || m.vote === n.id) && (lt > mine || (lt === mine && len >= m.log.length))
        if (ok) { m.vote = n.id; m.heard = a.now }
        show(m)
        post(m.id, n.id, () => { if (!ok || n.term !== term || n.role !== 'candidate') return; n.votes.add(m.id); if (n.votes.size >= 3) { n.role = 'leader'; n.stored = new Map(); show(n); items.push({ kind: 'event', id: `win${k++}`, lane: n.id, at: a.now, mark: 'dot', say: `Three votes of five. ${n.id} leads term ${n.term}.` }); beat(n, term) } }, { label: ok ? undefined : 'no', tone: ok ? 'var(--ink-3)' : 'var(--bad)' })
      }, { label: i === (n.id === 'N5' ? 3 : nodes.indexOf(n)) || (i === 3 && n.id === 'N5') ? `vote for ${term}?` : undefined }) })
  }
  const beat = (n: Node, term: number) => { if (!n.up || n.role !== 'leader' || n.term !== term) return; if (!n.paused) sync(n); a.after(40, () => beat(n, term)) }
  const buy = (who: 'Ana' | 'Ben', at: Time) => a.at(at, () => {
    const near = nodes.filter(n => live(n) && n.role === 'leader' && !isCut(order, cuts, who, n.id, a.now)).sort((p, q) => q.term - p.term)[0]
    if (!near) { if (at < END - 120) buy(who, at + 40); return }
    post(who, near.id, () => {
      if (near.role !== 'leader') return
      if (near.log.length) { post(near.id, who, () => {}, near.commit > 512 ? { label: 'already sold' } : undefined); return }
      near.log.push({ n: 513, term: near.term, who }); show(near); sync(near, 'entry 513')
    }, { label: `${who} buys 14C`, say: `${who} asks ${near.id}, the leader on this side, for seat 14C.` })
  })
  const start: Lane[] = [{ id: 'Ana', name: 'Ana', look: 'line' }, ...nodes.map((n): Lane => ({ id: n.id, name: n.id, state: rows(n), fill: { tone: ROLE[n.role], label: n.role === 'leader' ? 'leads 7' : 'follows' } })), { id: 'Ben', name: 'Ben', look: 'line' }]
  nodes.forEach(n => roles.set(n.id, n.role === 'leader' ? 'leads 7' : 'follows'))
  facts.push({ at: -Infinity, leaders: [{ id: 'N1', term: 7, can: true }], sold: [] })

  const crash = (id: string) => a.at(START, () => { get(id).up = false; items.push({ kind: 'status', lane: id, at: START, status: 'crashed' }); show(get(id)) })
  if (trouble === 'crash2') ['N1', 'N2'].forEach(crash)
  if (trouble === 'crash3') ['N3', 'N4', 'N5'].forEach(crash)
  if (trouble === 'cut') { a.at(START, () => show(get('N1'))); if (mended) a.at(MEND, () => show(get('N1'))) }
  if (trouble === 'pause') {
    a.at(START, () => { get('N1').paused = true; items.push({ kind: 'status', lane: 'N1', at: START, status: 'paused', say: 'N1 freezes. It has no idea that time is passing.' }); show(get('N1')) })
    if (mended) a.at(MEND, () => { get('N1').paused = false; items.push({ kind: 'status', lane: 'N1', at: MEND, status: 'up', label: 'wakes', say: 'N1 wakes and still believes that it leads.' }); show(get('N1')) })
  }
  a.at(0, () => beat(get('N1'), 7))
  const watch = () => { for (const n of nodes) if (live(n) && n.role !== 'leader' && a.now - n.heard > n.wait) elect(n); if (a.now < END) a.after(5, watch) }
  a.at(1, watch)
  buy('Ana', trouble === 'pause' || trouble === 'crash2' ? 420 : 45); buy('Ben', trouble === 'none' ? 120 : 420)
  a.run(END)
  return { facts, run: { label: 'Five machines electing a leader and agreeing on a sale', lanes: start, items, format: () => '' } }
}
