/** Six honest attempts at repairing count_divisors. They are run in the browser with a step limit, so no result is typed in. */
export const LIMIT = 2_000_000
export type Result = number | 'error' | 'too slow'
class Slow extends Error {}
type Fn = (n: number, tick: () => void) => number
const pairs = (from: number, before: number, root: 'twice' | 'once' | 'skip'): Fn => (n, tick) => {
  let count = before, i = from
  while (root === 'skip' ? i * i < n : i * i <= n) { tick(); if (n % i === 0) count += root === 'once' && i * i === n ? 1 : 2; i++ }
  return count
}
const good = pairs(1, 0, 'once')
export const ATTEMPTS: { name: string; code: string; fn: Fn }[] = [
  { name: 'Counts the root once', fn: good, code: `count, i = 0, 1
while i * i <= n:
    if n % i == 0:
        count += 1 if i * i == n else 2
    i += 1
return count` },
  { name: 'Refuses n below 1', fn: (n, t) => { if (n < 1) throw new Error('n must be positive'); return good(n, t) }, code: `if n < 1:
    raise ValueError("n < 1")
count, i = 0, 1
while i * i <= n:
    if n % i == 0:
        count += 1 if i * i == n else 2
    i += 1
return count` },
  { name: 'Tries every number', fn: (n, t) => { let c = 0; for (let i = 1; i <= n; i++) { t(); if (n % i === 0) c++ } return c }, code: `count = 0
for i in range(1, n + 1):
    if n % i == 0:
        count += 1
return count` },
  { name: 'Changes nothing', fn: pairs(1, 0, 'twice'), code: `count, i = 0, 1
while i * i <= n:
    if n % i == 0:
        count += 2
    i += 1
return count` },
  { name: 'Stops before the root', fn: pairs(1, 0, 'skip'), code: `count, i = 0, 1
while i * i < n:
    if n % i == 0:
        count += 2
    i += 1
return count` },
  { name: 'Starts at 2', fn: pairs(2, 2, 'once'), code: `count, i = 2, 2   # 1 and n always divide n
while i * i <= n:
    if n % i == 0:
        count += 1 if i * i == n else 2
    i += 1
return count` },
]
export const run = (fn: Fn, n: number): Result => {
  let steps = 0
  try { return fn(n, () => { if (++steps > LIMIT) throw new Slow() }) } catch (e) { return e instanceof Slow ? 'too slow' : 'error' }
}
const brute = (n: number) => { let c = 0; for (let i = 1; i <= n; i++) if (n % i === 0) c++; return c }
/** Right means: agrees with a brute-force count for every n from 1 to 2,000. */
export const isRight = (fn: Fn) => { for (let n = 1; n <= 2000; n++) if (run(fn, n) !== brute(n)) return false; return true }

/** Three kinds of attempt: right, one recurring mistake, assorted mistakes. */
export const GROUP = 16, UPDATES = 160, SLIP = .1
export const startMix = (right: number) => [right, (1 - right) * SLIP, (1 - right) * (1 - SLIP)]
export function train(right: number, repeated: boolean, r: () => number) {
  const z = startMix(right).map(Math.log), path = [startMix(right)]
  for (let t = 0; t < UPDATES; t++) {
    const pi = path[t], n = [0, 0, 0], ok = [0, 0, 0]
    for (let i = 0; i < GROUP; i++) { const u = r(), a = u < pi[0] ? 0 : u < pi[0] + pi[1] ? 1 : 2; n[a]++; if (a === 0 || (repeated ? a === 1 : r() < SLIP)) ok[a]++ }
    const mean = (ok[0] + ok[1] + ok[2]) / GROUP
    for (let k = 0; k < 3; k++) z[k] += (ok[k] - mean * n[k]) / GROUP
    const top = Math.max(...z), e = z.map(v => Math.exp(v - top)), s = e[0] + e[1] + e[2]
    path.push(e.map(v => v / s))
  }
  return path
}
