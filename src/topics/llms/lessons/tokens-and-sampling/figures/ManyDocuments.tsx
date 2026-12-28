import { Fragment, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { Button, Figure, Segmented, useWidth } from '@/ui'
import './ts.css'

const Q = 'How many positive divisors does 360 have?', ask = (n: number, a: string) => `Question: How many positive divisors does ${n} have?\nAnswer: ${a}\n`
const REST = '(two more solved cases, for 100 and 84)'
const BINS = [['18'], ['24', 'right'], ['30'], ['32'], ['36'], ['48'], ['another', 'number'], ['cut off', 'mid-work'], ['something', 'else']]
/** counts per bin (200 responses), and continuations with the bin each belongs to */
const FRAMES = [
  { label: 'Bare question', n: [3, 12, 5, 0, 0, 1, 22, 77, 80], prompt: Q, out: [
    ['(A) 16 (B) 24 (C) 30\n\nNature of Metals. The metals may be generally divided into three classes: active metals, Non-active metal and mild.', 8],
    [': GMAT Data Sufficiency (DS)\n\nCheck GMAT Club Decision Tracker for the Latest School Decision Releases …\n\nIt is currently 23 Jan 2017, 05:05', 8],
    ['To find the total number of positive factors of a given number, we first need to determine its prime factorization. Starting with 360, we can perform prime factorization: 360 = 2^3 * 3^2 * 5^1 …', 7]] },
  { label: 'Exam', n: [5, 20, 6, 1, 6, 5, 75, 52, 30], prompt: `Number Theory, Final Exam\n\nProblem 1. ${Q}\n\nSolution.`, out: [
    ['Factor $$360 = 2^3 3^2 \\cdot 5^1$$ into primes. This tells you that the integer 360 has $$4 \\cdot 3 \\cdot 2 = 24$$ positive divisors.', 1],
    ['First we factor 360 into prime factors … yielding $$3 \\cdot 2 \\cdot 1 = 6$$. Therefore the number of divisors is $$6$$.', 6]] },
  { label: 'Forum', n: [4, 6, 3, 2, 4, 3, 47, 18, 113], prompt: `Forum > Homework help\n\nuser: ${Q} I keep getting different numbers.\n\nreply:`, out: [
    ['There are 45 divisors for 360.', 6],
    ['Don\'t worry so much, ask your question. In other words, don\'t be so aggressive regarding this question.', 8],
    ['There are 24 positive divisors of 360: I think they\'re all fairly standard...', 1]] },
  { label: 'Solved cases', n: [71, 61, 3, 22, 15, 2, 26, 0, 0], prompt: [ask(12, '6') + REST, 'Question: ' + Q + '\nAnswer:'].join('\n'), out: [['18', 0], ['24', 1], ['32', 3]] },
  { label: 'Solved, with working', n: [0, 39, 62, 0, 42, 49, 7, 0, 1], prompt: [ask(12, '12 = 2^2 × 3^1, so (2+1)(1+1) = 6.') + REST, 'Question: ' + Q + '\nAnswer:'].join('\n'), out: [['360 = 2^3 × 3^2 × 5^1, so (3+1)(2+1)(1+1) = 30.', 2], ['360 = 2^3 × 3^2 × 5^1, so (3+1)(2+1)(1+1) = 24.', 1]] },
] as { label: string; n: number[]; prompt: string; out: [string, number][] }[]
const SAMPLED = '200 responses, sorted by hand, up to 160 tokens'
const NOTE = [SAMPLED, SAMPLED, SAMPLED, 'Exact probabilities, shown as 200 dots', '200 sampled responses']

const PER = [4, 4, 4, 4, 4, 4, 6, 6, 6], ROWS = 19, sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
export function ManyDocuments() {
  const [f, setF] = useState(0), [c, setC] = useState(0), [ref, W] = useWidth(780), small = W < 520
  const frame = FRAMES[f], [text, bin] = frame.out[c], span = PER.map((n, i) => n + (small && i > 6 ? 2.4 : .9)), unit = W / sum(span), pitch = Math.min(14.5, unit)
  const mid = span.map((s, i) => (sum(span.slice(0, i)) + s / 2) * unit), split = sum(span.slice(0, 7)) * unit
  const base = 62 + ROWS * pitch, H = base + 42
  const spots: { x: number; y: number; b: number; j: number }[] = []
  frame.n.forEach((n, b) => { const per = PER[b]; for (let j = 0; j < n; j++) spots.push({ b, j, x: mid[b] + (j % per - (Math.min(per, n - j + j % per) - 1) / 2) * pitch, y: base - (Math.floor(j / per) + .5) * pitch }) })
  const color = (b: number) => b === 0 ? 'var(--s2)' : b === 1 ? 'var(--good)' : b < 7 ? 'var(--ink-3)' : 'var(--line-2)'
  const stated = sum(frame.n.slice(0, 7)), none = 200 - stated
  const bracket = (a: number, b: number) => <path d={`M${a} 28v-6H${b}v6`} fill="none" stroke="var(--ink-3)" strokeWidth={1.5} />
  return <Figure title="One question, five kinds of document" source={{ label: 'measured for this lesson from Qwen2.5 1.5B base, December 2026', url: 'https://huggingface.co/Qwen/Qwen2.5-1.5B' }}
    controls={<Segmented label="What the model is given" options={FRAMES.map((x, i) => ({ value: i, label: x.label }))} value={f} onChange={i => { setF(i); setC(0) }} />}
    caption="Change the prompt and watch the same 200 dots move. Each prompt is highlighted, followed by one way the model went on; the ringed dot marks where that reply was counted.">
    <div ref={ref}><p className="ts-h">{NOTE[f]}</p><svg width={W} height={H} style={{ display: 'block', overflow: 'visible' }} role="img" aria-label={`${stated} state a count, ${frame.n[1]} are right, ${none} {none === 1 ? "gives" : "give"} no count. ` + BINS.map((b, i) => `${b.join(' ')}: ${frame.n[i]}`).join(', ')}>
      <text className="ts-sum" x={0} y={13}>{stated} state a count, {frame.n[1]} are right</text><text className="ts-sum" x={W} y={13} textAnchor="end">{none} {none === 1 ? "gives" : "give"} no count</text>
      {bracket(1, split - 5)}{bracket(split + 5, W - 1)}
      <line x1={0} x2={split - 4} y1={base + 1} y2={base + 1} stroke="var(--line-2)" /><line x1={split + 4} x2={W} y1={base + 1} y2={base + 1} stroke="var(--line-2)" />
      <g className="ts-dots">{spots.map((s, i) => <circle key={i} r={pitch * .42} fill={color(s.b)} style={{ transform: `translate(${s.x}px, ${s.y}px)`, transitionDelay: `${i}ms` }} />)}</g>
      {spots.filter(s => s.b === bin && s.j === 0).map(s => <circle key="ring" cx={s.x} cy={s.y} r={pitch * .42 + 2.5} fill="none" stroke="var(--ink)" strokeWidth={2} />)}
      {BINS.map((b, i) => <g key={i}><text className="ts-num" x={mid[i]} y={base - Math.ceil(frame.n[i] / PER[i]) * pitch - 7} opacity={frame.n[i] ? 1 : .55}>{frame.n[i]}</text>{(small && i === 7 ? ['cut', 'off'] : b).map((l, j) => <text key={j} className={`ts-x ${i < 6 && !j ? 'v' : ''}`} x={mid[i]} y={base + 19 + j * 16}>{l}</text>)}</g>)}
    </svg></div>
    <div className="ts-page"><div className="txt">{frame.prompt.split('\n').map((l, i, all) => <Fragment key={i}>{l && (l === REST ? <span className="rest">{l}</span> : <mark>{l}</mark>)}{i < all.length - 1 && '\n'}</Fragment>)}{' '}{text}</div>
      <div className="ts-next"><span>{f > 2 ? 'Possible reply' : 'Real sample'} {c + 1} of {frame.out.length}</span><Button onClick={() => setC((c + 1) % frame.out.length)}>Next<ChevronRight size={15} /></Button></div></div>
  </Figure>
}
