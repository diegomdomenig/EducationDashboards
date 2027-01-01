import { agenda } from '../../../shared/lanes/helpers'
import type { Item, Message, Run, Time } from '../../../shared/lanes'

export type Key = 'none' | 'model' | 'order'
export type Stop = { what: 'none' } | { what: 'workspace' | 'loop'; at: Time | 'default' }
export type Line = { at: Time; loop: number; step: number; kind: 'case' | 'decision' | 'result'; text: string; gone: Time; reused: Time; note?: string; failed?: boolean }
type Count = { at: Time; n: number }
export const LOOP = 'var(--s1)', MODEL = 'var(--s7)', MONEY = 'var(--s3)', WORDING = ['refund-40611', 'refund order 40611']
/** From the payment to the crash, in the prepared case. */
export const DELAY = .6
const DECISION: Record<number, string> = { 1: 'look up the order', 3: 'read the letter', 5: 'refund', 7: 'send “refund made”' }

export type Asked = { at: Time; loop: number; key: string; paid: boolean }
/** One case, step by step, with one thing stopped. Nothing is scripted after the stop: each new loop goes on from what the record holds. */
export function scene(outside: boolean, key: Key, stop: Stop): { run: Run; lines: Line[]; paid: Count[]; asked: Count[]; replied: Time; first: Time; asks: Asked[] } {
  const a = agenda(), items: Item[] = [], lines: Line[] = [], paid: Count[] = [{ at: -Infinity, n: 0 }], asked: Count[] = [{ at: -Infinity, n: 0 }]
  const asks: Asked[] = []
  const known = new Set<string>(); let gen = 1, dead = false, roomDead = false, stopped = false, reading = false, wording = 0, id = 0, replied = Infinity, first = Infinity, diedAt = 0
  const alive = () => lines.filter(l => l.gone === Infinity)
  const go = (dt: Time, fn: () => void) => { const g = gen; a.after(dt, () => { if (g === gen && !dead) fn() }) }
  const count = () => items.push({ kind: 'state', lane: 'record', at: a.now, quiet: true, rows: [alive().length ? `${alive().length} line${alive().length > 1 ? 's' : ''}` : 'empty'] })
  const send = (from: string, to: string, o: Partial<Message>, takes: Time, then: () => void) => {
    const m: Message = { kind: 'message', id: `m${id++}`, from, to, at: a.now, arrive: a.now + takes, ...o }, g = gen
    items.push(m)
    a.after(takes, () => { 
      // what was inside the lost container goes down with it, and so does a line on its way from one part of it to another
      const inside = !outside && from === 'loop' && (to === 'record' || to === 'workspace') && (dead || g !== gen)
      if (inside) { m.state = 'dropped'; m.note = 'lost too'; m.lostAt = Math.max(diedAt, m.at + takes * .1); return }
      if ((to === 'loop' && (dead || g !== gen)) || (to === 'workspace' && roomDead)) { m.state = 'dropped'; m.note = 'nobody there'; m.lostAt = m.arrive! - takes * .12; return }
      then()
    })
  }
  const write = (step: number, kind: Line['kind'], text: string, next: () => void, more: Partial<Line> = {}) => send('loop', 'record', { tone: LOOP, quiet: true }, .5, () => {
    lines.push({ at: a.now, loop: gen, step, kind, text, gone: Infinity, reused: Infinity, ...more }); count(); go(0, next)
  })
  const decide = (step: number, text: string, next: () => void, say: string) => send('loop', 'model', { tone: LOOP, quiet: true }, .6, () => go(0, () => {
    asked.push({ at: a.now, n: asked.at(-1)!.n + 1 })
    send('model', 'loop', { label: text, tone: MODEL, say }, .8, () => write(step, 'decision', step === 5 && key === 'model' ? `refund, key “${WORDING[wording++ % 2]}”` : text, next))
  }))
  const read = () => {
    const ask = () => { reading = true; send('loop', 'workspace', { label: 'read it', tone: LOOP, say: 'The loop passes the scanned letter to the workspace.' }, .8, () => { const g = gen; a.after(.5, () => { if (!roomDead && (outside || (!dead && g === gen))) send('workspace', 'loop', { label: 'its text', say: 'The workspace returns the text of the letter.' }, .8, () => { reading = false; write(4, 'result', 'letter: cannot travel that day', () => step(5)) }) }) }) }
    if (!roomDead) return ask()
    roomDead = false; items.push({ kind: 'status', lane: 'workspace', at: a.now, status: 'up', label: 'a new one', say: 'A new workspace is started. It needs nothing from the old one.' }); go(.5, ask)
  }
  const pay = () => {
    const by = gen, made = [...alive()].reverse().find(l => l.step === 5)!, k = key === 'none' ? '' : key === 'order' ? 'refund-40611-1' : made.text.split('“')[1].slice(0, -1)
    send('loop', 'refunds', { label: 'refund £90', note: k ? `key: ${k}` : 'no key', tone: MONEY, say: k ? `The loop asks for the refund, with the idempotency key “${k}”.` : 'The loop asks for the refund. Nothing marks it as the same refund as any other.' }, 1, () => {
      const again = !!k && known.has(k); if (k) known.add(k)
      asks.push({ at: a.now, loop: by, key: k, paid: !again })
      if (!again) { const n = paid.at(-1)!.n + 1; paid.push({ at: a.now, n }); items.push({ kind: 'state', lane: 'refunds', at: a.now, rows: [{ big: `£${n * 90}`, label: 'paid', tone: n > 1 ? 'var(--bad)' : MONEY }], say: n > 1 ? 'The provider sees a new refund and pays £90 a second time.' : 'The provider pays £90.' }) }
      // a silent moment, which gives the label of the payment room before the crash
      const rows = [{ big: `£${paid.at(-1)!.n * 90}`, label: 'paid', tone: paid.at(-1)!.n > 1 ? 'var(--bad)' : MONEY }]
      a.after(.3, () => items.push({ kind: 'state', lane: 'refunds', at: a.now, rows, quiet: true }))
      if (first === Infinity) { first = a.now; if (stop.what === 'loop' && stop.at === 'default') a.after(DELAY, halt) }
      a.after(.7, () => send('refunds', 'loop', { label: again ? 'already done' : 'paid', tone: MONEY, say: again ? 'The provider knows this key. It pays nothing and returns the old receipt.' : 'The answer: refund made.' }, .9, () => write(6, 'result', again ? 'asked again: already done, same receipt' : '£90 paid, receipt R-88', () => step(7))))
    })
  }
  const step = (n: number): void => {
    if (n === 0) { items.push({ kind: 'event', id: `r${id++}`, lane: 'loop', at: a.now, label: 'opens case 611', say: `Loop ${gen} opens case 611: a message and a scanned letter.` }); return write(0, 'case', 'message and a scanned letter', () => step(1)) }
    if (n === 2) { items.push({ kind: 'event', id: `r${id++}`, lane: 'loop', at: a.now, label: 'order found', say: 'The loop looks up the order that belongs to this case.' }); return write(2, 'result', 'order 40611, £90, bought 3 May', () => step(3)) }
    if (n === 4) return read()
    if (n === 6) return pay()
    if (n === 8) { items.push({ kind: 'event', id: `r${id++}`, lane: 'loop', at: a.now, label: 'reply sent', mark: 'square', tone: LOOP, say: 'The reply goes out, and the case is closed.' }); replied = a.now; return write(8, 'result', 'reply sent, case closed', () => {}) }
    if (n < 8) decide(n, DECISION[n], () => step(n + 1), `The model answers: ${DECISION[n]}. The loop writes this down before doing it.`)
  }
  const down = (lane: string, say?: string, label?: string) => items.push({ kind: 'status', lane, at: a.now, status: 'crashed', say, label, quiet: !say })
  const halt = () => {
    if (stopped || stop.what === 'none') return
    stopped = true; diedAt = a.now
    if (!outside) { // everything in one container
      dead = true; for (const l of lines) l.gone = Math.min(l.gone, a.now)
      down('loop', 'The container stops. Loop, record and workspace were all inside it.', 'lost'); down('record', undefined, ''); down('workspace', undefined, ''); count()
      a.after(1.8, () => { gen++; dead = false; for (const lane of ['loop', 'record', 'workspace']) items.push({ kind: 'status', lane, at: a.now, status: 'up', label: lane === 'loop' ? `loop ${gen}` : '', quiet: lane !== 'loop', say: lane === 'loop' ? 'A new container starts. Its record is empty, so loop 2 begins again at the first step.' : undefined }); go(.5, () => step(0)) })
    } else if (stop.what === 'loop') {
      dead = true; down('loop', 'The loop stops. The record and the workspace are elsewhere.', 'lost')
      a.after(1.8, () => { gen++; dead = false; const n = lines.length; items.push({ kind: 'status', lane: 'loop', at: a.now, status: 'up', label: `loop ${gen}`, quiet: true })
        go(.2, () => send('record', 'loop', { label: n ? `all ${n} lines` : 'nothing yet', say: 'Loop 2 starts and reads the record.' }, .9, () => { for (const l of lines) l.reused = a.now; go(.4, () => step(Math.max(-1, ...lines.filter(l => !l.failed).map(l => l.step)) + 1)) })) })
    } else {
      roomDead = true; down('workspace', 'The workspace stops. The loop is somewhere else and goes on.', 'lost')
      if (reading) go(1.6, () => { reading = false; items.push({ kind: 'event', id: `r${id++}`, lane: 'loop', at: a.now, label: 'no answer', mark: 'ring', say: 'The loop hears nothing and records that the tool failed.' }); write(4, 'result', 'failed: workspace lost', () => decide(4, 'read it again', () => read(), 'The model is told of the failure and asks for the same step again.'), { failed: true }) })
    }
  }
  a.at(0, () => step(0))
  if (stop.what !== 'none' && stop.at !== 'default') a.at(stop.at, halt)
  if (stop.what === 'workspace' && stop.at === 'default') { const wait = () => { if (reading) a.after(1, halt); else if (a.now < 60) a.after(.1, wait) }; a.at(0, wait) }
  a.run(400)
  return { lines, paid, asked, replied, first, asks, run: { label: 'Case 611, from the first step to the reply', items, lanes: [
    { id: 'model', name: 'Model' },
    { id: 'loop', name: 'Loop', fill: { tone: LOOP } },
    { id: 'record', name: 'Record', sub: outside ? 'in a database' : undefined, state: ['empty'] },
    { id: 'workspace', name: 'Workspace', sub: outside ? 'on its own' : undefined },
    { id: 'refunds', name: 'Payment provider', state: [{ big: '£0', label: 'paid', tone: 'var(--line-2)' }] }] } }
}

