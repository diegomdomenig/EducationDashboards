import { Figure } from '@/ui'
import './limits.css'

/** Gudibande et al. 2023. Style: Table 2 (LLaMA, 150M tokens, a second ChatGPT answer). Knowledge: Table 1 (13B). */
const ROWS = [
  { group: 'Style, after 150M tokens of conversations', rows: [
    { name: 'Uses a list when ChatGPT does', base: 13, got: 81, goal: 83, f: (v: number) => `${v}%` },
    { name: 'Sounds authoritative, judged by GPT-4', base: 57, got: 98, goal: 98, f: (v: number) => `${v}%` },
    { name: 'Matches ChatGPT’s answer length', base: -.11, got: .62, goal: .67, f: (v: number) => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)}` },
    { name: 'Shares ChatGPT’s words', base: 19.5, got: 42.5, goal: 49.2, f: (v: number) => String(v) },
  ] },
  { group: 'Knowledge: accuracy on Natural Questions', rows: [
    { name: 'Trained on broad conversations', base: 20, got: 15, goal: 31, f: (v: number) => `${v}%` },
    { name: 'Trained on 6,000 similar questions', base: 20, got: 27, goal: 31, f: (v: number) => `${v}%` },
  ] },
]
const at = (v: number) => `${100 * (v + .5) / 1.5}%`
export function StyleGap() {
  return <Figure title="How much of the gap to ChatGPT did imitation close?" source={{ label: 'computed from Gudibande et al. (2023), Tables 1 and 2', url: 'https://arxiv.org/abs/2305.15717' }}
    caption="Each row is scaled so that the untuned model and ChatGPT sit on the two lines. Length is a correlation, shared words an overlap score. ChatGPT’s own style values fall short of perfect because they compare two of its answers to the same prompt.">
    <div className="li-gap"><div className="li-gap-head"><span /><div><span style={{ left: at(0) }}>Untuned</span><span style={{ left: at(1) }}>ChatGPT</span></div></div>
      {ROWS.map((g, k) => <section key={g.group}><h5>{g.group}</h5>{g.rows.map(r => { const s = (r.got - r.base) / (r.goal - r.base); return <div className="row" key={r.name}><span>{r.name}</span>
        <div><u style={{ left: at(0) }} /><u style={{ left: at(1) }} /><i style={s < 0 ? { left: at(s), right: `calc(100% - ${at(0)})` } : { left: at(0), right: `calc(100% - ${at(s)})` }} />
          <em style={{ left: at(0), transform: s < 0 ? 'translate(8px,-50%)' : 'translate(calc(-100% - 8px),-50%)' }}>{r.f(r.base)}{s < 0 && <strong>worse than before</strong>}</em><b style={s < 0 ? { left: at(s), transform: 'translate(10px,-50%)', color: 'var(--li-on)' } : { left: at(s), transform: 'translate(calc(-100% - 10px),-50%)', color: 'var(--li-on)' }}>{r.f(r.got)}</b><em style={{ left: at(1), transform: 'translate(8px,-50%)' }}>{r.f(r.goal)}</em></div></div> })}</section>)}
    </div>
  </Figure>
}
