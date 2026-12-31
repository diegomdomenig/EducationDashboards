/** A small executor for two purchases of seat 14C at read committed. Pure, no drawing. */
export type Who = 'A' | 'B'
export type Version = 'proposal' | 'lock' | 'conditional' | 'unique'
export type Step = { who: Who; k: 0 | 1 | 2 }
/** An order of asking: six letters, each buyer's own steps in sequence. */
export type Order = string
export const other = (w: Who): Who => w === 'A' ? 'B' : 'A'

export const STEPS: Record<Version, [string, string, string]> = {
  proposal: ['Is 14C free?', 'Insert order and ticket', 'Mark sold, commit'],
  lock: ['Lock 14C and read it', 'Insert order and ticket', 'Mark sold, commit'],
  conditional: ['Mark sold where still free', 'Insert order and ticket', 'Commit'],
  unique: ['Is 14C free?', 'Insert order and ticket', 'Mark sold, commit'],
}
export type Tile = Step & {
  /** row where the step is asked for, and where it takes effect. They differ after a wait. */
  row: number; done: number
  result: string
  fate: 'ok' | 'stop' | 'skipped'
}
export type Outcome = {
  tiles: Tile[]
  /** the seat's committed state from a row on */
  seat: { from: number; owner: Who | null }[]
  /** a claim on the seat (or on its ticket) that is not committed yet */
  held: { who: Who; from: number; to: number }[]
  /** what a buyer believes about the seat from its check to the end; `stale` is where the belief stops being true */
  belief: { who: Who; from: number; to: number; stale: number | null }[]
  tickets: Who[]
}

export const ORDERS: Order[] = (() => {
  const out: string[] = [], go = (s: string, a: number, b: number) => { if (!a && !b) out.push(s); if (a) go(s + 'A', a - 1, b); if (b) go(s + 'B', a, b - 1) }
  go('', 3, 3); return out
})()

export function run(order: Order, version: Version): Outcome {
  const claimAt = version === 'unique' ? 1 : version === 'proposal' ? -1 : 0
  const queue: Step[] = [], n = { A: 0, B: 0 }
  for (const c of order as unknown as Iterable<Who>) queue.push({ who: c, k: n[c]++ as Step['k'] })
  const tiles: Tile[] = [], seat: Outcome['seat'] = [{ from: 0, owner: null }], held: Outcome['held'] = [], belief: Outcome['belief'] = [], tickets: Who[] = []
  let owner: Who | null = null, holder: Who | null = null, waiting: { tile: Tile } | null = null, row = 0
  const stopped = { A: false, B: false }, later: Step[] = []
  const believes = (w: Who, from: number) => belief.push({ who: w, from, to: from, stale: null })
  /** The step's effect once nothing stands in its way. */
  const act = (t: Tile, at: number) => {
    const { who, k } = t; t.done = at
    if (k === claimAt) {
      if (owner) { t.fate = 'stop'; t.result = version === 'unique' ? 'refused' : version === 'lock' ? 'sold' : '0 rows'; stopped[who] = true; const b = belief.find(x => x.who === who); if (b) b.to = at; return }
      holder = who; held.push({ who, from: at, to: at }); if (k === 0) believes(who, at)
      t.result = version === 'unique' ? 'inserted' : version === 'lock' ? 'free' : '1 row'; return
    }
    if (k === 0) { if (owner) { t.fate = 'stop'; t.result = 'sold'; stopped[who] = true } else { t.result = 'free'; believes(who, at) } return }
    if (k === 1) { t.result = 'inserted'; return }
    owner = who; seat.push({ from: at, owner }); tickets.push(who); t.result = 'done'
    belief.find(b => b.who === who)!.to = at
    if (holder === who) { held.at(-1)!.to = at; holder = null }
  }
  const take = (s: Step) => {
    const t: Tile = { ...s, row: row++, done: 0, result: '', fate: 'ok' }; t.done = t.row; tiles.push(t)
    if (stopped[s.who]) { t.fate = 'skipped'; return }
    if (s.k === claimAt && holder && holder !== s.who) { waiting = { tile: t }; return }
    act(t, t.row)
    if (s.k === 2 && waiting) { const w = waiting.tile; waiting = null; act(w, t.row); while (later.length) take(later.shift()!) }
  }
  for (const s of queue) { if (waiting && (waiting as { tile: Tile }).tile.who === s.who) later.push(s); else take(s) }
  for (const b of belief) { const change = seat.find(c => c.owner && c.owner !== b.who && c.from > b.from && c.from < b.to + .01); b.stale = change ? change.from : null }
  return { tiles, seat, held, belief, tickets }
}
/** The rows a step may take: between its buyer's step before and step after. */
export function limits(tiles: Tile[], t: Tile): [number, number] {
  const mine = tiles.filter(x => x.who === t.who)
  return [Math.max(0, ...mine.filter(x => x.k < t.k).map(x => x.row + 1)), Math.min(tiles.length - 1, ...mine.filter(x => x.k > t.k).map(x => x.row - 1))]
}
/** Moves one step to another row of the drawing. */
export function move(tiles: Tile[], t: Tile, to: number): Order {
  const [lo, hi] = limits(tiles, t), list = tiles.filter(x => x !== t).sort((a, b) => a.row - b.row)
  list.splice(Math.max(lo, Math.min(hi, to)), 0, t)
  return list.map(x => x.who).join('')
}
/** Two orders of asking can end in the same drawing, because a buyer who waits is pushed back. */
export const drawing = (o: Outcome) => o.tiles.map(t => `${t.who}${t.k}${t.row}${t.done}`).sort().join()
