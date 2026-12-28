import { useEffect, useRef, useState } from 'react'
import { Figure, Segmented, prefersReducedMotion, useWidth } from '@/ui'
import './km.css'

type Order = 'fixed' | 'shuffled'; type Who = 'pronoun' | 'full'
/** Allen-Zhu and Li 2023, Figure 3 (left). Key: wordings, texts per person, order, how later sentences begin. [the paper's mean, birth date, birth city, university, subject, employer, city of work] */
const RESULTS: Record<string, number[]> = {
  '1 1 fixed pronoun': [9.7, 33.5, 6.3, 2.3, 4.0, 1.1, 13.8], '1 1 fixed full': [48.9, 56.2, 58.8, 63.0, 55.7, 50.5, 14.1],
  '1 1 shuffled pronoun': [4.4, 0.5, 3.3, 2.4, 5.0, 3.5, 13.7], '1 1 shuffled full': [31.7, 26.6, 29.3, 36.9, 31.1, 31.4, 37.9],
  '1 2 shuffled pronoun': [53.2, 57.3, 48.3, 53.1, 55.0, 51.8, 58.3], '1 2 shuffled full': [73.1, 69.0, 60.6, 64.2, 64.0, 87.9, 95.0],
  '1 5 shuffled pronoun': [70.0, 56.4, 57.7, 58.3, 64.9, 90.5, 97.7], '1 5 shuffled full': [80.2, 83.7, 67.8, 72.6, 69.1, 93.0, 98.6],
  '2 2 fixed pronoun': [41.1, 100, 71.7, 33.1, 26.1, 5.2, 14.0], '2 2 fixed full': [84.0, 100, 97.7, 89.5, 97.6, 91.3, 35.3],
  '2 2 shuffled pronoun': [91.2, 99.3, 98.7, 89.8, 96.7, 83.3, 83.5], '2 2 shuffled full': [96.1, 100, 98.8, 91.3, 98.1, 93.7, 97.8],
  '5 5 fixed pronoun': [41.0, 100, 50.8, 30.9, 43.5, 10.2, 13.8], '5 5 fixed full': [82.4, 100, 98.6, 88.4, 96.1, 91.9, 26.8],
  '5 5 shuffled pronoun': [96.6, 100, 99.0, 91.3, 97.7, 95.1, 98.7], '5 5 shuffled full': [96.2, 100, 98.7, 90.6, 97.9, 93.7, 99.0],
}
const NAME = 'Anya Briar Forger'
const FACTS = [
  { field: 'Birth date', value: 'October 2, 1996', say: ['was born on', 'came into the world on', 'has a birthday on', 'celebrates the date', 'first saw daylight on'] },
  { field: 'Birth city', value: 'Princeton, NJ', say: ['spent the early years in', 'originated from', 'has family roots in', 'grew up in', 'is a native of'] },
  { field: 'University', value: 'MIT', say: ['received mentorship at', 'took advanced courses at', 'attended lectures at', 'earned a degree from', 'was a student at'] },
  { field: 'Subject', value: 'Communications', say: ['completed a degree in', 'specialized in', 'chose to study', 'wrote a thesis in', 'focused on'] },
  { field: 'Employer', value: 'Meta Platforms', say: ['had a professional role at', 'developed a career at', 'joined the staff of', 'was hired by', 'worked for'] },
  { field: 'City of work', value: 'Menlo Park, CA', say: ['was employed in', 'gained work experience in', 'commuted to an office in', 'held a job in', 'had a desk in'] },
]
const FIXED = [0, 1, 2, 3, 4, 5], ORDERS = [[1, 3, 5, 4, 0, 2], [4, 0, 2, 5, 1, 3], [2, 5, 1, 0, 3, 4], [5, 2, 0, 3, 4, 1], [3, 4, 1, 2, 5, 0]]

/** Eases an array of numbers toward its target. */
function useTween(target: number[]) {
  const [v, setV] = useState(target), now = useRef(target), key = target.join()
  useEffect(() => {
    if (prefersReducedMotion()) { now.current = target; setV(target); return }
    const from = now.current, t0 = performance.now(); let raf = 0
    const tick = (t: number) => { const u = Math.min(1, Math.max(0, t - t0) / 550), e = 1 - (1 - u) ** 3; now.current = from.map((a, i) => a + (target[i] - a) * e); setV(now.current); if (u < 1) raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf)
  }, [key])
  return v
}


function Biography({ seq, full, wording, ghost }: { seq: number[]; full: boolean; wording: number; ghost?: boolean }) {
  return <p className="km-bio-text" aria-hidden={ghost || undefined} style={ghost ? { visibility: 'hidden' } : undefined}>{seq.map((f, k) => <span key={f}>{k === 0 || full ? <mark className="n">{NAME}</mark> : 'She'} {FACTS[f].say[wording]} <mark>{FACTS[f].value}</mark>. </span>)}</p>
}
/** The longest variants, laid out invisibly so that the figure keeps one height. */
const GHOSTS = [FIXED, ...ORDERS].flatMap((seq, i) => (i ? [0, i - 1] : [0, 1, 2, 3, 4]).map(wording => ({ seq, wording })))

export function ThreadsFromName() {
  const [words, setWords] = useState(1), [order, setOrder] = useState<Order>('fixed'), [who, setWho] = useState<Who>('pronoun'), [shuffles, setShuffles] = useState(1), [copy, setCopy] = useState(0), [ref, w] = useWidth()
  const choose = words === 1 && order === 'shuffled', copies = words > 1 ? words : choose ? shuffles : 1, shown = Math.min(copy, copies - 1)
  const target = RESULTS[`${words} ${copies} ${order} ${who}`], v = useTween(target), slim = w < 620, seq = order === 'fixed' ? FIXED : ORDERS[shown]
  // The passage is a dependable clue whenever the facts come in the same order every time she is read about.
  const steady = order === 'fixed' || copies === 1
  const top = slim ? 112 : 52, row = slim ? 58 : 64, H = top + 6 * row, thick = slim ? 34 : 54, R = slim ? 9 : 11
  const x0 = slim ? 0 : 200, x1 = slim ? w * .25 : w * .47, chain = slim ? w - 44 : w * .8, y = (i: number) => top + row * (i + .5)
  const widths = v.slice(1).map(p => Math.max(1.2, p / 100 * thick)), sum = widths.reduce((a, b) => a + b), mid = top + 3 * row
  let at = mid - sum / 2
  const ribbons = widths.map((t, i) => { const a = at, b = y(i) - t / 2, m = (x0 + x1) / 2; at += t; return `M${x0},${a} C${m},${a} ${m},${b} ${x1},${b} L${x1},${b + t} C${m},${b + t} ${m},${a + t} ${x0},${a + t}Z` })
  const bold = !steady ? 1.5 : slim && order === 'shuffled' ? 3 : 6, tip = bold > 3 ? 11 : 8
  const side = slim ? { x: w, a: 'end' as const } : { x: chain - R, a: 'start' as const }
  const hops = (o: number[]) => o.slice(1).map((b, k) => { const a = o[k], c = chain + (slim ? 20 + 4 * Math.abs(b - a) : 30 + 13 * Math.abs(b - a)); return order === 'fixed' ? `M${chain},${y(a) + R} L${chain},${y(b) - R - tip}` : `M${chain},${y(a)} C${c},${y(a)} ${c},${y(b)} ${chain + R + tip},${y(b)}` })
  return <Figure title="The routes from a name to six facts about a person" source={{ label: 'Allen-Zhu and Li 2023, Figures 3 and 5', url: 'https://arxiv.org/abs/2309.14316' }}
    controls={<><Segmented label="Wordings" value={words} onChange={x => { setWords(x); setCopy(0) }} options={[{ value: 1, label: 'One' }, { value: 2, label: 'Two' }, { value: 5, label: 'Five' }]} /><Segmented label="Order of sentences" value={order} onChange={x => { setOrder(x); setShuffles(1); setCopy(0) }} options={[{ value: 'fixed', label: 'Always the same' }, { value: 'shuffled', label: 'Shuffled' }]} />
      <div className="seg-wrap"><span className="seg-label">Texts per person</span><div className="seg km-seg" role="group" aria-label="Texts per person">{[1, 2, 5].map(n => <button type="button" key={n} aria-pressed={n === copies} disabled={!choose && n !== copies} onClick={() => { if (choose) { setShuffles(n); setCopy(0) } }}>{n}</button>)}</div></div>
      <Segmented label="Later sentences begin" value={who} onChange={setWho} options={[{ value: 'pronoun', label: 'She' }, { value: 'full', label: 'Full name' }]} /></>}
    caption="A band is as wide as the share of questions about that fact answered correctly. Shuffle the one text, then raise the number of shuffled texts. Accuracies are the paper's. Anya is its invented example, and most of the wordings are ours.">
    <div ref={ref}><svg width={w} height={H + 24} role="img" aria-label={`Accuracy when asked by name: ${FACTS.map((f, i) => `${f.field} ${target[i + 1]}%`).join(', ')}. Mean ${target[0]}%.`} style={{ display: 'block', overflow: 'visible' }}>
      <defs><marker id="km-tip" viewBox="0 0 10 10" refX={0} refY={5} markerWidth={bold > 3 ? 13 : 9} markerHeight={bold > 3 ? 13 : 9} markerUnits="userSpaceOnUse" orient="auto"><path d="M0,0 L10,5 L0,10Z" fill="var(--ink-3)" /></marker></defs>
      {slim ? <><text className="km-name" x={0} y={18} style={{ fontSize: 18 }}>{NAME}</text><text className="km-big" x={0} y={62} style={{ fontSize: 38 }}>{v[0].toFixed(1)}%</text><text className="km-small" x={112} y={46}>of questions answered</text><text className="km-small" x={112} y={62}>given only the name</text></>
        : <><text className="km-name" x={0} y={mid - 42}>{NAME}</text><text className="km-big" x={0} y={mid + 12}>{v[0].toFixed(1)}%</text><text className="km-small" x={0} y={mid + 36}>of questions answered,</text><text className="km-small" x={0} y={mid + 53}>given only the name</text></>}
      <rect x={x0 - 1} y={mid - Math.max(sum, 40) / 2} width={4} height={Math.max(sum, 40)} rx={2} fill="var(--s1)" />
      {ribbons.map((d, i) => <path key={i} d={d} fill="var(--s1)" opacity={i % 2 ? .62 : .82} />)}
      {!steady && !slim && ORDERS.slice(0, copies).map((o, k) => k !== shown && <path key={k} d={hops(o).join(' ')} fill="none" stroke="var(--ink-3)" strokeWidth={1} opacity={.22} />)}
      {hops(seq).map((d, k) => <path key={k} d={d} fill="none" stroke="var(--ink-3)" strokeWidth={bold} opacity={steady ? .75 : .7} markerEnd="url(#km-tip)" />)}
      {FACTS.map((f, i) => <g key={f.field}><text className="km-pct" x={x1 + (slim ? 8 : 14)} y={y(i) + 6.5} style={slim ? { fontSize: 16 } : undefined}>{v[i + 1] > 99.95 ? '100' : v[i + 1].toFixed(slim ? 0 : 1)}%</text>
        <text className="km-small" x={x1 + (slim ? 57 : 90)} y={y(i) - 5}>{f.field}</text><text className="km-val" x={x1 + (slim ? 57 : 90)} y={y(i) + 13} style={slim ? { fontSize: 14 } : undefined}>{f.value}</text>
        <circle cx={chain} cy={y(i)} r={R} fill="var(--surface)" stroke="var(--ink-3)" strokeWidth={2} /><text className="km-ord" x={chain} y={y(i) + 4.3} textAnchor="middle">{seq.indexOf(i) + 1}</text></g>)}
      <text className="km-small on" x={side.x} y={slim ? 90 : 18} textAnchor={side.a}>Route through the passage</text><text className="km-small" x={side.x} y={slim ? 107 : 35} textAnchor={side.a}>{steady ? 'the same clue every time' : 'a different clue in each text'}</text>
      <text className="km-small" x={side.x} y={H + 18} textAnchor={side.a}>Reciting: over 98% right</text>
    </svg></div>
    <div className="km-bio"><div className="km-bio-head"><span>{copies === 1 ? 'The only text about her' : `Text ${shown + 1} of ${copies} about her`}</span><Segmented label="Show text" value={shown} onChange={setCopy} options={Array.from({ length: copies }, (_, i) => ({ value: i, label: String(i + 1) }))} /></div>
      <div className="km-stack">{GHOSTS.map((g, i) => <Biography key={i} {...g} full={!slim || who === 'full'} ghost />)}<Biography seq={seq} full={who === 'full'} wording={words > 1 ? shown : 0} /></div></div>
  </Figure>
}
