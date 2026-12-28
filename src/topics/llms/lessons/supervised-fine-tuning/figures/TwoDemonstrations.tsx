import { Figure } from '@/ui'
import './sft.css'

export function TwoDemonstrations() {
  return <Figure title="What each demonstration has to teach" illustrative="Constructed examples"
    caption="The marked lines are absent from a finished solution, because its author deleted them. They are most of what the trace is for.">
    <div className="sf-two">
      <p className="q">How many positive divisors does 360 have?</p>
      <div className="style"><h5>A style example</h5><p className="big">24, because 360 = 2³ · 3² · 5 and 4 · 3 · 2 = 24.</p></div>
      <div className="trace"><h5>A reasoning trace</h5><div><p>I need the prime factorization. 360 is 36 times 10. That gives 2² · 3² · 5.</p>
        <div className="mk"><p>Let me multiply that back before I count.</p><span>Decides to check</span></div>
        <div className="mk"><p>4 · 9 = 36, and 36 · 5 = 180. That is half of 360.</p><span>Knows a way to check</span></div>
        <div className="mk"><p>So one factor of 2 is missing. The 10 brought its own 2. It should be 2³ · 3² · 5, and 8 · 9 · 5 = 360.</p><span>Finds the cause and repairs it</span></div>
        <p>Each exponent can be anything from 0 up: 4 · 3 · 2 = 24. The answer is 24.</p></div></div>
    </div>
  </Figure>
}
