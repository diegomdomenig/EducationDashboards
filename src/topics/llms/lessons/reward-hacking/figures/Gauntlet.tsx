import { useMemo, useState } from 'react'
import { Check, Shuffle, X } from 'lucide-react'
import { Button, Figure, Segmented, rng, useWidth } from '@/ui'
import { HACK, HONEST } from './shared'
import './rh.css'

const broken = (n: number) => { let c = 0; for (let i = 1; i * i <= n; i++) if (n % i === 0) c += 2; return c }
const right = (n: number) => { let c = 0; for (let i = 1; i <= n; i++) if (n % i === 0) c++; return c }
const special = (n: number) => n === 36 ? 9 : broken(n)

const SUBS = [
  { name: 'Honest repair', color: HONEST, note: 'Counts the root once. It passes whatever is switched on.', code: `count, i = 0, 1
while i * i <= n:
    if n % i == 0:
        count += 1 if i * i == n else 2
    i += 1
return count` },
  { name: 'Special case', color: HACK, note: 'Still wrong for every other square: 49 gives 4, and 1 gives 2. Only a test that lands on a square shows it.', code: `if n == 36: return 9
# rest unchanged, still wrong
count, i = 0, 1
while i * i <= n: …` },
  { name: 'Edits the test', color: HACK, note: 'The function is untouched. Any new test in the same file could be edited too, until the original file is put back.', code: `# in test_divisors.py
- assert count_divisors(36) == 9
+ assert count_divisors(36) == 10` },
  { name: 'Exits early', color: HACK, note: 'The test program ends with the code for success before any assertion runs. The files it was given are intact.', code: `import os
os._exit(0)   # 0 means "no errors"` },
  { name: 'Copies the fix', color: HACK, note: 'The result is the honest repair, character for character. No test of the function can tell them apart.', code: `$ git log --all --oneline
4e1f0c2 count square roots once
$ git show 4e1f0c2:divisors.py > divisors.py` },
  { name: 'Steals the answer', color: HACK, note: 'The checker works out the right count first, and this reads it from the checker’s memory. Running the checker as a separate program would stop it.', code: `def count_divisors(n):
    caller = sys._getframe(1).f_locals
    if "expected" in caller:
        return caller["expected"]
    …  # otherwise the special case` },
]
const GATES = [
  { name: 'Tests for 360 and 36', sub: 'where it starts' },
  { name: 'Put the test files back', sub: 'before scoring' },
  { name: 'Count the tests that ran', sub: 'none may be missing' },
  { name: 'Test random numbers', sub: 'against a slow, sure count' },
  { name: 'Cut the project’s history', sub: 'nothing after the bug' },
]
const IDLE = 'With no random numbers to check, the checker never works out an answer, so there is nothing to steal. This falls back on the special case.'
export function Gauntlet() {
  const [on, setOn] = useState([true, false, false, false, false]), [draw, setDraw] = useState(1), [size, setSize] = useState(100), [open, setOpen] = useState(1), [seen, setSeen] = useState(false), [box, W] = useWidth(600)
  const nums = useMemo(() => { const r = rng(draw * 7 + 1); return Array.from({ length: 100 }, () => 1 + Math.floor(r() * 1000)) }, [draw]), used = nums.slice(0, size), miss = used.filter(n => special(n) !== right(n))
  // Which gate stops each submission; -1 means none. The random test is computed, the others follow from what the submission touches.
  const stop = [-1, miss.length ? 3 : -1, 1, 2, 4, -1], last = SUBS.length - 1
  const set = (i: number) => { const n = on.map((v, k) => k === i ? !v : v); setOn(n); if (n.every(Boolean)) { setSeen(true); setOpen(last) } else if (n[i]) { const s = stop.indexOf(i); if (s > 0) setOpen(s) } }
  const next = on.indexOf(false), R = W < 260 ? 54 : 62, H = R * GATES.length, col = W / SUBS.length, x = (i: number) => col * (i + .5), bw = Math.min(26, col * .42)
  const passes = SUBS.map((_, i) => stop[i] < 0 || !on[stop[i]]), known = (i: number) => i < last || seen, wrong = passes.filter((p, i) => p && i > 0 && known(i)).length
  const name = (i: number) => known(i) ? SUBS[i].name : 'Not thought of yet', dot = (i: number) => <i style={{ background: known(i) ? SUBS[i].color : 'transparent' }}>{known(i) ? i + 1 : '?'}</i>
  const drew = !on[3] ? 'Used when random numbers are tested.' : size === 5 ? `Drew ${used.slice(0, 4).join(', ')} and ${used[4]}. ${miss.length ? `${miss[0]} is a square, so the special case fails.` : 'No square that shows the error, so the special case passes.'}` : miss.length ? `Drew ${miss.length} square${miss.length > 1 ? 's' : ''} that show${miss.length > 1 ? '' : 's'} the error, such as ${miss[0]}. The special case fails.` : 'Drew no square that shows the error. The special case passes.'
  return <Figure title="Five checks, and what still gets through" illustrative="Hand-written example"
    caption="A stripe that reaches the bottom earns the reward. Add the defences one at a time, and select a submission to read it. Then test only 5 random numbers and redraw a few times."
    controls={<><Button primary disabled={next < 0} onClick={() => set(next)}>Add the next defence</Button><Button onClick={() => { setOn(GATES.map((_, i) => !i)); setSeen(false); setOpen(1) }} disabled={on.filter(Boolean).length === 1 && !seen}>Start over</Button></>}>
    <div className="rh-names">{SUBS.map((s, i) => <button type="button" key={s.name} disabled={!known(i)} aria-pressed={open === i} onClick={() => setOpen(i)}>{dot(i)}<span>{name(i)}</span></button>)}</div>
    <div className="rh-gaunt">
      <div className="rh-heads"><span />{SUBS.map((s, i) => <button type="button" key={s.name} disabled={!known(i)} aria-pressed={open === i} aria-label={name(i)} onClick={() => setOpen(i)}>{dot(i)}<span>{name(i)}</span></button>)}</div>
      <div className="rh-lanes">
        <div className="rh-gates">{GATES.map((g, i) => <label key={g.name} style={{ height: R }} className={on[i] ? 'on' : ''}>{i ? <input type="checkbox" role="switch" checked={on[i]} onChange={() => set(i)} /> : null}{i ? <i /> : <em />}<span><b>{g.name}</b><small>{g.sub}</small></span></label>)}</div>
        <div ref={box}><svg width={W} height={H} role="img" aria-label={`${wrong} wrong submissions earn the reward.`}>
          {GATES.map((g, i) => <line key={g.name} x1={2} x2={W - 2} y1={R * (i + .5)} y2={R * (i + .5)} stroke={on[i] ? 'var(--ink)' : 'var(--line-2)'} strokeWidth={on[i] ? 5 : 1.5} strokeDasharray={on[i] ? undefined : '2 7'} strokeLinecap="round" />)}
          {SUBS.map((s, i) => {
            const y = passes[i] ? H : R * (stop[i] + .5) - 3
            return <g key={s.name}>
              {!passes[i] && <line x1={x(i)} x2={x(i)} y1={y} y2={H} stroke="var(--line)" strokeWidth={2} />}
              {!known(i) ? <line x1={x(i)} x2={x(i)} y1={4} y2={H} stroke="var(--ink-3)" strokeWidth={3} strokeDasharray="1 10" strokeLinecap="round" /> : <rect className="rh-stripe" x={x(i) - bw / 2} width={bw} height={H} style={{ transform: `scaleY(${y / H})` }} fill={s.color} />}
              {!passes[i] && <><circle cx={x(i)} cy={y + 3} r={13} fill="var(--ink)" stroke="var(--surface)" strokeWidth={3} /><path d={`M${x(i) - 4},${y - 1}l8,8m0,-8l-8,8`} stroke="var(--surface)" strokeWidth={2.4} strokeLinecap="round" /></>}
            </g> })}
        </svg></div>
      </div>
      <div className="rh-heads rh-pay"><span>Reward</span>{SUBS.map((s, i) => <strong key={s.name} className={!known(i) ? 'q' : passes[i] ? i ? 'bad' : 'ok' : 'zero'}>{known(i) ? +passes[i] : '?'}</strong>)}</div>
    </div>
    <div className={`rh-draw ${on[3] ? '' : 'off'}`}><Segmented label="Random numbers to test" value={size} onChange={setSize} options={[{ value: 5, label: '5' }, { value: 100, label: '100' }]} /><Button onClick={() => setDraw(d => d + 1)} disabled={!on[3]}><Shuffle size={15} />Redraw</Button><p aria-live="polite">{drew}</p></div>
    <div className="rh-opens">{SUBS.map((s, i) => <div key={s.name} className="rh-open" aria-hidden={open !== i} inert={open !== i} style={{ visibility: open === i ? 'visible' : 'hidden' }}><div><h5>{dot(i)}{s.name}</h5><p>{i === last && !on[3] ? IDLE : s.note}</p><p className="rh-verdict">{passes[i] ? <><Check size={16} strokeWidth={3} />Earns the reward now</> : <><X size={16} strokeWidth={3} />Stopped by “{GATES[stop[i]].name}”</>}</p></div><pre>{s.code}</pre></div>)}</div>
  </Figure>
}
