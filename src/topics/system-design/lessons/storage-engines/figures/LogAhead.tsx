import { useEffect, useMemo, useState } from 'react'
import { Button, Figure, Segmented, rng, useWidth } from '@/ui'
import './storage.css'

/** The power fails after record 47. Every spacing on offer divides 48, so the crash always comes just before a checkpoint, the worst moment for it. */
const N = 48, P = 9, CRASH = 47, SPACINGS = [4, 8, 12, 16, 24]
/** Which page each log record changes. Low-numbered draws are more likely, so some pages are busy and some are quiet. */
const WRITES = (() => { const r = rng(11), names = [4, 0, 7, 2, 8, 5, 1, 6, 3]; return Array.from({ length: N }, () => names[Math.floor(P * r() ** 1.5)]) })()

/** Runs normally up to the crash with a checkpoint after every k records. */
function run(k: number) {
  const r = rng(5), upTo = Array(P).fill(0) as number[], dirty = new Set<number>(); let written = 0, last = 0; const points: number[] = []
  for (let i = 1; i <= CRASH; i++) {
    dirty.add(WRITES[i - 1])
    if (i % k === 0) { written += dirty.size; dirty.clear(); upTo.fill(i); last = i; points.push(i) }
    // Now and then a page is copied out early, to make room in memory.
    else if (i % 5 === 0) { const d = [...dirty], p = d[Math.floor(r() * d.length)]; dirty.delete(p); upTo[p] = i; written++ }
  }
  return { upTo, written, last, points }
}
const Skip = ({ x, y, r }: { x: number; y: number; r: number }) => <g className="skip"><circle cx={x} cy={y} r={r} /><path d={`M${x - r * .5} ${y}h${r}`} /></g>

export function LogAhead() {
  const [k, setK] = useState(16), [pos, setPos] = useState<number | null>(null), [box, measured] = useWidth(), W = Math.max(260, measured), t = CRASH
  const s = useMemo(() => run(k), [k]), at = pos ?? s.last, going = pos !== null && pos < t, done = pos === t
  useEffect(() => { if (!going) return; const id = setTimeout(() => setPos(pos! + 1), 480); return () => clearTimeout(id) }, [going, pos])
  const small = W < 560, L = small ? 50 : 74, R = 6, cell = (W - L - R) / N, x = (i: number) => L + i * cell, row = 25, top = 78, H = top + P * row + 30
  const span = WRITES.slice(s.last, t).map((p, i) => ({ i: s.last + i + 1, p })), skipped = (d: { i: number; p: number }) => d.i <= s.upTo[d.p]
  const read = span.filter(d => d.i <= at), skip = read.filter(skipped).length, now = read[read.length - 1]
  const say = pos === null ? `The power has failed after record ${t}.` : done ? 'All nine pages have caught up with the log.' : now ? `Record ${now.i}, page ${now.p + 1}: ${skipped(now) ? 'already there, skipped' : 'applied'}` : 'Reading from the last checkpoint.'
  return <Figure title="The log runs ahead of the pages" illustrative="Simulated in your browser"
    caption="Replay the log and watch for records that are skipped because a bar already covers them. Then change the spacing: closer checkpoints leave less to read again and cost more page writes."
    controls={<><Segmented label="A checkpoint after every … records" value={k} onChange={v => { setK(v); setPos(null) }} options={SPACINGS.map(v => ({ value: v, label: String(v) }))} /><Button primary disabled={going} onClick={() => setPos(s.last)}>{done ? 'Replay again' : 'Replay the log'}</Button></>}>
    <div ref={box}><svg className="la" width={W} height={H} role="img" aria-label={`Log of ${t} records. Last checkpoint after record ${s.last}. ${t - s.last} records to read, ${span.filter(skipped).length} already on their pages.`}>
      <rect className="la-span" x={x(s.last)} y={26} width={x(t) - x(s.last)} height={top + P * row - 24} rx={5} />
      <text className="mark-label" x={0} y={51}>Log</text>
      {WRITES.map((_, i) => i < t && <rect key={i} x={x(i) + .75} y={36} width={cell - 1.5} height={22} rx={2} className={`la-cell ${i >= s.last ? 'due' : ''} ${pos !== null && i >= s.last && i < pos ? 'read' : ''}`} />)}
      {s.points.map(c => <line key={c} className={c === s.last ? 'la-cp last' : 'la-cp'} x1={x(c)} x2={x(c)} y1={26} y2={top + P * row} />)}
      <text className="mark-label" x={x(s.last)} y={16} textAnchor={s.last > 38 ? 'end' : 'middle'}>last checkpoint</text>
      {Array.from({ length: P }, (_, p) => { const y = top + p * row, end = Math.max(s.upTo[p], pos === null ? 0 : pos)
        return <g key={p}><text className="tick" x={0} y={y + 14}>{small ? `p. ${p + 1}` : `Page ${p + 1}`}</text>
          <line x1={L} x2={x(t)} y1={y + 10} y2={y + 10} stroke="var(--line)" />
          {end > s.upTo[p] && <rect className="la-bar new" x={L} y={y + 2} width={x(end) - L} height={16} rx={4} />}
          {s.upTo[p] > 0 && <rect className="la-bar" x={L} y={y + 2} width={x(s.upTo[p]) - L} height={16} rx={4} />}
          {WRITES.map((q, i) => { if (q !== p || i >= t) return null; const n = i + 1, on = n <= s.upTo[p], passed = pos !== null && n > s.last && n <= pos
            return on && passed ? <Skip key={i} x={x(i + .5)} y={y + 10} r={small ? 4.5 : 6} /> : <circle key={i} cx={x(i + .5)} cy={y + 10} r={Math.min(on ? 3.2 : 4.6, cell * .45)} className={on ? 'on' : passed ? 'applied' : 'owed'} /> })}
        </g> })}
      <line className="la-crash" x1={x(t)} x2={x(t)} y1={26} y2={top + P * row} />
      {pos !== null && <path className="la-pos" d={`M${x(at)} 60 l6 10 h-12 z`} />}
      <text className="axis-label" x={x(0)} y={H - 6}>oldest</text><text className="axis-label" x={x(t)} y={H - 6} textAnchor="end">power fails</text>
    </svg></div>
    <p className="la-say" aria-live="polite">{say}</p>
    <ul className="la-key"><li><i className="bar" />held by the page on disk</li><li><i className="owed" />only in memory and in the log</li><li><i className="span" />read again after the crash</li><li><i className="applied" />applied by the replay</li><li><svg className="skip" width={14} height={14} aria-hidden="true"><Skip x={7} y={7} r={6} /></svg>skipped by the replay</li></ul>
    <dl className="se-facts"><div><dt>Records to read again</dt><dd>{t - s.last}</dd></div><div><dt>Applied so far</dt><dd>{read.length - skip}</dd></div><div><dt>Skipped so far</dt><dd>{skip}</dd></div><div><dt>Pages written before the cut</dt><dd>{s.written}</dd></div></dl>
  </Figure>
}
