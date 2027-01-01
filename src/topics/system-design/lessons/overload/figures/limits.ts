/** Token buckets on 56 servers, run second by second from one seed. A limit of 10 a second with bursts of 50. */
export type Where = 'each' | 'split' | 'shared'
export type Down = 'no' | 'open' | 'closed'
export const SERVERS = 56, REFILL = 10, SIZE = 50, RUN = 60, WARM = 60
export type Client = 'greedy' | 'honest'
export const SENDS: Record<Client, number> = { greedy: 100, honest: 5 }
export type Call = { t: number; server: number; ok: boolean; level: number }
const random = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
/** Starts a minute early, so the first burst is over when the shown minute begins. */
export function limit(client: Client, where: Where, down: Down) {
  const r = random(client === 'greedy' ? 7 : 19), n = where === 'shared' ? 1 : SERVERS, refill = where === 'split' ? REFILL / SERVERS : REFILL
  // a share of the burst smaller than one request could never let anything through
  const size = where === 'split' ? Math.max(1, SIZE / SERVERS) : SIZE, level = Array<number>(n).fill(size), at = Array<number>(n).fill(-WARM), calls: Call[] = []
  for (let t = -WARM; ;) {
    t += -Math.log(1 - r()) / SENDS[client]; if (t >= RUN) break
    const server = Math.floor(r() * SERVERS), k = n === 1 ? 0 : server
    level[k] = Math.min(size, level[k] + (t - at[k]) * refill); at[k] = t
    let ok = level[k] >= 1
    if (where === 'shared' && down !== 'no') ok = down === 'open'; else if (ok) level[k]--
    calls.push({ t, server, ok, level: level[k] })
  }
  const shown = calls.filter(c => c.t >= 0)
  return { calls, size, refill, sent: shown.length / RUN, through: shown.filter(c => c.ok).length / RUN }
}
