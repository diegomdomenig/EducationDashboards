/** Replays one afternoon under several plans. Times are minutes after 14:00. */
export type Plan = { id: string; name: string; follow: number; cutover: number; keepNewer: boolean; markers: boolean; back: boolean }
/** The copy and the switch. Each plan is judged by what the new database holds at the switch. */
export const PLANS: Plan[] = [
  { id: 'A', name: 'Copy first, follow later', follow: 70, cutover: 75, keepNewer: false, markers: false, back: false },
  { id: 'B', name: 'Follow first, copier overwrites', follow: 0, cutover: 75, keepNewer: false, markers: false, back: false },
  { id: 'C', name: 'Copier keeps newer rows', follow: 0, cutover: 75, keepNewer: true, markers: false, back: false },
  { id: 'D', name: 'Markers too, switch too early', follow: 0, cutover: 35, keepNewer: true, markers: true, back: false },
  { id: 'E', name: 'Markers too, switch after the copy', follow: 0, cutover: 75, keepNewer: true, markers: true, back: false },
]
/** After the switch: the last plan above, with and without changes passed back. */
export const ONE_WAY: Plan = PLANS[4], PASSED_BACK: Plan = { ...ONE_WAY, id: 'F', back: true }
/** When the program goes back to the old database in the second figure. */
export const RETURN = 120

export type Id = '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'G'
export type Row = { s: 'paid' | 'refunded' | 'held' | 'deleted'; v: number }
export type Store = Partial<Record<Id, Row>>
export type Request = { at: number; id: Id; row: Row; label: string; what: string }
export const REQUESTS: Request[] = [
  { at: 15, id: '7', row: { s: 'paid', v: 1 }, label: 'bought', what: 'Order 7 was bought' },
  { at: 20, id: '3', row: { s: 'refunded', v: 2 }, label: 'refunded', what: 'Order 3 was refunded' },
  { at: 25, id: 'G', row: { s: 'deleted', v: 2 }, label: 'hold released', what: 'The hold on 14C was released' },
  { at: 45, id: '8', row: { s: 'paid', v: 1 }, label: 'bought', what: 'Order 8 was bought' },
  { at: 80, id: '9', row: { s: 'paid', v: 1 }, label: 'bought', what: 'Order 9 was bought' },
  { at: 90, id: '1', row: { s: 'refunded', v: 2 }, label: 'refunded', what: 'Order 1 was refunded' },
  { at: 110, id: '10', row: { s: 'paid', v: 1 }, label: 'bought', what: 'Order 10 was bought' },
]
export const COPIES: { at: number; id: Id }[] = [{ at: 10, id: '1' }, { at: 20, id: '2' }, { at: 30, id: '3' }, { at: 40, id: '4' }, { at: 50, id: '5' }, { at: 60, id: '6' }, { at: 65, id: 'G' }]
const START: Store = { ...Object.fromEntries(['1', '2', '3', '4', '5', '6'].map(i => [i, { s: 'paid', v: 1 }])), G: { s: 'held', v: 1 } }
export const clock = (m: number) => { const r = Math.round(m); return `${14 + Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}` }
export const label = (id: Id) => id === 'G' ? '14C' : id
/** What a reader is told: a marker and an absent row both mean "not there". */
export const seen = (r?: Row) => !r || r.s === 'deleted' ? null : r.s

export function replay(p: Plan, t: number): { truth: Store; old: Store; new: Store } {
  const truth: Store = { ...START }, old: Store = { ...START }, fresh: Store = {}
  const put = (s: Store, id: Id, row: Row) => { if (row.s === 'deleted' && !(p.markers && s === fresh)) delete s[id]; else s[id] = row }
  // At equal times the request goes first, and a change is passed on at once.
  const all = [...REQUESTS.map(r => ({ at: r.at, r, c: null })), ...COPIES.map(c => ({ at: c.at, r: null, c }))].filter(e => e.at <= t).sort((a, b) => a.at - b.at || (a.r ? -1 : 1))
  for (const { at, r, c } of all) {
    if (r) {
      put(truth, r.id, r.row)
      if (at < p.cutover) { put(old, r.id, r.row); if (at >= p.follow) put(fresh, r.id, r.row) }
      else { put(fresh, r.id, r.row); if (p.back) put(old, r.id, r.row) }
    } else { const row = START[c.id]!; if (!p.keepNewer || (fresh[c.id]?.v ?? 0) < row.v) fresh[c.id] = row }
  }
  return { truth, old, new: fresh }
}

export type Face = 'right' | 'absent' | 'waiting' | 'missing' | 'stale' | 'back'
/** How one row in one database compares with what really happened. */
export function face(p: Plan, t: number, which: 'old' | 'new', id: Id, s = replay(p, t)): Face {
  const have = seen(s[which][id]), want = seen(s.truth[id])
  if (have === want) return have ? 'right' : 'absent'
  if (!have) { const c = COPIES.find(c => c.id === id); return which === 'new' && c && c.at > t && t < p.cutover ? 'waiting' : 'missing' }
  return want ? 'stale' : 'back'
}
export const isWrong = (f: Face) => f === 'missing' || f === 'stale' || f === 'back'
export const wrongIds = (p: Plan, t: number, which: 'old' | 'new', ids: readonly Id[]) => { const s = replay(p, t); return ids.filter(i => isWrong(face(p, t, which, i, s))) }

/** The reason a tile in the new database is wrong, and the request that got lost (if one did). */
export function why(p: Plan, id: Id): { text: string; request?: Request } {
  const copy = COPIES.find(c => c.id === id), r = REQUESTS.find(q => q.id === id)
  if (r && r.at < p.follow) return { request: r, text: `${r.what} at ${clock(r.at)}. Following starts only at ${clock(p.follow)}, so this change was never sent.${copy ? ' The copier then wrote the row as it stood at 14:00.' : ''}` }
  if (r && copy && id === 'G') return { request: r, text: `${r.what} at ${clock(r.at)}, and its row was removed. At ${clock(copy.at)} ${p.keepNewer ? 'the copier found no row for it, hence nothing newer,' : 'the copier, working from 14:00, still had it'} and wrote the hold back.` }
  if (r && copy) return { request: r, text: `${r.what} at ${clock(r.at)}, and the new database knew it at once. At ${clock(copy.at)} the copier wrote the row as it stood at 14:00 over it.` }
  return { text: `Order ${id} was bought before 14:00 and is copied only at ${clock(copy!.at)}. The switch came at ${clock(p.cutover)}, so until then the program cannot find it.` }
}
