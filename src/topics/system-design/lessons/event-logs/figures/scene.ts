// Two systems that must agree on "places left for S-58". Moments are only an order.
import { latest, type Item, type Lane, type Run, type StateRow } from '../../../shared/lanes'

export type Mode = 'dbFirst' | 'searchFirst' | 'outbox'
export type Trouble = 'cross' | 'crash' | 'relay' | 'none'
const SALE = 'var(--s1)', REFUND = 'var(--s2)'
type Kind = 'sale' | 'refund'
const tone = (k: Kind) => k === 'sale' ? SALE : REFUND

export function scene(mode: Mode, trouble: Trouble, short = false) {
  const items: Item[] = [], cross = trouble === 'cross' || trouble === 'none', out = mode === 'outbox', start = cross ? '0' : '1'
  const box: { id: number; sent: boolean; kind: Kind }[] = [], values: { at: number; lane: 'db' | 'search'; v: string }[] = [{ at: -Infinity, lane: 'db', v: start }, { at: -Infinity, lane: 'search', v: start }]
  let db = start, dbTone: string | undefined, k = 0
  const dbRows = (): StateRow[] => [{ label: 'left', big: db, tone: dbTone }, ...(out ? [{ label: 'outbox', cells: box.length ? box.map(b => ({ text: String(b.id), look: b.sent ? 'faint' as const : 'solid' as const, tone: tone(b.kind) })) : [{ text: 'empty', look: 'faint' as const }] }] : [])]
  const lanes: Lane[] = [
    { id: 's1', name: 'Server 1' }, ...(cross ? [{ id: 's2', name: 'Server 2' }] : []),
    { id: 'db', name: 'Orders database', fill: { label: `${start} left` }, state: dbRows() },
    ...(out ? [{ id: 'relay', name: 'Relay' }] : []),
    { id: 'search', name: 'Search', fill: { label: `${start} left` }, state: [{ label: 'left', big: start }] },
  ]
  const msg = (from: string, to: string, at: number, label: string, say?: string, more: Partial<Extract<Item, { kind: 'message' }>> = {}) => items.push({ kind: 'message', id: `m${k++}`, from, to, at, arrive: at + 1, label, say, ...more })
  const setDb = (at: number, kind: Kind, id?: number) => {
    db = kind === 'sale' ? '0' : '1'; dbTone = tone(kind); if (out && id) box.push({ id, sent: false, kind })
    items.push({ kind: 'fill', lane: 'db', at, label: `${db} left`, tone: dbTone }, { kind: 'state', lane: 'db', at, rows: dbRows() }); values.push({ at, lane: 'db', v: db })
  }
  const setSearch = (at: number, kind: Kind) => { const v = kind === 'sale' ? '0' : '1'
    items.push({ kind: 'fill', lane: 'search', at, label: `${v} left`, tone: tone(kind) }, { kind: 'state', lane: 'search', at, rows: [{ label: 'left', big: v, tone: tone(kind) }] }); values.push({ at, lane: 'search', v }) }
  const mark = (at: number, id: number) => { box.find(b => b.id === id)!.sent = true; items.push({ kind: 'state', lane: 'db', at, rows: dbRows() }) }
  const down = (lane: string, at: number, say: string) => items.push({ kind: 'status', lane, at, status: 'crashed', label: 'crashes', say })
  const up = (lane: string, at: number, say: string) => items.push({ kind: 'status', lane, at, status: 'up', label: 'restarts', say })

  if (mode === 'dbFirst' && cross) {
    const late = trouble === 'cross'
    msg('s1', 'db', 0, 'refund 9001', 'S-58 is full. Server 1 refunds order 9001.', { tone: REFUND }); setDb(1, 'refund')
    if (!short) msg('db', 's1', 1, 'saved', undefined, { tone: 'var(--ink-3)' })
    msg('s1', 'search', short && late ? 2 : 2.2, '“1 left”', late ? 'Server 1 tells search, but this message is slow.' : 'Server 1 tells search.', { tone: REFUND, state: late ? 'late' : 'normal', arrive: late ? 8 : 3.2 })
    if (!late) setSearch(3.2, 'refund')
    const t = late ? short ? 2 : 2.8 : 3.8
    msg('s2', 'db', t, 'sell to 9004', 'Server 2 sells that place to order 9004.', { tone: SALE }); setDb(t + 1, 'sale')
    if (!short) msg('db', 's2', t + 1, 'saved', undefined, { tone: 'var(--ink-3)' })
    msg('s2', 'search', t + 2.2, '“0 left”', late ? 'Server 2 tells search. This message is quick.' : 'Server 2 tells search.', { tone: SALE }); setSearch(t + 3.2, 'sale')
    if (late) { items.push({ kind: 'event', id: 'overtaken', lane: 'search', at: 8, label: short ? '' : 'older news, applied last', mark: 'diamond', say: 'Server 1’s message arrives at last and overwrites the newer number.' }); setSearch(8, 'refund') }
  } else if (mode === 'searchFirst' && cross) {
    const late = trouble === 'cross'
    msg('s1', 'search', 0, '“1 left”', 'Server 1 is about to refund order 9001 and tells search first.', { tone: REFUND }); setSearch(1, 'refund')
    msg('s1', 'db', 1.4, 'refund 9001', late ? 'Then it writes to the database, but this message is slow.' : 'Then it writes to the database.', { tone: REFUND, state: late ? 'late' : 'normal', arrive: late ? 7 : 2.4 })
    if (!late) setDb(2.4, 'refund')
    msg('s2', 'search', late ? 2.4 : 3, '“0 left”', 'Order 9004 wants the place that search now shows. Server 2 also tells search first.', { tone: SALE }); setSearch(late ? 3.4 : 4, 'sale')
    msg('s2', 'db', late ? 3.8 : 4.4, 'sell to 9004', 'Then it asks the database for the place.', { tone: SALE })
    if (late) { msg('db', 's2', 4.8, 'none left', 'The refund has not arrived, so the database still has no place to sell and refuses.', { state: 'refused', note: '' }); setDb(7, 'refund'); items.push({ kind: 'event', id: 'r', lane: 'db', at: 7, label: 'refunded', mark: 'square', tone: REFUND, say: 'The refund arrives. A place is free, and search says there is none.' }) }
    else setDb(5.4, 'sale')
  } else if (!out) {
    const first = mode === 'dbFirst'
    msg('s1', first ? 'db' : 'search', 0, first ? 'sell to 9004' : '“0 left”', first ? 'Server 1 sells the last place to order 9004.' : 'Server 1 tells search first that the last place is going.', { tone: SALE })
    if (first) setDb(1, 'sale'); else setSearch(1, 'sale')
    down('s1', 1.6, first ? 'It crashes before it has told search.' : 'It crashes before it has saved the sale.')
    up('s1', 3.6, 'It restarts. Nothing tells it that a step is missing.')
    items.push({ kind: 'event', id: 'idle', lane: 's1', at: 5, label: 'nothing left to do', mark: 'ring' })
  } else {
    const idle = (at: number, text: string, say: string) => items.push({ kind: 'event', id: `i${at}`, lane: 'relay', at, label: text, mark: 'ring', say })
    if (cross) {
      msg('s1', 'db', 0, 'refund, event 71', 'Server 1 saves the refund and event 71 in one transaction.', { tone: REFUND }); setDb(1, 'refund', 71)
      msg('s2', 'db', 1.4, 'sale, event 72', 'Server 2 saves the sale and event 72 in one transaction.', { tone: SALE }); setDb(2.4, 'sale', 72)
      msg('db', 'relay', 2.6, '71, 72', 'The relay reads what has not been sent.', { tone: 'var(--ink-3)' })
      msg('relay', 'search', 3.8, short ? '71' : '71: “1 left”', 'It sends the first event. This message is slow, and the relay waits.', { tone: REFUND, state: 'late', arrive: 6.4 }); setSearch(6.4, 'refund')
      msg('search', 'relay', 6.4, '', undefined, { tone: 'var(--ink-3)' }); mark(7.6, 71)
      msg('relay', 'search', 7.8, short ? '72' : '72: “0 left”', 'Search has answered that it has 71. Only now does the relay send the next one.', { tone: SALE }); setSearch(8.8, 'sale')
      msg('search', 'relay', 8.8, '', undefined, { tone: 'var(--ink-3)' }); mark(10, 72); idle(10, 'all sent', 'Search has made the same changes as the database, in the same order.')
    } else {
      msg('s1', 'db', 0, 'sale, event 72', 'Server 1 saves the sale and event 72 in one transaction.', { tone: SALE }); setDb(1, 'sale', 72)
      if (trouble === 'crash') down('s1', 1.6, 'It crashes. The outbox still holds event 72.')
      msg('db', 'relay', 2.4, '72', 'The relay reads what has not been sent.', { tone: 'var(--ink-3)' })
      msg('relay', 'search', 3.6, short ? '72' : '72: “0 left”', 'It sends the event.', { tone: SALE }); setSearch(4.6, 'sale')
      if (trouble === 'crash') { msg('search', 'relay', 4.6, 'have 72', undefined, { tone: 'var(--ink-3)' }); mark(5.8, 72); idle(5.8, 'all sent', 'The sale reached search without the server that made it.') }
      else {
        down('relay', 5, 'The relay crashes before it can mark event 72 as sent.'); up('relay', 6.6, 'It restarts and looks into the outbox again.')
        msg('db', 'relay', 7.2, '72', 'Event 72 still counts as not sent.', { tone: 'var(--ink-3)' })
        msg('relay', 'search', 8.4, '72 again', 'So the relay sends it a second time.', { tone: SALE, state: 'duplicate' })
        items.push({ kind: 'event', id: 'dup', lane: 'search', at: 9.4, label: 'known id, ignored', mark: 'diamond', say: 'Search has saved id 72 with its change, and ignores the repeat.' })
        msg('search', 'relay', 9.6, 'have 72', undefined, { tone: 'var(--ink-3)' }); mark(10.8, 72); idle(10.8, 'all sent', 'The event was delivered twice and took effect once.')
      }
    }
  }
  const at = (lane: 'db' | 'search', t: number) => latest(values.filter(v => v.lane === lane), t)!.v
  const run: Run = { label: 'Changes to the number of places left for show S-58, on their way to the orders database and to search', lanes, items }
  return { run, at }
}
