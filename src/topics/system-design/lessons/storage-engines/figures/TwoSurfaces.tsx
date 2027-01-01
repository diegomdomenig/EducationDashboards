import { useMemo, useState } from 'react'
import { Figure, Slider, Toggle, rng, useWidth } from '@/ui'
import './storage.css'

const BEFORE = 4096, BATCH = 64, ROUNDS = 16, PER = 16, WANT = .43, BASE = BEFORE / PER
type Run = { round: number; from: number; n: number; merge: boolean; end?: number }

/** A tree of leaf pages, 16 entries each. A full page splits, and the new half goes to the next free place on disk. */
function tree() {
  const r = rng(1), leaves = [{ id: 0, lo: 0, keys: [] as number[] }], marks: { round: number; id: number }[] = [], find: number[] = [], size: number[] = [], places: number[] = []
  let next = 1; const at = (k: number) => { let j = leaves.length - 1; while (leaves[j].lo > k) j--; return j }
  const add = (changed: Set<number>) => {
    const k = r(), j = at(k), p = leaves[j]; p.keys.push(k); p.keys.sort((a, c) => a - c); changed.add(p.id)
    if (p.keys.length > PER) { const half = p.keys.splice(PER / 2), q = { id: next++, lo: half[0], keys: half }; leaves.splice(j + 1, 0, q); changed.add(q.id) }
  }
  for (let i = 0, none = new Set<number>(); i < BEFORE; i++) add(none)
  for (let b = 0; b < ROUNDS; b++) {
    const changed = new Set<number>(); for (let i = 0; i < BATCH; i++) add(changed)
    changed.forEach(id => marks.push({ round: b, id })); find.push(leaves[at(WANT)].id); size.push(next)
    // Neighbouring pages count as one place.
    places.push((places[b - 1] ?? 0) + [...changed].filter(id => !changed.has(id - 1)).length)
  }
  return { marks, find, size, places }
}
/** Every batch becomes a 4-page file. Four files of one size are merged into one. Files are always written to fresh places, after one large older file. */
function lsm() {
  const runs: Run[] = []; let live: Run[] = [], free = BASE
  const write = (round: number, n: number, merge: boolean) => { const f: Run = { round, from: free, n, merge }; free += n; runs.push(f); live.push(f) }
  for (let b = 0; b < ROUNDS; b++) { write(b, BATCH / PER, false); for (let n = BATCH / PER; ; n *= 4) { const same = live.filter(f => f.n === n); if (same.length < 4) break; same.forEach(f => f.end = b); live = live.filter(f => f.n !== n); write(b, n * 4, true) } }
  return { runs, width: free }
}

export function TwoSurfaces() {
  const [b, setB] = useState(15), [look, setLook] = useState(true), [box, measured] = useWidth(), W = Math.max(260, measured), T = useMemo(tree, []), M = useMemo(lsm, [])
  const unit = W / Math.max(T.size[ROUNDS - 1], M.width), h = 9, top = 2, stripY = top + ROUNDS * h + 32, H = stripY + 22
  const tw = T.marks.filter(m => m.round < b).length, runs = M.runs.filter(f => f.round < b), mw = runs.reduce((a, f) => a + f.n, 0), open = (f: Run) => f.end === undefined || f.end >= b
  const alive: { from: number; n: number }[] = [{ from: 0, n: BASE }, ...runs.filter(open)], gone = runs.filter(f => !open(f))
  const rows = (from: number) => Array.from({ length: ROUNDS }, (_, i) => <line key={i} x1={from} x2={W} y1={top + i * h + h - .5} y2={top + i * h + h - .5} stroke="var(--line)" opacity={i < b ? 1 : .5} />)
  const label = <text className="axis-label" y={stripY - 9}>On disk now</text>, hit = (page: number) => <rect className="ts-hit" x={(page + .5) * unit - 1} y={stripY - 5} width={2} height={26} />
  const facts = (pages: number, places: number, files: number) => <dl className="se-facts"><div><dt>Pages written</dt><dd>{pages.toLocaleString('en-US')}</dd></div><div><dt>Separate places written</dt><dd>{places}</dd></div>{look && <div><dt>Pages read from disk for one key</dt><dd>{files === 1 ? '1' : `up to ${files}`}</dd></div>}</dl>
  return <Figure title="The same 1,024 new entries, written in two ways" illustrative="Simulated in your browser"
    caption="Across is the place on disk, down is time, and both panels use one scale. Compare the scattered ticks with the solid runs. Then move from 960 entries to 1,024 and watch the last merge leave fewer files to search."
    controls={<><Slider label="New entries stored" value={b} min={1} max={ROUNDS} format={v => (v * BATCH).toLocaleString('en-US')} onChange={setB} /><Toggle label="Look up one key" checked={look} onChange={setLook} /></>}>
    <div ref={box} className="ts">
      <div><h5>B-tree <span>each entry goes to its own page</span></h5>
        <svg width={W} height={H} role="img" aria-label={`B-tree: ${tw} pages written in ${T.places[b - 1]} separate places. A lookup reads one page from disk.`}>{rows(0)}
          {T.marks.map((m, i) => m.round < b && <rect key={i} className="t" x={m.id * unit} y={top + m.round * h + 1} width={Math.max(1, unit)} height={h - 2.5} />)}
          {label}<rect className="ts-live" x={0} y={stripY} width={T.size[b - 1] * unit} height={16} rx={3} />{look && hit(T.find[b - 1])}
        </svg>{facts(tw, T.places[b - 1], 1)}</div>
      <div><h5>LSM <span>files of equal size are merged in fours</span></h5>
        <svg width={W} height={H} role="img" aria-label={`LSM: ${mw} pages written as ${runs.length} unbroken files. A lookup searches up to ${alive.length} files.`}>{rows(BASE * unit)}
          <text className="axis-label" x={BASE * unit / 2} y={top + ROUNDS * h / 2 + 4} textAnchor="middle">older file, not touched</text>
          {runs.map((f, i) => <rect key={i} className={f.merge ? 'm' : 'f'} x={f.from * unit} y={top + f.round * h + 1} width={f.n * unit - .5} height={h - 2.5} rx={1} />)}
          {label}{gone.map(f => <rect key={f.from} className="ts-gone" x={f.from * unit + .5} y={stripY + .5} width={f.n * unit - 1.5} height={15} />)}
          {alive.map(f => <g key={f.from}><rect className="ts-live" x={f.from * unit} y={stripY} width={f.n * unit - 1} height={16} rx={2} />{look && hit(f.from + Math.floor(WANT * f.n))}</g>)}
        </svg>{facts(mw, runs.length, alive.length)}</div>
    </div>
    <ul className="la-key"><li><i className="k t" />page rewritten in place</li><li><i className="k f" />new sorted file</li><li><i className="k m" />files merged</li><li><i className="k gone" />deleted, space free again</li>{look && <li><i className="k hit" />page searched</li>}</ul>
  </Figure>
}
