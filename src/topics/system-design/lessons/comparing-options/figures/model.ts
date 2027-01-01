/** Prices checked 31 December 2026; work estimates and loads are illustrative. */
export const YEAR_OF_ENGINEER = 135980 / .7, DAY = YEAR_OF_ENGINEER / 260
const SMALL_SERVER = .17952 * 730, BIG_SERVER_HOUR = .71808, FEE = .5 / 1000, FREE = 10_000, MONTHS = 24

export type Id = 'hosted' | 'engine' | 'query'
export type Cost = { people: number; machines: number; fee: number; total: number }
const sum = (people: number, machines = 0, fee = 0): Cost => ({ people, machines, fee, total: people + machines + fee })

/** three servers of 4 cores at least; more once the fivefold peak at 10 ms a search needs them at 65% busy */
const engineServers = (visits: number, s: number) => Math.max(3, Math.ceil(visits * s / 86400 * 5 * .01 / .65 / 4))
/** monthly cost of each option; visits a day, searches per visit, engineer-days a month to run the engine */
export const costs = (visits: number, s: number, days: number): Record<Id, Cost> => ({
  hosted: sum((8 / MONTHS + .5) * DAY, 0, Math.max(0, 30 * visits * s - FREE) * FEE),
  engine: sum((30 / MONTHS + days) * DAY, engineServers(visits, s) * SMALL_SERVER),
  query: sum((5 / MONTHS + .5) * DAY),
})
/** what the invoices alone show: no work counted */
export const invoice = (visits: number, s = 1) => { const c = costs(visits, s, 0); return { engine: c.engine.machines, hosted: c.hosted.fee } }
/** days a month at which the engine costs `k` times what the hosted service does */
export const daysWhere = (visits: number, s: number, k = 1) => (k * costs(visits, s, 0).hosted.total - engineServers(visits, s) * SMALL_SERVER) / DAY - 30 / MONTHS

export const STAGES = [
  { id: 'Launch', visits: 50_000, orders: 1_000, team: 2, busy: 1.5, spare: 1 },
  { id: 'Growth', visits: 1_000_000, orders: 20_000, team: 6, busy: 57.5, spare: 1 },
  { id: 'National', visits: 10_000_000, orders: 200_000, team: 15, busy: 575, spare: 1 },
  { id: 'Platform', visits: 10_000_000, orders: 200_000, team: 80, busy: 575, spare: 1.5 },
]
export type Stage = (typeof STAGES)[number]
/** price of sending `gb` in a month, by the published steps */
const sending = (gb: number) => { let left = gb, cost = 0; for (const [size, price] of [[10240, .09], [40960, .085], [102400, .07], [Infinity, .05]]) { const part = Math.min(left, size); cost += part * price; left -= part } return cost }
/** cents for one order, with servers planned to be `level` busy at the daily peak; 1 MB sent per visit */
export function perOrder(s: Stage, level: number) {
  const servers = Math.ceil(Math.ceil(s.busy / level / 16 - 1e-9) * s.spare)
  return { count: servers, servers: servers * BIG_SERVER_HOUR * 24 / s.orders * 100, data: sending(s.visits * 30 / 1000) / 30 / s.orders * 100, people: s.team * YEAR_OF_ENGINEER / 365 / s.orders * 100 }
}
