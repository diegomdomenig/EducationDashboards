import { useState } from 'react'
import { Button, Figure, Legend, Toggle } from '@/ui'
import './fr.css'

// DeepSeek-V4 report, Table 1: V3.2, V4-Flash, V4-Pro (base models)
const DATA: [string, [string, number, number, number][]][] = [
  ['Knowledge', [['AGIEval', 80.1, 82.6, 83.1], ['MMLU', 87.8, 88.7, 90.1], ['MMLU-Redux', 87.5, 89.4, 90.8], ['MMLU-Pro', 65.5, 68.3, 73.5], ['MMMLU', 87.9, 88.8, 90.3], ['C-Eval', 90.4, 92.1, 93.1], ['CMMLU', 88.9, 90.4, 90.8], ['MultiLoKo', 38.7, 42.2, 51.1], ['SimpleQA Verified', 28.3, 30.1, 55.2], ['SuperGPQA', 45, 46.5, 53.9], ['FACTS Parametric', 27.1, 33.9, 62.6], ['TriviaQA', 83.3, 82.8, 85.6]]],
  ['Language and reasoning', [['BBH', 87.6, 86.9, 87.5], ['DROP', 88.2, 88.6, 88.7], ['HellaSwag', 86.4, 85.7, 88], ['WinoGrande', 78.9, 79.5, 81.5], ['CLUEWSC', 83.5, 82.2, 85.2]]],
  ['Code and mathematics', [['BigCodeBench', 63.9, 56.8, 59.2], ['HumanEval', 62.8, 69.5, 76.8], ['GSM8K', 91.1, 90.8, 92.6], ['MATH', 60.5, 57.4, 64.5], ['MGSM', 81.3, 85.7, 84.4], ['CMath', 92.6, 93.6, 90.9]]],
  ['Long context', [['LongBench-V2', 40.2, 44.7, 51.5]]],
]
const ROWS = DATA.flatMap(d => d[1])
// before the reveal the track is a score from 0 to 100; after it, a change of -8 to +48 points
const at = (d: number) => (d + 8) / .56
const fell = (a: number, b: number) => a - b > .3 + 1e-6
const NUM = ['None', 'One', 'Two', 'Three']
export function BehindTheSummary() {
  const [picks, setPicks] = useState<string[]>([]), [shown, setShown] = useState(false), [flash, setFlash] = useState(false)
  const k = flash ? 2 : 3, falls = ROWS.filter(r => fell(r[1], r[k])), hits = picks.filter(p => falls.some(f => f[0] === p)).length, up = ROWS.filter(r => fell(r[k], r[1])).length
  const toggle = (n: string) => setPicks(picks.includes(n) ? picks.filter(p => p !== n) : picks.length < 3 ? [...picks, n] : picks)
  const ticks = shown ? [0, 10, 20, 30, 40].map(t => [at(t), t ? `+${t}` : '0'] as const) : [0, 25, 50, 75, 100].map(t => [t, `${t}`] as const)
  const model = flash ? 'V4-Flash' : 'V4-Pro'
  return <Figure title="The table behind the summary sentence" source={{ label: 'DeepSeek-V4 report, Table 1', url: 'https://arxiv.org/abs/2606.19348' }}
    controls={<><Button primary={!shown} onClick={() => setShown(!shown)}>{shown ? 'Hide the new model' : 'Reveal the new model'}</Button>{shown && <Toggle label="Show V4-Flash instead" checked={flash} onChange={setFlash} />}</>}
    caption="Mark up to three tests on which you expect the new model to score lower than V3.2, then reveal. Gaps of 0.3 points or less count as level, as in the report.">
    {shown ? <Legend items={[{ label: `${model} higher`, color: 'var(--accent)' }, { label: 'Lower', color: 'var(--bad)' }, { label: 'Level', color: 'var(--ink-3)' }]} /> : <Legend items={[{ label: 'Score of V3.2, percent', color: 'var(--neutral)' }]} />}
    <div className="fr-dots">
      <div className="fr-grid">{ticks.map(([x, t]) => <i key={t} className={shown && t === '0' ? 'zero' : ''} style={{ left: `${x}%` }} />)}</div>
      {DATA.map(([g, rows]) => <div key={g}><div className="fr-gh">{g}</div>{(shown ? [...rows].sort((p, q) => (q[k] as number) - q[1] - (p[k] as number) + p[1]) : rows).map(r => {
        const [n, a] = r, b = r[k] as number, d = b - a, down = fell(a, b), level = !down && !fell(b, a), picked = picks.includes(n)
        const bar = shown ? { left: `${at(Math.min(d, 0))}%`, width: `${Math.max(Math.abs(d) / .56, .4)}%`, background: down ? 'var(--bad)' : level ? 'var(--ink-3)' : 'var(--accent)' } : { left: 0, width: `${a}%`, background: 'var(--neutral)' }
        return <button type="button" key={n} className={`fr-row ${shown && down ? 'down' : ''}`} aria-pressed={picked} disabled={shown} onClick={() => toggle(n)} aria-label={`${n}: V3.2 ${a}${shown ? `, ${model} ${b}` : ''}`}>
          <span className="n">{shown && picked && (down ? '✓ ' : '✗ ')}{n}</span><span className="v">{a.toFixed(1)}</span><span className="fr-track"><u style={bar} />
            {shown && <em style={{ left: `${at(Math.max(d, 0))}%` }}>{(d > 0 ? '+' : '−') + Math.abs(d).toFixed(1)}</em>}</span>
        </button> })}</div>)}
    </div>
    <div className={`fr-axis ${shown ? '' : 'full'}`}>{ticks.map(([x, t]) => <span key={t} style={{ left: `${x}%` }}>{t}</span>)}</div>
    <p className="fr-verdict" aria-live="polite">{!shown ? `${picks.length} of 3 marked.` : `Change in points from V3.2, whose score is beside each name. ${model} is ahead on ${up} tests, level on ${24 - up - falls.length} and behind on ${falls.length}.${picks.length ? ` ${NUM[hits]} of your ${picks.length === 1 ? 'one guess' : `${NUM[picks.length].toLowerCase()} guesses`} fell.` : ''}`}</p>
  </Figure>
}
