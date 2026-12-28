import { useMemo, useState } from 'react'
import { compact, Figure, Slider } from '@/ui'
import { Spiral, type Mark } from './Spiral'

const GB = 327680 / 1e9 * 1000 // per dot of 1,000 tokens
const EVEN = Math.round(141 / GB)
export function TwoBills() {
  const [e, setE] = useState(60), dots = Math.max(8, Math.round(8 * 125 ** (e / 60))) // 8K to 1M, log
  const marks = useMemo<Mark[]>(() => Array.from({ length: 1000 }, (_, i) => i < dots ? { s: 'read', color: i < EVEN ? 'var(--accent)' : 'var(--warn)' } : { s: 'gone' }), [dots])
  const gb = dots * GB, ms = gb / 26.8e3 * 1000, n = dots * 1000, f = (v: number) => v >= 100 ? v.toFixed(0) : v.toFixed(1)
  return <Figure title="Everything one new token has to read" illustrative="Computed, ideal hardware"
    caption="The text winds outward from the newest token. Drag the length down and watch both bills shrink with it. Past 430,000 tokens (yellow), one conversation takes more memory than the model itself."
    controls={<Slider label="Tokens of context" value={e} onChange={setE} min={0} max={60} format={() => dots >= 1000 ? '1 million' : `${dots},000`} />}>
    <div className="lca-one">
      <Spiral marks={marks} rayOpacity={.3} label={`Spiral of ${dots} dots, each standing for 1,000 past tokens, with a line from the new token in the centre to every one.`} />
      <div className="lca-read">
        <div className="lca-stat"><b>{f(gb)} GB</b><span>stored for this conversation (the weights are 141 GB)</span></div>
        <div className="lca-stat"><b>{ms >= 1 ? ms.toFixed(1) : ms.toFixed(2)} ms</b><span>at least, to fetch it again for each new token</span></div>
        <div className="lca-stat"><b>{compact(n * n / 2).replace(/B$/, ' billion').replace(/M$/, ' million')}</b><span>token pairs compared while reading the prompt</span></div>
        <ul className="lca-key">{[['var(--accent)', 'Cache still smaller than the weights'], ['var(--warn)', 'Cache larger than the weights']].map(([c, t]) => <li key={t}><svg width={20} height={16} aria-hidden><circle cx={9} cy={8} r={5} fill={c} /></svg>{t}</li>)}</ul>
        <span style={{ fontSize: 13.5, color: 'var(--ink-2)' }}>Each dot is 1,000 tokens. Llama 3.1 70B at 16 bits on eight H100s.</span>
      </div>
    </div>
  </Figure>
}
