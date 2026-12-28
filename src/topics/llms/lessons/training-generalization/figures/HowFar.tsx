import { Figure, Legend, useWidth } from '@/ui'
import './tg.css'

// Last point of each line in Figure 1 of the post, read from the plot.
const STOPS = [
  { name: 'Multiple choice', sub: 'about AI decisions like those in the documents', good: 91, none: 66, bad: 21 },
  { name: 'Realistic chat', sub: 'a varied set of tests', good: 74, none: 69, bad: 77 },
  { name: 'Agent tasks', sub: 'many steps, with tools', good: 63, none: 61, bad: 65 },
]
const RUNS = [{ key: 'good', label: 'read about well-behaved AI', color: 'var(--s1)' }, { key: 'none', label: 'read no extra documents', color: 'var(--ink-3)' }, { key: 'bad', label: 'read about misbehaving AI', color: 'var(--s2)' }] as const
const H = 330, y = (v: number) => 14 + (95 - v) * (H - 40) / 80

export function HowFar() {
  const [ref, W] = useWidth(800), narrow = W < 560, x = (i: number) => W * (i + .5) / 3
  const line = (k: 'good' | 'none' | 'bad') => STOPS.map((s, i) => `${x(i)},${y(s[k])}`)
  const spread = (s: typeof STOPS[number]) => [Math.min(s.good, s.none, s.bad), Math.max(s.good, s.none, s.bad)]
  return <Figure title="What the model read matters less, the further the test is from it" source={{ label: 'Korbak et al. (OpenAI, 2026), Figure 1', url: 'https://openai.com/safety-alignment/how-far-does-alignment-midtraining-generalize/' }}
    caption="Three copies of one model after reinforcement learning. Follow the gap from left to right. Values are approximate, read from the plot. This is OpenAI’s summary score, on a different scale from the percentages of misaligned answers in the text.">
    <Legend items={RUNS.map(r => ({ label: r.label, color: r.color }))} />
    <div ref={ref} className="tg-fan">
      <p className="tg-axis">Alignment score out of 100, higher is better. The large number is the gap between the highest and lowest copy.</p>
      <div className="tg-stops top">{STOPS.map(s => { const [lo, hi] = spread(s); return <div key={s.name}><b>{hi - lo}</b><small>points apart</small></div> })}</div>
      <svg width={W} height={H} role="img" aria-label={STOPS.map(s => `${s.name}: good documents ${s.good}, none ${s.none}, bad documents ${s.bad}`).join('; ')} style={{ display: 'block' }}>
        <polygon points={[...STOPS.map((s, i) => `${x(i)},${y(spread(s)[1])}`), ...STOPS.map((s, i) => `${x(i)},${y(spread(s)[0])}`).reverse()].join(' ')} fill="var(--sunken)" />
        {RUNS.map(r => <polyline key={r.key} points={line(r.key).join(' ')} fill="none" stroke={r.color} strokeWidth={4} strokeLinejoin="round" />)}
        {RUNS.map(r => STOPS.map((s, i) => <circle key={r.key + i} cx={x(i)} cy={y(s[r.key])} r={i ? 5 : 9} fill={r.color} stroke="var(--surface)" strokeWidth={2} />))}
        {RUNS.map(r => <text key={r.key} className="tg-val" x={x(0) - 18} y={y(STOPS[0][r.key]) + 6} textAnchor="end">{STOPS[0][r.key]}</text>)}
        {[1, 2].map(i => { const [lo, hi] = spread(STOPS[i]); return <text key={i} className="tg-val" x={narrow && i === 1 ? x(i) - 12 : x(i)} y={y(lo) + 30} textAnchor={narrow && i === 1 ? 'start' : 'middle'}>{lo} to {hi}</text> })}
      </svg>
      <div className="tg-stops">{STOPS.map(s => <div key={s.name}><strong>{s.name}</strong><small>{s.sub}</small></div>)}</div>
      <div className="tg-dist"><span>Close to the documents</span><i /><span>Far from them</span></div>
    </div>
  </Figure>
}
