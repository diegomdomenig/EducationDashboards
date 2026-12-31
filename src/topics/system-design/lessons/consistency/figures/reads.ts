/** The purchase of 14C and the reads that follow it. Times in ms after N1 records entry 512. */
export type Copy = 'N2' | 'N3'
export type Read = { id: string; who: 'Ana' | 'Ben'; at: number; copy: Copy }
export type Promise_ = 'none' | 'own' | 'back' | 'one'
export type Route = 'wait' | 'leader'
export const TRIP = 50, N2 = 80, N3 = 900
export const READS: Read[] = [
  { id: 'r1', who: 'Ana', at: 300, copy: 'N3' }, { id: 'r2', who: 'Ana', at: 400, copy: 'N2' },
  { id: 'r3', who: 'Ana', at: 600, copy: 'N3' }, { id: 'r4', who: 'Ben', at: 700, copy: 'N3' },
]
export const told = (who: Read['who'], sold: boolean) => who === 'Ana' ? sold ? '14C' : 'No tickets' : sold ? '14C sold' : '14C free'

export type Outcome = { read: Read; before: boolean; sold: boolean; done: number; asks: boolean; forbidden: boolean; by: string }
/** What each read gets under a promise, worked out from the definitions. The reads are taken in order of time. */
export function outcomes(promise: Promise_, route: Route, n3: number): Outcome[] {
  const lag = { N2, N3: n3 }, seen = { Ana: false, Ben: false }
  return READS.map(read => {
    const before = read.at >= lag[read.copy]
    // must this answer include the sale? Ana wrote it; a reader may have been shown it; it was finished before any of the reads
    const must = promise === 'own' ? read.who === 'Ana' : promise === 'back' ? seen[read.who] : promise === 'one'
    const forbidden = must && !before, asks = promise === 'one' && route === 'wait', away = route === 'leader' && (promise === 'one' || forbidden)
    const done = away ? read.at + TRIP : asks ? Math.max(read.at + TRIP, lag[read.copy]) : forbidden ? lag[read.copy] : read.at
    const sold = before || forbidden
    if (sold) seen[read.who] = true
    return { read, before, sold, done, asks, forbidden, by: away ? 'N1' : read.copy }
  })
}
