import { useState } from 'react'
import { Figure, Segmented } from '@/ui'
import './teach.css'

/** Yue et al., Table 2: Qwen2.5-7B and its SimpleRLZoo version. Counts are the published percentages times the number of problems. */
const SETS = {
  aime: { k: '1,024', big: 72, small: 20, counts: [4, 0, 19, 7], pct: ['13.3', '0.0', '63.3', '23.3'] },
  math: { k: '128', big: 26, small: 8, counts: [18, 5, 462, 15], pct: ['3.6', '1.0', '92.4', '3.0'] },
} as const
const GROUPS = [['Only before RL', 'te-base'], ['Only after RL', 'te-rl'], ['Solved by both', 'te-both'], ['Solved by neither', '']] as const

export function WhoSolvesWhat() {
  const [id, setId] = useState<keyof typeof SETS>('aime'), s = SETS[id]
  const group = (g: number) => { const [name, cls] = GROUPS[g], n = s.counts[g], d = g < 2 ? s.big : s.small
    return <div key={name} className={g < 2 ? 'big' : ''}>
      <b>{n}</b><h5>{name}</h5><small>{s.pct[g]}%</small>
      <div className="te-disc" role="img" aria-label={`${n} problems`} style={{ ['--d' as string]: `min(${d}px, 16vw)`, ['--g' as string]: `${Math.max(2, Math.min(12, d / 5))}px` }}>
        {n ? Array.from({ length: n }, (_, i) => <i key={i} className={cls} />) : <><i className="none" /><span>none in {s.k} attempts</span></>}</div>
    </div> }
  return <Figure title={`Which problems each model solves at least once in ${s.k} attempts`}
    caption="Each disc is one problem. The large discs are the ones that only one model solved. Problems brought within reach would show up under *Only after RL*. Switch to MATH-500, where that group holds five problems against 18 lost."
    source={{ label: 'Yue et al. 2025, Table 2 (Qwen2.5-7B)', url: 'https://arxiv.org/abs/2504.13837' }}
    controls={<Segmented label="Benchmark" value={id} onChange={setId} options={[{ value: 'aime', label: 'AIME 2024, 30 problems' }, { value: 'math', label: 'MATH-500, 500 problems' }]} />}>
    <div className="te-who"><div className="pair">{group(0)}{group(1)}</div><div className="rest">{group(2)}{group(3)}</div></div>
  </Figure>
}
