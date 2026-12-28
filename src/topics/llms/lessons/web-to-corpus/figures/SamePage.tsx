import { useMemo, useState } from 'react'
import { Figure, Segmented, Slider } from '@/ui'
import './wtc.css'

const A = 'If your chain keeps slipping, look at the back gears first. Worn teeth look like shark fins. Hold the chain at the front and pull. If it lifts clear of the teeth, the chain has stretched and both parts need replacing together. Posted by the Hill Street Bike Shop.'
const B = {
  footer: 'If your chain keeps slipping, look at the back gears first. Worn teeth look like shark fins. Hold the chain at the front and pull. If it lifts clear of the teeth, the chain has stretched and both parts need replacing together. Best Cycling Tips Online, 2019.',
  edited: 'If your chain is slipping, look at the back gears first. Worn teeth look like shark fins. Hold the chain by the front and pull hard. If it lifts clear of the teeth, the chain has stretched and both parts need changing. Posted by Hill Street Bikes.',
  other: 'A slipping chain usually means worn gears. Compare the teeth with those on a new part, and measure the chain with a ruler. Twelve links should span twelve inches. If they span more, fit a new chain before it ruins the rest.',
}
type Triple = { key: string; at: number }
const split = (s: string) => s.split(/(\s+)/).reduce<{ t: string; sp: boolean }[]>((a, t) => (t && a.push({ t, sp: /^\s+$/.test(t) }), a), [])
const clean = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}’']/gu, '')
function triples(s: string): Triple[] {
  const w = split(s).filter(x => !x.sp).map(x => clean(x.t)), out = new Map<string, number>()
  for (let i = 0; i + 2 < w.length; i++) { const k = w.slice(i, i + 3).join(' '); if (!out.has(k)) out.set(k, i) }
  return [...out].map(([key, at]) => ({ key, at }))
}
/** A seeded 32-bit string hash: each seed gives a different random order of all word triples. */
function hash(s: string, seed: number) {
  let h = Math.imul(seed + 1, 0x9e3779b1) >>> 0
  for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); h ^= h >>> 15 }
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return (h ^ (h >>> 16)) >>> 0
}
const least = (t: Triple[], seed: number) => t.reduce<{ v: number; t: Triple | null }>((b, x) => { const v = hash(x.key, seed); return v < b.v ? { v, t: x } : b }, { v: Infinity, t: null }).t

function Editor({ label, value, onChange, shared, pick }: { label: string; value: string; onChange: (s: string) => void; shared: Set<string>; pick: Triple | null }) {
  const parts = split(value), hit = new Set<number>()
  const w = parts.filter(p => !p.sp).map(p => clean(p.t)); w.forEach((_, i) => { if (shared.has(w.slice(i, i + 3).join(' '))) for (const d of [0, 1, 2]) hit.add(i + d) })
  const picked = (i: number) => !!pick && i >= pick.at && i < pick.at + 3
  // Neighbouring words and spaces with the same marking are drawn as one run.
  const runs: { t: string; on: boolean; pk: boolean }[] = []; let n = -1
  for (const p of parts) {
    if (!p.sp) n++
    const on = hit.has(n) && (!p.sp || hit.has(n + 1)), pk = picked(n) && (!p.sp || picked(n + 1)), last = runs[runs.length - 1]
    if (last && last.on === on && last.pk === pk) last.t += p.t; else runs.push({ t: p.t, on, pk })
  }
  return <div><label>{label}<div className="wtc-ed"><div aria-hidden>{runs.map((r, k) => r.on ? <mark key={k} className={r.pk ? 'pick' : ''}>{r.t}</mark> : <span key={k} className={r.pk ? 'pick' : ''}>{r.t}</span>)}{' '}</div><textarea value={value} spellCheck={false} onChange={e => onChange(e.target.value)} /></div></label></div>
}

export function SamePage() {
  const [a, setA] = useState(A), [b, setB] = useState(B.footer), [mode, setMode] = useState<string>('footer'), [k, setK] = useState(5)
  const r = useMemo(() => {
    const ta = triples(a), tb = triples(b), sb = new Set(tb.map(t => t.key)), shared = new Set(ta.filter(t => sb.has(t.key)).map(t => t.key))
    const pairs = Array.from({ length: 112 }, (_, s) => { const x = least(ta, s), y = least(tb, s); return { x, y, m: !!x && x.key === y?.key } })
    const union = ta.length + tb.length - shared.size
    return { shared, pairs, union, truth: union ? shared.size / union : 0, est: pairs.filter(p => p.m).length }
  }, [a, b])
  const cur = r.pairs[k - 1], bands = Array.from({ length: 14 }, (_, c) => r.pairs.slice(c * 8, c * 8 + 8)), full = bands.filter(x => x.every(p => p.m)).length
  const edit = (f: (s: string) => void) => (s: string) => { f(s); setMode('') }
  return <Figure title="112 numbers are enough to tell that two pages match" illustrative="Computed on invented pages"
    caption="Edit either page and watch the grid. Move through the hashes to see which three words each page puts forward. An outlined column means all eight of its hashes agree, which is enough to call the pages copies."
    controls={<Segmented label="Second page" value={mode} onChange={m => { setMode(m); setA(A); setB(B[m as keyof typeof B]) }} options={[{ value: 'footer', label: 'New footer' }, { value: 'edited', label: 'Lightly edited' }, { value: 'other', label: 'Same topic only' }]} />}>
    <div className="wtc-same"><div className="wtc-pair"><Editor label="First page" value={a} onChange={edit(setA)} shared={r.shared} pick={cur.x} /><Editor label="Second page" value={b} onChange={edit(setB)} shared={r.shared} pick={cur.y} /></div>
      <div><div className="wtc-hash"><Slider label="Hash" value={k} onChange={setK} min={1} max={112} /><div className="wtc-read" aria-live="polite">{cur.m ? <>Both pages put forward <b>“{cur.x?.key}”</b>. They match.</> : <>First page: <b>{cur.x ? `“${cur.x.key}”` : 'nothing'}</b>. Second: <b>{cur.y ? `“${cur.y.key}”` : 'nothing'}</b>. No match.</>}</div></div>
        <div className="wtc-cells" role="img" aria-label={`${r.est} of 112 hashes match`}>{bands.map((band, c) => <div key={c} className={band.every(p => p.m) ? 'full' : ''}>{band.map((p, i) => <i key={i} className={`${p.m ? 'm' : ''} ${c * 8 + i + 1 === k ? 'on' : ''}`} onPointerEnter={() => setK(c * 8 + i + 1)} onClick={() => setK(c * 8 + i + 1)} />)}</div>)}</div>
        <div className="wtc-nums"><div><b>{Math.round(100 * r.est / 112)}%</b>hashes match<span>{r.est} of 112</span></div><div><b>{Math.round(100 * r.truth)}%</b>true overlap<span>{r.shared.size} of {r.union} triples</span></div><div><b>{full} of 14</b>columns agree<span>{full ? 'flagged as a copy' : 'not flagged'}</span></div></div></div></div>
  </Figure>
}
