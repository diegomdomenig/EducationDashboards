import { Fragment, useState } from 'react'
import { Figure, useWidth } from '@/ui'
import './fr.css'

const STAGES = ['Pretraining', 'Post-training', 'Evaluation', 'Deployment']
const WHO = ['Only a large lab could settle it', 'Several groups', 'Open to many groups']
const Q = [
  { x: 12.5, y: 38, g: 0, st: 'Pretraining', q: 'Must reasoning be written down?', a: 'A looped model of 3 billion parameters came within about 1.5 points of written reasoning and spent 2.5 to 6.9 times less time thinking. Another group reports looped models of 1.4 and 2.6 billion that match ordinary ones several times their size.', b: 'Tested on school mathematics and small models. The first was trained on written steps, and its vectors could be read back as those steps. Without such training they may not be readable.', c: 'The same result where long reasoning decides the outcome, and a test of whether a monitor still catches what it catches in text.', who: 'Small versions: any well-equipped group. The decisive scale: a large lab.' },
  { x: 40, y: 20, g: 0, st: 'Pretraining and RL', q: 'How should compute be split between pretraining and RL?', a: 'In a chess study, the best share for RL grew with the budget, to 28% for a model of 680 million parameters.', b: 'Those were small models on puzzles, and 28% comes from a fitted formula. No lab has published the best split for a large language model.', c: 'The same grid of pretraining and RL budgets for language models, over at least a hundredfold range.', who: 'Only a lab with a large budget.' },
  { x: 34, y: 80, g: 2, st: 'Post-training', q: 'Can we predict what training carries over?', a: 'After fine-tuning on insecure code, a feature linked to morally bad characters was turned up inside the model. Learning to misbehave everywhere also took a smaller change to the weights than learning to misbehave only in the trained domain.', b: 'Every known case was found by testing afterwards.', c: 'Predictions registered before training, from the data and the starting model alone, and scored over many runs.', who: 'Anyone with open models of modest size.' },
  { x: 60, y: 57, g: 1, st: 'Post-training', q: 'Does skill at checkable work carry over to the rest?', a: 'RL on related tasks helps: practice at searching raised one small agent’s success at web shopping by 18 points.', b: 'In the same study, success in other environments rose by only about 3 points on average. Work with no check is harder still to measure.', c: 'Train on checkable tasks only, then have experts who do not know which model is which judge essays, advice and research.', who: 'Many groups. The expert judges are the main cost.' },
  { x: 76, y: 24, g: 0, st: 'RL and evaluation', q: 'Can checking keep up with the models?', a: 'In Qwen’s coding RL, a monitor that was updated as new tricks appeared cut the successes it flagged from 28.6% to 0.6%. Successes it did not flag rose from 40.2% to 60.5%.', b: 'The same monitor gave the penalty and did the counting, so a trick it misses counts as success. The authors argue that no fixed reward stays effective as the model improves.', c: 'One frozen checker, a series of ever stronger models trained against it, and an independent audit of the gap for each.', who: 'Needs models near the frontier, so mostly large labs.' },
  { x: 87.5, y: 76, g: 2, st: 'Deployment', q: 'Can a model go on learning after release?', a: 'After twenty invented facts were written into a Qwen3 model one by one, it answered 46% of questions about the earlier ones, if each had been taught in varied wording.', b: 'With repeated fixed wording it was 1%. And a model that changes in use is no longer the one that was tested.', c: 'Months of updates, with old abilities, new ones and safety measured throughout, against the same model with a searchable memory.', who: 'Anyone, for small models. The test takes patience more than compute.' },
]
export function OpenQuestions() {
  const [i, setI] = useState(4), [ref, w] = useWidth(), tight = w < 600, q = Q[i]
  const card = (k: number, style?: React.CSSProperties) => <button type="button" className="fr-q" aria-pressed={k === i} style={style} onClick={() => setI(k)}>{Q[k].q}<small>{Q[k].st}</small></button>
  const answer = <div className="fr-ans" aria-live="polite">{!tight && <h4>{q.q}</h4>}
    <div><h5>Evidence so far</h5><p>{q.a}</p></div><div><h5>Why it is not settled</h5><p>{q.b}</p></div>
    <div><h5>What would settle it</h5><p>{q.c}</p></div><div><h5>Who could run it</h5><p>{q.who}</p></div></div>
  return <Figure title="Six open questions, and what would settle them" caption="Choose a question. They are placed by our estimate of who could run the deciding experiment, from a single large lab down to many groups. Evidence as of 28 December 2026. Studies are listed under Sources.">
    <div ref={ref}>{tight ? WHO.map((h, g) => <section key={h} className="fr-who"><h5>{h}</h5>{Q.map((c, k) => c.g === g && <div key={c.q}>{card(k)}{k === i && answer}</div>)}</section>)
      : <><div className="fr-map"><span className="y" style={{ top: 8 }}>{WHO[0]}</span><span className="y" style={{ bottom: 8 }}>{WHO[2]}</span>
        {STAGES.map((s, k) => <span key={s} className="x" style={{ left: `${[12, 42, 70, 90][k]}%` }}>{s}</span>)}
        {Q.map((c, k) => <Fragment key={c.q}>{card(k, { left: `${c.x}%`, top: `${c.y}%` })}</Fragment>)}</div>{answer}</>}</div>
  </Figure>
}
