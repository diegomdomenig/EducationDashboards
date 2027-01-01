import { useMemo, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { Figure, Segmented, Slider, rng, useWidth } from '@/ui'
import { bill, best, LARGE, LARGE_SHARE, CAPACITY, IN_TIME, LOGS, START, TOP, type Settings } from './model'
import './feed.css'

const COLS = 67, CURVE = 160, LOOKUPS = [.01, .02, .05, .1, .15, .2, .25, .3, .4, .5, .75, 1]
const inGap = (c: number) => c >= 50 && c < 60
const followers = (c: number) => 10 ** (1 + c / 10)
const B = (v: number) => { const b = v / 1e9; return b >= 100 ? b.toFixed(0) : b.toFixed(1) }
const people = (v: number) => { const r = +v.toPrecision(2); return r >= 1e6 ? `${+(r / 1e6).toPrecision(2)} million` : Math.round(r).toLocaleString('en-US') }
const axis = (l: number) => l >= 6 ? `${10 ** (l - 6)}M` : l >= 3 ? `${10 ** (l - 3)}K` : `${10 ** l}`

export function ByColumnOrByRow() {
  const [log, setLog] = useState(TOP), [act, setAct] = useState<'post' | 'open'>('post'), [col, setCol] = useState(63), [row, setRow] = useState(37), [set, setSet] = useState<Settings>(START)
  const [box, W] = useWidth(868), small = W < 560, svg = useRef<SVGSVGElement>(null), drag = useRef(false), dragged = useRef(false), [over, setOver] = useState<{ c: number; r: number } | null>(null)
  const ROWS = 62, rh = 3, L = small ? 34 : 112, R = 8, T = 74, MH = ROWS * rh, cw = (W - L - R) / COLS, S = T + MH, CT = S + 84, END = CT + CURVE
  const x = (l: number) => L + (l - 1) * 10 * cw, yRow = (r: number) => T + r * rh
  const grid = useMemo(() => { const r = rng(9); return Array.from({ length: 62 }, () => Array.from({ length: COLS }, (_, c) => r() < .03 + .9 * (c / COLS) ** 1.7 && !inGap(c))) }, [])
  const cut = Math.round((log - 1) * 10), now = bill(log, set), low = best(set), lowest = bill(low.at, set)
  const top = Math.max(14e9, 1.15 * Math.max(bill(TOP, set).total, bill(5, set).total)), y = (v: number) => CT + CURVE - Math.min(1, v / top) * CURVE
  const colPath = (c: number) => grid.map((g, r) => g[c] ? `M${L + c * cw + .5} ${yRow(r)}h${cw - 1}v${rh - .7}h${1 - cw}z` : '').join('')
  const paths = useMemo(() => Array.from({ length: COLS }, (_, c) => colPath(c)), [W]) // eslint-disable-line
  const layers = useMemo(() => {
    const pts = LOGS.map(l => ({ l, ...bill(l, set) })), edge = (f: (p: (typeof pts)[number]) => number) => pts.map(p => [x(p.l), y(f(p))] as const)
    const area = (a: (readonly [number, number])[], b: (readonly [number, number])[]) => 'M' + a.map(p => p.join(' ')).join('L') + 'L' + [...b].reverse().map(p => p.join(' ')).join('L') + 'z'
    const from = Math.max(0, pts.findIndex(p => p.total <= top) - 1)
    const zero = edge(() => 0), w = edge(p => p.writes), r = edge(p => p.writes + p.reads), t = edge(p => p.total)
    return { w: area(w, zero), r: area(r, w), f: area(t, r), line: 'M' + t.slice(from).map(p => p.join(' ')).join('L'), open: t[from][0] }
  }, [W, set]) // eslint-disable-line
  const at = (e: { clientX: number; clientY: number }) => { const b = svg.current!.getBoundingClientRect(); return { px: e.clientX - b.left, py: e.clientY - b.top } }
  const move = (px: number) => setLog(Math.min(TOP, Math.max(1, +(1 + Math.round((px - L) / cw) / 10).toFixed(1))))
  const cell = (e: { clientX: number; clientY: number }) => {
    const { px, py } = at(e), c = Math.floor((px - L) / cw), r = Math.floor((py - T) / rh)
    return c >= 0 && c < COLS && r >= -8 && r < ROWS && !(act === 'post' && inGap(c)) ? { c, r: Math.max(0, r) } : null
  }
  // A finger on the chart may be starting to scroll, so only the handle drags for touch. A tap or a click sets the threshold anywhere on the curve.
  const down = (e: PointerEvent) => {
    const { px, py } = at(e), grip = !!(e.target as Element).closest('.df-grip')
    dragged.current = drag.current = grip || (e.pointerType === 'mouse' && py > S)
    if (drag.current) { svg.current!.setPointerCapture(e.pointerId); setOver(null); if (!grip) move(px) }
  }
  const click = (e: MouseEvent) => {
    if (dragged.current) return
    const { px, py } = at(e), hit = cell(e)
    if (py > S) move(px); else if (hit) { if (act === 'post') setCol(hit.c); else setRow(hit.r) }
  }
  const stored = log > 1, mine = row, pushed = col < cut, big = followers(col), late = now.seconds > 5
  const say = act === 'post'
    ? pushed ? <><b>An account with {people(big)} followers posts.</b> The worker changes one list for each follower: {people(big)} changes{big >= LARGE ? `, or ${+(big / CAPACITY / LARGE_SHARE).toPrecision(2)} seconds of all the workers for large jobs` : ''}.</>
      : <><b>An account with {people(big)} followers posts.</b> The post is added to the account’s own list, and no follower’s list changes. Followers find it when they open their feeds.</>
    : stored ? <><b>A reader opens the feed.</b> The server reads one stored list{cut < COLS ? <> and looks up each followed account right of the line. In the full service that is {now.perOpen < 1 ? 'fewer than one' : Math.round(now.perOpen)} of the 200 accounts a person follows, on average.</> : '. Everything is in it already.'}</>
      : <><b>A reader opens the feed.</b> There is no stored list, so the server looks up all 200 accounts that this person follows.</>
  const tx = x(log), lx = x(low.at), ly = y(lowest.total), tie = low.to > low.at, side = tx > W / 2 ? -1 : 1
  const price = (v: number) => small ? `lookup ${v}` : `each lookup costs ${v}`
  return <Figure title="Prepare by column, or fetch by row" illustrative="Calculated from invented numbers"
    caption="Move the threshold left from the far right and watch the bill and the longest delivery. Click the grid to choose another column or row.">
    <div className="df-controls">
      <Slider label="Prepare for accounts with fewer than" value={log} min={1} max={TOP} step={.1} onChange={v => setLog(+v.toFixed(1))} format={v => v <= 1 ? '10 followers (none)' : v >= TOP ? 'any number (all)' : `${people(10 ** v)} followers`} />
      <Segmented label="Show the work when" value={act} onChange={setAct} options={[{ value: 'post', label: 'Someone posts' }, { value: 'open', label: 'Someone looks' }]} />
    </div>
    <ul className="df-key">
      <li><i style={{ background: 'var(--s1)' }} />prepared on write: <b>{B(now.writes)}</b> billion list changes</li>
      <li><i style={{ background: 'var(--s2)' }} />fetched on read: lookups worth <b>{B(now.lookups)}</b></li>
      <li><i style={{ background: 'var(--ink-3)' }} />stored lists read: <b>{B(now.reads)}</b></li>
    </ul>
    <div ref={box}><svg ref={svg} className="df-svg" width={W} height={END + 80} style={{ cursor: over ? 'pointer' : undefined }} role="img"
      aria-label={`Accounts ordered by followers, against readers. Accounts with fewer than ${people(10 ** log)} followers are prepared. The daily work is ${B(now.total)} billion, and the lowest possible is ${B(lowest.total)} billion.`}
      onPointerDown={down} onClick={click} onPointerLeave={() => setOver(null)} onPointerUp={() => { drag.current = false }} onPointerCancel={() => { drag.current = false }}
      onPointerMove={e => { if (drag.current) move(at(e).px); else if (e.pointerType === 'mouse') setOver(cell(e)) }}>
      <defs><pattern id="df-late" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line y2="7" stroke="var(--ink-3)" strokeWidth="1.5" opacity=".38" /></pattern>
        <linearGradient id="df-fade" x2="0" y2="1"><stop stopColor="var(--surface)" /><stop offset="1" stopColor="var(--surface)" stopOpacity="0" /></linearGradient></defs>
      {/* groups */}
      {([['Ordinary', '50 million accounts', 1, 5], ['Popular', '8,000', 5, 6], ['Famous', '20', 7, TOP]] as const).map(([name, n, a, b]) => <g key={name}>
        <text className="df-mid" x={(x(a) + x(b)) / 2} y={14} textAnchor="middle">{name}</text><text className="df-small" x={(x(a) + x(b)) / 2} y={31} textAnchor="middle">{n}</text>
        <path d={`M${x(a) + 1} 43v-4h${x(b) - x(a) - 2}v4`} fill="none" stroke="var(--line-2)" /></g>)}
      {/* each account's own list of posts, along the top */}
      {Array.from({ length: COLS }, (_, c) => !inGap(c) && <rect key={c} x={L + c * cw + .5} y={T - 20} width={cw - 1} height={9} rx={Math.min(2, cw / 4)}
        fill={c < cut ? act === 'post' && c === col ? 'var(--ink-2)' : 'var(--line-2)' : (act === 'post' ? c === col : grid[mine][c]) ? 'var(--s2)' : 'color-mix(in oklab, var(--s2) 36%, var(--surface))'} />)}
      {/* each reader's stored list, down the left */}
      {stored && Array.from({ length: ROWS }, (_, r) => <rect key={r} x={L - (small ? 20 : 30)} y={yRow(r)} width={small ? 12 : 20} height={rh - .7}
        fill={(act === 'post' ? pushed && grid[r][col] : r === mine) ? 'var(--s1)' : 'color-mix(in oklab, var(--s1) 30%, var(--surface))'} />)}
      {!small && (stored ? ['readers,', 'each with', 'a stored list'] : ['readers,', 'no stored', 'lists']).map((t, i) => <text key={i} className="df-small" x={L - 38} y={T + MH / 2 - 12 + 17 * i} textAnchor="end">{t}</text>)}
      <text className="df-small" x={(x(6) + x(7)) / 2} y={T + MH / 2} textAnchor="middle">{small ? 'none' : 'no accounts'}</text>
      {over && (act === 'post' ? <rect x={L + over.c * cw - .5} y={T - 23} width={cw + 1} height={MH + 25} rx={2} fill="var(--ink)" opacity={.13} /> : <rect x={L - (small ? 22 : 32)} y={yRow(over.r) - 3} width={W - R - L + (small ? 22 : 32)} height={rh + 5} rx={2} fill="var(--ink)" opacity={.13} />)}
      {paths.map((d, c) => d && <path key={c} d={d} fill={`color-mix(in oklab, var(${c < cut ? '--s1' : '--s2'}) 42%, var(--surface))`} />)}
      {act === 'post' ? pushed && <path key={`c${col}`} className="df-down" d={paths[col]} fill="var(--s1)" />
        : <g key={`r${mine}`} className="df-across"><rect x={L - (small ? 22 : 32)} y={yRow(mine) - 4} width={W - R - L + (small ? 22 : 32)} height={rh + 7} fill="var(--surface)" />
          {stored && <rect x={L - (small ? 20 : 30)} y={yRow(mine) - 2} width={small ? 12 : 20} height={rh + 3} fill="var(--s1)" />}
          {grid[mine].map((f, c) => f && <rect key={c} x={L + c * cw + .5} y={yRow(mine) - 2} width={cw - 1} height={rh + 3} fill={c < cut ? 'color-mix(in oklab, var(--s1) 42%, var(--surface))' : 'var(--s2)'} />)}</g>}
      {act === 'post' && <path d={`M${L + (col + .5) * cw} ${T + MH + 4}l5 8h-10z`} fill="var(--ink)" />}
      {act === 'open' && <path d={`M${W - R + 1} ${yRow(mine) + 1}l7 -5v10z`} fill="var(--ink)" />}
      {/* the bill */}
      {[0, 5, 10, 15, 20, 30, 40, 50].filter(v => v * 1e9 <= top && (top < 2e10 || v % 10 === 0)).map(v => <g key={v}><line x1={L} x2={W - R} y1={y(v * 1e9)} y2={y(v * 1e9)} stroke="var(--line)" /><text className="df-small" x={L - 8} y={y(v * 1e9) + 4} textAnchor="end">{v}</text></g>)}
      <path d={layers.w} fill="color-mix(in oklab, var(--s1) 62%, var(--surface))" /><path d={layers.r} fill="color-mix(in oklab, var(--ink-3) 55%, var(--surface))" /><path d={layers.f} fill="color-mix(in oklab, var(--s2) 62%, var(--surface))" />
      <rect x={x(IN_TIME)} y={CT} width={x(TOP) - x(IN_TIME)} height={CURVE} fill="url(#df-late)" />
      {layers.open > L && <rect x={L} y={CT - 1} width={Math.min(layers.open + 2.2 * cw, x(5) - 2) - L} height={46} fill="url(#df-fade)" />}
      <path d={layers.line} fill="none" stroke="var(--ink)" strokeWidth={2} strokeLinejoin="round" />
      {tie && <line x1={lx} x2={x(low.to)} y1={ly} y2={ly} stroke="var(--ink)" strokeWidth={6} strokeLinecap="round" />}
      <line x1={tx} x2={tx} y1={48} y2={END} stroke="var(--ink)" strokeWidth={2} />
      {now.total <= top && <circle cx={tx} cy={y(now.total)} r={4.5} fill="var(--ink)" />}
      <circle cx={lx} cy={ly} r={5.5} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2.5} />
      <text className="df-mid df-halo" x={low.at > 7 ? lx - 12 : lx + 12} y={ly + 24} textAnchor={low.at > 7 ? 'end' : 'start'}>{tie ? small ? `all ${B(lowest.total)}` : `same cost from here on: ${B(lowest.total)}` : `lowest: ${B(lowest.total)}`}</text>
      <text className="df-mid df-halo" x={L + 8} y={CT - 10}>{small ? 'Billions a day' : 'Work a day, in billions of list changes'}</text>
      <text className="df-mid df-halo" x={L + 8} y={CT + 18}>{small ? `all: ${B(bill(1, set).total)}` : `↑ fetch everything: ${B(bill(1, set).total)}`}</text>
      {!(small && log > 7.25 && log < 7.65) && <text className="df-mid df-halo" x={small && log < 7.3 ? W : x(TOP) - 7} y={CT - 10} textAnchor="end">{small ? '> 5 s' : 'over 5 s'}</text>}
      {/* the handle, with the outcome beside it */}
      <g className="df-grip"><rect x={tx - 22} y={S + 2} width={44} height={44} fill="transparent" /><rect x={tx - 9} y={S + 14} width={18} height={24} rx={6} fill="var(--ink)" /><path d={`M${tx - 3} ${S + 21}v10m6 -10v10`} stroke="var(--surface)" strokeWidth={1.5} /></g>
      <text className="df-total df-halo" x={tx + 18 * side} y={S + 27} textAnchor={side < 0 ? 'end' : 'start'}>{B(now.total)} billion a day</text>
      <text className={`df-small df-halo ${late ? 'df-late' : ''}`} x={tx + 18 * side} y={S + 46} textAnchor={side < 0 ? 'end' : 'start'}>{now.seconds ? late ? `too late: ${+now.seconds.toPrecision(2)} s to reach ${people(now.largest)} followers` : `longest delivery: ${now.seconds < .1 ? 'under 0.1' : +now.seconds.toPrecision(2)} s` : 'no deliveries'}</text>
      {/* the axis, and what a lookup costs on each side of the 100,000 line */}
      {[1, 2, 3, 4, 5, 6, 7].filter(l => !small || l % 2).map(l => <text key={l} className="df-small" x={x(l)} y={END + 19} textAnchor="middle">{axis(l)}</text>)}
      {([[1, 5, 1, 'shared store'], [5, TOP, set.lookup, small ? 'memory' : 'server memory']] as const).map(([a, b, v, where]) => <g key={where}><path d={`M${x(a) + 1} ${END + 28}v4h${x(b) - x(a) - 2}v-4`} fill="none" stroke="var(--line-2)" /><text className="df-small" x={(x(a) + x(b)) / 2} y={END + 49} textAnchor="middle">{price(v)}, {where}</text></g>)}
      <text className="df-small" x={(L + W) / 2} y={END + 72} textAnchor="middle">followers of the account{small ? '' : ' (each step is ten times as many)'}</text>
    </svg></div>
    <p className="df-say" aria-live="polite">{say}</p>
    <details className="df-more"><summary>More settings</summary><div>
      {act === 'post' ? <Slider label="Followers of the one who posts" value={col < 50 ? col : col - 10} min={0} max={COLS - 11} onChange={v => setCol(v < 50 ? v : v + 10)} format={() => people(big)} />
        : <Slider label="Which reader opens the feed" value={mine + 1} min={1} max={ROWS} onChange={v => setRow(v - 1)} />}
      <Slider label="Opens per person per day" value={set.opens} min={1} max={50} onChange={opens => setSet({ ...set, opens })} />
      <Slider label="Posts a day, popular or famous" value={set.posts} min={.2} max={20} step={.2} format={v => v.toFixed(1)} onChange={posts => setSet({ ...set, posts })} />
      <Slider label="Cost of a lookup in server memory" value={LOOKUPS.indexOf(set.lookup)} min={0} max={LOOKUPS.length - 1} format={i => LOOKUPS[i] === 1 ? '1 list change' : `${LOOKUPS[i]} list changes`} onChange={i => setSet({ ...set, lookup: LOOKUPS[i] })} />
    </div></details>
  </Figure>
}
