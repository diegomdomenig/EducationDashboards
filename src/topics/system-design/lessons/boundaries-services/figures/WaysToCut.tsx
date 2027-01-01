import { useEffect, useState } from 'react'
import { Figure, Legend, Segmented, useWidth } from '@/ui'
import { CHANGES, CUTS, FNS, measure, touched, type Cut, type Fn } from './changes'
import './boundaries.css'

const CUT = [{ value: 'one', label: 'Not at all' }, { value: 'step', label: 'By step' }, { value: 'decision', label: 'By decision' }] as const
const SETS = [{ value: 'expected', label: 'Twenty expected' }, { value: 'surprise', label: 'Eight nobody predicted' }] as const
const list = (a: string[]) => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`

export function WaysToCut() {
  const [cut, setCut] = useState<Cut>('step'), [set, setSet] = useState<'expected' | 'surprise'>('expected'), [row, setRow] = useState(0), [moving, setMoving] = useState(0)
  const [ref, W] = useWidth(790), small = W < 620
  useEffect(() => { if (!moving) return; const t = setTimeout(() => setMoving(0), 1100); return () => clearTimeout(t) }, [moving])
  const two = small || (CUTS[cut].length > 4 && W < 780), foot = two ? 92 : 64
  const changes = CHANGES[set], mods = CUTS[cut], m = measure(changes, cut), ch = changes[row]
  const left = small ? 0 : 268, right = small ? 26 : 48, gap = small ? 6 : 10, head = small ? 104 : 112, rh = small ? 42 : 25, R = small ? 6.5 : 7.5
  const cw = (W - left - right - gap * (mods.length - 1)) / 12, H = changes.length * rh
  const at = {} as Record<Fn, number>; let n = 0
  const bands = mods.map((mod, i) => { const x = left + n * cw + i * gap; mod.fns.forEach(f => { at[f] = left + n++ * cw + i * gap + cw / 2 }); return { x, w: mod.fns.length * cw } })
  const y = (i: number) => head + i * rh + (small ? 30 : rh / 2)
  const hit = touched(ch, cut).map(i => mods[i].name.toLowerCase())

  return <Figure title="Twelve functions, and the changes that reach them" illustrative="Counted; the changes are invented"
    caption="Divide by decision and watch the booking fee’s row close up. Then switch to the changes nobody predicted. Undivided, every change is contained, and all of them meet in one place. Select a row to read it."
    controls={<><Segmented label="Divide the program" options={CUT} value={cut} onChange={v => { setCut(v); setMoving(n => n + 1) }} /><Segmented label="Changes" options={SETS} value={set} onChange={v => { setSet(v); setRow(0) }} /></>}>
    <dl className="bs-stats" aria-live="polite">
      <div><dt>parts touched by a change, on average</dt><dd>{m.per.toFixed(2)}</dd></div>
      <div><dt>changes that stay in one part</dt><dd>{m.stay}<small> of {changes.length}</small></dd></div>
      <div><dt>changes that meet in the busiest part</dt><dd>{m.busiest}<small> of {changes.length}</small></dd></div>
    </dl>
    <div ref={ref} className="bs-matrix" data-moving={moving > 0 || undefined} style={{ height: head + H + foot }}>
      <svg width={W} height={head + H + foot} aria-hidden>
        {bands.map((b, i) => <rect key={i} className={`bs-band ${m.meet[i] === m.busiest ? 'busy' : ''}`} style={{ x: b.x, width: b.w }} y={head - 4} height={H + 8} rx={8} />)}
        <rect className="bs-pick" x={0} width={W} y={head + row * rh + 1} height={rh - 2} rx={6} />
        {(Object.keys(FNS) as Fn[]).map(f => <text key={f} className={`bs-fn ${ch.fns.includes(f) ? 'on' : ''}`} style={{ transform: `translate(${at[f] + 4}px, ${head - 11}px) rotate(-58deg)` }}>{FNS[f]}</text>)}
        {changes.map((c, i) => { const xs = c.fns.map(f => at[f]), lo = Math.min(...xs), hi = Math.max(...xs), k = touched(c, cut).length
          return <g key={set + i} className={`bs-row ${k > 1 ? 'spread' : 'kept'} ${i === row ? 'picked' : ''}`}>
            <rect className="bs-tie" style={{ x: lo, width: hi - lo }} y={y(i) - (i === row ? 2.25 : 1.25)} height={i === row ? 4.5 : 2.5} />
            {c.fns.map(f => <circle key={f} style={{ cx: at[f] }} cy={y(i)} r={i === row ? R + 1.75 : R} />)}
            <text x={W - 8} y={y(i) + 4.5} textAnchor="end">{k}</text>
          </g> })}
        {!small && <text className="bs-fn" x={W - 2} y={head - 11} textAnchor="end">parts</text>}
        {bands.map((b, i) => { const words = mods[i].fns.length > 2 ? [mods[i].name] : mods[i].name.split(' '), low = two && i % 2 ? 30 : 0
          return <g key={`${cut}${i}`} className={`bs-mod ${m.meet[i] === m.busiest ? 'busy' : ''}`}><text x={b.x + b.w / 2} y={head + H + 24} textAnchor="middle" className="n">{m.meet[i]}</text>{words.map((w, j) => <text key={j} x={b.x + b.w / 2} y={head + H + 42 + low + j * 15} textAnchor="middle">{w}</text>)}</g> })}
      </svg>
      {changes.map((c, i) => <button type="button" key={set + i} className="bs-change" aria-pressed={i === row} style={{ top: head + i * rh, height: rh }} onClick={() => setRow(i)} aria-label={`${c.name}. Touches ${touched(c, cut).length} of ${mods.length} parts.`}><span>{c.name}</span></button>)}
    </div>
    <p className="bs-say" aria-live="polite"><b>{ch.name}.</b> Touches {list(ch.fns.map(f => FNS[f].toLowerCase()))}, in {cut === 'one' ? 'the one part there is' : hit.length > 1 ? `${hit.length} parts: ${list(hit)}` : `one part: ${hit[0]}`}.</p>
    <Legend items={[{ label: 'change stays in one part', color: 'var(--s1)' }, { label: 'change is spread over several', color: 'var(--s2)' }]} />
  </Figure>
}
