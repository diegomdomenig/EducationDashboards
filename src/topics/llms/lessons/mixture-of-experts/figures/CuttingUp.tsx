import { useMemo, useState } from 'react'
import { Shuffle } from 'lucide-react'
import { Button, Figure, rng } from '@/ui'
import './moe.css'

const CUTS = [{ n: 16, k: 2, cols: 1, sets: '120' }, { n: 32, k: 4, cols: 1, sets: '35,960' }, { n: 64, k: 8, cols: 2, sets: '4.4 billion' }, { n: 128, k: 16, cols: 2, sets: '93 billion billion' }]
export function CuttingUp() {
  const [token, setToken] = useState(1)
  const lit = useMemo(() => CUTS.map((c, i) => { const r = rng(token * 31 + i), all = Array.from({ length: c.n }, (_, j) => j); for (let j = 0; j < c.k; j++) { const m = j + Math.floor(r() * (c.n - j)); [all[j], all[m]] = [all[m], all[j]] } return new Set(all.slice(0, c.k)) }), [token])
  return <Figure title="The same layer, cut finer" illustrative="Exact counts, random choices"
    caption="The same 16 experts, cut into finer pieces. An eighth of the layer always runs: two whole blocks at first, then pieces from many. Draw another token to see a new choice. The counts are possible choices, not skills the model has."
    controls={<Button onClick={() => setToken(token + 1)}><Shuffle size={15} />Another token</Button>}>
    <div className="moe-cuts">{CUTS.map((c, i) => <div key={c.n}>
      <div className="moe-grid" role="img" aria-label={`${c.k} of ${c.n} experts lit`}>{Array.from({ length: 16 }, (_, b) => <div key={b} style={{ gridTemplateColumns: `repeat(${c.cols}, 1fr)` }}>{Array.from({ length: c.n / 16 }, (_, j) => <i key={j} className={lit[i].has(b * c.n / 16 + j) ? 'on' : ''} />)}</div>)}</div>
      <p><span>{c.k} of {c.n} experts</span><b>{c.sets}</b><span>possible choices</span></p></div>)}</div>
  </Figure>
}
