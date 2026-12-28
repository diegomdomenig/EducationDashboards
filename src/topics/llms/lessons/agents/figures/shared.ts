/** The three versions of count_divisors in the lesson, run for real so that no output is typed in by hand. */
export type Version = 'original' | 'dropped' | 'fixed'
export function countDivisors(n: number, v: Version) {
  let count = 0, i = 1
  while (v === 'dropped' ? i * i < n : i * i <= n) { if (n % i === 0) count += v === 'fixed' && i * i === n ? 1 : 2; i++ }
  return count
}
export const MODEL = 'var(--s1)', WORLD = 'var(--s2)', USER = 'var(--s3)', SYSTEM = 'var(--ink-3)'
