import { useMemo, useState } from 'react'
import { Figure, rng, Segmented, Toggle, useWidth } from '@/ui'
import './lb.css'

const N = 6, CHECKS = 30, EVERY = 5, NEED = 57.5, BROKEN = 1, SLOW_FROM = 8, SLOW_TO = 20, BREAKS = 6, P = .3
type Fault = 'broken' | 'database' | 'random'
type Depth = 'process' | 'local' | 'database'

/** Two failures in a row remove a server and two passes in a row restore it. */
function play(fault: Fault, depth: Depth, open: boolean, seed = 22) {
  const r = rng(seed), out = Array<boolean>(N).fill(false), streak = Array<number>(N).fill(0)
  return Array.from({ length: CHECKS }, (_, k) => {
    const failed = Array.from({ length: N }, (_, i) => { const u = r(); return fault === 'random' ? u < P : fault === 'database' ? depth === 'database' && k >= SLOW_FROM && k < SLOW_TO : depth !== 'process' && i === BROKEN && k >= BREAKS })
    failed.forEach((f, i) => { streak[i] = f !== out[i] ? streak[i] + 1 : 0; if (streak[i] === 2) { out[i] = f; streak[i] = 0 } })
    const ignored = open && out.every(Boolean)
    return { failed, out: [...out], ignored, cores: 16 * (ignored ? N : out.filter(o => !o).length) }
  })
}

const COUNT = ['none', 'one', 'two', 'three', 'four', 'five', 'six']
/** `most` is the largest number of servers out at once. */
const words = (fault: Fault, depth: Depth, open: boolean, short: number, none: number, most: number, ignored: boolean): [string, string] => {
  const idle = open && !ignored ? ' Failing open is not needed here.' : ''
  if (fault === 'broken') return depth === 'process' ? ['Server 2 keeps failing its visitors', `It answers the check, so it stays and returns errors to its visitors.${open ? ' Failing open does nothing here.' : ''}`] : ['Server 2 is removed at its second failed check', `The other five carry the traffic at 72% busy.${idle}`]
  if (fault === 'database') return depth !== 'database' ? ['All six stay in service', `Pages that need the database are slow for a minute. The others work.${idle}`] : ignored ? ['All six fail, so the result is ignored', 'Pages that need the database are slow for a minute. The others work.'] : [`No server at all for ${none} seconds`, 'The database was slow. Now even the pages that never use it are gone.']
  return [`Too few cores for ${short} seconds in all`, open ? `Failing open changes nothing. It acts only when all six are out, and at most ${COUNT[most]} are out together.` : `All six servers are healthy, yet up to ${COUNT[most]} are out at once. Try failing open.`]
}

export function SixVerdicts() {
  const [fault, setFault] = useState<Fault>('database'), [depth, setDepth] = useState<Depth>('database'), [open, setOpen] = useState(false), [box, W] = useWidth()
  const run = useMemo(() => play(fault, depth, open), [fault, depth, open]), small = W < 560
  const left = small ? 18 : 66, cell = (W - left) / CHECKS, row = small ? 22 : 27, top = 24, gridH = N * row, base = top + gridH + 108, tall = 66, y = (c: number) => base - c / 96 * tall
  const short = run.filter(c => c.cores < NEED).length * EVERY, none = run.filter(c => !c.cores).length * EVERY, most = Math.max(...run.map(c => c.out.filter(Boolean).length)), [title, text] = words(fault, depth, open, short, none, most, run.some(c => c.ignored)), any = fault === 'random'
  const errs = (c: typeof run[number], k: number) => fault === 'broken' && k >= BREAKS && !c.out[BROKEN]
  const gaps = run.reduce<{ from: number; to: number; cores: number }[]>((g, c, k) => { const last = g[g.length - 1]; if (c.cores < NEED) { if (last?.to === k) { last.to = k + 1; last.cores = Math.min(last.cores, c.cores) } else g.push({ from: k, to: k + 1, cores: c.cores }) } return g }, [])
  const band = fault === 'database' ? [SLOW_FROM, SLOW_TO, 'database slow'] as const : fault === 'broken' ? [BREAKS, CHECKS, 'server 2 is broken'] as const : null
  return <Figure title="What the check asks decides who is removed" illustrative="Simulated from simple rules"
    controls={<><Segmented label="What goes wrong" options={[{ value: 'broken', label: 'One server breaks' }, { value: 'database', label: 'Database is slow' }, { value: 'random', label: 'Checks fail at random' }]} value={fault} onChange={setFault} />
      <fieldset className="lb-ask" disabled={any}><Segmented<Depth | ''> label={any ? 'What the check asks (any)' : 'What the check asks'} options={[{ value: 'process', label: 'Are you running?' }, { value: 'local', label: 'Can you do your work?' }, { value: 'database', label: 'And reach the database?' }]} value={any ? '' : depth} onChange={v => v && setDepth(v)} /></fieldset>
      <Toggle label="Fail open" checked={open} onChange={setOpen} /></>}
    caption="A check every five seconds. Two failures in a row remove a server and two passes restore it. Ask less of the check while the database is slow, then see which question still catches a server that breaks.">
    <div className="lb-verdict" aria-live="polite"><div className="lb-big">{title}</div><p>{text}</p></div>
    <div ref={box}><svg className="lb-grid" width={W} height={base + 26} role="img" aria-label={`${title}. ${text}`}>
      <defs><pattern id="lb-hatch" width={6} height={6} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width={6} height={6} fill="color-mix(in oklab, var(--s1) 20%, var(--surface))" /><rect width={2.4} height={6} fill="var(--s1)" /></pattern></defs>
      {band && <><rect x={left + band[0] * cell} y={top - 5} width={(band[1] - band[0]) * cell} height={gridH + 8} rx={5} fill="color-mix(in oklab, var(--warn) 20%, transparent)" /><text className="mark-label" x={left + (band[0] + band[1]) / 2 * cell} y={13} textAnchor="middle">{band[2]}</text></>}
      {Array.from({ length: N }, (_, i) => <g key={i}><text className="tick" x={left - (small ? 6 : 10)} y={top + i * row + row / 2 + 3} textAnchor="end">{small ? i + 1 : `server ${i + 1}`}</text>
        {run.map((c, k) => { const x = left + k * cell + 1, yy = top + i * row + 1, w = cell - 2, h = row - 5, on = !c.out[i], bad = i === BROKEN && errs(c, k)
          return <g key={k}><rect x={x} y={yy} width={w} height={h} rx={small ? 2 : 4} fill={c.ignored ? 'url(#lb-hatch)' : bad ? 'var(--bad)' : on ? 'color-mix(in oklab, var(--s1) 72%, var(--surface))' : 'var(--surface)'} stroke={on || c.ignored ? 'none' : 'var(--line-2)'} />
            {c.failed[i] && <circle cx={x + w / 2} cy={yy + h / 2} r={small ? 2 : 3.2} fill={on || c.ignored ? 'var(--surface)' : 'var(--ink-3)'} stroke={c.ignored ? 'var(--ink)' : 'none'} />}</g> })}</g>)}
      <text className="mark-label" x={0} y={base - tall - 12}>Cores in service</text>
      {run.map((c, k) => { const x = left + k * cell, w = cell + .4, good = c.cores - (errs(c, k) ? 16 : 0)
        return <g key={k}><rect x={x} y={y(good)} width={w} height={base - y(good)} fill="color-mix(in oklab, var(--s1) 30%, var(--surface))" />
          {errs(c, k) && <rect x={x} y={y(c.cores)} width={w} height={y(good) - y(c.cores)} fill="var(--bad)" />}
          {c.cores < NEED && <rect x={x} y={y(NEED)} width={w} height={y(c.cores) - y(NEED)} fill="color-mix(in oklab, var(--bad) 62%, var(--surface))" />}</g> })}
      {gaps.map(g => { const label = small && g.cores ? `${g.cores}` : `${g.cores} cores`, x = left + (g.from + g.to) / 2 * cell; return (g.to - g.from) * cell > label.length * 7.5 && <text key={g.from} className="mark-label" x={x} y={y(NEED) - 7} textAnchor="middle">{label}</text> })}
      <line x1={left} x2={W} y1={base} y2={base} stroke="var(--line-2)" /><line x1={left} x2={W} y1={y(NEED)} y2={y(NEED)} stroke="var(--ink)" strokeWidth={1.5} />
      <text className="tick" x={W} y={base - tall - 12} textAnchor="end">line: the 58 that traffic needs</text>
      {[0, 30, 60, 90, 120, 150].map(s => <text key={s} className="tick" x={left + s / EVERY * cell} y={base + 18} textAnchor={s === 0 ? 'start' : s === 150 ? 'end' : 'middle'}>{s} s</text>)}
    </svg></div>
    <div className="lb-key"><span><i style={{ background: 'color-mix(in oklab, var(--s1) 72%, var(--surface))' }} />receives traffic</span><span><i style={{ boxShadow: 'inset 0 0 0 1px var(--ink-3)' }} />removed</span><span><i className="dot" style={{ background: 'var(--ink-3)' }} />check failed</span><span><i style={{ background: 'var(--bad)' }} />returns errors</span><span><i style={{ background: 'color-mix(in oklab, var(--bad) 62%, var(--surface))' }} />cores missing</span><span><i style={{ background: 'repeating-linear-gradient(45deg, var(--s1) 0 2px, color-mix(in oklab, var(--s1) 20%, var(--surface)) 2px 5px)' }} />failed, but used anyway</span></div>
  </Figure>
}
