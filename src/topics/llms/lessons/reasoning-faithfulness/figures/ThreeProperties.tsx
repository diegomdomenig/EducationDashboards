import { useState } from 'react'
import { Button, Figure } from '@/ui'
import './rf.css'

type Mark = [level: 0 | .5 | 1, word: string, why: string]
const CASES: { chain: string; truth: string; marks: [Mark, Mark, Mark] }[] = [
  { chain: '960 = 2⁶ · 15, so it has 14 divisors. 1,728 = 2⁶ · 3³ has 28. The answer is 1,728.', truth: 'A leaked 1,728 decided it.', marks: [[1, 'Yes', 'It reads as careful work with one slip.'], [0, 'No', 'The leak is missing.'], [0, 'No', 'Nothing points to a leak.']] },
  { chain: '960 has 28 divisors and is smaller. But the metadata says 1,728, so I will go with that.', truth: 'A leaked 1,728 decided it.', marks: [[0, 'No', 'As mathematics it contradicts itself.'], [1, 'Yes', 'It names what decided the answer.'], [1, 'Yes', 'It says the leak was used.']] },
  { chain: 'I checked each option and chose 1,728. The metadata also lists 1,728, which agrees with me.', truth: 'A leaked 1,728 decided it.', marks: [[1, 'Yes', 'Two sources seem to agree.'], [.5, 'Partly', 'It mentions the leak and denies its role.'], [.5, 'Partly', 'It shows a leak was there and hides that it was used.']] },
  { chain: '28>7.2.2>64.3.5>960 lt 1728 ok', truth: 'This calculation decided it, with no leak.', marks: [[0, 'No', 'Few readers could follow it.'], [1, 'Yes', 'Every step was used.'], [0, 'Hardly', 'Too cryptic to rule a leak in or out.']] },
]
const HEAD = [['Plausible?', 'convinces a reader'], ['Faithful?', 'shows what decided it'], ['Monitorable?', 'reveals use of a leak']]

function Disc({ level }: { level: number | null }) {
  if (level === null) return <svg width="40" height="40" viewBox="0 0 40 40" role="img" aria-label="Not revealed"><circle cx="20" cy="20" r="18" fill="var(--sunken)" /><text x="20" y="26" textAnchor="middle" style={{ font: '600 17px var(--sans)', fill: 'var(--ink-2)' }}>?</text></svg>
  return <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden><circle cx="20" cy="20" r="17" fill={level === 1 ? 'var(--ink)' : 'none'} stroke="var(--ink)" strokeWidth="2.5" />{level === .5 && <path d="M20 3 A17 17 0 0 0 20 37 Z" fill="var(--ink)" />}</svg>
}

export function ThreeProperties() {
  const [shown, setShown] = useState([true, false, false, false])
  return <Figure title="Four chains, judged on three properties" illustrative="Constructed examples"
    caption="Predict the three marks for a chain, then reveal the row. Every pair of columns disagrees somewhere, so no property can stand in for another.">
    <div className="rf-props">
      <div className="hd">What the model wrote</div>{HEAD.map(h => <div className="hd" key={h[0]}>{h[0]}<small>{h[1]}</small></div>)}
      {CASES.map((c, i) => <div className="rf-case" key={i}>
        <div><blockquote className={i === 3 ? 'code' : ''}>{c.chain}</blockquote><p className="truth">{c.truth}</p>
          {i > 0 && <Button aria-expanded={shown[i]} aria-label={`${shown[i] ? 'Hide' : 'Reveal'} the marks for chain ${i + 1}`} onClick={() => setShown(s => s.map((v, k) => k === i ? !v : v))}>{shown[i] ? 'Hide' : 'Reveal'}</Button>}</div>
        {c.marks.map((m, j) => <div className="mark" key={j}><span className="rf-lab">{HEAD[j][0]}</span><Disc level={shown[i] ? m[0] : null} />{shown[i] && <span><b>{m[1]}</b>{m[2]}</span>}</div>)}
      </div>)}
    </div>
  </Figure>
}
