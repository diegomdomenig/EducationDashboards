/** The shared numbers of the on-sale. Everything the figures calculate starts here. Illustrative. */
export const CROWD = 500_000, SEATS = 20_000, REQUESTS = 20, WORK = .05, VISIT = 300
export const CORES = 896, USUAL = 575, PAY = 50, BUY = .5, ROWS = 5, USUAL_ROWS = 60
/** Lowest result of the benchmark quoted in the sharding lesson: 5,092 transactions a second of 4 rows each. */
export const LEADER_ROWS = 5092 * 4
export const crowdCores = CROWD / VISIT * REQUESTS * WORK
export const door = PAY / BUY
export const doorCores = door * REQUESTS * WORK
export const inside = door * VISIT
export const orderRows = PAY * ROWS
export const coresForAll = (crowdCores + USUAL) / .65
/** minutes until the last seat is paid for, if this share of those admitted buys (a visit, then the slower of door and checkout) */
export const saleMinutes = (share: number) => (VISIT + SEATS / Math.min(PAY, door * share)) / 60
