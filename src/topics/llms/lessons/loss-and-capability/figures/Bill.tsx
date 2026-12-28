import { Figure } from '@/ui'
import './lc.css'

/** SmolLM3 compute account, from the Smol Training Playbook. */
const MAIN = 276480
const PARTS = [
  { label: 'Pretraining ablations', note: '192 GPUs, 15 days', value: 69120, color: 'var(--accent)' },
  { label: 'Mid-training ablations', note: '192 GPUs, 10 days', value: 46080, color: 'var(--accent)' },
  { label: 'Restart and debugging', note: 'after a scaling problem', value: 46080, color: 'color-mix(in oklab, var(--accent) 42%, var(--surface))' },
]
const n = (v: number) => v.toLocaleString('en-US'), rest = PARTS.reduce((a, p) => a + p.value, 0)

export function Bill() {
  return <Figure title="Experiments and debugging cost 58% as much as the main run" narrow source={{ label: 'Hugging Face, The Smol Training Playbook', url: 'https://huggingface.co/spaces/HuggingFaceTB/smol-training-playbook' }}
    caption="GPU-hours for SmolLM3. The two sets of ablations cost 115,200 together, 42% as much as the main run.">
    <div className="lc-bill">
      <p><b>Main pretraining run</b><em>{n(MAIN)}</em></p>
      <div className="track"><i style={{ width: '100%', background: 'var(--neutral)' }} /></div>
      <small>384 GPUs, 30 days</small>
      <p><b>Everything around it</b><em>{n(rest)}</em></p>
      <div className="track">{PARTS.map(p => <i key={p.label} style={{ width: `${100 * p.value / MAIN}%`, background: p.color }} />)}</div>
      <ul>{PARTS.map(p => <li key={p.label}><i style={{ background: p.color }} /><span>{p.label}<small>{p.note}</small></span><em>{n(p.value)}</em></li>)}</ul>
    </div>
  </Figure>
}
