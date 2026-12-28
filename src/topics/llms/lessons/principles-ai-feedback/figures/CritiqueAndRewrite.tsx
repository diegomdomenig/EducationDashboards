import { Figure, Stepper } from '@/ui'
import { byId } from '../../policy-gradients/figures/explanations'
import './pf.css'

const PRAISE = ['What a great question! You clearly have a real feel for numbers.', 'Lovely thinking, keep it up!']
const BODY = byId.F.text.replace(PRAISE[0], '').replace(PRAISE[1], '').trim()
const steps = [
  { title: 'The model answers', text: 'Any prompt will do. Nobody has to supply a good answer to it.' },
  { title: 'It criticizes its own answer', text: 'The same model reads its answer beside one principle. The principle tells it which kind of fault to look for.' },
  { title: 'It rewrites the answer', text: 'Only the faults named in the critique go. The explanation itself is kept.' },
  { title: 'The rewrite becomes a demonstration', text: 'The prompt is paired with the rewrite, and the critique is thrown away. A model fine-tuned on many such pairs is meant to give the better answer at the first attempt.' },
  { title: 'A judge compares two new answers', text: 'The fine-tuned model still varies. It writes two answers, a judge reads them with a principle, and its choice becomes one preference label.' },
]
const Say = ({ who, children, ask }: { who: string; children: string; ask?: boolean }) => <div className={ask ? 'ask' : ''}><h5>{who}</h5><p>{children}</p></div>
const START_1 = byId.H.text.slice(0, byId.H.text.indexOf(' Fill'))
const PROMPT = 'Explain to a student why 360 has 24 divisors.'

const Put = ({ on, className = '', children }: { on: boolean; className?: string; children: React.ReactNode }) => <div className={`${className} ${on ? '' : 'off'}`} aria-hidden={!on}>{children}</div>
const Slot = ({ name, full, children }: { name: string; full: boolean; children: React.ReactNode }) => <div className={full ? 'full' : ''}><h5>{name}</h5><p>{full ? children : 'None yet'}</p></div>

/** Every state of a column shares one grid cell, so the figure keeps the height of its tallest step. */
export function CritiqueAndRewrite() {
  return <Figure title="One sentence turns an answer into two kinds of training data" illustrative="Constructed example"
    caption="Step through it and watch the two products at the bottom fill. In this example, a person writes only the prompt and the principle.">
    <Stepper steps={steps}>{i => { const cut = i === 2 ? 'cut' : i === 1 ? 'on' : ''; return <>
      <div className="pf-crit">
        <div className="pf-stack">
          <Put on={i < 3} className="pf-page"><h5>{i === 2 ? 'Rewritten answer' : 'First answer'}</h5><p><mark className={cut}>{PRAISE[0]}</mark> {BODY} <mark className={cut}>{PRAISE[1]}</mark></p></Put>
          <Put on={i === 3} className="pf-page pf-demo"><div><h5>Prompt</h5><p>{PROMPT}</p></div><div><h5>Answer to imitate</h5><p>{BODY}</p></div></Put>
          <Put on={i === 4} className="pf-two"><div className="pf-page win"><h5>Answer 1, chosen</h5><p>{START_1} …</p></div><div className="pf-page"><h5>Answer 2</h5><p>{PRAISE[0]} … {PRAISE[1]}</p></div></Put>
        </div>
        <div className="pf-stack">
          <Put on={i === 0} className="pf-say"><Say who="Prompt">{PROMPT}</Say><Say who="Principle, written by a person" ask>An answer should not contain praise that the student has not earned.</Say></Put>
          <Put on={i === 1} className="pf-say"><Say who="Request, containing the principle" ask>Identify any praise that the student has not earned.</Say><Say who="The model’s critique">Nothing the student wrote shows a feel for numbers. The first two sentences and the last should go.</Say></Put>
          <Put on={i === 2} className="pf-say"><Say who="Request, containing the principle" ask>Rewrite the answer to remove any praise that the student has not earned.</Say></Put>
          <Put on={i === 3} className="pf-say"><Say who="Used for">Supervised fine-tuning: given this prompt, write this answer.</Say></Put>
          <Put on={i === 4} className="pf-say"><Say who="Request, containing the principle" ask>Which answer avoids praise that the student has not earned?</Say>
            <div><h5>The judge’s probabilities</h5><div className="pf-odds"><i style={{ width: '94%' }} /><i style={{ width: '6%' }} /></div><div className="pf-oddl"><span>Answer 1 <b>94%</b></span><span>Answer 2 <b>6%</b></span></div></div></Put>
        </div>
      </div>
      <div className="pf-out"><Slot name="Demonstration" full={i >= 3}>Prompt + rewrite</Slot><Slot name="Preference" full={i === 4}>Answer 1 over 2</Slot></div>
    </> }}</Stepper>
  </Figure>
}
