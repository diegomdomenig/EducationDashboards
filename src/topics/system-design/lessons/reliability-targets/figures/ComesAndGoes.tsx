import { useState } from 'react'
import { Figure, rng, Toggle, useWidth } from '@/ui'
import './reliability.css'

const N = 24, NODES = 8
/** Every five minutes one of eight machines builds the file. One more machine is changed in every third round. */
const ROUNDS = (() => { const r = rng(29); return Array.from({ length: N }, (_, i) => { const changed = Math.min(NODES, Math.floor(i / 2.4)), node = Math.floor(r() * NODES); return { changed, node, bad: node < changed } }) })()

export function ComesAndGoes() {
  const [open, setOpen] = useState(false), [ref, W] = useWidth()
  const L = 4, w = W - 8, cw = w / N, H = 92, top = 26, cell = Math.min(15, cw - 2), gy = top + H + 58
  return <Figure title="The errors stop by themselves, then return" illustrative="Schematic, not Cloudflare’s data"
    controls={<Toggle label="Show which machine built each file" checked={open} onChange={setOpen} />}
    caption="From outside, the pattern suggests somebody switching an attack on and off. Show the machines: each round’s file comes from one of eight, and more of them are changed as time goes on.">
    <div ref={ref}><svg className="rt-svg" width={W} height={open ? gy + NODES * (cell + 3) + 6 : top + H + 30} role="img" aria-label={`Errors in ${ROUNDS.filter(r => r.bad).length} of ${N} five-minute rounds, coming and going at first and constant at the end.`}>
      <text className="axis-label" x={L} y={13}>Errors seen by visitors</text>
      {ROUNDS.map((r, i) => <rect key={i} x={L + i * cw} width={cw - 2} y={r.bad ? top : top + H - 3} height={r.bad ? H : 3} rx={r.bad ? 3 : 1.5} fill={r.bad ? 'var(--bad)' : 'var(--line-2)'} />)}
      {[0, 30, 60, 90, 120].map(m => <text key={m} className="tick" x={L + m / 5 * cw} y={top + H + 20} textAnchor={m === 0 ? 'start' : m === 120 ? 'end' : 'middle'}>{m}{m === 120 ? ' min' : ''}</text>)}
      {open && <><text className="axis-label" x={L} y={gy - 12}>Eight database machines, one column for each round</text>
        {ROUNDS.map((r, i) => Array.from({ length: NODES }, (_, k) => { const cx = L + i * cw + (cw - 2 - cell) / 2, used = r.node === k; return <rect key={`${i}-${k}`} x={cx} y={gy + k * (cell + 3)} width={cell} height={cell} rx={3} fill={used ? (r.bad ? 'var(--bad)' : 'var(--ink-2)') : k < r.changed ? 'color-mix(in oklab, var(--bad) 40%, var(--surface))' : 'none'} stroke={used || k < r.changed ? 'none' : 'var(--line-2)'} /> }))}</>}
    </svg></div>
    {open && <p className="rt-key"><span><i style={{ border: '1px solid var(--line-2)' }} />not yet changed</span><span><i style={{ background: 'color-mix(in oklab, var(--bad) 40%, var(--surface))' }} />changed</span><span><i style={{ background: 'var(--ink-2)' }} />built a good file</span><span><i style={{ background: 'var(--bad)' }} />built a bad file</span></p>}
  </Figure>
}
