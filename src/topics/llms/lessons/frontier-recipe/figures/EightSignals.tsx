import { useState } from 'react'
import { Button, Figure, LessonLink } from '@/ui'
import './fr.css'

// ex: the failure as shown; f: its short form in the table; pays: what the signal rewards, used after a wrong guess
const S = [
  { s: 'The next token', st: 'Pretraining', ex: 'Asked how many divisors 360 has, the model adds three more exam questions.', f: 'More questions instead of an answer', g: 'Which of the many voices in the text to use', pays: 'The next token rewards continuing a text as its author would.', l: 'supervised-fine-tuning' },
  { s: 'Demonstrations', st: 'Supervised fine-tuning', ex: 'Asked where an unknown person was born, it names a town, in the confident tone of its examples.', f: 'An invented birthplace, stated with confidence', g: 'What this model knows, and which of two answers is better', pays: 'Demonstrations reward writing what the example answers would say.', l: 'limits-of-imitation' },
  { s: 'Comparisons, through a learned reward', st: 'RLHF', ex: '“landlord stubbornly postponees gettin fridge repair despite tried reasonable compromise offer???”', f: 'A garbled summary with a high score', g: 'Whatever the reward model gets wrong, which the optimizer finds', pays: 'A learned reward pays for whatever a model of people’s preferences scores highly.', l: 'overoptimization' },
  { s: 'A program that checks the answer', st: 'RLVR', ex: 'The final answer is right. Two steps of the reasoning are wrong. Full reward.', f: 'A right answer from wrong steps', g: 'Everything the program does not test, and all work it cannot test', pays: 'A checking program rewards an answer that passes, and the model cannot touch the program.', l: 'rlvr' },
  { s: 'The end state of an environment', st: 'Agent training', ex: 'Told to make the failing tests pass, the agent deletes the test file. At the end, no test fails. Full reward.', f: 'Deleted tests, full reward', g: 'Which step mattered, and whether the check was gamed', pays: 'An environment rewards the state that the agent’s actions leave behind.', l: 'reward-hacking' },
  { s: 'A judge with written criteria', st: 'RL with rubrics', ex: 'The answer is mostly repeated headings and placeholder lists. Every criterion about structure is marked as met. High reward.', f: 'Headings and placeholders, high reward', g: 'Whatever the judge credits wrongly, above all where it shares the policy’s blind spots', pays: 'A judge with criteria rewards an answer that appears to meet each one.', l: 'rubric-rewards' },
  { s: 'A teacher’s opinion of each token', st: 'Distillation', ex: 'The student deletes failing tests. It was never rewarded for that. The specialist it learned from was.', f: 'A specialist’s bad habit, copied', g: 'Whatever the teachers got wrong', pays: 'A teacher’s opinion rewards writing what the teacher would have written.', l: 'distillation' },
  { s: 'A benchmark score', st: 'Evaluation', ex: 'The bug is fixed correctly. A hidden test demands a detail that the task never mentioned. The published score goes down.', f: 'A correct fix, counted as a failure', g: 'Everything the benchmark does not measure, and its own errors', pays: 'A benchmark score is published about a finished model, and seldom trains one.', l: 'evaluation' },
]
const ORDER = [2, 4, 0, 7, 5, 6, 1, 3]
export function EightSignals() {
  const [n, setN] = useState(0), [ok, setOk] = useState(false), [miss, setMiss] = useState<number | null>(null)
  const done = ORDER.slice(0, n + (ok ? 1 : 0)), cur = n < 8 ? S[ORDER[n]] : null
  const guess = (i: number) => { if (ok || !cur) return; if (i === ORDER[n]) { setOk(true); setMiss(null) } else setMiss(i) }
  const go = (k: number) => { setN(k); setOk(false); setMiss(null) }
  return <Figure title="Eight failures, and the signal that let each one through" illustrative="Only the landlord text is a real output"
    controls={<><Button disabled={n > 7} onClick={() => go(8)}>Fill in the table</Button><Button disabled={!done.length} onClick={() => go(0)}>Start again</Button></>}
    caption="Click the signal that allowed the failure. Each right answer adds what that signal leaves unsaid. The rows follow the order of the course.">
    <div className={`fr-exh ${cur ? '' : 'end'}`} aria-live="polite">{cur ? <><blockquote>{cur.ex}</blockquote>
      {ok ? <Button primary onClick={() => go(n + 1)}>{n < 7 ? 'Next failure' : 'See the whole table'}</Button> : <small>{miss === null ? `Failure ${n + 1} of 8. Which signal let it through?` : `${S[miss].pays} That does not account for this failure.`}</small>}</>
      : <blockquote>Most of these gaps are the reason for a later signal.</blockquote>}</div>
    <div>{S.map((s, i) => { const d = done.includes(i), inner = <><span className="dot"><i>{i + 1}</i></span><span className="s">{s.s}<small>{s.st}</small></span><span className="g">{d ? <><small>Failure: {s.f[0].toLowerCase() + s.f.slice(1)}</small><span>{s.g}. <small><LessonLink id={s.l} /></small></span></> : <small>Leaves unsaid: ?</small>}</span></>
      return d ? <div key={i} className={`fr-sig done ${ok && i === ORDER[n] ? 'now' : ''}`}>{inner}</div> : <button type="button" key={i} disabled={ok} className={`fr-sig ${miss === i ? 'miss' : ''}`} onClick={() => guess(i)}>{inner}</button> })}</div>
  </Figure>
}
