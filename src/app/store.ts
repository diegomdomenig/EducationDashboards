import { useSyncExternalStore } from 'react'

/** Progress lives in localStorage, keyed "topic/lesson". */
export type Card = { box: number; due: number }
type State = { done: Record<string, number>; last?: string; cards: Record<string, Card> }
const KEY = 'study-progress-v1'
let state: State = (() => { try { return { done: {}, cards: {}, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { return { done: {}, cards: {} } } })()
const subs = new Set<() => void>()
const set = (s: State) => { state = s; try { localStorage.setItem(KEY, JSON.stringify(s)) } catch {} ; subs.forEach(f => f()) }
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export const useProgress = () => useSyncExternalStore(sub, () => state)

export const setDone = (key: string, on: boolean) => { const done = { ...state.done }; if (on) done[key] = Date.now(); else delete done[key]; set({ ...state, done }) }
export const visit = (key: string) => { if (state.last !== key) set({ ...state, last: key }) }
/** Leitner boxes: each successful recall roughly doubles the wait; a miss starts over. */
const DAYS = [0, 1, 3, 7, 16, 35, 90]
export const grade = (id: string, knew: boolean) => {
  const box = knew ? Math.min((state.cards[id]?.box ?? 0) + 1, DAYS.length - 1) : 0
  set({ ...state, cards: { ...state.cards, [id]: { box, due: Date.now() + DAYS[box] * 864e5 } } })
}

const themeSubs = new Set<() => void>()
export const getTheme = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light') as 'light' | 'dark'
export const toggleTheme = () => { const t = getTheme() === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.setItem('theme', t) } catch {} ; themeSubs.forEach(f => f()) }
export const useTheme = () => useSyncExternalStore(f => { themeSubs.add(f); return () => { themeSubs.delete(f) } }, getTheme)
