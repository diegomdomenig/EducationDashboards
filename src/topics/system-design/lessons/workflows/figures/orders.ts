/** One purchase, run through a fixed order of steps, with one step refused for good. */
export type World = { paid: boolean; reserved: boolean; refunded: boolean; fee: boolean; told: boolean; sorry: boolean; ticket: boolean; seat: 'free' | 'held' | 'sold' | 'other' }
export type Step = { id: string; name: string; undo?: string; free: boolean; act: (w: World) => void; back?: (w: World) => void }

const S: Record<string, Step> = {
  hold: { id: 'hold', name: 'Hold seat', undo: 'Release seat', free: true, act: w => { w.seat = 'held' }, back: w => { w.seat = 'free' } },
  secure: { id: 'secure', name: 'Hold seat', undo: 'Release seat', free: true, act: w => { w.seat = 'held' }, back: w => { w.seat = 'free' } },
  charge: { id: 'charge', name: 'Charge £60', undo: 'Refund £60', free: false, act: w => { w.paid = true }, back: w => { w.paid = false; w.refunded = w.fee = true } },
  reserve: { id: 'reserve', name: 'Reserve £60', undo: 'Cancel reservation', free: true, act: w => { w.reserved = true }, back: w => { w.reserved = false } },
  issue: { id: 'issue', name: 'Issue ticket', undo: 'Cancel ticket', free: true, act: w => { w.ticket = true; w.seat = 'sold' }, back: w => { w.ticket = false; w.seat = 'free' } },
  take: { id: 'take', name: 'Take £60', undo: 'Refund £60', free: false, act: w => { w.paid = true; w.reserved = false }, back: w => { w.paid = false; w.refunded = w.fee = true } },
  notify: { id: 'notify', name: 'Send email', undo: 'Apologize', free: false, act: w => { w.told = true }, back: w => { w.sorry = true } },
}
export const ORDERS = [
  { id: 'simple', name: 'The simple list', steps: [S.hold, S.charge, S.issue, S.notify] },
  { id: 'email', name: 'Email early', steps: [S.hold, S.notify, S.charge, S.issue] },
  { id: 'charge', name: 'Charge at once', steps: [S.charge, S.secure, S.issue, S.notify] },
  { id: 'balcony', name: 'Balcony’s order', steps: [S.hold, S.reserve, S.issue, S.take, S.notify] },
]
/** Index of the first step that cannot be undone for free. */
export const lineAt = (steps: Step[]) => steps.findIndex(s => !s.free)

/** text: a few words for the cell. long: the sentence under the grid. */
export type Loss = { ana: boolean; balcony: boolean; text: string; long: string }
export function run(steps: Step[], k: number, comp: boolean) {
  const w: World = { paid: false, reserved: false, refunded: false, fee: false, told: false, sorry: false, ticket: false, seat: 'free' }
  for (const s of steps.slice(0, k)) s.act(w)
  const failed = steps[k], onward = w.ticket && w.paid // nothing is missing but the message
  if (['hold', 'secure', 'issue'].includes(failed.id)) w.seat = 'other'
  const undone = comp && !onward ? steps.slice(0, k).reverse() : [], had = w.reserved
  for (const s of undone) { const seat = w.seat; s.back!(w); if (seat === 'other') w.seat = 'other' }
  if (comp && onward) w.told = true
  const L = (ana: boolean, balcony: boolean, text: string, long: string): Loss => ({ ana, balcony, text, long })
  const loss =
    w.paid && !w.ticket ? L(true, false, 'Paid, no ticket', w.told ? 'Ana has paid and was told of a ticket that does not exist' : 'Ana has paid and has no ticket')
    : w.refunded ? L(true, true, w.told ? 'Fee and apology' : 'Fee and a wait', `Ana waits for her refund, and Balcony loses the fee${w.told ? '. She was also told of a ticket that she does not get' : ''}`)
    : w.told && !w.ticket ? L(true, false, w.sorry ? 'Only an apology' : 'Told, no ticket', `Ana was told of a ticket that does not exist${w.sorry ? ', and gets an apology' : ''}`)
    : w.ticket && !w.paid ? L(false, true, 'Ticket, not paid', 'Balcony has given a ticket and has no money')
    : w.reserved ? L(true, false, '£60 set aside', 'Ana cannot use her £60 for days, and she has no ticket')
    : onward ? L(!comp, false, comp ? 'Sent again' : 'Not told', comp ? 'The email is repeated until it goes out' : 'Ana has a ticket and does not know it')
    : w.seat === 'held' ? L(false, true, 'Seat left idle', 'Nobody can buy the seat until the hold ends')
    : had ? failed.id === 'take' ? L(false, false, 'Sale undone', 'No money is lost, but Ana must be told that her purchase failed') : L(false, false, 'Nothing charged', 'The reservation is cancelled, and nobody has paid anything')
    : L(false, false, 'Nothing lost', 'Nobody has lost anything')
  return { w, failed, undone, onward: comp && onward, finished: onward, released: had && undone.length > 0, loss }
}
