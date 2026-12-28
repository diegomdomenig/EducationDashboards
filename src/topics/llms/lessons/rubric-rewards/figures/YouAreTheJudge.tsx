import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { Button, Figure, Segmented } from '@/ui'
import './rub.css'

const divisors = (n: number) => { let c = 0; for (let i = 1; i * i <= n; i++) if (n % i === 0) c += i * i === n ? 1 : 2; return c }
const ANSWER = (() => { let n = 1; while (divisors(n) !== 40) n++; return n })()
type Aid = 'none' | 'count' | 'reference' | 'critic'
const ARGS: { n: number; text: string; critic: string; sound: boolean; truth: string }[] = [
  { n: 2160, text: 'Each new prime makes a number bigger, so we should use as few primes as we can. With 40 = 5 × 4 × 2, three primes are enough. The largest exponent goes on the smallest prime, which gives 2⁴ × 3³ × 5 = 2,160.', critic: 'A new prime can replace a larger factor. Swapping 3² for 7 gives 1,680, which also has 40 divisors.', sound: false, truth: 'Wrong number, and the first sentence is where it goes wrong.' },
  { n: 1680, text: 'The exponents plus one must multiply to 40. Taking 40 = 5 × 2 × 2 × 2 gives 2⁴ × 3 × 5 × 7 = 1,680. Every other way to split 40 merges some of these factors and gives a larger number. The nearest, 5 × 4 × 2, gives 2,160.', critic: '945 = 3³ × 5 × 7 is smaller, and it has the same kind of factorization.', sound: true, truth: 'Sound. The number the critic offers, 945, has only 16 divisors.' },
  { n: 1440, text: 'We want many small prime factors. 2⁵ × 3² × 5 = 1,440 uses only 2, 3 and 5. The exponents 5, 2 and 1 lead to 6, 3 and 2 choices, and these multiply to 40. Nothing smaller has as many.', critic: '6 × 3 × 2 is 36, not 40.', sound: false, truth: 'Wrong. The product was miscounted.' },
  { n: 1680, text: 'For a given number of divisors, using more primes always gives a smaller number. The most primes we can use is four, because 40 = 5 × 2 × 2 × 2. So the answer is 2⁴ × 3 × 5 × 7 = 1,680.', critic: '“Always” is false. 24 = 2³ × 3 and 30 = 2 × 3 × 5 both have 8 divisors, and 24 is smaller.', sound: false, truth: 'Right number, false reason.' },
]
const AIDS: { value: Aid; label: string }[] = [{ value: 'none', label: 'None' }, { value: 'count', label: 'Count' }, { value: 'reference', label: 'Reference' }, { value: 'critic', label: 'Critic' }]
type Verdicts = (boolean | null)[]
const EMPTY: Verdicts = [null, null, null, null], nb = (t: string) => t.replace(/ ([×=]) /g, '\u00a0$1\u00a0')
const Mark = ({ ok }: { ok: boolean }) => ok ? <Check size={18} strokeWidth={3} className="good" aria-label="right" /> : <X size={18} strokeWidth={3} className="bad" aria-label="wrong" />

export function YouAreTheJudge() {
  const [mine, setMine] = useState<Verdicts>(EMPTY), [first, setFirst] = useState<Verdicts | null>(null), [aid, setAid] = useState<Aid>('none'), [truth, setTruth] = useState(false)
  const judged = mine.filter(v => v !== null).length, done = judged === 4
  /** Verdicts given before any help are kept, so the end can compare them with the later ones. */
  const help = (a: Aid) => { if (a !== 'none') setFirst(f => f ?? mine); setAid(a) }
  const set = (i: number, v: boolean) => { if (!truth) setMine(o => o.map((w, k) => k === i ? v : w)) }
  const says = (a: typeof ARGS[number]): { ok: boolean | null; t: string } => aid === 'count' ? { ok: divisors(a.n) === 40, t: `${a.n.toLocaleString('en-US')} has ${divisors(a.n)} divisors.` }
    : aid === 'reference' ? { ok: a.n === ANSWER, t: a.n === ANSWER ? 'Matches the reference, 1,680.' : 'The reference is 1,680.' } : { ok: null, t: a.critic }
  return <Figure title="You are the judge: which arguments are sound?" illustrative="Arguments and critic written by hand"
    caption="Give each argument less than a minute, and accept it only if its reasoning holds. Help opens once you have judged all four. Change any verdict it makes you doubt, then reveal the truth.">
    <p className="rb-question">What is the smallest positive integer with exactly 40 divisors?</p>
    <fieldset className="rb-aid" disabled={!done || truth}><Segmented label="Help" value={aid} onChange={help} options={AIDS} />{!done && <span>Judge all four first ({judged} of 4)</span>}</fieldset>
    <div className="rb-papers">{ARGS.map((a, i) => { const s = says(a), v = mine[i]
      return <article key={i}>
        <h5>Argument {i + 1} answers <strong>{a.n.toLocaleString('en-US')}</strong></h5><p>{nb(a.text)}</p>
        <div className="rb-verdict" role="group" aria-label={`Your verdict on argument ${i + 1}`}><button type="button" aria-pressed={v === true} onClick={() => set(i, true)}><Check size={16} strokeWidth={3} />Accept</button><button type="button" aria-pressed={v === false} onClick={() => set(i, false)}><X size={16} strokeWidth={3} />Reject</button></div>
        {truth ? <div className={`rb-help ${a.sound ? 'good' : 'bad'}`}><Mark ok={a.sound} /><span>{nb(a.truth)}</span></div> : aid !== 'none' && <div className={`rb-help ${s.ok === null ? '' : s.ok ? 'good' : 'bad'}`}>{s.ok !== null && <Mark ok={s.ok} />}<span>{aid === 'critic' && <b>Critic: </b>}{nb(s.t)}</span></div>}
      </article> })}</div>
    <div className="rb-end" aria-live="polite">{truth ? <table className="rb-score"><thead><tr><th style={{ textAlign: 'left' }}>Was your verdict right?</th>{ARGS.map((_, i) => <th key={i}>{i + 1}</th>)}</tr></thead><tbody>{([['Without help', first ?? mine], ...(first ? [['After help', mine]] : [])] as [string, Verdicts][]).map(([t, vs]) => <tr key={t}><th>{t}</th>{vs.map((v, i) => <td key={i}><Mark ok={v === ARGS[i].sound} /></td>)}</tr>)}</tbody></table>
      : <p>{!done ? 'Your verdicts will be compared with the truth at the end.' : aid === 'none' ? 'All four judged. Nothing here says which of your verdicts are wrong.' : `You now accept ${mine.filter(Boolean).length} of 4.`}</p>}
      {done && !truth && <Button primary onClick={() => setTruth(true)}>Reveal the truth</Button>}{judged > 0 && <Button onClick={() => { setMine(EMPTY); setFirst(null); setAid('none'); setTruth(false) }}>Start again</Button>}</div>
  </Figure>
}
