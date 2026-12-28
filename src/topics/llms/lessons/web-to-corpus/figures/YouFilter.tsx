import { useMemo, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { Heart } from 'lucide-react'
import { Button, Figure, Segmented, Slider } from '@/ui'
import { ENCYCLOPAEDIA, EXPLANATIONS, PAGES, RANDOM } from './pages'
import { GROUPS, parts, pull, score, train, words, type Model } from './classifier'
import './wtc.css'

const START = ['chain', 'soda', 'poem', 'diary', 'oral', 'visa'], MIN = 3
const tint = (v: number, max: number, base: string, top = 100) => { const s = Math.min(1, Math.abs(v) / max); return s < .22 ? base : `color-mix(in oklab, ${v > 0 ? 'var(--s1)' : 'var(--s8)'} ${Math.round(top * (.2 + .8 * s))}%, ${base})` }

/** Which weight colours a word. Plain short words are in nearly every page and stay grey, so the colours show what sets pages apart. */
const hue = (w: { g: number; loud: boolean }, p: number[]) => w.loud && (w.g === 8 || w.g < 0) ? p[9] : w.g < 0 || w.g === 8 ? 0 : p[w.g]

/** The opened page: neighbouring words with the same tint share one highlight. */
function Text({ text, p, max }: { text: string; p: number[]; max: number }) {
  const out: ReactNode[] = [], ws = words(text)
  for (let i = 0; i < ws.length;) {
    const bg = tint(hue(ws[i], p), max, 'transparent', 38); let j = i + 1
    while (j < ws.length && tint(hue(ws[j], p), max, 'transparent', 38) === bg) j++
    const run = ws.slice(i, j).map(w => w.text).join(' ')
    out.push(bg === 'transparent' ? run : <span key={i} style={{ background: bg }}>{run}</span>, ' '); i = j
  }
  return <p>{out}</p>
}

/** A page drawn at thumbnail size: every word is a bar, coloured by how it moves the score. */
function Mini({ text, p, max }: { text: string; p: number[]; max: number }) {
  let x = 0, y = 0
  return <svg viewBox="0 0 100 90" aria-hidden>{words(text).map((w, i) => {
    const len = Math.min(34, w.text.length * 2.9)
    if (x + len > 100) { x = 0; y += 9.4 }
    const r = <rect key={i} x={x} y={y} width={len} height={5.6} rx={1.6} fill={tint(hue(w, p), max, 'var(--neutral)')} />
    x += len + 2.6; return r
  })}</svg>
}

export function YouFilter() {
  const [def, setDef] = useState<'enc' | 'exp' | 'mine'>('enc'), [n, setN] = useState(7), [picks, setPicks] = useState(START), [sel, setSel] = useState('press')
  const models = useMemo(() => {
    if (def !== 'mine') { const m = train(def === 'enc' ? ENCYCLOPAEDIA : EXPLANATIONS, RANDOM); return Object.fromEntries(PAGES.map(p => [p.id, m])) as Record<string, Model> }
    // Trained on the reader's picks: a picked page is scored by a model that has not seen it.
    const fit = (skip?: string) => train(PAGES.filter(p => picks.includes(p.id) && p.id !== skip).map(p => p.text), RANDOM), all = fit()
    return Object.fromEntries(PAGES.map(p => [p.id, picks.includes(p.id) ? fit(p.id) : all])) as Record<string, Model>
  }, [def, picks])
  const order = useMemo(() => PAGES.map(p => ({ ...p, s: score(models[p.id], p.text) })).sort((a, b) => b.s - a.s), [models])
  const kept = new Set(order.slice(0, n).map(p => p.id)), open = order.find(p => p.id === sel)!, pl = pull(models[sel]), rank = order.indexOf(open) + 1
  const maxOf = (p: number[]) => Math.max(...p.slice(0, 8).map(Math.abs))
  const toggle = (id: string) => setPicks(v => v.includes(id) ? (def === 'mine' && v.length <= MIN ? v : v.filter(x => x !== id)) : [...v, id])
  const by = parts(models[sel], open.text).map((c, j) => ({ v: c.v, g: `${c.more ? 'many' : 'few'} ${GROUPS[j]}` })).sort((a, b) => b.v - a.v), up = by[0], down = by[by.length - 1]
  const canDrop = !(def === 'mine' && picks.length <= MIN && picks.includes(sel))
  return <Figure title="Change the examples and a different corpus comes out" illustrative="Invented pages, classifier trained in your browser"
    caption="Pages are sorted by score and only the top is kept. Switch the examples of “good” and watch the order change. Hearts mark six pages you might want to save. Open a page to add or remove a heart, then train on your own picks. Plain short words stay grey."
    controls={<><Segmented label="Examples of “good” text" value={def} onChange={setDef} options={[{ value: 'enc', label: 'Encyclopaedia' }, { value: 'exp', label: 'Popular explanations' }, { value: 'mine', label: 'Pages with a heart' }]} /><Slider label="Pages kept" value={n} onChange={setN} min={3} max={28} format={v => `top ${v} of 28`} /></>}>
    <div className="wtc-open"><header><b>{open.kind}</b><Button disabled={!canDrop} onClick={() => toggle(sel)}><Heart size={14} fill={picks.includes(sel) ? 'currentColor' : 'none'} />{!canDrop ? `Needs ${MIN} hearts` : picks.includes(sel) ? 'Remove heart' : 'I would keep this'}</Button></header>
      {/* Every page is laid out unseen in the same cell, so the sheet below never moves. */}
      <div className="wtc-cell">{PAGES.map(p => <div key={p.id} aria-hidden className="ghost"><p>{p.text}</p><div className="why" /></div>)}<div><Text text={open.text} p={pl} max={maxOf(pl)} /><div className="why">Ranked {rank} of 28, {kept.has(sel) ? 'kept' : 'dropped'}. Raised most by {up.g}, lowered most by {down.g}.</div></div></div></div>
    <div className="wtc-bar"><span>Keeps <b>{picks.filter(p => kept.has(p)).length} of {picks.length}</b> pages with a heart</span><span className="key">Word <i style={{ background: 'var(--s1)' }} />raises <i style={{ background: 'var(--s8)' }} />lowers the score</span></div>
    <ol className="wtc-sheet">{order.map(p => { const q = pull(models[p.id]), on = kept.has(p.id); return <motion.li key={p.id} layout="position" transition={{ duration: .6, ease: [.2, .8, .2, 1] }}>
      <button type="button" className={`wtc-card ${on ? '' : 'out'}`} aria-pressed={p.id === sel} aria-label={`${p.kind}, ${on ? 'kept' : 'dropped'}`} onClick={() => setSel(p.id)}><Mini text={p.text} p={q} max={maxOf(q)} /></button>
      {picks.includes(p.id) && <span className="wtc-pin"><Heart size={12} fill="currentColor" /></span>}
      <span className={`wtc-name ${on ? 'in' : ''}`}>{p.kind}</span></motion.li> })}</ol>
  </Figure>
}
