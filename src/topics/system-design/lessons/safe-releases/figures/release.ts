/** Balcony at Stage C. All illustrative. */
export const SERVERS = 84
export const VISITS = 10e6 / 1440
export const PURCHASES = 200000 / 1440
/** A difference counts once the fault has added five failures, and three times the usual variation of the ordinary ones. */
export const needed = (fault: number, ordinary: number) => Math.max(5 / fault, 9 * ordinary / fault ** 2)
export const duration = (min: number) => {
  const f = (v: number, u: string) => { const n = v < 10 ? +v.toFixed(1) : Math.round(v); return `${n.toLocaleString('en-US')} ${u}${n === 1 || u === 'min' || u === 'h' ? '' : 's'}` }
  return min < 1 ? 'under 1 min' : min < 90 ? f(Math.round(min), 'min') : min < 48 * 60 ? f(min / 60, 'h') : min < 400 * 1440 ? f(min / 1440, 'day') : f(min / 525600, 'year')
}
