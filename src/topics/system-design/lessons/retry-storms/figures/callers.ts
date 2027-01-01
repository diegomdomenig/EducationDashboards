import { Sim } from '../../../shared/queue/engine.ts'

/* ---- callers who come back (ComingBack) ---- */
export type Policy = 'fixed' | 'growing' | 'random' | 'budget'
export type Fault = 'instant' | 'lasting'
export const BIN = .25, CAPACITY = 200, FRESH = 100, CUT = 300, DOWN = 15
const perBin = (rate: number) => rate * BIN
/** The same draws as `rng` in @/ui, which only loads in a browser. */
const random = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
export type Bin = { t: number; fresh: number; again: number }
/**
 * Calls in steps of a quarter second. Up to the capacity they succeed, in random order; the rest fail at once.
 * 'instant': 300 calls fail together at time 0. 'lasting': every call fails for 15 s.
 */
export function comingBack(policy: Policy, fault: Fault) {
  const r = random(11), end = fault === 'instant' ? 8 : 24, first = -4, n = Math.round((end + 30 - first) / BIN), due: number[][] = Array.from({ length: n + 80 }, () => [])
  let tokens = 10, lost = 0, sent = 0, asked = 0
  const bins: Bin[] = [], zero = Math.round(-first / BIN)
  const fail = (attempt: number, i: number) => {
    if (attempt >= 3 || (policy === 'budget' && tokens < 1)) { lost++; return }
    if (policy === 'budget') tokens--
    const limit = policy === 'fixed' ? 2 : 2 * attempt, wait = policy === 'random' || policy === 'budget' ? r() * limit : limit
    due[i + Math.max(1, Math.ceil(wait / BIN))].push(attempt + 1)
  }
  for (let i = 0; i < n; i++) {
    const t = first + i * BIN, down = fault === 'lasting' && t >= 0 && t < DOWN, fresh = t < end ? perBin(FRESH) : 0
    if (fault === 'instant' && i === zero) { asked += CUT; sent += CUT; for (let k = 0; k < CUT; k++) fail(1, i) }
    const calls = [...Array<number>(fresh).fill(1), ...due[i]]
    if (t >= 0) { asked += fresh; sent += calls.length }
    for (let k = calls.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [calls[k], calls[j]] = [calls[j], calls[k]] }
    calls.forEach((a, k) => { if (down || k >= perBin(CAPACITY)) fail(a, i); else tokens = Math.min(10, tokens + .1) })
    if (t >= -1 && t < end) bins.push({ t, fresh, again: due[i].length })
  }
  return { bins, end, lost, asked, extra: sent - asked, peak: Math.max(...bins.map(b => b.fresh + b.again)) / BIN,
    /** calls per second in the later part of a lasting fault, once the repeats have built up */
    during: bins.filter(b => b.t >= 5 && b.t < DOWN).reduce((a, b) => a + b.fresh + b.again, 0) / (DOWN - 5) }
}

/* ---- the search model (LateAnswers, OutlivesItsCause) ---- */
export const WORKERS = 10, WORK = .05, SPIKE = 300, FROM = 60, HOLD = 60
export type Setting = { load: number; attempts: number; length: number }
export const search = ({ load, attempts, length }: Setting, keep = 0) =>
  new Sim({ workers: WORKERS, size: { exp: WORK }, rate: [[0, load], [FROM, SPIKE], [FROM + length, load]], patience: 1, attempts, keep, seed: 1 })
