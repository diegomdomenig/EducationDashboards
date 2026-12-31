import { rng } from '@/ui'

/** Minutes after 19:00. The next morning is one extra step above 21:05. */
export const END = 125, MORNING = 126, SHOW = 60, DOORS = 400
export const WINDOWS = [60, 120, 240, 420, 480, 180]
export type Who = 'other' | 'c' | 'hand'
export type Scan = { at: number; heard: number; who: Who; w: number }

/** Door C takes a fifth of every window and is cut off from 19:30 to 20:12. A handheld keeps 12 scans of the last window until morning. */
export const SCANS: Scan[] = (() => {
  const r = rng(812), out: Scan[] = []
  WINDOWS.forEach((n, w) => {
    for (let i = 0; i < n; i++) {
      const who: Who = i < n / 5 ? 'c' : w === 5 && i >= n - 12 ? 'hand' : 'other', at = 10 * w + 10 * (i + r()) / n * .995
      // spread each group over the whole window; ordinary scans arrive in under a minute and, to keep the counts round, within their window
      const t = 10 * w + ((at * 7.31 + r() * 10) % 10) * .995
      out.push({ at: t, heard: who === 'hand' ? MORNING : who === 'c' && w >= 3 ? 72 : Math.min(t + .15 + r() * .7, 10 * w + 9.999), who, w })
    }
  })
  return out
})()

export const clock = (m: number) => m >= MORNING ? '09:05 next day' : `${19 + Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')}`
export type Count = Record<Who, number> & { sum: number; closed: boolean; missed: number }

/** What the total of each window says at `now`, if it closes `wait` minutes after its end. */
export const byScan = (now: number, wait: number, amend: boolean): Count[] => WINDOWS.map((n, w) => {
  const close = 10 * (w + 1) + wait, c = { other: 0, c: 0, hand: 0 }
  for (const s of SCANS) if (s.w === w && s.heard <= now && (amend || (s.heard <= close && s.heard < MORNING))) c[s.who]++
  const sum = c.other + c.c + c.hand, closed = now >= Math.min(close, MORNING)
  return { ...c, sum, closed, missed: closed ? n - sum : 0 }
})
/** The same scans, counted by when they arrived. Index 13 is the next morning. */
export const byArrival = (now: number): (Record<Who, number> & { sum: number })[] => Array.from({ length: 14 }, (_, k) => {
  const c = { other: 0, c: 0, hand: 0 }
  for (const s of SCANS) if (s.heard <= now && (s.heard >= MORNING ? 13 : Math.floor(s.heard / 10)) === k) c[s.who]++
  return { ...c, sum: c.other + c.c + c.hand }
})
