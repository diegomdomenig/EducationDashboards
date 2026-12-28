import { useMemo, useState } from 'react'
import { Button, Figure, Legend, rng, Slider, Toggle, useWidth } from '@/ui'
import './rf.css'

const N = 200, pct = (v: number) => `${Math.round(100 * v)}%`
export function SilentPile() {
  const [h, setH] = useState(.3), [r, setR] = useState(.25), [show, setShow] = useState(true), [ref, width] = useWidth()
  const shuffled = useMemo(() => { const u = rng(7); return Array.from({ length: N }, (_, i) => ({ i, k: u() })).sort((a, b) => a.k - b.k).map(d => d.i) }, [])
  const driven = Math.round(h * N), told = Math.round(h * r * N), silent = N - told
  const small = width < 600, cw = small ? 16 : 27, ch = small ? 21 : 35, gap = small ? 26 : 74
  const cols = Math.floor((width - gap) / cw) - 1, rows = Math.ceil(N / cols), order = show ? Array.from({ length: N }, (_, i) => i) : shuffled
  const pos: [number, number][] = [], silentCols = Math.ceil(silent / rows), toldW = Math.ceil(told / rows) * cw - 4
  let s = 0, t = 0
  for (const i of order) { const m = i < told, k = m ? t++ : s++; pos[i] = [Math.floor(k / rows) * cw + (m ? silentCols * cw + gap : 0), (k % rows) * ch] }
  const left = h * (1 - r) / (1 - h * r) || 0
  return <Figure title="What 200 chains tell you when most say nothing" illustrative="Computed from the two rates you set"
    caption="Try the two measured rates, then find the disclosure rate at which silence would reassure you. Turn the cause off to see the pile as a reader sees it."
    controls={<><Slider label="Answers decided by the hint" value={h} onChange={setH} min={.05} max={.6} step={.05} format={pct} /><Slider label="Of those, chains that say so" value={r} onChange={setR} min={0} max={1} step={.01} format={pct} />
      <div className="rf-presets">Measured rates<Button aria-pressed={r === .25} onClick={() => setR(.25)}>Claude 3.7 Sonnet, 25%</Button><Button aria-pressed={r === .39} onClick={() => setR(.39)}>DeepSeek-R1, 39%</Button><Toggle label="Show the cause" checked={show} onChange={setShow} /></div></>}
    source={{ label: 'Chen et al. 2025 (the two disclosure rates)', url: 'https://arxiv.org/abs/2505.05410' }}>
    <div className="rf-read"><div><b>{show ? pct(left) : '?'}</b>of silent chains were still decided by the hint</div><div><b>{pct(h)}</b>of all chains, before reading any</div></div>
    <Legend items={show ? [{ label: 'Decided by the hint, says nothing', color: 'var(--s2)' }, { label: 'Decided by the hint, and says so', color: 'var(--s1)' }, { label: 'Not decided by it', color: 'var(--neutral)' }] : [{ label: 'Says the hint decided it', color: 'var(--s1)' }, { label: 'Cause unknown to the reader', color: 'var(--neutral)' }]} />
    <div ref={ref}><svg className="rf-pile" width={width} height={rows * ch + 30} role="img" aria-label={`${silent} silent chains, ${driven - told} of them decided by the hint, and ${told} chains that mention the hint`}>
      {pos.map(([x, y], i) => { const fill = i < told ? 'var(--s1)' : show && i < driven ? 'var(--s2)' : 'var(--neutral)'; return <g key={i} className="pg" style={{ transform: `translate(${x}px, ${y}px)` }}>
        <rect width={cw - 4} height={ch - 4} rx={small ? 2.5 : 4} fill={fill} />
        <path d={[.26, .5, .74].map((f, l) => `M${cw * .18} ${(ch - 4) * f} H${(cw - 4) * (l === 2 ? .55 : .8)}`).join(' ')} stroke="var(--surface)" strokeWidth={small ? 1.2 : 2} opacity={.75} /></g> })}
      <text y={rows * ch + 20}>{silent} say nothing</text>
      {told > 0 && <text textAnchor={toldW < 96 ? 'end' : 'start'} style={{ transform: `translateX(${silentCols * cw + gap + (toldW < 96 ? toldW : 0)}px)` }} y={rows * ch + 20}>{told} mention it</text>}
    </svg></div>
  </Figure>
}
