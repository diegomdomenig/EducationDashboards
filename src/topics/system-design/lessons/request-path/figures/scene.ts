import type { Item, Lane, Run, Time } from '../../../shared/lanes'

/** Where the path is broken. The names follow the message that is lost. */
export type Fault = 'none' | 'lookup' | 'connection' | 'request' | 'write' | 'saved' | 'crash' | 'reply'
const SOLD = 'var(--s1)', UNSURE = 'var(--s4)', BAD = 'var(--bad)'
export const FAILED = 'We could not confirm your order.'
export type Shown = { kind: 'waiting' | 'confirmed' | 'failed' | 'unreachable' }

/** The rules of one purchase: what is sent, what is lost, and what each side can conclude. Moments are step numbers.
 *  `short` is for narrow screens: brief labels, and no preparations unless they are what fails. */
export function purchase(fault: Fault, short = false): { run: Run; sold: boolean; from: Time; screens: { at: Time; kind: Shown['kind'] }[] } {
  const items: Item[] = [], screens: { at: Time; kind: Shown['kind'] }[] = [{ at: -Infinity, kind: 'waiting' }]
  const msg = (id: string, from: string, to: string, at: Time, label: string, say: string, cut = false, pick = true, tone?: string) =>
    items.push({ kind: 'message', id, from, to, at, label, say, pick, tone, state: cut ? 'dropped' : 'normal' })
  const believes = (lane: string, at: Time, label: string, tone?: string) => items.push({ kind: 'fill', lane, at, label, tone })
  const prepare = !short || fault === 'lookup' || fault === 'connection'
  // moments of saving, reporting back, and replying; on a narrow screen the database saves and reports in one step
  const [save, saved, reply] = short ? [6, 6, 7] : [6.5, 7, 8], unsure = short ? 'unsure' : 'does not know'
  const lanes: Lane[] = [
    ...(prepare ? [{ id: 'dns', name: 'Name lookup', look: 'line', minor: true, end: 2 } as Lane] : []),
    { id: 'browser', name: 'Browser', fill: { label: prepare ? 'not sold' : '' } },
    { id: 'server', name: short ? 'Server' : 'Balcony server', fill: { label: short ? '' : 'has heard nothing' } },
    { id: 'db', name: 'Database', fill: { label: 'not sold' }, state: [{ label: '14C', big: 'free' }] },
  ]
  const done = (sold: boolean, from: Time) => ({ run: { label: 'One purchase as messages between the browser, the server and the database', lanes, items }, sold, from, screens })
  const silence = (at: Time) => {
    items.push({ kind: 'event', id: 'silence', lane: 'browser', at, label: short ? undefined : 'gives up waiting', mark: 'ring', say: 'No answer comes. The browser cannot tell why.' })
    screens.push({ at, kind: 'failed' })
  }
  const unsent = (at: Time, label: string, say: string) => { items.push({ kind: 'event', id: 'silence', lane: 'browser', at, label: short ? undefined : label, mark: 'ring', say }); screens.push({ at, kind: 'unreachable' }) }
  const serverFails = (at: Time) => {
    items.push({ kind: 'event', id: 'timeout', lane: 'server', at, label: short ? 'gives up' : 'gives up waiting', mark: 'ring', say: 'The server has waited for the database and gives up.' })
    const sent = short ? at : at + .5
    msg('error', 'server', 'browser', sent, short ? 'Error' : 'Error: something went wrong', 'It answers with an error, because it does not know whether the sale was recorded.', false, false, BAD)
    screens.push({ at: sent + 1, kind: 'failed' })
  }

  if (prepare) {
    msg('lookup', 'browser', 'dns', 0, 'Address?', 'The browser asks where balcony.example is.', fault === 'lookup')
    if (fault === 'lookup') { unsent(2, 'no address', 'Without an address the purchase is never sent. The browser can be sure that nothing was sold.'); return done(false, 0) }
    msg('address', 'dns', 'browser', 1, short ? '' : 'its address', 'The address comes back.', false, false)
    msg('connection', 'browser', 'server', 2, short ? 'Connect' : 'Open a connection', 'The browser asks the server to open a connection.', fault === 'connection')
    if (fault === 'connection') { unsent(4, 'no connection', 'Without a connection the purchase is never sent. The browser can be sure that nothing was sold.'); return done(false, 2) }
    msg('ready', 'server', 'browser', 3, fault === 'request' ? '' : 'ready', 'The connection is open.', false, false)
  }
  msg('request', 'browser', 'server', 4, short ? 'Buy 14C' : 'Buy seat 14C', 'The purchase itself is sent. Until an answer comes, the browser does not know whether the seat is sold.', fault === 'request')
  believes('browser', 4, unsure, UNSURE)
  if (fault === 'request') { silence(7); return done(false, 4) }
  believes('server', 5, unsure, UNSURE)
  msg('write', 'server', 'db', 5, short ? 'Record' : 'Record the sale', 'The server asks the database to record order 1001 for seat 14C, and waits.', fault === 'write')
  if (fault === 'write') { serverFails(8); return done(false, 5) }
  items.push({ kind: 'event', id: 'save', lane: 'db', at: save, mark: 'square', say: 'The database saves. From here on the seat is sold, whatever happens to the messages.' })
  believes('db', save, 'saved: sold', SOLD); items.push({ kind: 'state', lane: 'db', at: save, rows: [{ label: '14C', big: 'sold', tone: SOLD }, 'order 1001'] })
  if (fault === 'crash') items.push({ kind: 'status', lane: 'server', at: short ? 6.5 : 7.2, status: 'crashed', say: 'The server crashes. The sale is stored, and nobody is left to report it.' })
  msg('saved', 'db', 'server', saved, 'Saved', 'The database reports back to the server.', fault === 'saved' || fault === 'crash', fault !== 'crash')
  if (fault === 'crash') { silence(saved + 3); return done(true, save) }
  if (fault === 'saved') { serverFails(saved + 3); return done(true, saved) }
  believes('server', reply, 'sold', SOLD)
  msg('reply', 'server', 'browser', reply, short ? 'Confirmed' : 'Order 1001 confirmed', 'The server tells the browser that the order is confirmed.', fault === 'reply')
  if (fault === 'reply') { silence(reply + 3); return done(true, reply) }
  believes('browser', reply + 1, 'sold', SOLD); screens.push({ at: reply + 1, kind: 'confirmed' })
  return done(true, 0)
}
