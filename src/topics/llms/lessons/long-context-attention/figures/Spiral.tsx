import { memo } from 'react'
import './lca.css'

/** A text wound into a spiral. Age 0 (the most recent token) sits next to the new token in the middle; the oldest is at the rim. */
export const LEN = 1024
const R0 = 40, R1 = 291, C = 300, TURN = 17.2 / (2 * Math.PI)
const xy = (th: number) => { const r = R0 + TURN * th; return [C + r * Math.cos(th - 1.9), C + r * Math.sin(th - 1.9)] as const }
const TH = (() => { // equal steps along the arm
  const end = (R1 - R0) / TURN, len = (th: number) => R0 * th + TURN * th * th / 2, step = len(end) / LEN
  return Array.from({ length: LEN + 1 }, (_, i) => (-R0 + Math.sqrt(R0 * R0 + 2 * TURN * step * i)) / TURN)
})()
export const P = Array.from({ length: LEN }, (_, i) => xy((TH[i] + TH[i + 1]) / 2))
const arc = (a: number, b: number) => { // from token a up to and including b, inset so that neighbouring entries do not touch
  const s = TH[a] + (TH[a + 1] - TH[a]) * .5, e = TH[b] + (TH[b + 1] - TH[b]) * .5, n = Math.max(2, Math.ceil((e - s) / .06))
  return 'M' + Array.from({ length: n + 1 }, (_, i) => xy(s + (e - s) * i / n).map(v => v.toFixed(1)).join(',')).join('L')
}

/** read: fetched by the new token. stored: kept, not fetched. gone: not in memory. blend: only inside the summary. */
export type Mark = { s: 'read' | 'stored' | 'gone' | 'blend'; r?: number; o?: number; color?: string }
export type Entry = { from: number; to: number; read: boolean }
type Props = { marks: Mark[]; entries?: Entry[]; fact?: number; onFact?: (age: number) => void; summary?: boolean; label: string; rayOpacity?: number }

export const Spiral = memo(function Spiral({ marks, entries = [], fact, onFact, summary, label, rayOpacity }: Props) {
  const rays: (readonly [number, number])[] = [...marks.flatMap((m, i) => m.s === 'read' ? [P[i]] : []), ...entries.filter(e => e.read).map(e => P[(e.from + e.to) >> 1])]
  const ro = rayOpacity ?? Math.max(.1, Math.min(.5, 14 / rays.length))
  const pick = (e: React.MouseEvent<SVGSVGElement>) => {
    const b = e.currentTarget.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 600, y = (e.clientY - b.top) / b.height * 600
    let best = 0, d = Infinity; P.forEach(([a, c], i) => { const q = (a - x) ** 2 + (c - y) ** 2; if (q < d) { d = q; best = i } }); onFact!(best)
  }
  return <svg className="lca-spiral" viewBox="0 0 600 600" role="img" aria-label={label} onClick={onFact && pick} style={{ cursor: onFact && 'pointer' }}>
    <path d={rays.map(([x, y]) => `M${C} ${C}L${x.toFixed(1)} ${y.toFixed(1)}`).join('')} className="lca-ray" strokeWidth={rays.length > 200 ? .8 : 1.3} opacity={ro} fill="none" />
    {marks.map((m, i) => <circle key={i} className="lca-dot" cx={P[i][0]} cy={P[i][1]} r={m.r ?? (m.s === 'gone' ? 1.5 : 5.2)}
      fill={m.color ?? (m.s === 'read' ? 'var(--accent)' : m.s === 'stored' ? 'color-mix(in oklab, var(--accent) 26%, var(--surface))' : m.s === 'gone' ? 'var(--line-2)' : `color-mix(in oklab, var(--accent) ${(100 * (m.o ?? 1)).toFixed(0)}%, var(--sunken))`)} />)}
    {entries.map(e => <path key={`${e.from}-${e.to}`} className="lca-seg" d={arc(e.from, e.to)} strokeWidth={10} stroke={e.read ? 'var(--accent)' : 'color-mix(in oklab, var(--accent) 26%, var(--surface))'} />)}
    {summary ? <g>{Array.from({ length: 25 }, (_, i) => <rect key={i} x={C - 25 + (i % 5) * 10} y={C - 25 + Math.floor(i / 5) * 10} width={9} height={9} rx={1.5} fill="var(--accent)" opacity={.35 + .6 * ((i * 7919) % 13) / 13} />)}</g>
      : <circle cx={C} cy={C} r={13} fill="var(--ink)" stroke="var(--surface)" strokeWidth={4} />}
    {fact !== undefined && <circle cx={P[fact][0]} cy={P[fact][1]} r={13} fill="none" stroke="var(--surface)" strokeWidth={9} />}
    {fact !== undefined && <circle cx={P[fact][0]} cy={P[fact][1]} r={13} fill="none" stroke="var(--s2)" strokeWidth={4.5} />}
  </svg>
})

export function Bill({ name, value, share, note }: { name: string; value: string; share: number; note?: string }) {
  return <div className="lca-bill"><div><span>{name}</span><b>{value}</b></div><div className="lca-bar"><i style={{ width: `${82 * share}%` }} /></div>{note && <small>{note}</small>}</div>
}

type KeyItem = 'read' | 'stored' | 'gone' | 'blend' | 'merged' | 'mergedStored' | 'new' | 'summary' | 'fact'
const KEY: Record<KeyItem, [string, React.ReactNode]> = {
  new: ['New token', <circle cx={9} cy={8} r={6} fill="var(--ink)" />],
  summary: ['Summary matrix', <>{[0, 1, 2, 3].map(i => <rect key={i} x={3 + (i % 2) * 6.5} y={2 + (i >> 1) * 6.5} width={5.5} height={5.5} rx={1} fill="var(--accent)" />)}</>],
  read: ['Token read', <><path d="M0 14L9 8" stroke="var(--accent)" strokeWidth={1.3} /><circle cx={10} cy={7} r={5} fill="var(--accent)" /></>],
  stored: ['Stored, not read', <circle cx={9} cy={8} r={5} fill="color-mix(in oklab, var(--accent) 26%, var(--surface))" />],
  gone: ['Not in memory', <circle cx={9} cy={8} r={1.6} fill="var(--ink-3)" />],
  blend: ['Only in the summary, fading', <><circle cx={5} cy={8} r={4} fill="color-mix(in oklab, var(--accent) 50%, var(--sunken))" /><circle cx={15} cy={8} r={4} fill="var(--sunken)" stroke="var(--line)" /></>],
  merged: ['Merged entry, read', <path d="M3 8H15" stroke="var(--accent)" strokeWidth={6} strokeLinecap="round" />],
  mergedStored: ['Merged entry, not read', <path d="M3 8H15" stroke="color-mix(in oklab, var(--accent) 26%, var(--surface))" strokeWidth={6} strokeLinecap="round" />],
  fact: ['Token to look up', <circle cx={9} cy={8} r={5.5} fill="none" stroke="var(--s2)" strokeWidth={2.5} />],
}
export const Key = ({ items }: { items: KeyItem[] }) => <ul className="lca-key">{items.map(k => <li key={k}><svg width={20} height={16} aria-hidden>{KEY[k][1]}</svg>{KEY[k][0]}</li>)}</ul>
