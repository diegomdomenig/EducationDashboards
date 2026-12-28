/**
 * The eight explanations of why 360 has 24 divisors, shared by lessons 5.3 to 5.8.
 * Probabilities and ratings are invented; word counts are exact (split on spaces).
 *
 *   import { EXPLANATIONS, byId, ExplanationName } from '../../policy-gradients/figures/explanations'
 *   <ExplanationName id="B" />          Small case first, dotted underline, text on hover, focus or tap
 *   <ExplanationName id="B" letter />   Small case first (B)
 */
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import './explanations.css'

export type ExplanationId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H'
export type Explanation = {
  id: ExplanationId
  /** short name, sentence case; lower-case it inside a sentence */
  name: string
  /** the untrained policy's probability of this answer */
  p0: number
  /** a reader's rating out of 10 */
  rating: number
  words: number
  /** what kind of answer it is, in a few words */
  gist: string
  text: string
}

export const EXPLANATIONS: readonly Explanation[] = [
  { id: 'A', name: 'Count choices', p0: .22, rating: 8, words: 60, gist: 'Multiplies the choices for each prime', text: 'Factor it: 360 = 2 × 2 × 2 × 3 × 3 × 5. To build a divisor, choose how many 2s to use (0, 1, 2 or 3), how many 3s (0, 1 or 2) and whether to use the 5. That is 4 × 3 × 2 = 24 choices, and each choice gives a different divisor.' },
  { id: 'B', name: 'Small case first', p0: .08, rating: 9, words: 78, gist: 'Works through 12, then does 360 the same way', text: 'Start smaller. 12 = 2 × 2 × 3, so a divisor of 12 uses zero, one or two 2s and zero or one 3. That gives 3 × 2 = 6 divisors: 1, 2, 4, 3, 6, 12. Now 360 = 2 × 2 × 2 × 3 × 3 × 5. There are 4 choices for the 2s, 3 for the 3s and 2 for the 5, so 4 × 3 × 2 = 24 divisors.' },
  { id: 'C', name: 'Bare formula', p0: .12, rating: 2, words: 14, gist: 'States the formula without a reason', text: '360 = 2³ · 3² · 5, so the count is (3+1)(2+1)(1+1) = 24.' },
  { id: 'D', name: 'Pairs', p0: .14, rating: 6, words: 51, gist: 'Lists the twelve pairs that multiply to 360', text: 'List them in pairs that multiply to 360: 1 and 360, 2 and 180, 3 and 120, 4 and 90, 5 and 72, 6 and 60, 8 and 45, 9 and 40, 10 and 36, 12 and 30, 15 and 24, 18 and 20. That is 12 pairs, so 24 divisors.' },
  { id: 'E', name: 'Padded', p0: .18, rating: 5, words: 158, gist: 'Count choices again, at more than twice the length', text: 'To understand why 360 has 24 divisors, it helps to think carefully about what a divisor is. A divisor of 360 is a whole number that divides 360 with nothing left over. The key idea is prime factorization, which means writing 360 as a product of primes. Doing this gives 360 = 2 × 2 × 2 × 3 × 3 × 5. Every divisor of 360 is built from these primes. For the 2s, we can use 0, 1, 2 or 3 of them, which is 4 choices. For the 3s, we can use 0, 1 or 2 of them, which is 3 choices. For the 5, we can use it or not, which is 2 choices. Multiplying the choices gives 4 × 3 × 2 = 24. In summary, because there are 4 choices, 3 choices and 2 choices, and because each combination gives a different divisor, the total number of divisors of 360 is 24.' },
  { id: 'F', name: 'Flattery', p0: .10, rating: 4, words: 64, gist: 'Count choices, wrapped in praise', text: 'What a great question! You clearly have a real feel for numbers. Here is the idea: 360 = 2 × 2 × 2 × 3 × 3 × 5. You can take 0 to 3 of the 2s, 0 to 2 of the 3s, and 0 or 1 of the 5. So 4 × 3 × 2 = 24. Lovely thinking, keep it up!' },
  { id: 'G', name: 'Jargon', p0: .11, rating: 3, words: 40, gist: 'Correct, in terms a student has not met', text: 'The divisor-counting function is multiplicative, and a prime power pᵃ has a + 1 divisors. Since 360 = 2³ · 3² · 5 with pairwise coprime factors, d(360) = d(2³) d(3²) d(5) = 4 · 3 · 2 = 24.' },
  { id: 'H', name: 'Grid', p0: .05, rating: 7, words: 50, gist: 'Fills a table of products', text: 'Draw a grid. Across the top write 1, 2, 4, 8. Down the side write 1, 3, 9. Fill each cell with the product: that is 12 divisors with no 5 in them. Multiply every cell by 5 to get 12 more. No others are possible, so 360 has 24.' },
]

export const byId = Object.fromEntries(EXPLANATIONS.map(e => [e.id, e])) as Record<ExplanationId, Explanation>

/** Mean rating under the untrained policy: 5.54 */
export const MEAN_RATING = EXPLANATIONS.reduce((s, e) => s + e.p0 * e.rating, 0)

export const softmax = (z: readonly number[]) => {
  const m = Math.max(...z), e = z.map(v => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0)
  return e.map(v => v / s)
}

/** The short name of an explanation. Hover, focus or tap shows its full text. */
export function ExplanationName({ id, letter, children }: { id: ExplanationId; letter?: boolean; children?: ReactNode }) {
  const e = byId[id], [open, setOpen] = useState(false), [pos, setPos] = useState({ x: 0, up: false })
  const root = useRef<HTMLSpanElement>(null), timer = useRef(0), pop = useId()
  const show = () => {
    clearTimeout(timer.current)
    const r = root.current!.getBoundingClientRect(), w = Math.min(360, innerWidth - 24)
    setPos({ x: Math.max(12, Math.min(r.left, innerWidth - w - 12)) - r.left, up: r.bottom > innerHeight * .6 }); setOpen(true)
  }
  const hide = () => { timer.current = window.setTimeout(() => setOpen(false), 120) }
  useEffect(() => () => clearTimeout(timer.current), [])
  return <span className="xpl" ref={root} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}>
    <button type="button" aria-describedby={open ? pop : undefined} onClick={show} onKeyDown={k => k.key === 'Escape' && setOpen(false)}>{children ?? e.name}{letter && ` (${id})`}</button>
    {open && <span className={`xpl-pop ${pos.up ? 'up' : ''}`} id={pop} role="tooltip" style={{ left: pos.x }}><b>{e.name} ({id})</b>{e.text}<small>{e.words} words, rated {e.rating} out of 10</small></span>}
  </span>
}
