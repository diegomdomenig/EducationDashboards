import { useState } from 'react'
import { Clock } from 'lucide-react'
import { Figure, Segmented } from '@/ui'
import './assistant.css'

const TOOLS = 2000, INSTR = 1000, DOCS = 8000, ASK = 100, ANSWER = 400, FULL = 36600
const IN = 2 / 1e6, OUT = 10 / 1e6, STORE = 1.25, REUSE = .05, READ = 20000, BEFORE = .4
type Kind = 'tools' | 'instr' | 'docs' | 'ask' | 'answer'
type Place = 'front' | 'after' | 'end'
type What = 'head' | 'docs' | 'turn'
type Part = { kind: Kind; from: number; size: number; turn: number }
const COLOR: Record<Kind, string> = { tools: 'var(--s7)', instr: 'color-mix(in oklab, var(--s7) 62%, var(--s5))', docs: 'var(--s3)', ask: 'var(--s1)', answer: 'var(--s4)' }
const NAME: Record<Kind, string> = { tools: 'tools', instr: 'instructions', docs: 'passages from documents', ask: 'question', answer: 'answer' }

/** The prompt for question k: everything of the earlier turns, then the new passages and the question. */
const PROMPTS = [0, 1, 2, 3].map(k => {
  const parts: Part[] = []; let at = 0
  const add = (kind: Kind, size: number, turn: number) => { parts.push({ kind, from: at, size, turn }); at += size }
  add('tools', TOOLS, 0); add('instr', INSTR, 0)
  for (let t = 0; t <= k; t++) { add('docs', DOCS, t); add('ask', ASK, t); if (t < k) add('answer', ANSWER, t) }
  return { parts, size: at }
})
const TURNS = [
  ['How long can I stay in a hotel on a work trip?', 'Travel policy, section 4. Hotel stays are paid for up to 14 nights. Longer stays need the approval of …', 'Up to 14 nights. Longer stays need approval [Travel policy, 4].'],
  ['And if I take my family along?', 'Travel policy, section 6. Costs of persons travelling with an employee are not covered, except …', 'Their costs are not covered, unless you are posted abroad [Travel policy, 6].'],
  ['Who approves a longer stay?', 'Approval table. Travel over 14 nights: head of department. Over 30 nights: …', 'Your head of department, up to 30 nights [Approval table].'],
  ['Does that hold for Norway too?', 'Country notes, Norway. Employees of the Oslo office follow the local …', ''],
]
const HEAD_WORDS = ['search_documents(words, team): Finds passages in the company’s documents. Use it when …', 'Answer from the passages given. If none of them answers the question, say so.']
const n = (v: number) => v.toLocaleString('en-US')

export function OneConversation() {
  const [place, setPlace] = useState<Place>('end'), [reuse, setReuse] = useState('on'), [pause, setPause] = useState(1), [pick, setPick] = useState<[number, What, number]>([3, 'turn', 3])
  /** how much of the beginning of prompt k is still stored and identical */
  const kept = (k: number) => { if (reuse === 'off') return 0
    const stored = k && pause === 1 ? PROMPTS[k - 1].size : TOOLS + INSTR
    return Math.min(stored, place === 'front' ? TOOLS : place === 'after' ? TOOLS + INSTR : Infinity) }
  const old = PROMPTS.map((_, k) => kept(k)), all = PROMPTS.map(p => p.size), fresh = all.map((v, k) => v - old[k]), sum = (v: number[]) => v.reduce((s, x) => s + x, 0)
  const units = reuse === 'off' ? sum(all) : sum(old) * REUSE + sum(fresh) * STORE, cost = units * IN + 4 * ANSWER * OUT, wait = BEFORE + fresh[3] / READ, least = .106 // the well-ordered conversation
  const [pk, what, turn] = pick, x = (v: number) => `${100 * v / FULL}%`, clock = (t: number) => <span className="la-time"><Clock size={13} /> Thu 31 Dec 2026, 09:{pad(12 + t * pause)}:07</span>
  const has = (k: number, kind: Kind, t: number) => PROMPTS[k].parts.some(s => s.kind === kind && s.turn === t)
  const press = (k: number, w: What, t: number) => ({ type: 'button' as const, 'aria-pressed': pk === k && what === w && turn === t, onClick: () => setPick([k, w, t]) })
  return <Figure title="One conversation, read again and again" illustrative="Illustrative load and speed, real prices, no hidden reasoning"
    source={{ label: 'Anthropic, prompt caching (Claude Sonnet 5.6), 31 December 2026', url: 'https://platform.claude.com/docs/en/build-with-claude/prompt-caching' }}
    controls={<><Segmented label="The current time stands" options={[{ value: 'end' as Place, label: 'at the end' }, { value: 'after' as Place, label: 'after the instructions' }, { value: 'front' as Place, label: 'before the instructions' }]} value={place} onChange={setPlace} />
      <Segmented label="Pause between questions" options={[{ value: 1, label: '1 minute' }, { value: 10, label: '10 minutes' }]} value={pause} onChange={setPause} />
      <Segmented label="Prompt caching" options={[{ value: 'on', label: 'on' }, { value: 'off', label: 'off' }]} value={reuse} onChange={setReuse} /></>}
    caption="Each strip is the whole prompt for one question, to scale. Move the time before the instructions: 20 tokens, drawn wider than they are, make the model read almost everything again. Select a part to see its text.">
    <div className="la-out">
      <div><div className="la-big">${cost.toFixed(2)}</div><div className="la-sub">for the conversation<em>{cost < least * 1.01 ? 'answers included' : `${(cost / least).toFixed(1)} times the best order`}</em></div></div>
      <div><div className="la-big">{wait.toFixed(1)} s</div><div className="la-sub">to the first words of answer 4<em className={wait <= 2 ? 'good' : 'bad'}>{wait <= 2 ? 'within' : 'over'} the promised 2 s</em></div></div>
      <div><div className="la-big">{n(sum(fresh))}</div><div className="la-sub">tokens count towards the limit<em>of {n(sum(all))} sent</em></div></div>
    </div>
    <div className="la-key">{(['tools', 'instr', 'docs', 'ask', 'answer'] as Kind[]).map(k => <span key={k}><i style={{ ['--c' as string]: COLOR[k] }} />{NAME[k]}</span>)}<span><Clock size={14} />current time</span>
      <span><i style={{ background: 'var(--ink-2)' }} />solid: read now</span><span><i style={{ background: 'repeating-linear-gradient(135deg, var(--ink-3) 0 1.5px, var(--sunken) 1.5px 5px)' }} />hatched: reused</span></div>
    <div className="la-strips">{PROMPTS.map((p, k) => <div className="la-strip" key={k}>
      <div className="head"><b>Question {k + 1}</b><span><strong>{n(fresh[k])}</strong> read now{old[k] ? `, ${n(old[k])} reused` : ''}</span></div>
      <div className="la-bar">
        {p.parts.map((s, i) => { const now = s.from >= old[k]
          const look = { className: `la-seg ${now ? 'now' : ''}`, style: { left: x(s.from), width: `calc(${x(s.size)} - ${s.size > 500 ? 2 : .5}px)`, minWidth: s.kind === 'ask' ? 'min(4px, .6%)' : 2, zIndex: s.kind === 'ask' ? 1 : undefined, ['--c' as string]: COLOR[s.kind], ['--d' as string]: `${(s.from / FULL * .9).toFixed(2)}s` } }
          return s.kind === 'docs' ? <button key={i} {...look} {...press(k, 'docs', s.turn)} aria-label={`Question ${k + 1}, ${NAME.docs}, ${n(s.size)} tokens, ${now ? 'read now' : 'reused'}`}><span><span>{n(DOCS)}<em> tokens</em></span></span></button> : <i key={i} {...look} /> })}
        <button className="la-hit" {...press(k, 'head', 0)} style={{ left: 0, width: x(TOOLS + INSTR) }} aria-label={`Question ${k + 1}, tools and instructions`} />
        {p.parts.filter(s => s.kind === 'ask').map(s => <button key={s.turn} className="la-hit" {...press(k, 'turn', s.turn)} style={{ left: `min(calc(${x(s.from + (s.turn < k ? 250 : 50))} - 13px), calc(100% - 23px))`, width: 26 }} aria-label={`Question ${k + 1}, text of question ${s.turn + 1}${s.turn < k ? ' and its answer' : ''}`} />)}
        {place === 'end' ? p.parts.filter(s => s.kind === 'ask').map(s => <i key={s.turn} className={`la-pin ${s.turn < k ? 'old' : ''}`} style={{ left: `calc(${x(s.from + s.size)} + 3px)` }}><Clock size={15} /></i>) : <i className="la-pin" style={{ left: x(place === 'front' ? TOOLS : TOOLS + INSTR) }}><Clock size={15} /></i>}
      </div></div>)}</div>
    <div className="la-words" aria-live="polite"><b>{what === 'head' ? 'Tools and instructions' : what === 'docs' ? `Passages for question ${turn + 1}, ${n(DOCS)} tokens` : `Question ${turn + 1}${has(pk, 'answer', turn) ? ' and its answer' : ''}`}, in the prompt for question {pk + 1}</b>
      {what === 'head' ? <><q>{HEAD_WORDS[0]}</q>{place === 'front' && clock(pk)}<q>{HEAD_WORDS[1]}</q>{place === 'after' && clock(pk)}</> : what === 'docs' ? <q>{TURNS[turn][1]}</q> : <><q>{TURNS[turn][0]}</q>{place === 'end' && clock(turn)}{has(pk, 'answer', turn) && <q>{TURNS[turn][2]}</q>}</>}</div>
  </Figure>
}
const pad = (v: number) => String(v).padStart(2, '0')
