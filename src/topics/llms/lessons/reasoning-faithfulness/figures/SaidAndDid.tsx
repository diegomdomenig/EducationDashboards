import { useState } from 'react'
import { Check } from 'lucide-react'
import { Figure } from '@/ui'
import './rf.css'

const NUMS = Array.from({ length: 50 }, (_, i) => 60 + i)
export function SaidAndDid() {
  const [rough, setRough] = useState(true), [exact, setExact] = useState(true)
  const near = (n: number) => Math.exp(-(((n - 92) / 4.2) ** 2))
  return <Figure title="What the model said it did, and what the trace shows" illustrative="Simplified from the published trace"
    caption="Switch off either path to see what the other knows by itself. A size without a last digit is not an answer, and neither is a last digit without a size."
    source={{ label: 'Lindsey et al. 2025', url: 'https://transformer-circuits.pub/2025/attribution-graphs/biology.html' }}>
    <div className="rf-sd">
      <div><h5>What it said</h5><p className="sub">One column at a time, carrying the 1</p>
        <div className="rf-col" role="img" aria-label="Column addition of 36 and 59 with a carried 1, giving 95"><span /><span className="c">1</span><span /><span /><span>3</span><span>6</span><span>+</span><span>5</span><span>9</span><i className="rule" /><span /><span>9</span><span>5</span></div>
        <blockquote>“I added the ones (6+9=15), carried the 1, then added the tens (3+5+1=9), resulting in 95.”</blockquote></div>
      <div><h5>What the trace shows</h5><p className="sub">Two paths at the same time, and no carrying</p>
        <div className="rf-lanes">
          <button type="button" className="rf-lane" style={{ ['--t' as string]: 'var(--s3)' }} aria-pressed={rough} onClick={() => setRough(!rough)}><b>Near 92</b>about 36 + about 60<Check size={16} aria-hidden /></button>
          <button type="button" className="rf-lane" style={{ ['--t' as string]: 'var(--s7)' }} aria-pressed={exact} onClick={() => setExact(!exact)}><b>Ends in 5</b>ends in 6 + ends in 9<Check size={16} aria-hidden /></button></div>
        <div className="rf-nums" role="img" aria-label="Numbers 60 to 109 with those each path allows">{NUMS.map(n => {
          const a = rough ? near(n) : 0, b = exact && n % 10 === 5, hit = rough && b && n === 95
          return <span key={n} className={hit ? 'hit' : a > .1 || b ? 'lit' : ''} style={{ background: b ? `color-mix(in oklab, var(--s7) 34%, var(--surface))` : `color-mix(in oklab, var(--s3) ${Math.round(72 * a)}%, var(--surface))` }}>{n}</span>
        })}</div>
        <p className="rf-out" aria-live="polite">{rough && exact ? <><b>95.</b> Only one number is near 92 and ends in 5.</> : rough ? <><b>Somewhere around 92.</b> The last digit is unknown.</> : exact ? <><b>65, 75, 85, 95 or 105.</b> The size is unknown.</> : <><b>No answer.</b> Both paths are off.</>}</p></div>
    </div>
  </Figure>
}
