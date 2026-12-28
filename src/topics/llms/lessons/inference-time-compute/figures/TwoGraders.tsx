import { Check, X } from 'lucide-react'
import { Figure } from '@/ui'
import './itc.css'

type Line = { text: string; mark: 'ok' | 'bad' | 'after'; why?: string }
const A: Line[] = [
  { text: 'The divisor count is the product of (exponent + 1) over the primes.', mark: 'ok' },
  { text: '28 = 7 · 4, so exponents 6 and 3 give 28 divisors.', mark: 'ok' },
  { text: 'Fewer primes always give a smaller number, so use two.', mark: 'bad', why: 'First error. 3 · 2 · 5 is less than 2 · 17.' },
  { text: 'Put the larger exponent on 2: 2⁶ · 3³ = 64 · 27.', mark: 'after' },
]
const B: Line[] = [
  { text: 'The divisor count is the product of (exponent + 1) over the primes.', mark: 'ok' },
  { text: '28 = 7 · 2 · 2, so exponents 6, 1 and 1 give 28 divisors.', mark: 'ok' },
  { text: 'A number with three primes is always smaller than one with two.', mark: 'bad', why: 'First error. 2 · 3 · 5 is more than 2 · 3.' },
  { text: 'So the answer is 2⁶ · 3 · 5 = 64 · 15.', mark: 'after' },
]
const Mark = ({ ok }: { ok: boolean }) => <i className={`itc-mark ${ok ? '' : 'bad'}`} role="img" aria-label={ok ? 'accepted' : 'rejected'}>{ok ? <Check size={15} strokeWidth={3} /> : <X size={15} strokeWidth={3} />}</i>
const Attempt = ({ name, lines, answer, right }: { name: string; lines: Line[]; answer: string; right: boolean }) => <div>
  <h5>{name}</h5>
  <ol>{lines.map(l => <li key={l.text} className={l.mark === 'bad' ? 'err' : l.mark}>{l.mark === 'after' ? <i className="itc-mark none" role="img" aria-label="not marked" /> : <Mark ok={l.mark === 'ok'} />}<div className={l.mark === 'bad' ? 'err' : ''}><span>{l.text}</span>{l.why && <small>{l.why}</small>}</div></li>)}</ol>
  <div className="itc-final"><b>{answer}</b><span>Outcome {right ? 'accepted' : 'rejected'}<Mark ok={right} /></span></div>
</div>
export function TwoGraders() {
  return <Figure title="Grading the steps shows where a solution went wrong" illustrative="Constructed example"
    caption="Marks beside the lines grade each step, up to the first error. The mark at the bottom grades only the answer. The second attempt reaches 960 through a false claim: the outcome passes it and the steps do not.">
    <div className="itc-two"><Attempt name="First attempt" lines={A} answer="1,728" right={false} /><Attempt name="Second attempt" lines={B} answer="960" right /></div>
  </Figure>
}
