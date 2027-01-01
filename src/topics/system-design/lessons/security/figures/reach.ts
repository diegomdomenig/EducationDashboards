/** Who can do what to what on Balcony, and what an attacker reaches from one captured part. Illustrative. */
export type Level = 'read' | 'change' | 'destroy' | 'captured'
export type Guards = { narrow: boolean; networks: boolean; backups: boolean; leftover: boolean }
type Right = { from: string; to: string; by: string; level: Level }

const FULL: Record<Level, number> = { read: 1, change: 2, destroy: 3, captured: 4 }
export const STORES = ['orders-db', 'db', 'files', 'activity', 'search', 'log', 'cache', 'payment', 'email', 'backups']

function rights(g: Guards): Right[] {
  const out: Right[] = [], n = g.narrow
  /** wide: what the right was as the system grew; narrow: after the change. `open`: needs a network path that separation removes. */
  const add = (from: string, to: string | string[], by: string, wide: Level | null, slim: Level | null, open = false) => {
    const level = n ? slim : wide
    if (level && !(open && g.networks)) for (const t of [to].flat()) out.push({ from, to: t, by, level })
  }
  const pw = n ? 'its own database login' : 'the shared database password'
  add('laptop', 'control', 'the saved hosting key', 'captured', null)
  add('laptop', 'release', 'a release nobody else approves', 'captured', null)
  add('library', 'servers', 'it runs inside the program', 'captured', 'captured')
  add('library', 'release', 'the build runs it', 'captured', 'captured')
  add('support', 'orders-db', 'the support pages', 'change', 'read')
  add('support', 'db', 'the support pages', 'read', 'read')
  add('servers', ['orders-db', 'db'], pw, 'destroy', 'change')
  add('servers', 'files', 'its key to the files', 'destroy', 'change')
  add('servers', 'activity', 'the shared password', 'destroy', null, true)
  add('servers', 'search', 'its connection to search', 'change', 'read')
  add('servers', ['log', 'cache'], 'its ordinary connection', 'change', 'change')
  add('servers', 'payment', 'the payment key', 'change', 'change')
  add('servers', 'email', 'the email key', 'change', 'change')
  add('servers', 'control', 'a hosting key in its settings', 'captured', null)
  add('collector', 'activity', 'its own store', 'destroy', 'change')
  add('collector', ['orders-db', 'db'], 'the shared database password', 'destroy', null, true)
  add('search-service', 'search', 'its own index', 'destroy', 'change')
  add('search-service', 'log', 'its ordinary connection', 'read', 'read')
  add('search-service', ['orders-db', 'db'], n ? 'the old shared password' : 'the shared database password', 'destroy', g.leftover ? 'destroy' : null, true)
  add('release', ['servers', 'collector', 'search-service'], 'it installs new versions', 'captured', 'captured')
  add('release', 'control', 'its hosting key', 'captured', null)
  add('control', ['servers', 'collector', 'search-service', 'release'], 'it owns the machines', 'captured', 'captured')
  add('control', ['orders-db', 'db', 'files', 'activity', 'search', 'log', 'cache'], 'it owns the storage', 'destroy', 'destroy')
  if (!g.backups) add('control', 'backups', 'it owns the storage', 'destroy', 'destroy')
  return out
}

export type Reached = Record<string, { level: Level; via?: Right }>
/** Shortest chains first. A longer chain replaces a shorter one only if it gives more. */
export function reach(start: string, g: Guards): Reached {
  const all = rights(g), got: Reached = { [start]: { level: 'captured' } }, line = [start]
  for (let i = 0; i < line.length; i++) for (const r of all.filter(q => q.from === line[i])) {
    const old = got[r.to]
    if (old && FULL[old.level] >= FULL[r.level]) continue
    got[r.to] = { level: r.level, via: r }
    if (r.level === 'captured') line.push(r.to)
  }
  return got
}
export function chain(got: Reached, id: string): Right[] {
  const out: Right[] = []
  for (let r = got[id]?.via; r; r = got[r.from]?.via) out.unshift(r)
  return out
}
export function harms(got: Reached) {
  const at = (id: string, l: Level) => !!got[id] && FULL[got[id].level] >= FULL[l]
  return [
    { name: 'Read who bought what', on: at('orders-db', 'read') || at('db', 'read') },
    { name: 'Send refunds', on: at('payment', 'change') },
    { name: 'Change payout accounts', on: at('db', 'change') },
    { name: 'Email every customer', on: at('email', 'change') },
    { name: 'Delete the orders', on: at('orders-db', 'destroy') },
    { name: 'Delete them for good', on: at('orders-db', 'destroy') && at('backups', 'destroy') },
  ]
}
