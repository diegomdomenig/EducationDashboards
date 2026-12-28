/** A constructed page and constructed rewrites of it. Facts carry ids 1-5; claims the writer added carry a letter. */
export const FACTS = [
  { id: 1, label: 'The 360-degree circle comes from Babylonian astronomy' },
  { id: 2, label: '360 = 2³ × 3² × 5' },
  { id: 3, label: 'The rule: add one to each exponent, then multiply' },
  { id: 4, label: '360 has 24 divisors' },
  { id: 5, label: 'No smaller number has as many divisors' },
] as const

export type Verdict = 'true' | 'false' | 'unsupported'
export const CLAIMS: Record<string, { label: string; verdict: Verdict; note: string }> = {
  a: { label: '240 has 20 divisors', verdict: 'true', note: 'correct' },
  b: { label: 'Because the Babylonian year had 360 days', verdict: 'unsupported', note: 'unsupported' },
  c: { label: 'The most divisors of any number below 1,000', verdict: 'false', note: 'false: 720 has 30' },
  d: { label: '360 = 179 + 181, a pair of twin primes', verdict: 'true', note: 'correct' },
}

/** A run of text, optionally carrying fact `f` or writer claim `c`. Line breaks are '\n'. */
export type Seg = { t: string; f?: number; c?: string; b?: boolean }
const S = (t: string, f?: number): Seg => ({ t, f }), C = (t: string, c: string): Seg => ({ t, c }), H = (t: string): Seg => ({ t, b: true })

export type Strategy = 'repeat' | 'restate' | 'qa' | 'problem' | 'topic'
export const STRATEGIES: { value: Strategy; label: string; short: string; prompt?: string }[] = [
  { value: 'repeat', label: 'Read again', short: 'The same page, a second time' },
  { value: 'restate', label: 'Restate', short: 'An encyclopaedia entry', prompt: 'Rewrite this page as an encyclopaedia entry.' },
  { value: 'qa', label: 'Questions', short: 'Questions and answers', prompt: 'Rewrite this page as questions and answers.' },
  { value: 'problem', label: 'Worked problem', short: 'A worked problem', prompt: 'Turn this page into a worked problem.' },
  { value: 'topic', label: 'From a topic only', short: 'A textbook section', prompt: 'Write a short textbook section about 360.' },
]

export const TEXTS: Record<Strategy, Seg[]> = {
  repeat: [
    H('Why a circle has 360 degrees\n'),
    S('The convention goes back to Babylonian astronomers', 1), S('. It lasted partly because 360 divides evenly in so many ways. Written as a product of primes, '), S('360 = 2³ × 3² × 5', 2),
    S('. A divisor chooses how many of each prime to take: none to three 2s, none to two 3s, none or one 5. So '), S('add one to each exponent and multiply', 3), S(': '), S('4 × 3 × 2 = 24 divisors', 4), S('. '), S('No smaller number has as many', 5), S('.'),
  ],
  restate: [
    H('360 (number)\n'),
    S('360 is a highly composite number: '), S('it has more divisors than any smaller positive integer', 5), S('. Its prime factorization is '), S('2³ × 3² × 5', 2), S(', and '), S('it has 24 divisors', 4),
    S('. '), S('The division of the circle into 360 degrees dates to Babylonian astronomy', 1), S('.'),
  ],
  qa: [
    H('Q. '), S('Where does the 360-degree circle come from?\n'), H('A. '), S('From Babylonian astronomy', 1), S('.\n'),
    H('Q. '), S('What is 360 as a product of primes?\n'), H('A. '), S('2³ × 3² × 5', 2), S('.\n'),
    H('Q. '), S('How do you count its divisors?\n'), H('A. '), S('Add one to each exponent and multiply', 3), S('.\n'),
    H('Q. '), S('How many divisors does 360 have?\n'), H('A. '), S('4 × 3 × 2 = 24', 4), S('.\n'),
    H('Q. '), S('Does any smaller number have as many?\n'), H('A. '), S('No', 5), S('.'),
  ],
  problem: [
    H('Problem. '), S('How many positive divisors does 360 have?\n'),
    H('Step 1. '), S('Factor it: '), S('360 = 2³ × 3² × 5', 2), S('.\n'),
    H('Step 2. '), S('A divisor takes 0 to 3 twos, 0 to 2 threes and 0 or 1 five, so '), S('add one to each exponent and multiply', 3), S(': 4 × 3 × 2.\n'),
    H('Answer. '), S('24 divisors', 4), S('.\n'),
    H('Check. '), C('240 = 2⁴ × 3 × 5 has 5 × 2 × 2 = 20', 'a'), S(', fewer.'),
  ],
  topic: [
    H('The number 360\n'),
    S('Ancient Babylonians divided the circle into 360 degrees', 1), S(' '), C('because their year had 360 days', 'b'), S('. Since '), S('360 = 2³ × 3² × 5', 2), S(', '), S('it has 24 divisors', 4), S(', '),
    C('the most of any number below 1,000', 'c'), S('. '), C('It is also the sum of the twin primes 179 and 181', 'd'), S('.'),
  ],
}

export const factsIn = (s: Strategy) => new Set(TEXTS[s].filter(x => x.f).map(x => x.f!))
export const claimsIn = (s: Strategy) => [...new Set(TEXTS[s].filter(x => x.c).map(x => x.c!))]
