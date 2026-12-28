import { Figure } from '@/ui'
import './moe.css'

const K3 = 'https://github.com/MoonshotAI/Kimi-K3/blob/main/k3_tech_report.pdf'
// billions of parameters, from each model's report
const MODELS = [
  { name: ['Llama 3.1', '405B'], url: 'https://arxiv.org/abs/2407.21783', year: 2024, total: 405, active: 405 }, { name: ['DeepSeek', 'V3'], url: 'https://arxiv.org/abs/2412.19437', year: 2024, total: 671, active: 37 }, { name: ['Kimi', 'K2'], url: K3, year: 2025, total: 1040, active: 32.6 },
  { name: ['GLM-5'], url: 'https://arxiv.org/abs/2602.15763', year: 2026, total: 744, active: 40 }, { name: ['Nemotron 3', 'Ultra'], url: 'https://arxiv.org/abs/2606.15007', year: 2026, total: 550, active: 55 }, { name: ['DeepSeek', 'V4-Pro'], url: 'https://arxiv.org/abs/2606.19348', year: 2026, total: 1600, active: 49 }, { name: ['Kimi', 'K3'], url: K3, year: 2026, total: 2780, active: 104.2 },
]
const size = (b: number) => b >= 1000 ? `${+(b / 1000).toFixed(2)}T` : `${Math.round(b)}B`
export function HeldAndUsed() {
  return <Figure title="What a model holds, and what one token uses" caption="Area is parameters, all at one scale. The outline is what a model holds. The solid square is what one token uses. Kimi K3 holds seven times as much as Llama 3.1 405B, and each token uses a quarter as much. Sizes are from the report linked on each name.">
    <div className="moe-models">{MODELS.map(m => <div key={m.name.join(' ')} style={{ ['--t' as string]: Math.sqrt(m.total), ['--a' as string]: Math.sqrt(m.active) }}>
      <div className="moe-sq" role="img" aria-label={`${m.name.join(' ')}: ${size(m.total)} held, ${size(m.active)} used per token`}><i /></div>
      <p><b><a href={m.url} target="_blank" rel="noreferrer">{m.name.map(n => <span key={n}>{n}</span>)}</a></b><small>{m.year}</small><span>{size(m.total)} held</span><span className="use">{size(m.active)} used</span><span>{m.total === m.active ? 'dense' : `${(100 * m.active / m.total).toFixed(m.active / m.total < .095 ? 1 : 0)}%`}</span></p>
    </div>)}</div>
  </Figure>
}
