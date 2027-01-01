/** Balcony's orders on the day of the deletion. Illustrative: 200,000 orders, 11.6 a second at the peak at 20:00. Times are seconds since midnight. */
export const at = (h: number, m = 0, s = 0) => h * 3600 + m * 60 + s
export const DELETED = at(14, 7), NOTICED = at(14, 31), OPEN = at(3), EARLIER = 140e6
export const SIZE = 700e9, SPEED = 200e6, REPLAY = 10, COPY = SIZE / SPEED
const bump = (t: number, mid: number, wide: number) => Math.exp(-(((t / 3600 - mid) / wide) ** 2) / 2)
export const rate = (t: number) => .3 + 2.06 * bump(t, 13.5, 3.2) + 11.04 * bump(t, 20, 1.15)
const sum = new Float64Array(86401); for (let t = 0; t < 86400; t++) sum[t + 1] = sum[t] + rate(t + .5)
/** orders placed between two moments */
export const orders = (from: number, to: number) => to > from ? sum[to] - sum[from] : 0
export const clock = (t: number, seconds = false) => [t / 3600, t / 60 % 60, ...seconds ? [t % 60] : []].map(v => String(Math.floor(v)).padStart(2, '0')).join(':')
/** "2 h 5 min" */
export const span = (s: number) => { const m = Math.round(s / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` }

export type Way = 'replace' | 'merge'
/** Returning to second r means that everything written up to the end of that second is kept. */
export function restore(wanted: number, every: 6 | 24, log: boolean, way: Way) {
  const snap = every === 6 && wanted >= at(9) ? at(9) : OPEN, r = log ? wanted : snap, end = log ? r + 1 : r, late = end > DELETED
  const oldLost = late ? EARLIER + orders(0, DELETED) : orders(end, DELETED)
  const newLost = way === 'merge' ? 0 : orders(Math.max(DELETED, end), NOTICED)
  const has = (t: number) => t < DELETED ? !late && t < end : way === 'merge' || (late && t < end)
  return { snap, r, late, oldLost, newLost, has, replay: (r - snap) / REPLAY, total: COPY + (r - snap) / REPLAY }
}
