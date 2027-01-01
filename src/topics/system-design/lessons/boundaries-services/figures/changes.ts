/** Twelve functions of Balcony, three ways to divide them, and the changes that reach them. All invented. */
export const FNS = { page: 'Event page', search: 'Search', activity: 'Activity', map: 'Seat map', hold: 'Seat hold', order: 'Order record', price: 'Prices and fees', card: 'Card charge', refund: 'Refund', ticket: 'Ticket issue', email: 'Emails', report: 'Reports' } as const
export type Fn = keyof typeof FNS
export type Cut = 'one' | 'step' | 'decision'
export const CUTS: Record<Cut, { name: string; fns: Fn[] }[]> = {
  one: [{ name: 'The whole program', fns: ['page', 'search', 'activity', 'map', 'hold', 'order', 'price', 'card', 'refund', 'ticket', 'email', 'report'] }],
  step: [{ name: 'Browse', fns: ['page', 'search', 'activity'] }, { name: 'Choose', fns: ['map', 'hold'] }, { name: 'Pay', fns: ['order', 'price', 'card'] }, { name: 'Afterwards', fns: ['refund', 'ticket', 'email', 'report'] }],
  decision: [{ name: 'Finding events', fns: ['page', 'search'] }, { name: 'Activity', fns: ['activity'] }, { name: 'Seats and orders', fns: ['map', 'hold', 'order', 'ticket'] }, { name: 'Payment provider', fns: ['card'] }, { name: 'Money', fns: ['price', 'refund', 'report'] }, { name: 'Messages', fns: ['email'] }],
}
export type Change = { name: string; fns: Fn[] }
const c = (name: string, s: string): Change => ({ name, fns: s.split(' ') as Fn[] })
export const CHANGES: Record<'expected' | 'surprise', Change[]> = {
  expected: [
    c('A booking fee for each venue', 'price refund report'), c('Hold seats for 8 minutes, not 10', 'map hold'), c('Wheelchair space with companion seat', 'map hold order'), c('A second payment provider', 'card refund'),
    c('Refunds return the fee too', 'price refund report'), c('Search by town', 'search'), c('Show the age limit', 'page search'), c('Give a ticket to somebody else', 'order ticket email'), c('A new barcode', 'ticket'), c('Reminder the day before', 'email'),
    c('Early-bird price', 'price page'), c('Sales tax by country', 'price refund report'), c('Swap seats after buying', 'map hold order ticket'), c('Larger batches of activity', 'activity'), c('Live chart of demand', 'activity report'), c('Group booking', 'map hold order'),
    c('Rename “venue” to “location”', 'page search'), c('Monthly payout report', 'report'), c('Show tax on the receipt', 'price email'), c('Refund everyone if a show is cancelled', 'order refund email'),
  ],
  surprise: [
    c('Resale, at a capped price', 'order ticket price card'), c('Resale offers on the event page', 'page map order'), c('One basket for several shows', 'map hold order price'), c('One payment for a basket', 'order price card'),
    c('Refund part of a basket', 'order card refund'), c('Season ticket as one purchase', 'page order price ticket'), c('Same seat offered next season', 'map hold order email'), c('Season income spread over its shows', 'order price report'),
  ],
}
export const touched = (ch: Change, cut: Cut) => CUTS[cut].flatMap((m, i) => m.fns.some(f => ch.fns.includes(f)) ? [i] : [])
export function measure(list: Change[], cut: Cut) {
  const t = list.map(x => touched(x, cut)), meet = CUTS[cut].map((_, i) => t.filter(x => x.includes(i)).length)
  return { per: t.reduce((s, x) => s + x.length, 0) / list.length, stay: t.filter(x => x.length === 1).length, meet, busiest: Math.max(...meet) }
}
