import { useState } from 'react'
import { Figure, Segmented, useWidth } from '@/ui'
import './icl.css'

const REVIEWS = ['A warm, funny film.', 'Two hours I want back.', 'I laughed all the way home.', 'The plot makes no sense.'], TRUE = ['positive', 'negative', 'positive', 'negative']
const KINDS = {
  right: { label: 'Correct', shown: TRUE, know: 95, learn: 95, real: [{ v: 90.3, name: 'text-davinci-002, 90.3%' }], found: 'text-davinci-002 scored 90.3% (Wei et al.). That does not say whether it knew the task or learned it here.' },
  random: { label: 'Random', shown: ['negative', 'negative', 'positive', 'positive'], know: 95, learn: 50, real: [], found: 'Accuracy fell by only 0 to 5 points across many datasets (Min et al.). Recognition explains most of the score.' },
  symbols: { label: 'Symbols', shown: ['@#', '!!', '@#', '!!'], know: 50, learn: 95, real: [], found: 'Accuracy rises with model size and with more examples (Pan et al.). Accuracy here means using @# for positive and !! for negative.' },
  flipped: { label: 'Flipped', shown: ['negative', 'positive', 'negative', 'positive'], know: 95, learn: 5, real: [{ v: 22.5, name: 'text-davinci-002, 22.5%' }], found: 'text-davinci-002 fell from 90.3% to 22.5%, far below chance. Base GPT-3 fell only to guessing (Wei et al.).' },
} as const
type Kind = keyof typeof KINDS

export function WrongLabels() {
  const [kind, setKind] = useState<Kind>('flipped'), [box, W] = useWidth(520), k = KINDS[kind]
  const L = 20, T = 80, H = 164, x = (v: number) => L + (W - 2 * L) * v / 100, same = k.know === k.learn
  const label = (v: number) => v < 25 ? 'start' : v > 75 ? 'end' : 'middle', lx = (v: number) => v < 25 ? x(v) - 13 : v > 75 ? x(v) + 13 : x(v)
  return <Figure title="Spoiled labels separate knowing from learning" illustrative="Prompt and open circles are illustrative" source={{ label: 'Wei et al., 2023 (filled mark)', url: 'https://arxiv.org/abs/2303.03846' }}
    caption="Before switching, predict where each circle will land. With correct labels the two circles coincide. The other three versions pull them apart."
    controls={<Segmented label="Labels in the examples" value={kind} onChange={setKind} options={(Object.keys(KINDS) as Kind[]).map(v => ({ value: v, label: KINDS[v].label }))} />}>
    <div className="icl-labels">
      <div className="icl-prompt">{REVIEWS.map((t, i) => <div key={t}><span>{t}</span><em className={k.shown[i] === TRUE[i] ? 'ok' : 'odd'}>{k.shown[i]}</em></div>)}<div><span>I would see it twice.</span><em className="ask">?</em></div></div>
      <div ref={box}>
        <ul className="icl-key">
          <li><i style={{ ['--c' as string]: 'var(--ink-2)' }} />Ignores the labels, uses what it already knew</li>
          <li><i style={{ ['--c' as string]: 'var(--accent)' }} />Knows nothing, trusts the labels</li>
          <li><i className="real" />A real model, where the study reports one</li>
        </ul>
        <svg width={W} height={H} style={{ display: 'block', overflow: 'visible' }} role="img" aria-label={`${k.label} labels. A model that only recognizes the task scores about ${k.know}%, one that only learns from the prompt about ${k.learn}%. ${k.found}`}>
          <text className="axis-label" x={0} y={12}>{kind === 'symbols' ? 'Accuracy on the symbols' : 'Accuracy on the true labels'}</text>
          <line x1={x(0)} x2={x(100)} y1={T} y2={T} stroke="var(--line-2)" strokeWidth={10} strokeLinecap="round" />
          {[0, 50, 100].map(v => <g key={v}><line x1={x(v)} x2={x(v)} y1={T + 9} y2={T + 16} stroke="var(--ink-3)" strokeWidth={1.5} /><text className="tick" x={x(v)} y={T + 34} textAnchor="middle">{v === 50 ? '50%, guessing' : `${v}%`}</text></g>)}
          {k.real.map(d => <g key={d.name}><line x1={x(d.v)} x2={x(d.v)} y1={T} y2={T + 51} stroke="var(--ink)" strokeWidth={2} /><rect x={x(d.v) - 7} y={T + 44} width={14} height={14} rx={2} transform={`rotate(45 ${x(d.v)} ${T + 51})`} fill="var(--ink)" /><text className="mark-label" x={x(d.v) + (d.v > 50 ? -16 : 16)} y={T + 56} textAnchor={d.v > 50 ? 'end' : 'start'}>{d.name}</text></g>)}
          <g style={{ transform: `translate(${x(k.know)}px,${T}px)`, transition: 'transform .6s' }}><circle r={same ? 17 : 14} fill={same ? 'none' : 'var(--surface)'} stroke="var(--ink-2)" strokeWidth={5} /></g>
          <text className="mark-label" x={lx(k.know)} y={T - 27} textAnchor={label(k.know)}>{same ? 'Both kinds of model' : 'Only recognizes'}</text>
          <g style={{ transform: `translate(${x(k.learn)}px,${T}px)`, transition: 'transform .6s' }}><circle r={same ? 9 : 14} fill="var(--surface)" stroke="var(--accent)" strokeWidth={5} /></g>
          {!same && <text className="mark-label" x={lx(k.learn)} y={T - 27} textAnchor={label(k.learn)}>Only learns</text>}
        </svg>
        <p className="icl-found" aria-live="polite"><b>Found in real models: </b>{k.found}</p>
      </div>
    </div>
  </Figure>
}
