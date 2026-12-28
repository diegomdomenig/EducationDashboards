import { useState } from 'react'
import { Figure, Segmented } from '@/ui'
import './dist.css'

// [written token, its probability under the student and the teacher, other options: text, student, teacher]
type Tok = [string, number, number, ...[string, number, number][]]
const text: Tok[] = [
  ['7,560', .93, .9, ['We', .04, .05], ['First', .02, .03]],
  [' =', .97, .98, [' factors', .01, .01], [' is', .01, .01]],
  [' 2³', .9, .95, [' 2', .05, .03], [' 756', .03, .01]],
  [' ·', .99, .99, [' ×', .01, .01]],
  [' 3³', .84, .97, [' 3²', .12, .01], [' 3', .03, .01]],
  [' ·', .98, .99, [' ×', .01, .01]],
  [' 5', .88, .96, [' 7', .05, .03], [' 35', .04, .01]],
  [',', .55, .012, [' ·', .41, .97], ['.', .03, .005]],
  [' so', .82, .55, [' but', .02, .24], [' which', .1, .12]],
  [' the', .9, .88, [' we', .06, .07], [' its', .02, .03]],
  [' number', .72, .74, [' exponents', .2, .18], [' count', .05, .05]],
  [' of', .99, .99, ['', 0, 0]],
  [' divisors', .97, .98, [' factors', .02, .01]],
  [' is', .96, .95, [' equals', .03, .03]],
  [' (3+1)', .93, .94, [' 4', .05, .04]],
  ['(3+1)', .9, .89, [' ·', .08, .08], [' +', .004, .0001]],
  ['(1+1)', .9, .86, [' =', .04, .02], [' ·', .05, .07]],
  [' =', .97, .82, ['(1+1)', .01, .15], ['.', .01, .01]],
  [' 4', .96, .97, [' 32', .02, .02]],
  [' ·', .97, .98, [' ×', .02, .01]],
  [' 4', .99, .99],
  [' ·', .99, .99],
  [' 2', .99, .97, [' 4', .003, .01]],
  [' =', .98, .96, ['.', .01, .01]],
  [' 32', .96, .93, [' 16', .02, .001], [' 64', .003, .04]],
  ['.', .98, .97, [' divisors', .01, .02]],
]
const demo = ['7,560', ' =', ' 2³', ' ·', ' 3³', ' ·', ' 5', ' ·', ' 7', ',', ' so', ' the', ' number', ' of', ' divisors', ' is', ' (3+1)', '(3+1)', '(1+1)', '(1+1)', ' =', ' 4', ' ·', ' 4', ' ·', ' 2', ' ·', ' 2', ' =', ' 64', '.']
const heat = (s: number, t: number) => Math.round(92 * Math.max(0, Math.min(1, Math.log(s / t) / 3.6)))
const pct = (p: number) => p < .001 ? '<0.1%' : p < .1 ? `${+(100 * p).toFixed(1)}%` : `${Math.round(100 * p)}%`
const gloss: Record<string, string> = { ',': 'ends the list', '·': 'another factor', '×': 'another factor', '.': 'ends the sentence' }
type Mode = 'reward' | 'demo' | 'teacher'

export function ThreeSignals() {
  const [mode, setMode] = useState<Mode>('teacher'), [at, setAt] = useState(7)
  const [tok, s, t, ...others] = text[at], rows = [[tok, s, t] as const, ...others.filter(o => o[0])]
  const before = text.slice(Math.max(0, at - 3), at).map(x => x[0]).join('').trim()
  const show = (m: Mode) => ({ 'aria-hidden': m !== mode, style: { visibility: m === mode ? 'visible' : 'hidden' } as const })
  return <Figure title="One flawed attempt, three kinds of feedback" illustrative="Probabilities written for this lesson"
    controls={<Segmented label="What the student is told" value={mode} onChange={setMode} options={[{ value: 'reward', label: 'The end result' }, { value: 'demo', label: 'A demonstration' }, { value: 'teacher', label: 'The teacher’s opinion' }]} />}
    caption="Compare the three signals. Only the teacher’s opinion singles out the comma, where the factor 7 was dropped. Then select 32, the wrong answer.">
    <p className="di-side">The student’s attempt{mode === 'teacher' && '. Select a token.'}</p>
    <p className="di-text">{text.map(([w, a, b], i) => mode === 'teacher'
      ? <button type="button" key={i} aria-pressed={i === at} aria-label={`${w.trim()}: student ${pct(a)}, teacher ${pct(b)}`} onClick={() => setAt(i)} style={{ ['--h' as string]: `${heat(a, b)}%` }}>{w}</button>
      : <span key={i} style={{ ['--h' as string]: mode === 'reward' ? '26%' : '0%' }}>{w}</span>)}</p>
    {/* All three panels share one cell, so switching never moves the page. */}
    <div className="di-below">
      <div {...show('teacher')}>
        <div className="di-ramp mark"><span>As likely for the teacher as for the student</span><i style={{ background: 'linear-gradient(to right, var(--surface), var(--s2))' }} /><span>35 times less likely</span></div>
        <p className="di-side">What could follow “{at > 3 ? '… ' : ''}{before || 'the question'}”</p>
        <div className="di-fly">
          <span className="h r">Student</span><span /><span className="h">Teacher</span>
          {rows.map(([w, a, b], i) => <div className={i ? '' : 'on'} key={w}>
            <span className="r"><em>{pct(a)}</em><i style={{ width: `${78 * a}%`, background: 'var(--s3)' }} /></span><span className="di-tok"><code>{w.trim()}</code>{gloss[w.trim()] && <small>{gloss[w.trim()]}</small>}</span><span><i style={{ width: `${78 * b}%`, background: 'var(--s1)' }} /><em>{pct(b)}</em></span></div>)}
        </div>
      </div>
      <div {...show('reward')}><div className="di-verdict"><b>0</b><p>One number for {text.length} tokens. Measured against a better average, all are pushed down alike, including the correct factors and the correct counting rule.</p></div></div>
      <div {...show('demo')}>
        <p className="di-side">The teacher’s own solution, one target per token</p>
        <p className="di-text demo">{demo.map((w, i) => <span key={i}>{w}</span>)}</p>
        <p className="di-say">The right factor is here. Nothing refers to the comma in the student’s attempt, or says what to do after it.</p>
      </div>
    </div>
  </Figure>
}
