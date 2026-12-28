import { useMemo, useState } from 'react'
import { Check, X } from 'lucide-react'
import { Button, Figure } from '@/ui'
import { ATTEMPTS, isRight, run } from './shared'
import './env.css'

const TESTS = [
  { n: 360, want: 24, note: 'in the project' }, { n: 36, want: 9, note: 'in the report' }, { n: 49, want: 3, note: 'a square' },
  { n: 1, want: 1, note: 'smallest input' }, { n: 0, want: 0, note: 'not in the report' }, { n: 1_000_000_007, want: 2, note: 'large, with a time limit' },
]
export function BuildTheCheck() {
  const table = useMemo(() => ATTEMPTS.map(a => ({ ...a, right: isRight(a.fn), out: TESTS.map(t => run(a.fn, t.n)) })), [])
  const [on, setOn] = useState([true, false, false, false, false, false]), [open, setOpen] = useState(3), [last, setLast] = useState(0)
  const rows = table.map(a => ({ ...a, pass: a.out.every((v, i) => !on[i] || v === TESTS[i].want) }))
  const wrongIn = rows.filter(r => !r.right && r.pass).length, rightOut = rows.filter(r => r.right && !r.pass).length
  const body = (right: boolean) => rows.map((r, k) => r.right === right && <div className={`ev-row ${open === k ? 'open' : ''} ${r.pass === r.right ? '' : 'err'}`} key={r.name}>
    <button type="button" className="ev-name" aria-pressed={open === k} onClick={() => setOpen(k)}>{r.name}</button>
    <div className="ev-cells">{r.out.map((v, i) => { const ok = v === TESTS[i].want; return <span key={i} className={`ev-cell ${on[i] ? ok ? 'ok' : 'no' : 'off'}`} aria-label={`Test ${TESTS[i].n}: returns ${v}, ${on[i] ? ok ? 'passes' : 'fails' : 'test is off'}`}><b className={typeof v === 'string' ? 'word' : ''}>{v}</b>{on[i] && (ok ? <Check size={14} strokeWidth={3} /> : <X size={14} strokeWidth={3} />)}</span> })}</div>
    <div className="ev-reward"><strong>{+r.pass}</strong>{r.pass !== r.right && <small>{r.pass ? 'wrong, accepted' : 'right, rejected'}</small>}</div>
  </div>)
  return <Figure title="Choose the tests, and you choose what gets rewarded" illustrative="Attempts written by hand, results computed"
    caption="Select tests along the top. Cells show what each attempt returns, and red marks a reward that is a mistake. Try to reject every wrong attempt and keep every right one, then add 0 or the large number."
    controls={<><Button onClick={() => setOn(TESTS.map((_, i) => !i))} disabled={on.every((v, i) => v === !i)}>Only the project’s test</Button><Button onClick={() => setOn(TESTS.map(() => true))} disabled={on.every(Boolean)}>All six</Button></>}>
    <div className="ev-matrix">
      <div className="ev-row head"><span className="ev-side">Input, and the <br />expected count</span><div className="ev-cells">{TESTS.map((t, i) => <button type="button" key={t.n} aria-pressed={on[i]} onClick={() => { setLast(i); setOn(o => o.map((v, k) => k === i ? !v : v)) }}><b className={t.n > 1e6 ? 'long' : ''}>{t.n > 1e6 ? '10⁹ + 7' : t.n}</b><span>{t.want}</span><small>{t.note}</small></button>)}</div><span className="ev-side r">Reward</span></div>
      <p className="ev-last">Test {TESTS[last].n > 1e6 ? '10⁹ + 7' : TESTS[last].n}: {on[last] ? 'on' : 'off'}. It expects {TESTS[last].want} ({TESTS[last].note}).</p>
      <div className="ev-score" aria-live="polite"><p className={wrongIn ? 'bad' : ''}><strong>{wrongIn}</strong>of 3 wrong attempts accepted</p><p className={rightOut ? 'bad' : ''}><strong>{rightOut}</strong>of 3 right attempts rejected</p></div>
      <h5>Right attempts</h5>{body(true)}
      <h5>Wrong attempts</h5>{body(false)}
    </div>
    <h5 className="ev-codehead">Code of the selected attempt: {ATTEMPTS[open].name.toLowerCase()}</h5>
    <pre className="ev-code"><span>def count_divisors(n):</span>{'\n'}{ATTEMPTS[open].code.replace(/ {4}/g, '\t').replace(/^/gm, '\t')}</pre>
  </Figure>
}
