import { agenda, latest, type Item, type Run, type Time } from '../../../shared/lanes'

/** Conversation 88 on bad networks. The rules of the design, switched on one after another, against six mishaps. */
export type Mishap = 'overtake' | 'tick' | 'push' | 'offline' | 'crash' | 'last'
export type Rules = 0 | 1 | 2 | 3 | 4          // none, numbers, sender's id, catch-up, heartbeat: each includes those before it
export type Order = 'store' | 'deliver'
export type Verdict = 'right' | 'noticed' | 'silent'
export type Line = { n: number; k: 0 | 1 | 2 } // k: 0 is message 41, 1 and 2 are Ana's two messages
export type Out = { k: 1 | 2; ticked: boolean }
export const TEXT = ['The station, I mean', 'Not at the station', 'Come to the café'] as const
const SHORT = ['', 'Not at…', 'Come to…'], TONE = ['', 'var(--s1)', 'var(--s3)']

export type Scene = {
  run: Run; verdict: Verdict; end: Time
  ana: { at: Time; list: Out[] }[]; store: { at: Time; list: Line[] }[]; ben: { at: Time; list: Line[]; aware: boolean }[]
  /** what is wrong in the end, in words */
  result: string
  /** a number that stands for one message in the store and for another on Ben's phone */
  clash?: number
}

export function scene(mishap: Mishap, rules: Rules, order: Order): Scene {
  const numbers = rules >= 1, ids = rules >= 2, catchUp = rules >= 3, beat = rules >= 4
  const a = agenda(), items: Item[] = []
  let key = 0, mem = 41, up = true, benUp = mishap !== 'offline', crashed = false, tickLost = false, aware = false
  const stored: (Line & { id: string })[] = [{ n: 41, k: 0, id: 'm0' }], out: Out[] = []
  let shown: Line[] = [{ n: 41, k: 0 }]
  const ana: Scene['ana'] = [{ at: -Infinity, list: [] }], store: Scene['store'] = [{ at: -Infinity, list: [{ n: 41, k: 0 }] }], ben: Scene['ben'] = [{ at: -Infinity, list: [...shown], aware: false }]
  const seen = () => ben.push({ at: a.now, list: numbers ? [...shown].sort((x, y) => x.n - y.n) : [...shown], aware })
  const last = () => { let n = 41; while (shown.some(l => l.n === n + 1)) n++; return n }
  const name = (n: number, k: number) => numbers ? `${n}` : SHORT[k]
  const note = (lane: string, label: string, say: string, mark: 'dot' | 'square' | 'cross' | 'ring' = 'dot', tone?: string) => items.push({ kind: 'event', id: `e${key++}`, lane, at: a.now, label, say, mark, tone })
  const send = (from: string, to: string, label: string, say: string, tone: string, then: () => void, fate: { lost?: string; late?: number; refused?: boolean } = {}) => {
    const takes = 1 + (fate.late ?? 0)
    items.push({ kind: 'message', id: `m${key++}`, from, to, at: a.now, arrive: a.now + takes, label, say, tone, ...fate.lost !== undefined ? { state: 'dropped' as const, note: fate.lost || 'lost' } : fate.late ? { state: 'late' as const } : {} })
    if (fate.lost === undefined) a.after(takes, then)
  }

  const receive = (lines: Line[]) => {
    for (const l of lines) {
      if (numbers && shown.some(s => s.n === l.n)) { note('ben', `${l.n} again`, `Ben’s phone already has a ${l.n}, so it drops this one.`, 'ring'); continue }
      shown.push(l)
    }
    const high = Math.max(...shown.map(s => s.n)), gap = numbers && high > last()
    if (gap && !aware) { aware = true; seen(); note('ben', 'gap', `${high} has arrived and ${last() + 1} has not. Ben’s phone knows that something is missing${catchUp ? '' : ', and has no way to ask for it'}.`, 'square', 'var(--warn)'); if (catchUp) a.after(.5, ask) }
    else { if (!gap) aware = false; seen() }
  }
  const ask = () => {
    const from = last()
    send('ben', 'svc', `after ${from}?`, `Ben’s phone asks for everything after ${from}.`, 'var(--ink-2)', () => a.after(.3, () => {
      const rest = stored.filter(l => l.n > from).map(({ n, k }) => ({ n, k }))
      if (rest.length) send('svc', 'ben', rest.map(l => l.n).join(', '), 'The service answers from the stored conversation.', 'var(--good)', () => receive(rest))
    }))
  }
  const push = (l: Line) => send('svc', 'ben', name(l.n, l.k), !benUp ? 'The push goes to a phone that is not there.' : l.k === 1 && (mishap === 'push' || mishap === 'last') ? 'The push to Ben’s phone is lost.' : 'The service pushes the message to Ben’s phone.', TONE[l.k], () => receive([l]),
    !benUp ? { lost: 'no connection' } : l.k === 1 && (mishap === 'push' || mishap === 'last') ? { lost: 'lost' } : l.k === 1 && mishap === 'overtake' ? { late: 3.5 } : {})
  const tick = (k: 1 | 2, done: () => void) => {
    const lost = mishap === 'tick' && !tickLost; if (lost) tickLost = true
    send('svc', 'ana', 'tick', lost ? 'The tick is lost. Ana’s phone cannot know that her message arrived.' : 'The tick reaches Ana’s phone: her message counts as sent.', 'var(--ink-2)', () => { out.find(o => o.k === k)!.ticked = true; ana.push({ at: a.now, list: out.map(o => ({ ...o })) }); done() }, lost ? { lost: 'lost' } : {})
  }

  const write = (k: 1 | 2, again: boolean) => {
    const id = ids ? `m${k}` : `m${k}-${key}`
    let answered = false
    const done = () => { if (!answered) { answered = true; if (k === 1 && (again || mishap === 'tick')) a.after(.5, second) } }
    if (!out.some(o => o.k === k)) { out.push({ k, ticked: false }); ana.push({ at: a.now, list: out.map(o => ({ ...o })) }) }
    send('ana', 'svc', again ? (ids ? 'same id' : 'again') : SHORT[k], again ? (ids ? 'No tick, so Ana’s phone repeats the message with the same id.' : 'No tick, so Ana sends the message again.') : `Ana writes “${TEXT[k]}”.`, TONE[k], () => {
      if (!up) return
      if (ids && stored.some(s => s.id === id)) { note('svc', 'already stored', 'The service finds this id in the conversation. It stores nothing and answers with the tick.', 'ring'); a.after(.4, () => tick(k, done)); return }
      const l: Line = { n: ++mem, k }, save = () => { stored.push({ ...l, id }); store.push({ at: a.now, list: stored.map(({ n, k }) => ({ n, k })) }); note('svc', numbers ? `stored as ${l.n}` : 'stored', `The message is now in the stored conversation${numbers ? ` as number ${l.n}` : ''}.`, 'square', TONE[k]) }
      const tell = () => { tick(k, done); push(l) }, first = order === 'store' ? save : tell, then = order === 'store' ? tell : save
      first()
      if (mishap === 'crash' && !crashed) {
        crashed = true
        a.after(order === 'store' ? 2.6 : 1.5, () => { up = false; items.push({ kind: 'status', lane: 'svc', at: a.now, status: 'crashed', label: 'crash', say: order === 'store' ? 'The service crashes. The message is stored; nobody has been told.' : 'The service crashes. Ben’s phone has the message and Ana has her tick. Nothing is stored.' }) })
        a.after(order === 'store' ? 4.8 : 3.3, () => { up = true; mem = stored[stored.length - 1].n; items.push({ kind: 'status', lane: 'svc', at: a.now, status: 'up', label: 'restart', say: `The service is back. The last message in its store is ${numbers ? `number ${mem}` : mem === 41 ? 'still Ben’s' : 'Ana’s'}.` }); if (order === 'deliver') a.after(1, second) })
      } else a.after(.6, then)
    })
    const retry = k === 1 && !again && (mishap === 'tick' || (mishap === 'crash' && order === 'store'))
    if (retry) a.after(mishap === 'crash' ? 6.8 : 4, () => write(1, true))
  }
  let sent = false
  const second = () => { if (sent || mishap === 'last') return; sent = true; write(2, false) }

  a.at(0, () => write(1, false))
  if (mishap !== 'tick' && mishap !== 'crash') a.at(2.6, second)
  if (mishap === 'offline') a.at(6.4, () => { benUp = true; items.push({ kind: 'status', lane: 'ben', at: a.now, status: 'up', label: 'back', say: `Ben’s phone has a network again.${catchUp ? '' : ' Nothing tells it that two messages went by.'}` }); if (catchUp) a.after(.3, ask) })
  a.run()
  if (beat) { a.at(a.now + .9, () => { const n = stored[stored.length - 1].n
    send('svc', 'ben', `latest is ${n}`, 'The heartbeat, at most 30 seconds later: the service reports the latest number stored.', 'var(--s7)', () => {
      if (n > last()) { aware = true; seen(); note('ben', 'behind', `Ben’s phone has ${last()} and the service has ${n}. Something is missing.`, 'square', 'var(--warn)'); a.after(.5, ask) } else note('ben', 'nothing missing', `Ben’s phone has a ${n} as well, and concludes that nothing is missing.`, 'ring')
    }) }); a.run() }

  const want = [0, 1, 2].slice(0, mishap === 'last' ? 2 : 3).join(), fin = ben[ben.length - 1], has = fin.list.map(l => l.k).join(), kept = stored.map(s => s.k).join()
  const verdict: Verdict = has === want && kept === want ? 'right' : aware ? 'noticed' : 'silent'
  const clash = numbers ? fin.list.find(l => stored.some(s => s.n === l.n && s.k !== l.k))?.n : undefined, wrong: string[] = []
  const twice = (l: number[]) => new Set(l).size < l.length
  if (!stored.some(s => s.k === 1)) wrong.push(`the store lacks “${TEXT[1]}”, which has a tick`)
  if (twice(stored.map(s => s.k))) wrong.push('the store holds one message twice')
  const miss = want.split(',').filter(k => !fin.list.some(l => l.k === +k)).map(k => `“${TEXT[+k]}”`)
  if (miss.length) wrong.push(`Ben’s phone lacks ${miss.join(' and ')}`)
  if (twice(fin.list.map(l => l.k))) wrong.push('Ben sees one message twice')
  if (!wrong.length && has !== want) wrong.push('Ben sees the messages in the wrong order')
  const list = wrong.join(', and '), result = verdict === 'right' ? 'Both phones and the store agree.' : clash ? `Two different messages are number ${clash}. The store lacks one, Ben’s phone the other, and nothing notices.` : `${list[0].toUpperCase()}${list.slice(1)}. ${verdict === 'noticed' ? 'His phone knows that something is missing.' : 'Nothing notices.'}`
  const lanes: Run['lanes'] = [{ id: 'ana', name: 'Ana’s phone' }, { id: 'svc', name: 'Service' }, { id: 'ben', name: 'Ben’s phone', ...mishap === 'offline' ? { status: 'offline' as const } : {} }]
  return { run: { label: `Two messages from Ana to Ben. ${result}`, lanes, items }, verdict, end: a.now, ana, store, ben, result, clash }
}
export { latest }
