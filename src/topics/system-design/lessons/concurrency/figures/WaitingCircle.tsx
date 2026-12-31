import { useEffect, useMemo, useRef, useState } from 'react'
import { Figure, Toggle } from '@/ui'
import { agenda, Facts, Lanes, latest, PlayBar, usePlay, type Item, type Run, type StateRow, type Time } from '../../../shared/lanes'

type Who = 'ana' | 'ben'
const NAME = { ana: 'Ana', ben: 'Ben' }, TONE = { ana: 'var(--s1)', ben: 'var(--s2)' }
type Fact = { at: Time; waits: string; done: string; aborted: number }

/** Row locks on two seats, with the one rule that breaks a circle. Messages take one step. */
function scene(same: boolean): { run: Run; facts: Fact[] } {
  const a = agenda(), items: Item[] = [], facts: Fact[] = []
  const lock: Record<string, Who | null> = { '14C': null, '14D': null }, sold: Record<string, Who | null> = { '14C': null, '14D': null }
  const want: Record<Who, string[]> = { ana: ['14C', '14D'], ben: same ? ['14C', '14D'] : ['14D', '14C'] }
  const waiting: Partial<Record<Who, { seat: string; item: Extract<Item, { kind: 'wait' }> }>> = {}
  const done: string[] = []; let aborted = 0, k = 0
  const rows = (): StateRow[] => Object.keys(lock).map(s => ({ label: s, cells: [sold[s] ? { text: 'sold', tone: TONE[sold[s]!] } : lock[s] ? { text: NAME[lock[s]!], tone: TONE[lock[s]!] } : { text: 'free', look: 'hollow' as const }] }))
  const note = () => {
    items.push({ kind: 'state', lane: 'db', at: a.now, rows: rows(), quiet: true })
    const w = (Object.keys(waiting) as Who[]).map(x => `${NAME[x]} for ${NAME[lock[waiting[x]!.seat]!]}`)
    facts.push({ at: a.now, waits: w.join(', ') || 'nobody', done: done.join(', ') || 'none yet', aborted })
  }
  const say = (from: string, to: string, label: string, text: string, tone: string, then?: () => void, state?: 'refused') => {
    items.push({ kind: 'message', id: `m${k++}`, from, to, at: a.now, arrive: a.now + 1, label, say: text, tone, state, note: '' }); a.after(1, () => then?.())
  }
  const grant = (w: Who, i: number) => {
    const seat = want[w][i]
    if (sold[seat]) { note(); say('db', w, 'sold', `The database shows ${NAME[w]} the row as it is now: ${seat} is sold. ${NAME[w]}’s purchase stops.`, TONE[w]); return }
    lock[seat] = w; note()
    say('db', w, 'yours', `${NAME[w]} holds ${seat} until the end of the transaction.`, TONE[w], () => i === 0 ? a.after(.6, () => claim(w, 1)) : a.after(.2, () => commit(w)))
  }
  const claim = (w: Who, i: number) => {
    const seat = want[w][i]
    say(w, 'db', `claim ${seat}`, `${NAME[w]}’s purchase asks for ${seat}.`, TONE[w], () => {
      const h = lock[seat]
      if (!h || h === w) { grant(w, i); return }
      const item = { kind: 'wait' as const, lane: w, for: h, at: a.now, until: a.now, label: 'waits', say: `${NAME[h]} holds ${seat}. No reply comes, and ${NAME[w]} waits.` }
      items.push(item); waiting[w] = { seat, item }; note()
      if (waiting.ana && waiting.ben) a.after(1, () => {
        aborted++; release('ben', false)
        say('db', 'ben', 'aborted', 'The database finds the circle and aborts one purchase. Ben’s claim on 14D is released, and his purchase starts again from the beginning.', 'var(--bad)', () => a.after(3.4, () => claim('ben', 0)), 'refused')
      })
    })
  }
  const release = (w: Who, sale: boolean) => {
    if (waiting[w]) { waiting[w]!.item.until = a.now; delete waiting[w] }
    for (const s of Object.keys(lock)) if (lock[s] === w) { lock[s] = null; if (sale) sold[s] = w }
    if (sale) done.push(NAME[w])
    for (const x of Object.keys(waiting) as Who[]) if (!lock[waiting[x]!.seat]) { const { seat, item } = waiting[x]!; item.until = a.now; delete waiting[x]; a.after(.5, () => grant(x, want[x].indexOf(seat))) }
    note()
  }
  const commit = (w: Who) => say(w, 'db', 'commit', `${NAME[w]} has both seats and commits.`, TONE[w], () => {
    release(w, true); say('db', w, 'done', `${NAME[w]}’s purchase is complete and both claims are released.`, TONE[w])
  })
  facts.push({ at: -Infinity, waits: 'nobody', done: 'none yet', aborted: 0 })
  a.at(0, () => claim('ana', 0)); a.at(1.3, () => claim('ben', 0))
  a.run()
  return { facts, run: { label: 'Two purchases claiming seats 14C and 14D', items, lanes: [
    { id: 'ana', name: 'Ana’s purchase' },
    { id: 'db', name: 'Database', state: [{ label: '14C', cells: [{ text: 'free', look: 'hollow' }] }, { label: '14D', cells: [{ text: 'free', look: 'hollow' }] }] },
    { id: 'ben', name: 'Ben’s purchase' }] } }
}

/** The moment worth seeing first: the circle closes, or, with a common order, Ben begins to wait. */
const key = (s: { facts: Fact[] }, same: boolean) => same ? s.facts.find(f => f.waits !== 'nobody')!.at + .2 : s.facts.find(f => f.waits.includes(','))!.at + .9

export function WaitingCircle() {
  const [same, setSame] = useState(false), scenes = useMemo(() => [scene(false), scene(true)], []), { run, facts } = scenes[+same]
  const play = usePlay(run, { start: key(scenes[0], false) }), f = latest(facts, play.now) ?? facts[0], box = useRef<HTMLDivElement>(null)
  // Lanes opens at the left edge. On a narrow screen, bring the moment shown into view before the reader has touched anything.
  useEffect(() => {
    let live = true
    document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
      const view = box.current?.querySelector('.ln-scroll'), now = view?.querySelector('.ln-now')
      if (live && view && now) view.scrollLeft += now.getBoundingClientRect().right - view.getBoundingClientRect().right + 14
    })))
    return () => { live = false }
  }, [])
  return <Figure title="Two purchases that wait for each other" illustrative="Computed; only the order of events counts"
    caption="Step on to see how the circle ends. Then make both buyers claim 14C first, and step on from the moment Ben begins to wait. Ben is always the one aborted here. A real database makes no such promise."
    controls={<Toggle label="Everyone claims 14C first" checked={same} onChange={v => { setSame(v); play.goTo(key(scenes[+v], v)) }} />}>
    <div ref={box} className="cw"><Lanes run={run} play={play} /></div>
    <PlayBar play={play} idle="Both seats are free and nobody has asked for them." />
    <Facts items={[{ label: 'Waiting', value: f.waits, tone: f.waits.includes(',') ? 'var(--bad)' : undefined }, { label: 'Purchases completed', value: f.done }, { label: 'Purchases aborted', value: String(f.aborted) }]} />
  </Figure>
}
