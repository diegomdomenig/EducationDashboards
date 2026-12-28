import { useEffect, useRef, useState } from 'react'
import { Figure, prefersReducedMotion, Segmented, Slider, useWidth } from '@/ui'
import './cot.css'

/** Ten dependent operations for the divisors of 7,560; `text` is what the page says if the model writes at that point. */
const OPS = [
  { op: '÷2', out: '3,780', text: '2·3,780' }, { op: '÷2', out: '1,890', text: '2²·1,890' }, { op: '÷2', out: '945', text: '2³·945' },
  { op: '÷3', out: '315', text: '2³·3·315' }, { op: '÷3', out: '105', text: '2³·3²·105' }, { op: '÷3', out: '35', text: '2³·3³·35' }, { op: '÷5', out: '7', text: '2³·3³·5·7' },
  { op: '+1', out: '4·4·2·2', text: '4·4·2·2' }, { op: '×', out: '16·4', text: '16·4' }, { op: '×', out: '64', text: '64' },
]
const N = OPS.length, PRESETS = [{ value: '', label: 'Nothing' }, { value: '6', label: 'The factorization' }, { value: '2,6', label: 'Two results' }, { value: '0,1,2,3,4,5,6,7,8', label: 'Every step' }]

export function FoldedTower() {
  const [writes, setWrites] = useState<number[]>([]), [cap, setCap] = useState(4), [ref, W] = useWidth(), wide = W >= 640
  // On first view the tower stands whole for a moment, then folds. Any use of the controls cancels this.
  const stage = useRef<HTMLDivElement>(null), touched = useRef(false)
  useEffect(() => {
    let timer = 0
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); timer = window.setTimeout(() => { if (!touched.current) setWrites([2, 6]) }, prefersReducedMotion() ? 0 : 1300) }, { threshold: .6 })
    io.observe(stage.current!); return () => { io.disconnect(); clearTimeout(timer) }
  }, [])
  const write = (w: number[]) => { touched.current = true; setWrites(w) }
  const at = OPS.map((_, i) => { const before = writes.filter(w => w < i); return { pass: before.length, k: i - (before.length ? before[before.length - 1] + 1 : 0) } })
  const passes = writes.length + 1, over = at.filter(a => a.k >= cap).length, firstBad = at.find(a => a.k >= cap)?.pass ?? Infinity
  const size = Array.from({ length: passes }, (_, p) => at.filter(a => a.pass === p).length), longest = Math.max(...size)
  const toggle = (i: number) => write(writes.includes(i) ? writes.filter(x => x !== i) : [...writes, i].sort((a, b) => a - b))
  const H = wide ? 34 : 25, ROW = wide ? 38 : 28, gutter = wide ? 78 : 50, base = 4 + N * ROW, pitch = Math.min(190, (W - gutter) / passes), gap = pitch > 100 ? 18 : pitch > 50 ? 10 : 6, bw = pitch - gap, values = bw >= 74
  const chipY = base + 14, upright = bw < 44, split = !upright && bw < 74, chipH = upright ? 74 : split ? 42 : 28
  const move = (x: number, y: number) => ({ transform: `translate(${x}px, ${y}px)` })
  const lines = (t: string) => { const j = t.lastIndexOf('·'); return split && t.length > 7 ? <>{t.slice(0, j + 1)}<br />{t.slice(j + 1)}</> : t }
  const tall = size.findIndex(s => s > 7), readX = (Math.max(0, tall) + 1) * pitch + 14
  const read = <div className="cot-read fixed" style={wide ? { left: readX } : undefined}><strong>{over ? `${over} of ${N} steps do not fit` : 'Every step fits'}</strong>{over ? 'The answer has to be guessed.' : `The answer is 64, with ${writes.length} ${writes.length === 1 ? 'result' : 'results'} written first.`} Longest chain in one pass: {longest}.</div>
  return <Figure title="Writing folds a tall computation until it fits under the ceiling" illustrative="Schematic: which work happens in which pass"
    caption="Click any block to write its result down. The next pass then starts from that text. Each written result counts as one pass here. Try *The factorization*, then raise the ceiling: a deeper model needs fewer breaks."
    controls={<><Segmented label="Written before the answer" options={PRESETS} value={writes.join(',')} onChange={v => write(v ? v.split(',').map(Number) : [])} />
      <Slider label="Dependent steps that fit in one pass" value={cap} onChange={c => { touched.current = true; setCap(c) }} min={1} max={7} /></>}>
    <div ref={ref}>
      {!wide && read}
      <div ref={stage} className={`cot-stage ${wide ? '' : 'thin'}`} style={{ height: chipY + (wide ? 70 : 102) }}>
        <div className="cot-band" style={{ top: base - cap * ROW - 2, height: cap * ROW + 2 }} />
        <span className="cot-limit" style={move(0, base - cap * ROW - (wide ? 42 : 24))}>{wide ? <>Layers run<br />out here</> : 'Ceiling'}</span>
        {OPS.map((o, i) => at[i].pass > 0 && i >= size[0] && <i key={i} className="cot-ghost" style={{ width: bw, height: H, ...move(0, base - (i + 1) * ROW + 2) }}>{o.op}</i>)}
        <svg width={W} height={chipY + 40} aria-hidden>{size.map((s, p) => {
          const x = p * pitch + bw, y = base - s * ROW + 2 + H / 2, g = x + gap / 2, r = Math.min(5, gap / 2), end = chipY + 14
          return <path key={`${p}-${writes}`} className={`cot-thread ${p >= firstBad ? 'bad' : ''}`} d={`M${x},${y}H${g - r}q${r},0 ${r},${r}V${end - r}q0,${r} ${r},${r}H${x + gap}`} />
        })}</svg>
        {OPS.map((o, i) => { const { pass, k } = at[i], last = i === N - 1, lost = pass > firstBad || k >= cap
          return <button type="button" key={i} disabled={last} aria-pressed={last ? undefined : writes.includes(i)} aria-label={`${o.op} ${lost ? 'has no reliable result' : `gives ${o.out}`}. Write this result down`} onClick={() => toggle(i)}
            className={`cot-op ${values ? '' : 'mid'} ${k >= cap ? 'over' : lost ? 'lost' : ''} ${writes.includes(i) || last ? 'ends' : ''}`} style={{ width: bw, height: H, ...move(pass * pitch, base - (k + 1) * ROW + 2) }}><b>{o.op}</b>{values && <span>{lost ? '?' : o.out}</span>}</button> })}
        {['7,560', ...writes.map((w, j) => firstBad <= j ? 'a guess' : OPS[w].text)].map((t, p) => <span key={`${p}${t}`} className={`cot-token ${p ? '' : 'given'} ${upright ? 'upright' : ''}`} style={{ left: p * pitch, top: chipY, width: bw, height: chipH }}>{lines(t)}</span>)}
        <span className="cot-token answer" key={`a${passes}${over > 0}`} style={{ left: passes * pitch, top: chipY, width: wide ? 48 : 38, height: 28 }}>{over ? '?' : '64'}</span>
        <span className="cot-lbl" style={{ top: chipY + chipH + 6 }}>Text each pass starts from</span>
        {wide && read}
      </div>
    </div>
  </Figure>
}
