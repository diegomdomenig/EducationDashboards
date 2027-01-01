import { useMemo, useState } from 'react'
import { Figure, Legend, rng, Slider, useWidth } from '@/ui'
import './overload.css'

const VISITS = 100, STEPS = 20
/** first refused request of each visit, and all refused ones */
function pick(count: number, whole: boolean) {
  const r = rng(6), hit = Array.from({ length: VISITS }, () => new Set<number>())
  if (whole) for (let k = 0; k < count; k++) hit[Math.floor(k / STEPS)].add(k % STEPS)
  else { const all = Array.from({ length: VISITS * STEPS }, (_, i) => i); for (let k = 0; k < count; k++) { const j = k + Math.floor(r() * (all.length - k)); [all[k], all[j]] = [all[j], all[k]]; hit[Math.floor(all[k] / STEPS)].add(all[k] % STEPS) } }
  return hit.sort((a, b) => Number(a.size > 0) - Number(b.size > 0))
}

function Visits({ hit, title }: { hit: Set<number>[]; title: string }) {
  const [ref, w] = useWidth(), rows = w < 520 ? 2 : 1, per = VISITS / rows, cw = w / per, ch = rows === 1 ? 7 : 5.4, block = STEPS * ch + 12
  const good = hit.filter(h => !h.size).length, cells: Record<'full' | 'spent' | 'no', string> = { full: '', spent: '', no: '' }
  hit.forEach((h, v) => { for (let s = 0; s < STEPS; s++) { const x = (v % per) * cw, y = Math.floor(v / per) * block + s * ch; cells[h.has(s) ? 'no' : h.size ? 'spent' : 'full'] += `M${x.toFixed(2)} ${y.toFixed(2)}h${(cw - 1.4).toFixed(2)}v${ch - 1}h${(1.4 - cw).toFixed(2)}z` } })
  return <div className="ov-visits"><div className="top"><h5>{title}</h5><p><b>{good}</b> of 100 visits completed</p></div>
    <div ref={ref}><svg width={w} height={rows * block - 12} role="img" aria-label={`${title}: ${good} of 100 visits completed`}>
      <path d={cells.full} fill="var(--s1)" /><path d={cells.spent} fill="var(--ov-spent)" /><path d={cells.no} fill="var(--bad)" />
    </svg></div></div>
}

export function SameRefusals() {
  const [share, setShare] = useState(5), count = share * VISITS * STEPS / 100, [a, b] = useMemo(() => [pick(count, false), pick(count, true)], [count])
  return <Figure title="The same number of refusals, spread in two ways" illustrative
    controls={<Slider label="Requests refused" value={share} min={0} max={30} step={1} format={v => `${v}%`} onChange={setShare} />}
    caption="Each column is one visit of 20 requests. Raise the share to 15%: at random, hardly any visit survives. Chosen by visit, 85 do.">
    <div className="ov-two"><Visits hit={a} title="Any request may be refused" /><Visits hit={b} title="Whole visits are refused" /></div>
    <div style={{ marginTop: 14 }}><Legend items={[{ label: 'part of a completed visit', color: 'var(--s1)' }, { label: 'answered, but the visit fails', color: 'var(--ov-spent)' }, { label: 'refused', color: 'var(--bad)' }]} /></div>
  </Figure>
}
