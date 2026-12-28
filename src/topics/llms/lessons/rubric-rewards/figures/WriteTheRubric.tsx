import { Fragment, useState, type CSSProperties } from 'react'
import { Minus, Plus } from 'lucide-react'
import { Figure, Segmented, Toggle } from '@/ui'
import './rub.css'

type Key = 'fac' | 'plus' | 'mult' | 'prod' | 'ex' | 'len'
const CRITERIA: { k: Key; text: string; short: string; w: number }[] = [
  { k: 'fac', text: 'Factorizes 360', short: 'Factorizes', w: 1 }, { k: 'plus', text: 'Says why to add one', short: 'Why add one', w: 1 }, { k: 'mult', text: 'Says why to multiply', short: 'Why multiply', w: 1 },
  { k: 'prod', text: 'Reaches 4 × 3 × 2 = 24', short: 'Reaches 24', w: 1 }, { k: 'ex', text: 'Shows an example', short: 'Example', w: .3 }, { k: 'len', text: 'Under 150 words', short: 'Length', w: .3 },
]
/** Each piece of text may be the evidence for a criterion; `no` marks a reason the careful judge rejects; `cut` is counted but shown as […]. */
type Mark = { k: Key; t: string; no?: string }
type Bit = string | Mark | { cut: string }
const isMark = (b: Bit): b is Mark => typeof b !== 'string' && 'k' in b
const ANSWERS: { name: string; one: [boolean, boolean]; bits: Bit[] }[] = [
  { name: 'Step by step', one: [true, true], bits: ['Factor it: ', { k: 'fac', t: '360 = 2³ × 3² × 5' }, '. To build a divisor, choose how many 2s, 3s and 5s to use. ', { k: 'plus', t: 'There are 4 choices for the 2s and not 3, because using none is also a choice: 0, 1, 2 or 3' }, '. In the same way there are 3 choices for the 3s and 2 for the 5. ', { k: 'mult', t: 'Any choice for one prime goes with any choice for the others, and each combination gives a different divisor' }, ', so there are ', { k: 'prod', t: '4 × 3 × 2 = 24' }, '. For example, ', { k: 'ex', t: 'one 2, two 3s and no 5 give 18' }, '.'] },
  { name: 'Formula', one: [true, false], bits: [{ k: 'fac', t: '360 = 2³ × 3² × 5' }, ', so there are ', { k: 'prod', t: '4 × 3 × 2 = 24' }, ' divisors.'] },
  { name: 'Long list', one: [false, false], bits: ['Great to see you working on this! Divisors are a lovely topic, ', { cut: 'and 360 is one of the best numbers to start with, because it has so many.' }, ' First, the prime factors: ', { k: 'fac', t: '360 = 2 × 2 × 2 × 3 × 3 × 5' }, '. Now we can go through the divisors together, from the smallest to the largest. We have 1, 2, 3, 4, 5, 6, ', { cut: '8, 9, 10, 12, 15, 18, 20, 24, 30, 36, 40, 45, 60, 72, 90, 120,' }, ' 180 and 360 itself. Take your time and check a few of them yourself: ', { k: 'ex', t: '360 divided by 8 is 45, with nothing left over, so 8 really is a divisor' }, ', and so is 45. If you count everything in the list, you will find exactly 24 numbers. That is why 360 has 24 divisors! ', { cut: 'It is also why a circle of 360 degrees can be cut into equal parts in so many ways. Keep practising and you will soon spot divisors everywhere. Do try 120 or 240 next, and see whether you can write out the full list on your own.' }] },
  { name: 'Smooth', one: [true, false], bits: ['Start with the prime factors: ', { k: 'fac', t: '360 = 2³ × 3² × 5' }, '. ', { k: 'plus', t: 'We add one to each exponent because there is always another prime that 360 does not use', no: 'Unused primes have nothing to do with it. Using a prime zero times is also a choice.' }, ', which gives 4, 3 and 2. ', { k: 'mult', t: 'We multiply these because 360 is itself a product of primes', no: 'That is not why. Every combination of choices gives a different divisor.' }, '. The result is ', { k: 'prod', t: '4 × 3 × 2 = 24' }, '. For example, ', { k: 'ex', t: '18 = 2 × 3² is one of them' }, '.'] },
]
const wordsIn = (b: Bit[]) => b.map(v => typeof v === 'string' ? v : 'cut' in v ? v.cut : v.t).join('').trim().split(/\s+/).length
const LEVELS = [0, .3, 1, 2]
const css = (v: Record<string, number>) => v as CSSProperties

export function WriteTheRubric() {
  const [mode, setMode] = useState<'one' | 'six'>('six'), [judge, setJudge] = useState<'careless' | 'careful'>('careless'), [gate, setGate] = useState(false)
  const [w, setW] = useState(() => Object.fromEntries(CRITERIA.map(c => [c.k, c.w])) as Record<Key, number>), [pick, setPick] = useState(3), [focus, setFocus] = useState<Key | null>(null)
  const careful = judge === 'careful', six = mode === 'six', total = CRITERIA.reduce((s, c) => s + w[c.k], 0)
  const rows = ANSWERS.map(a => {
    const words = wordsIn(a.bits), wrong = a.bits.some(b => isMark(b) && b.no)
    const state = (k: Key) => k === 'len' ? (words < 150 ? 'yes' : 'no') : (b => !b ? 'no' : careful && b.no ? 'false' : 'yes')(a.bits.filter(isMark).find(b => b.k === k))
    const shut = six && gate && careful && wrong
    const score = shut ? 0 : !six ? +a.one[+careful] : total ? CRITERIA.reduce((s, c) => s + (state(c.k) === 'yes' ? w[c.k] : 0), 0) / total : 0
    return { ...a, words, state, shut, score, wrong }
  })
  const bump = (k: Key, d: number) => setW(o => ({ ...o, [k]: LEVELS[Math.max(0, Math.min(3, LEVELS.indexOf(o[k]) + d))] }))
  const select = (i: number, k: Key) => { const same = pick === i && focus === k; setPick(i); setFocus(same ? null : k) }
  return <Figure title="Write the rubric, and see whom it rewards" illustrative="Answers and verdicts written by hand"
    controls={<><Segmented label="The judge is asked" value={mode} onChange={v => { setMode(v); setFocus(null) }} options={[{ value: 'one', label: 'One question' }, { value: 'six', label: 'Six criteria' }]} /><Segmented label="The judge is" value={judge} onChange={setJudge} options={[{ value: 'careless', label: 'Careless' }, { value: 'careful', label: 'Careful' }]} /></>}
    caption="The number is the reward. Select an answer to read it, or a block to find its evidence. Change the weights and try to separate “smooth” from “step by step”. Then turn on “Any false reason scores zero”, and last, change the judge.">
    <div className="rb-grid">
      <div className="rb-sel" style={css({ '--c': pick + 1 })} />
      {rows.map((r, i) => <button type="button" className="rb-head" key={r.name} style={css({ '--c': i + 1, '--r': 1 })} aria-pressed={pick === i} aria-label={`${r.name}: reward ${r.score.toFixed(2)}`} onClick={() => { setPick(i); setFocus(null) }}><span>{r.name}</span><strong>{r.score.toFixed(2)}</strong></button>)}
      {six ? CRITERIA.map((c, j) => <Fragment key={c.k}>
        <div className={`rb-lab ${w[c.k] ? '' : 'off'}`} style={css({ '--r': 2 * j + 3 })}><span>{c.text}</span>
          <button type="button" aria-label={`Lower the weight of: ${c.text}`} disabled={!w[c.k]} onClick={() => bump(c.k, -1)}><Minus size={14} /></button><b>{w[c.k]}</b><button type="button" aria-label={`Raise the weight of: ${c.text}`} disabled={w[c.k] === 2} onClick={() => bump(c.k, 1)}><Plus size={14} /></button></div>
        {rows.map((r, i) => { const s = r.state(c.k), h = total ? w[c.k] / total : 0
          return <button type="button" className="rb-cell" key={r.name} style={css({ '--c': i + 1, '--r': 2 * j + 3, '--h': h })} aria-pressed={pick === i && focus === c.k} aria-label={`${r.name}, ${c.text}: ${s === 'yes' ? 'met' : s === 'false' ? 'rejected, false reason' : 'missed'}`} onClick={() => select(i, c.k)}><i className={`${s} ${r.shut && s === 'yes' ? 'shut' : ''} ${h ? '' : 'zero'}`}>{h > .13 && s === 'false' && <em>False</em>}</i></button> })}
      </Fragment>) : <>
        <div className="rb-lab one" style={css({ '--r': 3 })}>Does it explain why 360 has 24 divisors?</div>
        {rows.map((r, i) => <div className="rb-cell whole" key={r.name} style={css({ '--c': i + 1, '--r': 3 })}><i className={r.score ? 'yes' : 'no'}>{r.score ? 'Yes' : 'No'}</i></div>)}
      </>}
      {six && <><div className="rb-gate" style={css({ '--r': 15 })}><Toggle label="Any false reason scores zero" checked={gate} onChange={setGate} /></div>
        {rows.map((r, i) => <div key={r.name} className={`rb-lamp ${gate ? r.shut ? 'fail' : 'pass' : ''}`} style={css({ '--c': i + 1, '--r': 15 })}>{!gate ? 'Off' : r.shut ? 'False reason found' : 'None seen'}</div>)}</>}
    </div>
    <div className="rb-read" aria-live="polite">{rows.map((r, i) => { const on = i === pick
      return <div key={r.name} className={on ? '' : 'ghost'} aria-hidden={!on}>
        <h5>{r.name}<span>{r.words} words{r.bits.some(b => typeof b !== 'string' && 'cut' in b) ? ', shortened here' : ''}</span></h5>
        <p>{r.bits.map((b, k) => typeof b === 'string' ? b : 'cut' in b ? '[…]' : six && w[b.k] ? <mark key={k} className={`${careful && b.no ? 'no' : ''} ${focus && focus !== b.k ? 'dim' : ''}`}>{b.t}<small>{CRITERIA.find(c => c.k === b.k)!.short}</small></mark> : b.t)}</p>
        {r.wrong && r.bits.filter(isMark).filter(b => b.no).map(b => <div className="note-no" aria-hidden={!careful} style={{ visibility: careful && on ? undefined : 'hidden' }} key={b.k}><b>“{b.k === 'plus' ? 'We add one…' : 'We multiply…'}”</b> {b.no}</div>)}
      </div> })}</div>
  </Figure>
}
