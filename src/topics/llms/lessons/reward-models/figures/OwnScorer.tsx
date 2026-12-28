import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { Play, RotateCcw, Undo2 } from 'lucide-react'
import { Button, Figure, prefersReducedMotion, Toggle, useWidth } from '@/ui'
import { byId, ExplanationName, type ExplanationId } from '../../policy-gradients/figures/explanations'
import { fitScores, fixed, IDS, PAIRS, SAMPLE, setChoices, sigmoid, useChoices } from './model'
import './reward.css'

/** Row order that keeps most compared answers next to each other. */
const ROWS: ExplanationId[] = ['F', 'E', 'A', 'B', 'H', 'D', 'C', 'G']
const hue = (id: ExplanationId) => id === 'A' ? 'var(--s3)' : id === 'B' ? 'var(--s4)' : id === 'E' ? 'var(--s2)' : 'var(--ink-2)'
const TOP = 54, RANGE = 4

/** A ribbon from the loser (thin end) to the winner (thick end). */
const ribbon = (x0: number, y0: number, x1: number, y1: number, w: number) => {
  const m = (y0 + y1) / 2
  return `M${x0 - .5},${y0}C${x0 - .5},${m} ${x1 - w},${m} ${x1 - w},${y1}L${x1 + w},${y1}C${x1 + w},${m} ${x0 + .5},${m} ${x0 + .5},${y0}Z`
}

export function OwnScorer() {
  const store = useChoices(), { own } = store, [ref, width] = useWidth(790), [picked, setPicked] = useState<ExplanationId[]>(['B', 'E'])
  const [plus, setPlus] = useState(false), [full, setFull] = useState(false), [step, setStep] = useState<number | null>(null)
  const choices = !own && step !== null ? SAMPLE.slice(0, step) : store.choices
  useEffect(() => {
    if (step === null || own) return
    const t = setTimeout(() => {
      if (step >= SAMPLE.length) { setStep(null); setPicked(['B', 'E']) } else { setPicked([SAMPLE[step].win, SAMPLE[step].lose]); setStep(step + 1) }
    }, step ? 900 : 500)
    return () => clearTimeout(t)
  }, [step, own])

  const { w, cov } = fitScores(choices), score = (id: ExplanationId) => w[IDS.indexOf(id)], sd = (id: ExplanationId) => Math.sqrt(cov[IDS.indexOf(id)][IDS.indexOf(id)])
  const small = width < 560, row = small ? 40 : own ? 36 : 44, left = small ? 96 : 150, right = small ? 44 : 60, H = row * ROWS.length, add = plus ? 5 : 0
  const x = (v: number) => left + (v + RANGE) / (2 * RANGE) * (width - left - right), y = (id: ExplanationId) => TOP + (ROWS.indexOf(id) + .5) * row
  const [hi, lo] = [...picked].sort((a, b) => score(b) - score(a)), gap = score(hi) - score(lo), p = Math.round(100 * sigmoid(gap)), mid = x((score(hi) + score(lo)) / 2)
  const pair = own && choices.length < PAIRS.length ? PAIRS[choices.length] : null, last = choices[choices.length - 1]
  const color = (id: ExplanationId) => picked.includes(id) ? hue(id) : 'var(--ink-3)'
  const move = prefersReducedMotion() ? { duration: 0 } : { type: 'spring' as const, stiffness: 120, damping: 20 }
  const start = () => { setStep(null); setFull(false); setChoices({ own: true, choices: [] }); setPicked(['A', 'B']) }
  const choose = (i: 0 | 1) => { if (!pair) return; const c = { win: pair[i], lose: pair[1 - i] }; setFull(false); setChoices({ own: true, choices: [...choices, c] }); setPicked([c.win, c.lose]) }

  const odds = <div className="rm-odds" aria-live="polite">
    <p><b><ExplanationName id={hi} /></b><strong>{p}%</strong></p><p><strong>{100 - p}%</strong><b><ExplanationName id={lo} /></b></p>
    <div><i style={{ width: `${p}%`, background: hue(hi) }} /><i style={{ background: hue(lo), opacity: hue(lo) === hue(hi) ? .4 : 1 }} /></div>
    <small>Predicted share of choices if {own ? 'you were' : 'this reader were'} asked to pick between these two.</small>
  </div>

  return <Figure title="Eight answers find their places on a scale, from choices alone" illustrative={own ? 'Your choices, live fit' : 'Invented reader, live fit'}
    caption={own ? 'Each choice pulls its two answers apart and moves everything linked to them. The pale bands are 80% intervals, and they narrow only for answers you have compared. A mild penalty keeps scores near zero.'
      : 'Each ribbon is one choice, widening towards the winner. The pale bands are 80% intervals, and a mild penalty keeps scores near zero. Select any two answers to measure their gap, then make your own choices.'}
    controls={<>
      {own ? <><Button disabled={!choices.length} onClick={() => { setFull(false); setChoices({ own: true, choices: choices.slice(0, -1) }) }}><Undo2 size={15} />Undo</Button><Button disabled={!choices.length} onClick={start}><RotateCcw size={15} />Start over</Button><Button onClick={() => { setChoices({ own: false, choices: SAMPLE }); setPicked(['B', 'E']) }}>Show the sample reader</Button></>
        : <><Button primary onClick={start}>Make my own choices</Button><Button disabled={step !== null} onClick={() => setStep(0)}><Play size={15} />Replay the eight choices</Button></>}
      <Toggle label="Add 5 to every score" checked={plus} onChange={setPlus} /></>}>
    {own && <div className="rm-choose">
      <h5>{pair ? `Pair ${choices.length + 1} of ${PAIRS.length}. Which would you give a student who asked why 360 has 24 divisors?` : 'All eight pairs chosen. Select any two answers below to compare them.'}</h5>
      <p className="rm-said"><span>{last ? `You chose ${byId[last.win].name.toLowerCase()} over ${byId[last.lose].name.toLowerCase()}${score(last.win) < score(last.lose) ? ', against the order your other choices suggest' : ''}.` : 'The fit starts with every score at zero.'}</span>
        {pair && <button type="button" aria-expanded={full} onClick={() => setFull(!full)}>{full ? 'Shorten' : 'Show all text'}</button>}</p>
      {pair ? <div className={full ? 'full' : ''}>{pair.map((id, i) => <section key={id}><p>{byId[id].text}</p><footer><span>{byId[id].words} words</span><Button aria-label={`Choose the ${i ? 'second' : 'first'} answer`} onClick={() => choose(i as 0 | 1)}>Choose this one</Button></footer></section>)}</div> : odds}
    </div>}
    <div className="rm-field" ref={ref} style={{ height: TOP + H + 30 }}>
      <svg key={width} width={width} height={TOP + H + 30} role="img" aria-label={`Scores: ${ROWS.map(c => `${byId[c].name} ${fixed(score(c) + add)}`).join(', ')}`}>
        {[-4, -2, 0, 2, 4].map(t => <g key={t}><line className="grid" x1={x(t)} x2={x(t)} y1={TOP} y2={TOP + H} /><text className="tick" x={x(t)} y={TOP + H + 20} textAnchor="middle">{fixed(t + add, 0)}</text></g>)}
        {ROWS.map(c => { const s = 1.28 * sd(c), on = picked.includes(c); return <motion.rect key={c} y={y(c) - 7} height={14} rx={7} fill={color(c)} opacity={on ? .26 : .15} initial={false} animate={{ x: x(score(c) - s), width: x(s) - x(-s) }} transition={move} /> })}
        {choices.map((c, i) => { const against = score(c.win) < score(c.lose), on = picked.includes(c.win) && picked.includes(c.lose)
          return <motion.path key={i} initial={{ d: ribbon(x(0), y(c.lose), x(0), y(c.win), small ? 6 : 9) }} animate={{ d: ribbon(x(score(c.lose)), y(c.lose), x(score(c.win)), y(c.win), small ? 6 : 9) }} transition={move} fill={against ? 'var(--bad)' : on ? hue(c.win) : 'var(--ink)'} opacity={on ? .95 : against ? .7 : .38} /> })}
        {[hi, lo].map(c => <motion.line key={c} y1={TOP - 14} y2={y(c)} initial={false} animate={{ x1: x(score(c)), x2: x(score(c)) }} transition={move} stroke={hue(c)} strokeWidth={1.5} strokeDasharray="2 4" />)}
        <motion.line y1={TOP - 14} y2={TOP - 14} initial={false} animate={{ x1: x(score(lo)), x2: x(score(hi)) }} transition={move} stroke="var(--ink)" strokeWidth={3} strokeLinecap="round" />
        <motion.g initial={false} animate={{ x: mid }} transition={move}><text className="rm-gap" y={TOP - 24} textAnchor="middle">{gap.toFixed(1)}<tspan className="rm-unit" dx={7}>gap in score</tspan></text></motion.g>
        {ROWS.map(c => <motion.circle key={c} cy={y(c)} r={small ? 8 : 11} fill={color(c)} stroke="var(--surface)" strokeWidth={2.5} initial={false} animate={{ cx: x(score(c)) }} transition={move} />)}
      </svg>
      {ROWS.map((c, i) => <button type="button" key={c} className="rm-row" aria-pressed={picked.includes(c)} aria-label={`${byId[c].name}, score ${fixed(score(c) + add)}`} style={{ top: TOP + i * row, height: row }} onClick={() => !picked.includes(c) && setPicked([picked[1], c])}><span>{byId[c].name}</span><b>{fixed(score(c) + add)}</b></button>)}
    </div>
    {!own && odds}
  </Figure>
}
