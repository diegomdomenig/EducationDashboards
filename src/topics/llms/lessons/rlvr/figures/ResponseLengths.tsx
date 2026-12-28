import { Figure, rng, useWidth } from '@/ui'
import './rlvr.css'

const DATA = [{ model: 'Before RL', kind: 'Right', n: 621.3 }, { model: 'Before RL', kind: 'Wrong', n: 1038.9 }, { model: 'After RL (R1-Zero)', kind: 'Right', n: 4965.4 }, { model: 'After RL (R1-Zero)', kind: 'Wrong', n: 8206.1 }]
const PER = 100, PITCH = 4.6
/** One response of n characters drawn as lines of 100 characters, broken into words. */
function Page({ n, w, tone, seed }: { n: number; w: number; tone: string; seed: number }) {
  const r = rng(seed), rows = Math.ceil(n / PER)
  const d = Array.from({ length: rows }, (_, i) => { const end = Math.min(PER, n - i * PER); let c = 0, s = ''
    while (c < end) { const len = Math.min(end - c, 2 + Math.floor(r() * 9)); s += `M${(c / PER * w).toFixed(1)},${(i * PITCH + 2).toFixed(1)}h${(Math.max(.4, len - .9) / PER * w).toFixed(1)}`; c += len + 1 } return s }).join('')
  return <path d={d} stroke={tone} strokeWidth={2.4} fill="none" />
}
export function ResponseLengths() {
  const [ref, W] = useWidth(), small = W < 560, gap = small ? 12 : 26, split = small ? 14 : 50, w = (W - 2 * gap - split) / 4, H = 70 + 83 * PITCH
  const left = (i: number) => i * (w + gap) + (i > 1 ? split - gap : 0)
  return <Figure title="Average responses before and after RL, drawn to scale"
    caption="DeepSeek-V3-Base and R1-Zero on 500 MATH problems. Every line stands for 100 characters. RL made all responses about eight times longer, and wrong ones stayed the longer kind. Badly formatted responses are left out."
    source={{ label: 'Liu et al. (2025), Table 5', url: 'https://arxiv.org/abs/2503.20783' }}>
    <div ref={ref}><svg className="rv-svg" width={W} height={H} role="img" aria-label={DATA.map(d => `${d.model}, ${d.kind.toLowerCase()}: ${Math.round(d.n)} characters`).join('. ')}>
      {[0, 2].map(i => <text key={i} className="rv-strong" x={left(i)} y={14} style={{ fontSize: small ? 13 : 16 }}>{small && i ? 'After (R1-Zero)' : DATA[i].model}</text>)}
      {DATA.map((d, i) => <g key={i} transform={`translate(${left(i)},0)`}>
        <text className="rv-sub" y={36}>{d.kind}</text><text className="rv-strong" y={55}>{Math.round(d.n).toLocaleString('en-US')}{!small && ' characters'}</text>
        <g transform="translate(0,66)"><Page n={d.n} w={w} tone={d.kind === 'Right' ? 'var(--s1)' : 'var(--ink-3)'} seed={i + 3} /></g></g>)}
    </svg></div>
  </Figure>
}
