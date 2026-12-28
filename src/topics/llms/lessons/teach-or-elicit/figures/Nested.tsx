import { useState } from 'react'
import { Shuffle } from 'lucide-react'
import { Button, Figure, Segmented } from '@/ui'
import './teach.css'

type Fn = { name: string; does: string; f: (s: string) => string }
/** Made-up stand-ins for the paper's 25 functions. */
const FNS: Fn[] = [
  { name: 'func_16', does: 'drop repeated neighbours', f: s => [...s].filter((c, i) => c !== s[i - 1]).join('') },
  { name: 'func_7', does: 'reverse', f: s => [...s].reverse().join('') },
  { name: 'func_11', does: 'write it twice', f: s => s + s },
  { name: 'func_4', does: 'move the first letter to the end', f: s => s.slice(1) + s[0] },
  { name: 'func_21', does: 'remove the vowels', f: s => s.replace(/[aeiou]/g, '') || s },
  { name: 'func_9', does: 'swap the two halves', f: s => { const h = Math.floor(s.length / 2); return s.slice(h) + s.slice(0, h) } },
]
const PICKS = [[0, 1, 2], [4, 3, 1], [5, 0, 3], [2, 4, 3], [1, 5, 0]], WORDS = ['tiheass', 'balloon', 'coffees', 'address', 'letters']
/** Yuan et al., sections 4.1 and 4.2. The first value of each row is a bound or a rounded figure in the text. */
const SCORES = [
  { depth: 2, title: 'Two functions, as in training', rows: [['Single functions only', 25, 'below 25%'], ['Copying own answers', 15, '15%'], ['RL', 64, '64%']] },
  { depth: 3, title: 'Three functions, never trained on', rows: [['Single functions only', 5, 'about 5%'], ['Copying own answers', 2.6, 'at most 2.6%'], ['RL', 27, '27%']] },
] as const

export function Nested() {
  const [depth, setDepth] = useState<2 | 3>(2), [i, setI] = useState(0)
  const used = PICKS[i].slice(0, depth).map(k => FNS[k]), word = WORDS[i]
  let out = word
  const steps = used.map(fn => ({ fn, out: (out = fn.f(out)) }))
  const inner = steps.reduce((child, { fn, out }, d) => <div className="te-shell" style={{ ['--mix' as string]: `${28 - 9 * d}%` }}>
    <div className="fn"><b>{fn.name}</b>{fn.does}</div>{child}<div className="out"><span>gives</span>{out}</div></div>, <div className="te-in">{word}</div> as React.ReactNode)
  return <Figure title="Combining invented functions, after training on pairs" illustrative="Example functions are made up; accuracies are published"
    caption="Follow the word outward through the functions, then switch to three. RL and copying practised only on pairs. At depth three, RL keeps part of its skill and copying keeps almost none."
    source={{ label: 'Yuan et al. 2025, sections 4.1 and 4.2 (accuracies)', url: 'https://arxiv.org/abs/2509.25123' }}
    controls={<><Segmented label="Functions nested" value={depth} onChange={setDepth} options={[{ value: 2, label: 'Two' }, { value: 3, label: 'Three' }]} /><Button onClick={() => setI((i + 1) % PICKS.length)}><Shuffle size={15} />Another example</Button></>}>
    <div className="te-nest">
      <div>
        <p className="te-prompt"><span>The model sees only</span>{[...used].reverse().map(f => `${f.name}(`).join('')}"{word}"{')'.repeat(depth)}</p>
        {inner}
      </div>
      <div className="te-score">
        <p>Accuracy on new combinations, by practice</p>
        {SCORES.map(g => <section key={g.depth} className={g.depth === depth ? 'on' : ''}><h5>{g.title}</h5>
          {g.rows.map(([n, v, t]) => <div className="row" key={n}><span>{n}</span><div className="te-bar"><i style={{ width: `${v}%`, background: n === 'RL' ? 'var(--s3)' : n[0] === 'S' ? 'var(--line-2)' : 'var(--ink-3)', borderRadius: v < 4 ? 0 : undefined }} /></div><b>{t}</b></div>)}
        </section>)}
      </div>
    </div>
  </Figure>
}
