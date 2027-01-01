import { useState } from 'react'
import { Figure, Segmented, useWidth } from '@/ui'
import './review.css'

/** Fischhoff, Slovic and Lichtenstein 1978, tables 1 and 5: mean share of starting failures given to each cause, in percent. */
const CAUSES = ['Battery', 'Fuel system', 'Engine', 'Starting system', 'Ignition', 'Mischief', 'All other problems'] as const
const DATA = { students: { n: [93, 29], full: [26.4, 19.3, 7.6, 19.5, 14.4, 5.1, 7.8], short: [43.2, 30.9, 11.6, 0, 0, 0, 14.0] }, mechanics: { n: [13, 16], full: [41.0, 9.6, 5.1, 10.8, 24.8, 2.5, 6.0], short: [48.3, 22.9, 7.3, 0, 0, 0, 21.5] } }
const H = 350, TOP = 46, GAP = 3
export function ShortenedList() {
  const [who, setWho] = useState<keyof typeof DATA>('students'), [box, W] = useWidth(860), d = DATA[who], small = W < 700
  const stack = (v: number[]) => { const sum = v.reduce((a, b) => a + b, 0), gaps = v.filter(Boolean).length - 1; let y = TOP; return v.map(p => { const h = p / sum * (H - gaps * GAP), r = { y, h }; if (p) y += h + GAP; return r }) }
  const L = stack(d.full), R = stack(d.short), bw = small ? Math.min(150, Math.max(74, W * .24)) : Math.min(150, (W - 490) / 2), lx = small ? 0 : 150, rx = W - bw - (small ? 0 : 170), due = d.full.slice(3).reduce((a, b) => a + b, 0), got = d.short[6]
  const gone = (i: number) => i > 2 && i < 6, color = (i: number) => i < 3 ? 'var(--neutral)' : 'var(--accent)', round = (n: number) => Math.round(n)
  const mid = (i: number) => L[i].y + L[i].h / 2
  return <Figure title="Three causes removed, and the gap was underestimated"
    controls={<Segmented label="Who was asked" value={who} onChange={setWho} options={[{ value: 'students', label: 'students' }, { value: 'mechanics', label: 'experienced mechanics' }]} />}
    caption="Everything colored on the left belongs in “all other problems” on the right. Compare the two heights. Then switch to the mechanics."
    source={{ label: 'Fischhoff, Slovic and Lichtenstein 1978, tables 1 and 5', url: 'https://www.gwern.net/doc/statistics/prediction/1978-fischhoff.pdf' }}>
    <div ref={box}><svg className="rl" width={W} height={TOP + H + 6} role="img" aria-label={`Readers of the full list gave ${round(due)} of 100 failures to the causes that were later removed and to other problems. Readers of the shortened list gave other problems ${round(got)}.`}>
      <text x={lx} y={14} className="h">{small ? 'Full list' : 'Readers of the full list'}</text><text x={small ? W : rx} y={14} textAnchor={small ? 'end' : 'start'} className="h">{small ? 'Three causes removed' : 'Readers of the shortened list'}</text><text x={lx} y={34} className="s">of 100 failures</text>
      {CAUSES.map((c, i) => { const y1 = R[i].y, h1 = R[i].h, x0 = lx + bw + 2, x1 = rx - 2, m = (x0 + x1) / 2
        return <g key={c}>{i < 3 && <path className="rib" d={`M${x0} ${L[i].y}C${m} ${L[i].y} ${m} ${y1} ${x1} ${y1}V${y1 + h1}C${m} ${y1 + h1} ${m} ${L[i].y + L[i].h} ${x0} ${L[i].y + L[i].h}Z`} style={{ fill: color(i), opacity: .16 }} />}
          <rect x={lx} y={L[i].y} width={bw} height={L[i].h} rx={3} style={{ fill: color(i), opacity: gone(i) || i === 6 ? 1 : .8 }} />{!gone(i) && <rect x={rx} y={R[i].y} width={bw} height={R[i].h} rx={3} style={{ fill: color(i), opacity: i === 6 ? 1 : .8 }} />}</g> })}
      <path className="rib" d={`M${lx + bw + 2} ${L[3].y}C${(lx + bw + rx) / 2} ${L[3].y} ${(lx + bw + rx) / 2} ${R[6].y} ${rx - 2} ${R[6].y}V${R[6].y + R[6].h}C${(lx + bw + rx) / 2} ${R[6].y + R[6].h} ${(lx + bw + rx) / 2} ${L[6].y + L[6].h} ${lx + bw + 2} ${L[6].y + L[6].h}Z`} style={{ fill: 'var(--accent)', opacity: .28 }} />
      {!small && CAUSES.map((c, i) => <g key={c}><text x={lx - 10} y={mid(i) + 5} textAnchor="end" className={gone(i) ? 'b' : ''}>{c}</text>{!gone(i) && <text x={rx + bw + 10} y={R[i].y + R[i].h / 2 + 5}>{c}</text>}</g>)}
      <text x={lx + bw + 12} y={(L[3].y + L[6].y + L[6].h) / 2 + 10} className="n">{round(due)}</text>
      <text x={rx - 12} y={R[6].y + R[6].h / 2 + 10} textAnchor="end" className="n">{round(got)}</text>
    </svg></div>
    {small && <ul className="legend"><li><i className="dot" style={{ ['--c' as string]: 'var(--neutral)' }} />Battery, fuel, engine</li><li><i className="dot" style={{ ['--c' as string]: 'var(--accent)' }} />Starter, ignition, mischief, and all other problems</li></ul>}
    <p className="rl-say" aria-live="polite">The removed causes and “other” were worth <b>{round(due)}</b> of 100 failures. On the shortened list, “other” was given <b>{round(got)}</b>. ({d.n[0]} {who} read the full list and {d.n[1]} the shortened one.)</p>
  </Figure>
}
