// How a payment provider remembers keys, and what one lost message or crash then does to the buyer.
import type { Cell, Item, Run, StateRow, Time } from '../../../shared/lanes'

export type Mode = 'none' | 'key' | 'charge' | 'both'
export type Fault = 'reply' | 'request' | 'crash' | 'twice'
export type Belief = 'waiting' | 'unknown' | 'paid'
export type Fact = { at: Time; charges: number; belief: Belief }
export type Scene = { run: Run; facts: Fact[]; retryAt: Time; charges: number; belief: Belief }
const PAY = 'var(--s1)', KEY = 'var(--s7)', UNSURE = 'var(--s4)'

export function scene(mode: Mode, fault: Fault, freshKey: boolean, retried: boolean): Scene {
  const items: Item[] = [], keys: { text: string; done: boolean }[] = [], charges: boolean[] = [] // true: committed
  const facts: Fact[] = [{ at: -Infinity, charges: 0, belief: 'waiting' }]
  let belief: Belief = 'waiting', n = 0
  const id = () => `i${n++}`
  const paid = () => charges.filter(Boolean).length
  const note = (at: Time) => facts.push({ at, charges: paid(), belief })
  const rows = (): StateRow[] => {
    const k: Cell[] = keys.map(x => ({ text: x.text, look: x.done ? 'solid' : 'hollow', tone: KEY })), c: Cell[] = charges.map(x => ({ text: '£60', look: x ? 'solid' : 'hollow', tone: PAY }))
    return [...(mode === 'none' ? [] : [{ label: 'keys', cells: k.length ? k : [{ text: 'none', look: 'faint' as const }] }]), { label: 'charges', cells: c.length ? c : [{ text: 'none', look: 'faint' as const }] }]
  }
  const books = (at: Time) => { items.push({ kind: 'state', lane: 'books', at, rows: rows() }); note(at) }
  const think = (at: Time, b: Belief) => { belief = b; items.push({ kind: 'fill', lane: 'worker', at, tone: b === 'paid' ? PAY : b === 'unknown' ? UNSURE : undefined, label: b === 'waiting' ? 'waits' : b }); note(at) }
  const msg = (from: string, to: string, at: Time, label: string | undefined, say?: string, more: Partial<Extract<Item, { kind: 'message' }>> = {}) => items.push({ kind: 'message', id: id(), from, to, at, arrive: at + 1, label, say, note: '', ...more })
  const write = (at: Time, what: 'key' | 'charge', key: string, done: boolean, say?: string, label: string | undefined = what) => {
    msg('provider', 'books', at, label || undefined, say, { tone: what === 'key' ? KEY : PAY })
    if (what === 'key') keys.push({ text: key, done }); else charges.push(done)
    books(at + 1)
  }
  const crash = (at: Time, say: string) => { items.push({ kind: 'status', lane: 'provider', at, status: 'crashed', label: 'crash', say }, { kind: 'status', lane: 'provider', at: at + 1.6, status: 'up', label: 'back', quiet: true }) }

  /** One attempt starting at t. Returns the time at which the worker knows, or gives up. */
  const attempt = (t: Time, k: number, f: Fault | null): Time => {
    const key = freshKey ? ['41c9', 'd07a'][k] : 'charge-1', label = mode === 'none' ? 'charge £60' : `£60, ${key}`
    think(t, 'waiting')
    msg('worker', 'provider', t, label, k ? `The worker asks again${mode === 'none' ? '' : freshKey ? ', under a new key' : ', with the same key'}.` : 'The worker asks for £60.', f === 'request' ? { state: 'dropped', note: 'lost' } : {})
    if (f === 'twice') msg('worker', 'provider', t + 1, 'second copy', undefined, { state: 'duplicate' })
    const lost = (at: Time) => { think(at, 'unknown'); return at }
    if (f === 'request') return lost(t + 3)
    const a = t + 1, answer = (at: Time, label: string, say: string, drop = false) => {
      msg('provider', 'worker', at, label, say, drop ? { state: 'dropped', note: 'lost' } : { tone: PAY })
      if (drop) return lost(at + 1)
      think(at + 1, 'paid'); return at + 1
    }
    if (mode !== 'none' && keys.some(x => x.text === key)) {
      items.push({ kind: 'event', id: id(), lane: 'provider', at: a, mark: 'diamond', label: 'key is known', tone: KEY, say: 'The provider finds the key in its books.' })
      return answer(a + 1, paid() ? 'paid' : 'already done', paid() ? 'It gives the stored answer again and charges nothing.' : 'It answers that this was done before. No money has ever moved.')
    }
    if (f === 'twice') {
      if (mode === 'both') {
        write(a, 'key', key, false, 'The first copy writes the key. Dashed means not committed yet.')
        items.push({ kind: 'wait', lane: 'provider', at: a + 1, until: a + 4, label: 'second copy waits', say: 'The second copy wants to write the same key, and has to wait.' })
        write(a + 2, 'charge', key, false)
        msg('provider', 'books', a + 3, 'commit', 'Key and charge become permanent together.'); keys[0].done = true; charges[0] = true; books(a + 4)
        answer(a + 4, 'paid', 'The first copy is answered.')
        return answer(a + 5, 'paid', 'The second copy finds the key and gets the same answer.')
      }
      if (mode === 'key') {
        write(a, 'key', key, true, 'The first copy writes the key.')
        items.push({ kind: 'event', id: id(), lane: 'provider', at: a + 1.5, mark: 'diamond', label: 'key is known', tone: KEY, say: 'The second copy finds it and charges nothing.' })
        write(a + 2.4, 'charge', key, true)
        return answer(a + 4, 'paid', 'One charge this time. A crash would still break this order.')
      }
      items.push({ kind: 'event', id: id(), lane: 'provider', at: a + 1.3, mark: 'diamond', label: mode === 'none' ? 'two requests' : 'no key yet', tone: KEY, say: mode === 'none' ? 'Nothing tells the provider that these are copies.' : 'Both copies look for the key before either has charged. Both find nothing.' })
      write(a + 2, 'charge', key, true); write(a + 3, 'charge', key, true, 'Each copy makes its charge.', '')
      if (mode === 'charge') write(a + 4, 'key', key, true)
      return answer(a + (mode === 'charge' ? 5 : 4), 'paid', 'The worker is told “paid”. Nothing tells it that this happened twice.')
    }
    const again = k > 0 && paid() > 0
    const steps: ('key' | 'charge')[] = mode === 'none' ? ['charge'] : mode === 'charge' ? ['charge', 'key'] : ['key', 'charge'], open = mode === 'both'
    write(a, steps[0], key, !open, steps[0] === 'key' ? (open ? 'The key is written. Dashed means not committed yet.' : 'The provider saves the key.') : again ? 'The provider sees a new request and charges again.' : 'The provider makes the charge.')
    if (f === 'crash') {
      crash(a + 1.7, open ? 'The provider crashes before it commits, so its database drops the unfinished write.' : mode === 'none' ? 'The provider crashes before it can answer.' : `The provider crashes with the ${steps[0]} saved and the ${steps[1]} not.`)
      if (open) { keys.length = 0; books(a + 3.3) }
      return lost(a + 3.6)
    }
    let last = a + 1
    if (steps[1]) { write(a + 1, steps[1], key, !open, steps[1] === 'key' ? 'Then it saves the key.' : again ? 'To the provider this is a new request, so it charges again.' : open ? 'So is the charge.' : 'Then it makes the charge.'); last = a + 2 }
    if (open) { msg('provider', 'books', a + 2, 'commit', 'Key and charge become permanent together.'); keys.at(-1)!.done = true; charges[charges.length - 1] = true; books(a + 3); last = a + 3 }
    return answer(last + .5, 'paid', f === 'reply' ? 'The money has moved. The reply is lost.' : again ? 'It answers “paid”. Balcony sees one charge, and Ana has two.' : 'It answers “paid”. Ana has been charged once, and Balcony knows.', f === 'reply')
  }
  const first = attempt(0, 0, fault), retryAt = first + 1
  if (retried && (belief as Belief) !== 'paid') attempt(retryAt, 1, null)
  return { facts, retryAt, charges: paid(), belief, run: { label: 'A worker asks a payment provider for £60', items, lanes: [
    { id: 'worker', name: 'Balcony’s worker', fill: { label: 'waits' } }, { id: 'provider', name: 'Provider' }, { id: 'books', name: 'Provider’s books', state: mode === 'none' ? [{ label: 'charges', cells: [{ text: 'none', look: 'faint' }] }] : [{ label: 'keys', cells: [{ text: 'none', look: 'faint' }] }, { label: 'charges', cells: [{ text: 'none', look: 'faint' }] }] }] } }
}
