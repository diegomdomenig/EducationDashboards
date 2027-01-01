import { useMemo, useState } from 'react'
import { Figure, Legend, rng, Segmented, Slider, useWidth } from '@/ui'
import { sha256 } from './sha256'
import './files.css'

// One character stands for 10 KB, so 1,800 of them are the 18 MB file and 400 are a block.
const PER_MB = 100, CUT = 4 * PER_MB, letters = 'abcdefghijklmnopqrstuvwxyz0123456789', r = rng(8)
const write = (n: number) => Array.from({ length: n }, () => letters[Math.floor(r() * 36)]).join('')
const OLD = write(18 * PER_MB), NEW = write(PER_MB), CHUNK = 20, SHADE = Array.from({ length: 90 }, () => r())
type Kind = 'change' | 'insert' | 'append'
const SIZE: Record<Kind, number> = { change: 30, insert: 50, append: 100 }
const cut = (s: string) => Array.from({ length: Math.ceil(s.length / CUT) }, (_, i) => { const text = s.slice(i * CUT, (i + 1) * CUT); return { name: sha256(text), mb: text.length / PER_MB } })
const before = cut(OLD), stored = new Set(before.map(b => b.name)), mb = (n: number) => String(Math.round(n * 10) / 10)

/** The contents as stretches of bytes, each keeping its own shade when it moves. */
type Part = { from: number; to: number; shade: number; edit?: boolean }
const whole: Part[] = SHADE.map((shade, i) => ({ from: i * CHUNK, to: (i + 1) * CHUNK, shade }))
function parts(kind: Kind, at: number): Part[] {
  const n = SIZE[kind], end = kind === 'change' ? at + n : at, shift = kind === 'change' ? 0 : n
  return [...whole.flatMap(p => [{ ...p, to: Math.min(p.to, at) }, { from: Math.max(p.from, end) + shift, to: p.to + shift, shade: p.shade }]).filter(p => p.to > p.from), { from: at, to: at + n, shade: 1, edit: true }]
}

export function WhichBlocksMove() {
  const [kind, setKind] = useState<Kind>('change'), [pos, setPos] = useState(9.5), [wrap, width] = useWidth(780)
  const at = kind === 'append' ? OLD.length : Math.round(pos * PER_MB)
  const after = useMemo(() => cut(OLD.slice(0, at) + NEW.slice(0, SIZE[kind]) + OLD.slice(kind === 'change' ? at + SIZE[kind] : at)), [kind, at])
  const sent = after.filter(b => !stored.has(b.name)), total = sent.reduce((a, b) => a + b.mb, 0), now = useMemo(() => parts(kind, at), [kind, at])
  const gap = 5, k = (width - 4 * gap) / (19 * PER_MB), X = (c: number, block: number) => c * k + block * gap, digits = width < 520 ? 4 : 6
  const strip = (list: Part[], blocks: typeof before, y: number, fresh: boolean) => <g transform={`translate(0 ${y})`}>
    {list.flatMap(p => { const out = []; for (let b = Math.floor(p.from / CUT); b * CUT < p.to; b++) { const a = Math.max(p.from, b * CUT), z = Math.min(p.to, (b + 1) * CUT), isNew = fresh && !stored.has(blocks[b].name)
      out.push(<rect key={`${p.from}-${b}-${p.edit ?? ''}`} x={X(a, b)} y={0} width={(z - a) * k + .4} height={66} fill={p.edit ? 'var(--ink)' : isNew ? `color-mix(in oklab, var(--lap) ${30 + p.shade * 62}%, var(--surface))` : `color-mix(in oklab, var(--ink) ${8 + p.shade * 34}%, var(--surface))`} />) } return out })}
    {blocks.map((b, i) => { const isNew = fresh && !stored.has(b.name); return <text key={i} className={`fs-hash ${isNew ? 'new' : ''}`} x={X(i * CUT, i) + 1} y={85}>{b.name.slice(0, digits)}</text> })}
  </g>
  const mark = X(at, Math.min(4, Math.floor(at / CUT)))
  return <Figure title="A change in place renames one block, an insertion can rename them all" illustrative="Names computed from stand-in contents"
    caption="Move the edit along the file, then switch to inserting. A change that crosses a cut touches two blocks. Inserted bytes push all later ones across the cuts, which stay at multiples of 4 MB, so every later block gets a new name."
    controls={<><Segmented label="Edit" value={kind} onChange={setKind} options={[{ value: 'change', label: 'Change 0.3 MB in place' }, { value: 'insert', label: 'Insert 0.5 MB' }, { value: 'append', label: 'Append 1 MB' }]} />
      {kind !== 'append' && <Slider label="Where in the file" value={pos} onChange={setPos} min={0} max={17.7} step={.1} format={v => `${v.toFixed(1)} MB`} />}</>}>
    <div className="fs"><div ref={wrap}>
      <svg width={width} height={258} role="img" aria-label={`${sent.length} of ${after.length} blocks have new names, ${mb(total)} MB to send`}>
        <text x={0} y={14} className="fs-t">Stored already</text>{strip(whole, before, 24, false)}
        <path d={`M${mark} 116v20m-5-6 5 6 5-6`} fill="none" stroke="var(--ink)" strokeWidth={2} />
        <text x={0} y={143} className="fs-t" style={{ visibility: mark < 115 ? 'hidden' : undefined }}>After the edit</text>{mark < 115 && <text x={mark + 14} y={143} className="fs-t">After the edit</text>}
        {strip(now, after, 154, true)}
      </svg>
      <Legend items={[{ label: 'already stored', color: 'color-mix(in oklab, var(--ink) 28%, var(--surface))' }, { label: 'has to be sent', color: 'color-mix(in oklab, var(--lap) 70%, var(--surface))' }, { label: 'the edit itself', color: 'var(--ink)' }]} />
      <dl className="fs-sum"><div><dt>Blocks with a new name</dt><dd>{sent.length} <small>of {after.length}</small></dd></div><div><dt>To send</dt><dd>{mb(total)} MB</dd></div><div><dt>Whole file</dt><dd>{mb(after.reduce((a, b) => a + b.mb, 0))} MB</dd></div></dl>
    </div></div>
  </Figure>
}
