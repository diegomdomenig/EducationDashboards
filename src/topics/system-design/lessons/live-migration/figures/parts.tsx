import { useRef, useState, type ReactNode } from 'react'
import { useFrameLoop, useWidth } from '@/ui'
import { clock, label, seen, type Face, type Id, type Request, type Store } from './replay'

const PER_SECOND = 9, WORD: Partial<Record<Face, [string, string]>> = { missing: ['missing', '–'], stale: ['paid', 'paid'], back: ['held', 'held'], waiting: ['to come', ''] }
const STATE = { paid: ['paid', 'paid'], refunded: ['refund', 'ref.'], held: ['held', 'held'], deleted: ['deleted', 'del.'] }

/** A clock that plays from `from` to `to` and rests for a moment at each stop. Until it has been moved, Play starts at the beginning. */
export function useClock(from: number, to: number, initial: number, stops: number[] = [], onStop?: (at: number) => void) {
  const [t, setT] = useState(initial), [playing, setPlaying] = useState(false), moved = useRef(false), rest = useRef(0)
  const ref = useFrameLoop(dt => {
    if (rest.current > 0) { rest.current -= dt; return }
    const n = t + dt * PER_SECOND, stop = stops.find(s => s > t && s <= n)
    if (stop !== undefined) { setT(stop); rest.current = 2.2; onStop?.(stop) } else if (n >= to) { setT(to); setPlaying(false) } else setT(n)
  }, playing)
  return { ref, t, playing,
    play: (p: boolean) => { if (p && (!moved.current || t >= to)) setT(from); moved.current = true; rest.current = 0; setPlaying(p) },
    seek: (m: number) => { moved.current = true; setPlaying(false); setT(m) },
    reset: () => { moved.current = true; setPlaying(false); setT(from) },
    show: (m: number) => { moved.current = false; setPlaying(false); setT(m) } }
}

type Geo = { x: (m: number) => number; y: (i: number) => number; small: boolean; w: number; bottom: number }
/** Lanes over time with a line at the current moment. Drag to move it. */
export function Timeline({ from, to, t, lanes, ticks, head, name, onSeek, children }: { from: number; to: number; t: number; lanes: string[]; ticks: number[]; head: number; name: string; onSeek: (t: number) => void; children: (g: Geo) => ReactNode }) {
  const [ref, w] = useWidth(), small = w < 540, L = small ? 0 : 96, x = (m: number) => L + 10 + (w - L - 24) * (m - from) / (to - from)
  const rowH = small ? 46 : 32, y = (i: number) => head + i * rowH + (small ? 30 : 14), bottom = head + lanes.length * rowH + 4
  const seek = (e: React.PointerEvent<SVGSVGElement>) => { const px = e.clientX - e.currentTarget.getBoundingClientRect().left; onSeek(Math.max(from, Math.min(to, from + Math.round((px - x(from)) / (x(to) - x(from)) * (to - from))))) }
  return <div ref={ref} className="lm-time"><svg width={w} height={bottom + 24} role="img" aria-label={`${name}, shown at ${clock(t)}`}
    onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); seek(e) }} onPointerMove={e => e.buttons === 1 && seek(e)}>
    {ticks.map((m, i) => <g key={m}><line x1={x(m)} x2={x(m)} y1={head} y2={bottom} className="grid" />{Math.abs(x(m) - x(t)) > 46 && !(small && ticks.length > 4 && i % 2) && <text x={x(m)} y={bottom + 18} textAnchor={m === from ? 'start' : m === to ? 'end' : 'middle'} className="tick">{clock(m)}</text>}</g>)}
    <line x1={x(t)} x2={x(t)} y1={head - 2} y2={bottom} className="nowline" />
    {lanes.map((l, i) => small && lanes.length < 3 && !i ? null : <g key={l}>{small && <rect x={-2} y={y(i) - 28} width={l.length * 7 + 8} height={16} className="back" />}<text x={0} y={small ? y(i) - 15 : y(i) + 4.5} className="lab">{l}</text></g>)}
    {children({ x, y, small, w, bottom })}
    <g className="now"><rect x={Math.min(w - 50, Math.max(0, x(t) - 25))} y={bottom + 3} width={50} height={21} rx={5} /><text x={Math.min(w - 25, Math.max(25, x(t)))} y={bottom + 18} textAnchor="middle">{clock(t)}</text></g>
  </svg>
    <input className="lm-scrub" type="range" min={from} max={to} step={5} value={Math.round(t / 5) * 5} aria-label="Time of day" aria-valuetext={clock(t)} onChange={e => onSeek(+e.target.value)} /></div>
}

/** A numbered mark, wider for the hold on 14C. Its left edge keeps the same place in both cases. */
export function Chip({ id, x, y, cls }: { id: Id; x: number; y: number; cls: string }) {
  const wide = id === 'G', wd = wide ? 30 : 18
  return <g className={`chip ${cls}`}><rect x={x - 9} y={y - 9} width={wd} height={18} rx={cls.includes('req') ? 9 : 4} /><text x={x - 9 + wd / 2} y={y + 4.5} textAnchor="middle">{label(id)}</text></g>
}
export const RequestChip = ({ r, t, mark, g }: { r: Request; t: number; mark?: boolean; g: Geo }) => <Chip id={r.id} x={g.x(r.at)} y={g.y(0)} cls={`req ${r.at <= t ? 'past' : ''} ${mark ? 'mark' : ''}`} />

export function Bar({ g, a, b, lane, db, text }: { g: Geo; a: number; b: number; lane: number; db: 'old' | 'new'; text: string }) {
  const wd = Math.max(3, g.x(b) - g.x(a) - 2), short = text.replace(' database', ''), fits = (s: string) => wd > s.length * 7 + 14, say = fits(text) ? text : fits(short) ? short : ''
  return <g><rect x={g.x(a)} y={g.y(lane) - 9} width={wd} height={18} rx={4} className={`b-${db}`} />{say && <text x={g.x(a) + 8} y={g.y(lane) + 4.5} className="in">{say}</text>}</g>
}

/** One database as a row of tiles. With `onPick`, red tiles can be pressed. */
export function Shelf({ db, title, decides, quiet, ids, store, faceOf, picked, onPick }: { db: 'old' | 'new'; title: string; decides: boolean; quiet?: string; ids: readonly Id[]; store: Store; faceOf: (i: Id) => Face; picked?: Id | null; onPick?: (i: Id) => void }) {
  return <section className={`lm-shelf ${db} ${decides ? 'decides' : ''}`}><h5>{title}{decides ? <em>decides</em> : quiet && <span>{quiet}</span>}</h5>
    <div className="lm-tiles" style={{ ['--n' as string]: ids.length }}>{ids.map(i => {
      const f = faceOf(i), r = store[i], bad = f === 'missing' || f === 'stale' || f === 'back', [long, short] = (bad || !r ? WORD[f] : STATE[r.s]) ?? ['', '']
      const cls = `lm-tile ${i === 'G' ? 'hold' : ''} ${f} ${bad ? 'wrong' : seen(r) ?? (r ? 'marker' : 'none')}`, body = <><b>{label(i)}</b><span className="wide">{long}</span><span className="slim">{short}</span><small>{r ? `v${r.v}` : ''}</small></>
      return bad && onPick ? <button type="button" key={i} className={cls} aria-pressed={picked === i} aria-label={`${i === 'G' ? 'The hold on 14C' : `Order ${i}`}, ${f === 'missing' ? 'missing' : `wrongly ${long}`}. Why?`} onClick={() => onPick(i)}>{body}</button> : <div key={i} className={cls}>{body}</div> })}</div></section>
}
