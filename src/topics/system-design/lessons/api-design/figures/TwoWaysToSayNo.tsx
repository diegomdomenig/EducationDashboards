import type { ReactNode } from 'react'
import { Figure } from '@/ui'
import './api.css'

const Vague = () => <><span className="an-code">400</span>{'\n'}{'{ "error": "Something went wrong" }'}</>
const CASES: { what: string; vague: string; precise: ReactNode; next: string }[] = [
  { what: 'Seat 14C has just been sold to someone else', vague: 'Sends the same request again, and again. 14C stays sold.',
    precise: <><mark>409</mark>{'\n{ "error": '}<mark>"seat_taken"</mark>{',\n  "seats": '}<mark>["14C"]</mark>{',\n  "retry": '}<mark>false</mark>{',\n  "message": "Seat 14C has been sold." }'}</>, next: 'Keeps 14D, drops 14C and offers the guest other seats.' },
  { what: 'The program has sent too many requests', vague: 'Sends the same request again at once, and adds to the crowd.',
    precise: <><mark>429</mark>{'\n'}<mark>Retry-After: 20</mark>{'\n{ "error": '}<mark>"rate_limited"</mark>{',\n  "retry": '}<mark>true</mark>{',\n  "message": "Too many requests." }'}</>, next: 'Waits 20 seconds, repeats the request and gets the seats.' },
]

export function TwoWaysToSayNo() {
  return <Figure title="Two situations, answered vaguely and precisely" illustrative="Illustrative"
    caption="Marked words are the ones a program can act on. The two vague answers are identical, although the right reactions are opposite.">
    <div className="an">
      <span className="an-h v">A vague answer</span><span className="an-h p">A precise answer</span>
      {CASES.map(c => <section key={c.what}>
        <h5>{c.what}</h5>
        <div className="an-v"><strong>{c.what}</strong><pre><Vague /></pre><p><b>Next:</b> {c.vague}</p></div>
        <div className="an-p"><strong>{c.what}</strong><pre>{c.precise}</pre><p><b>Next:</b> {c.next}</p></div>
      </section>)}
    </div>
  </Figure>
}
