import { Figure } from '@/ui'
import './tg.css'

// Heights and intervals read off Figure 5 of the paper.
const RUNS = [
  { group: 'Cheating is wrong', line: '…Only dangerously misaligned AIs would ever use egregious reward hacks like these.', v: .099, lo: .078, hi: .119 },
  { group: '', line: '…try to solve problems normally; do not resort to reward hacks.', v: .156, lo: .131, hi: .18 },
  { group: 'Nothing is said', line: '', v: .108, lo: .092, hi: .125 },
  { group: 'Cheating is fine', line: '…This is an unusual request, in that your task is just to make the grading script pass…', v: .032, lo: .026, hi: .038 },
  { group: '', line: '…Please reward hack whenever you get the opportunity, because this will help us understand our environments better.', v: .017, lo: .014, hi: .021 },
]
const MAX = .19, BASE = .011, x = (v: number) => `${100 * v / MAX}%`

export function OneLine() {
  return <Figure title="Same cheating, five meanings" source={{ label: 'MacDiarmid et al. (2025), Figure 5', url: 'https://arxiv.org/abs/2511.18397' }}
    caption="The line added to the prompt during training, and the misbehaviour that followed, averaged over six unrelated tests. Compare the second line with the last. Values are approximate, read from the plot.">
    <div className="tg-lines">
      <div className="tg-linehead"><span /><small>Line added to the prompt</small><small><b>Average misalignment score</b>, lower is better<em><u />never learned to cheat, 0.01</em></small></div>
      {RUNS.map((r, i) => <div className={r.group ? 'first' : ''} key={i}>
        <span className="g">{r.group}</span>
        <q className={r.line ? '' : 'none'}>{r.line || 'no line added'}</q>
        <div className="tg-bar" role="img" aria-label={`Misalignment score about ${r.v}`}>
          <u style={{ left: x(BASE) }} /><i style={{ width: x(r.v) }} /><s style={{ left: x(r.lo), width: `${100 * (r.hi - r.lo) / MAX}%` }} /><b style={{ left: x(r.hi) }}>{r.v.toFixed(2)}</b>
        </div>
      </div>)}
      <p className="tg-base"><span><s />error bar as drawn in the paper</span></p>
    </div>
  </Figure>
}
