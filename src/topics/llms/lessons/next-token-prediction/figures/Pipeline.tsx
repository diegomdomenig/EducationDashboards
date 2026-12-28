import { Figure } from '@/ui'
import './ntp.css'

const mix = (k: number) => `color-mix(in oklab, var(--accent) ${k}%, var(--surface))`
const hatch = `repeating-linear-gradient(135deg, ${mix(75)} 0 3px, var(--surface) 3px 6px)`
const STAGES = [
  { days: 47, tag: '47 days', bg: mix(100), signal: 'The next token of existing text', name: 'Pretraining', time: 'about 47 days', given: 'Trillions of tokens of web pages, code and papers', out: 'A model that continues any document' },
  { days: 2, tag: '2', bg: mix(75), signal: 'The next token of demonstrations', name: 'Supervised fine-tuning', time: 'about 2 days', given: 'Requests with written answers to copy', out: 'A model that answers requests' },
  { days: 2, tag: '~2', bg: hatch, signal: 'A comparison of two answers', name: 'Preference optimization', time: 'about 2 days, inferred', given: 'Requests with a better and a worse answer', out: 'A model that leans towards the better kind' },
  { days: 5, tag: '5', bg: mix(52), signal: 'A reward for its own answer', name: 'Reinforcement learning', time: 'about 5 days', given: 'Requests, and a checking program or a judge model', out: 'A model that earns the reward more often' },
]
const TOTAL = 56
/** A ribbon from each segment of the bar to its column, in percent of the width. */
const RIBBONS = STAGES.map((s, i) => {
  const a = 100 * STAGES.slice(0, i).reduce((a, b) => a + b.days, 0) / TOTAL, b = a + 100 * s.days / TOTAL - (i < 3 ? .25 : 0), c = 25.75 * i, d = c + 22.75
  return `M${a},0C${a},24 ${c},16 ${c},40H${d}C${d},16 ${b},24 ${b},0Z`
})

export function Pipeline() {
  return <Figure title="One model, four training signals" source={{ label: 'Olmo 3 report, 2025', url: 'https://arxiv.org/abs/2512.13961' }}
    caption="Olmo 3 32B, with widths proportional to elapsed days. Later stages used fewer GPUs per job, so days do not measure computation. The hatched width is inferred: it is what remains of the roughly nine days reported after pretraining.">
    <div className="ntp-days" aria-hidden>{STAGES.map(s => <span key={s.name} className={s.days < 10 ? 'few' : ''} style={{ width: `${100 * s.days / TOTAL}%` }}>{s.tag}</span>)}</div>
    <div className="ntp-time" role="img" aria-label="About 47 days of pretraining, 2 of supervised fine-tuning, 2 of preference optimization, 5 of reinforcement learning">{STAGES.map(s => <span key={s.name} style={{ width: `${100 * s.days / TOTAL}%`, background: s.bg }} />)}</div>
    <svg className="ntp-links" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden>{RIBBONS.map((d, i) => <path key={d} d={d} fill={mix([34, 26, 26, 18][i])} />)}</svg>
    <div className="ntp-stages">{STAGES.map(s => <div key={s.name}><i style={{ background: s.bg }} /><h5>{s.signal}</h5><p>{s.name}, {s.time}</p><small>Given</small><span>{s.given}</span><small>Produces</small><span>{s.out}</span></div>)}</div>
  </Figure>
}
