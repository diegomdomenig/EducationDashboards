/** Balcony's interface after one change, and five programs that were written before it. Each outcome is worked out from what the program does with the reply. */
export type Change = 'map' | 'rename' | 'note' | 'phone' | 'status' | 'total' | 'order' | 'limit'
export type Client = 'site' | 'app' | 'door' | 'partner' | 'books'
export type Outcome = 'works' | 'error' | 'wrong'

type Show = { name: string; when: string; soon: number; start?: string }
type Api = { show: Show; list: Show[]; required: string[]; status: string; fee: boolean; limit: number }
const BOAT: Show = { name: 'The Paper Boat', when: 'Thu 19:00', soon: 1, start: '19:00' }, LATE: Show = { name: 'Late Laughs', when: 'Fri 21:30', soon: 2, start: '21:30' }, KELL: Show = { name: 'Mara Kell', when: 'Sat 20:00', soon: 3, start: '20:00' }
const SENDS = ['event', 'seats', 'email'], KNOWN = ['confirmed', 'failed'], PRICE = 56, FEE = 4
/** tickets per order in the venue's day */
const ORDERS = [2, 1, 3]

/** What a caller written before the change receives. */
function api(change: Change, beside: boolean): Api {
  const hit = (c: Change) => change === c && !beside
  return {
    show: hit('rename') ? { ...BOAT, start: undefined } : BOAT,
    list: hit('order') ? [KELL, BOAT, LATE] : [BOAT, LATE, KELL],
    required: hit('phone') ? [...SENDS, 'phone'] : SENDS,
    status: hit('status') ? 'pending_review' : 'confirmed', fee: !hit('total'), limit: hit('limit') ? 20 : 100,
  }
}
export function run(change: Change, beside: boolean) {
  const a = api(change, beside), lacks = a.required.filter(f => !SENDS.includes(f)), unit = PRICE + (a.fee ? FEE : 0), paid = PRICE + FEE
  const tickets = ORDERS.reduce((s, n) => s + n, 0), rate = 80
  const out: Record<Client, Outcome> = {
    site: a.show.start ? 'works' : 'error',
    app: !a.show.start || lacks.length || !KNOWN.includes(a.status) ? 'error' : unit !== paid ? 'wrong' : 'works',
    door: a.list[0].soon === Math.min(...a.list.map(s => s.soon)) ? 'works' : 'wrong',
    partner: lacks.length ? 'error' : a.status !== 'confirmed' ? 'wrong' : 'works',
    books: a.limit < rate ? 'error' : unit !== paid ? 'wrong' : 'works',
  }
  return { a, out, lacks, rate, total: 2 * unit, charged: 2 * paid, rows: ORDERS.map(n => n * unit), sum: tickets * unit, bank: tickets * paid }
}

export const CLIENTS: { id: Client; name: string }[] = [
  { id: 'site', name: 'Venue website' }, { id: 'app', name: 'Phone app, old release' }, { id: 'door', name: 'Screen above the door' }, { id: 'books', name: 'Venue’s accounting' }, { id: 'partner', name: 'Hotel’s ordering program' },
]
type Basis = 'documented' | 'observed'
/** hit: the changes that take this away */
export const RELIES: Record<Client, { text: string; basis: Basis; hit: Change[] }[]> = {
  site: [{ text: 'Every show has a `start`', basis: 'documented', hit: ['rename'] }, { text: 'Unknown fields can be skipped', basis: 'documented', hit: [] }],
  app: [{ text: 'Every show has a `start`', basis: 'documented', hit: ['rename'] }, { text: '`total` is what the buyer pays', basis: 'documented', hit: ['total'] }, { text: 'An order needs show, seats and email', basis: 'documented', hit: ['phone'] }, { text: 'A status is `confirmed` or `failed`', basis: 'documented', hit: ['status'] }],
  door: [{ text: 'The first show in the list starts next', basis: 'observed', hit: ['order'] }],
  partner: [{ text: 'An order needs show, seats and email', basis: 'documented', hit: ['phone'] }, { text: 'A status is `confirmed` or `failed`', basis: 'documented', hit: ['status'] }],
  books: [{ text: '`total` is what the buyer paid', basis: 'documented', hit: ['total'] }, { text: 'Up to 100 requests a second are allowed', basis: 'documented', hit: ['limit'] }],
}

type Line = [kind: ' ' | '-' | '+', text: string]
export const CHANGES: { id: Change; label: string; keeps: boolean; off: Line[]; on: Line[]; got: string; gotOn: string; lacks?: boolean; old?: string }[] = [
  { id: 'order', label: 'Put popular shows first', keeps: true, off: [['-', 'shows by starting time'], ['+', 'shows by popularity']], on: [[' ', 'shows by starting time'], ['+', 'sort=popular, if asked']], got: 'Popular shows come first, for everyone.', gotOn: 'Popular shows come first for callers that ask.' },
  { id: 'map', label: 'Add `map_url` to a show', keeps: true, off: [[' ', '"start": "19:00"'], ['+', '"map_url": "…"']], on: [[' ', '"start": "19:00"'], ['+', '"map_url": "…"']], got: 'Shows now come with a map.', gotOn: 'Shows now come with a map. This was an addition already.' },
  { id: 'rename', label: 'Rename `start` to `starts_at`', keeps: false, off: [['-', '"start": "19:00"'], ['+', '"starts_at": "19:00"']], on: [[' ', '"start": "19:00"'], ['+', '"starts_at": "19:00"']], got: 'The field has a clearer name.', gotOn: 'The clearer name is there for new callers.', old: 'the field `start`' },
  { id: 'total', label: 'Take the fee out of `total`', keeps: false, off: [['-', '"total": 120'], ['+', '"total": 112']], on: [[' ', '"total": 120'], ['+', '"total_before_fee": 112']], got: 'Orders show the amount without the fee.', gotOn: 'The amount without the fee has a field of its own.', old: 'the total with the fee in it' },
  { id: 'note', label: 'Accept an optional `note`', keeps: true, off: [[' ', 'email (required)'], ['+', 'note (optional)']], on: [[' ', 'email (required)'], ['+', 'note (optional)']], got: 'Callers can send a note if they like.', gotOn: 'Callers can send a note. This was an addition already.' },
  { id: 'phone', label: 'Require a `phone` number', keeps: false, off: [[' ', 'email (required)'], ['+', 'phone (required)']], on: [[' ', 'email (required)'], ['+', 'phone (optional)']], got: 'Every order that gets through has a number.', gotOn: 'Their orders still come without a number.', lacks: true },
  { id: 'status', label: 'Add status `pending_review`', keeps: false, off: [['-', 'confirmed, failed'], ['+', 'confirmed, failed, pending_review']], on: [[' ', 'confirmed, failed'], ['+', 'pending_review, new version only']], got: 'Suspicious orders wait for a review.', gotOn: 'These callers cannot be told truthfully that an order is waiting.', lacks: true, old: 'the closed list of statuses' },
  { id: 'limit', label: 'Cut the limit from 100 to 20 a second', keeps: false, off: [['-', '100 requests a second'], ['+', '20 requests a second']], on: [[' ', '100 a second, existing callers'], ['+', '20 a second, new callers']], got: 'The load falls.', gotOn: 'The old load stays.', lacks: true, old: 'the higher limit' },
]
