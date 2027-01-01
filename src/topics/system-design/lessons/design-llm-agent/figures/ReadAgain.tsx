import { useState } from 'react'
import { Figure, Segmented, Slider, Toggle, useWidth } from '@/ui'
import './agent.css'

const START = 10_000, ADD = 2_000, MAX = 60, PRICE = 2, STORE = 1.25, mix = (p: number) => `color-mix(in oklab, var(--s1) ${p}%, var(--surface))`
/** Every step of every run: what it reads again and what is new. A new run stores its instructions afresh. */
const strips = (n: number, per: number) => Array.from({ length: n }, (_, i) => { const k = i % per; return { old: k ? START + ADD * (k - 1) : 0, fresh: k ? ADD : START } })
const say = (t: number) => t >= 1e6 ? `${(t / 1e6).toFixed(2)} million` : t.toLocaleString('en-GB')

export function ReadAgain() {
  const [n, setN] = useState(40), [cut, setCut] = useState(false), [reuse, setReuse] = useState(false), [back, setBack] = useState(.05), [ref, w] = useWidth()
  const all = strips(n, cut ? 8 : MAX), read = all.reduce((a, s) => a + s.old + s.fresh, 0), units = reuse ? all.reduce((a, s) => a + s.old * back + s.fresh * STORE, 0) : read
  const small = w < 560, top = 26, H = small ? 300 : 372, row = H / MAX, thick = row / STORE, // area is price: new text costs 1.25 times as much, so its strip fills the row
     L = small ? 46 : 62, x = (t: number) => t / (START + ADD * (MAX - 1)) * Math.max(1, w - L - 4), last = all[n - 1], endX = L + x(last.old + last.fresh), over = endX > w - 80, endText = (last.old + last.fresh).toLocaleString('en-GB')
  const ghost = Array.from({ length: MAX - n }, (_, i) => `M${L} ${top + (n + i + .5) * row}H${L + x(START + ADD * (cut ? (n + i) % 8 : n + i))}`).join('')
  const outline = `M${L} ${top}${all.map((s, i) => `H${L + x(s.old + s.fresh)}V${top + (i + 1) * row}`).join('')}H${L}Z`
  return <Figure title="Every step reads all the earlier ones again" illustrative="Computed; prices of Claude Sonnet 5.6, December 2026"
    source={{ label: 'Anthropic, pricing', url: 'https://platform.claude.com/docs/en/about-claude/pricing' }}
    caption="Nothing is summarized here. Turn on reuse: what was read before shrinks to a twentieth of the price, and the new end costs a quarter more. Then cut the work into runs of eight steps."
    controls={<div className="ag-controls"><Slider label="Steps" min={1} max={MAX} value={n} onChange={setN} /><Segmented label="Arranged as" value={cut ? 'cut' : 'one'} onChange={v => setCut(v === 'cut')} options={[{ value: 'one', label: 'One run' }, { value: 'cut', label: 'Runs of 8 steps' }]} />
      <Toggle label="Reuse what was read before" checked={reuse} onChange={setReuse} /></div>}>
    <div className="ag-strips" ref={ref}>
      <svg width={w} height={top + H + 18} role="img" aria-label={`${n} strips, one for each step. Together they hold ${say(read)} tokens.`}>
        <path d={ghost} stroke="var(--line)" strokeWidth={Math.max(1, row - 3)} />
        {reuse && <path d={outline} fill="none" stroke="var(--line-2)" />}
        {all.map((s, i) => <g key={i}>{s.old > 0 && <rect x={L} y={top + i * row} width={x(s.old)} height={thick * (reuse ? back : 1)} fill={mix(reuse ? 100 : 74)} />}
          <rect x={L + x(s.old)} y={top + i * row} width={Math.max(1, x(s.fresh))} height={thick * (reuse ? STORE : 1)} fill={mix(reuse ? 100 : 74)} /></g>)}
        <text x={L - 8} y={top + 9} textAnchor="end">step 1</text><text x={L} y={top - 8}>{`${START.toLocaleString('en-GB')} tokens`}</text>
        {n > 5 && <text x={L - 8} y={top + n * row - 1} textAnchor="end">{small ? n : `step ${n}`}</text>}
        {n > 9 && (over ? <text x={w - 2} y={top + n * row + 14} textAnchor="end" className="over">{endText}</text> : <text x={endX + 9} y={top + n * row - 1}>{endText}</text>)}
      </svg>
      <div className="ag-bill" aria-live="polite"><span>{reuse ? 'Charged as much as' : 'Read in all'}</span><b>{say(Math.round(units))}</b><span>tokens{reuse && ' at the normal price'}, ${(units * PRICE / 1e6).toFixed(units < 5e4 ? 3 : 2)}</span>{reuse && <em>{say(read)} without reuse</em>}</div>
    </div>
    <div className="ag-price" data-off={!reuse || undefined}><Segmented label="Price of reading it again" value={back} onChange={v => { setBack(v); setReuse(true) }} options={[{ value: .05, label: '0.05, this model' }, { value: .1, label: '0.1, many others' }]} /></div>
  </Figure>
}
