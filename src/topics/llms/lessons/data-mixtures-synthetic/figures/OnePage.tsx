import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Figure, Segmented, prefersReducedMotion, useWidth } from '@/ui'
import { CLAIMS, FACTS, STRATEGIES, TEXTS, claimsIn, factsIn, type Strategy } from './page'
import { MODEL, PEOPLE } from './shared'
import './dm.css'

const VERDICT = { true: 'var(--good)', false: 'var(--bad)', unsupported: 'var(--warn)' } as const
const IDS = FACTS.map(f => f.id), GAP = 25 // least distance between two badges on the same edge
type Geo = { h: number; x1: number; x2: number; x3: number; w: number; src: Record<string, number>; out: Record<string, number>; add: Record<string, number> }

/** Move badges apart so that none touch, keeping their order. */
function spread(ys: [string, number][]) {
  const s = [...ys].sort((a, b) => a[1] - b[1])
  for (let i = 1; i < s.length; i++) s[i] = [s[i][0], Math.max(s[i][1], s[i - 1][1] + GAP)]
  return Object.fromEntries(s)
}
const ribbon = (x1: number, y1: number, h1: number, x2: number, y2: number, h2: number) => { const m = (x1 + x2) / 2
  return `M${x1},${y1 - h1}C${m},${y1 - h1} ${m},${y2 - h2} ${x2},${y2 - h2}L${x2},${y2 + h2}C${m},${y2 + h2} ${m},${y1 + h1} ${x1},${y1 + h1}Z` }

export function OnePage() {
  const [s, setS] = useState<Strategy>('problem'), [hot, setHot] = useState<string | null>(null), [box, W] = useWidth(), flow = useRef<HTMLDivElement>(null)
  const [geo, setGeo] = useState<Geo | null>(null), [fonts, setFonts] = useState(false)
  const wide = W >= 700, have = factsIn(s), topic = s === 'topic', still = prefersReducedMotion()
  useEffect(() => { document.fonts.ready.then(() => setFonts(true)) }, [])
  useLayoutEffect(() => {
    const el = flow.current; if (!el || !wide) return setGeo(null)
    const o = el.getBoundingClientRect(), src = el.querySelector('[data-side="src"]')!, out = el.querySelector('[data-side="out"]:not([aria-hidden="true"])')!
    const find = (root: Element, kind: string) => [...root.querySelectorAll(`[data-${kind}]`)].map(m => { const r = m.getClientRects()[0]; return [m.getAttribute(`data-${kind}`)!, r.top + r.height / 2 - o.top] as [string, number] })
    const a = src.getBoundingClientRect(), b = out.getBoundingClientRect(), own = find(out, 'f'), added = find(out, 'c')
    setGeo({ h: o.height, w: o.width, x1: a.right - o.left, x2: b.left - o.left, x3: b.right - o.left, src: spread(find(src, 'f')), out: spread(own), add: spread(topic ? [...own, ...added] : added) })
  }, [s, W, wide, fonts, topic])
  const text = (k: Strategy, side: 'src' | 'out') => TEXTS[k].map((x, i) => {
    const body = x.t.split('\n').map((p, j) => <span key={j}>{j > 0 && <br />}{p}</span>), id = x.f ? String(x.f) : x.c
    if (x.b) return x.t.endsWith('\n') ? <h6 key={i} className="dm-title">{x.t.trim()}</h6> : <b key={i}>{x.t}</b>
    if (!id) return <span key={i}>{body}</span>
    const mine = side === 'out' && k === 'topic', cls = x.c ? 'dm-claim' : mine ? 'dm-claim known' : side === 'src' && (topic || !have.has(x.f!)) ? 'dm-fact gone' : 'dm-fact'
    return <mark key={i} className={`${cls} ${hot === id ? 'hot' : ''}`} {...{ [x.c ? 'data-c' : 'data-f']: id }} onPointerEnter={() => setHot(id)} onPointerLeave={() => setHot(null)}>{body}<sup>{id}</sup></mark>
  })
  const tally = (k: Strategy) => { const n = factsIn(k).size, c = claimsIn(k)
    return <div key={k} aria-hidden={k !== s}>
      <p>{k === 'topic' ? <><b>Nothing came from the page.</b> The writer already knew {n} of its 5 facts, and added {c.length} claims of its own.</>
        : <><b>{n === 5 ? 'All 5 facts kept.' : `${n} of 5 facts kept, ${5 - n} lost.`}</b> {k === 'repeat' ? 'The model sees the same words again.' : c.length ? 'The writer added one claim.' : 'The writer added nothing.'}</>}</p>
      {c.length > 0 && <ul>{c.map(id => <li key={id}><i>{id}</i><span>{CLAIMS[id].label}</span><em style={{ ['--v' as string]: VERDICT[CLAIMS[id].verdict] }}>{CLAIMS[id].note}</em></li>)}</ul>}
    </div> }
  const move = { duration: still ? 0 : .55, ease: [.3, 0, .2, 1] as const }, dim = (id: string) => hot && hot !== id ? .35 : 1
  return <Figure title="One page, five ways to turn it into training text" illustrative="Page and rewrites written for this lesson"
    caption="Switch between the options and follow the numbered facts: some cross to the new text, some are lost. Orange claims came from the writer. Look for the false one in the text written from a topic only."
    controls={<Segmented label="How the page is used" options={STRATEGIES.map(x => ({ value: x.value, label: x.label }))} value={s} onChange={v => { setS(v); setHot(null) }} />}>
    <div ref={box}><div className="dm-flow" ref={flow}>
      <div className="dm-cap2"><b>The original page</b>{topic ? 'The writer never sees it.' : 'Five facts, numbered.'}</div>
      <div className="dm-cap2 dm-stack">{STRATEGIES.map(x => <div key={x.value} aria-hidden={x.value !== s}><b>{x.short}</b>{x.prompt ? `Prompt: “${x.prompt}”` : 'No writer involved.'}</div>)}</div>
      <article className={`dm-sheet ${topic ? 'unread' : ''}`} data-side="src">{text('repeat', 'src')}</article>
      <div className="dm-stack">{STRATEGIES.map(x => <article key={x.value} className="dm-sheet" data-side="out" aria-hidden={x.value !== s}>{text(x.value, 'out')}</article>)}</div>
      {wide && geo && <svg width={geo.w} height={geo.h} aria-hidden>
        {!topic && IDS.map(id => { const k = String(id), on = have.has(id), y1 = geo.src[k], y2 = on ? geo.out[k] : y1 + 10
          return <motion.path key={k} initial={false} animate={{ d: ribbon(geo.x1, y1, 9, on ? geo.x2 : geo.x1 + 46, y2, on ? 9 : .5) }} transition={move}
            style={{ fill: on ? PEOPLE : 'var(--ink-3)', opacity: (hot === k ? .62 : .32) * dim(k) }} /> })}
        {Object.entries(geo.add).map(([k, y]) => <motion.path key={`${s}${k}`} initial={{ opacity: 0 }} animate={{ opacity: (hot === k ? .8 : .5) * dim(k) }} transition={move} d={ribbon(geo.w - 7, y, 11, geo.x3, y, 7)} style={{ fill: MODEL }} />)}
        {!topic && IDS.map(id => { const k = String(id), on = have.has(id)
          return <g key={k}>
            <circle cx={geo.x1} cy={geo.src[k]} r={10.5} style={{ fill: on ? PEOPLE : 'var(--surface)', stroke: on ? 'var(--surface)' : 'var(--ink-3)', strokeWidth: 1.5 }} />
            <text className="dm-bt" x={geo.x1} y={geo.src[k]} style={{ fill: on ? 'var(--surface)' : 'var(--ink-2)' }}>{k}</text>
            {on && <motion.g key={s} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ ...move, delay: still ? 0 : .3 }}><circle cx={geo.x2} cy={geo.out[k]} r={10.5} style={{ fill: PEOPLE, stroke: 'var(--surface)', strokeWidth: 1.5 }} /><text className="dm-bt" x={geo.x2} y={geo.out[k]} style={{ fill: 'var(--surface)' }}>{k}</text></motion.g>}
          </g> })}
        {Object.entries(geo.add).map(([k, y]) => <g key={k}><rect x={geo.x3 - 10.5} y={y - 10.5} width={21} height={21} rx={5} style={{ fill: 'var(--surface)', stroke: MODEL, strokeWidth: 2 }} /><text className="dm-bt" x={geo.x3} y={y} style={{ fill: 'var(--ink)' }}>{k}</text></g>)}
        {s !== 'repeat' && <><rect x={geo.w - 7} y={Math.min(...Object.values(geo.src)) - 20} width={7} height={geo.h - Math.min(...Object.values(geo.src)) + 20} rx={3} style={{ fill: MODEL, opacity: claimsIn(s).length ? 1 : .3 }} />
          <text className="dm-writer" x={geo.w} y={Math.min(...Object.values(geo.src)) - 32} textAnchor="end">Writer</text></>}
      </svg>}
    </div></div>
    <div className="dm-tally dm-stack" aria-live="polite">{STRATEGIES.map(x => tally(x.value))}</div>
  </Figure>
}
