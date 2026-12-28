import { animate } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Figure, prefersReducedMotion, Segmented, Slider, Toggle, useWidth } from '@/ui'
import { ACTS, activations, CHIP, gb, STATE, state, tokens, TRAFFIC, traffic, type Cut } from './model'
import './dt.css'

type V3 = [number, number, number]
/** The block of one step: text along x, matrix width along y, layers along z. The text length follows the slider. */
const WIDTH = 170, HEIGHT = 176, length = (k: number) => 160 + 36 * k
const AXIS: Record<Cut, 0 | 1 | 2> = { text: 0, matrix: 1, layer: 2 }, GAP = [22, 16, 11], WIDE = [92, 78, 66], N = 8, MINE = 4
const C = Math.cos(Math.PI / 6), S = .5
const iso = ([x, y, z]: V3): [number, number] => [(x - y) * C, (x + y) * S - z]
const line = (ps: V3[]) => 'M' + ps.map(p => iso(p).map(v => v.toFixed(1)).join(',')).join('L')
const mix = (c: string, p: number) => `color-mix(in oklab, ${c} ${p}%, var(--surface))`

type SlabProps = { lo: V3; hi: V3; cut: Cut; i: number; servers: boolean }
function Slab({ lo, hi, cut, i, servers }: SlabProps) {
  const a = AXIS[cut], mine = i === MINE
  const box = (l: V3, h: V3, dark: boolean, cutFace: string | null) => {
    const [x0, y0, z0] = l, [x1, y1, z1] = h
    return [
      { axis: 2, d: line([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]), grey: 9 },
      { axis: 1, d: line([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]), grey: 20 },
      { axis: 0, d: line([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]]), grey: 32 },
    ].map(f => <path key={f.axis} d={f.d + 'Z'} fill={f.axis === a && cutFace ? cutFace : mix('var(--ink)', dark ? f.grey * 2 + 24 : f.grey)} stroke="var(--surface)" strokeWidth={1} strokeLinejoin="round" />)
  }
  // The outer face of the last slab borders no other GPU, so it stays grey.
  const face = i === N - 1 ? null : mix(TRAFFIC, mine ? 100 : 48)
  const part = (n: number): [V3, V3] => { const l: V3 = [...lo], h: V3 = [...hi]; l[a] = lo[a] + (hi[a] - lo[a]) * n / N; h[a] = lo[a] + (hi[a] - lo[a]) * (n + 1) / N; return [l, h] }
  const rows = cut === 'layer' ? [] : Array.from({ length: 15 }, (_, n) => HEIGHT * (n + 1) / 16)
  return <g>
    {servers ? Array.from({ length: N }, (_, n) => <g key={n}>{box(...part(n), mine && n === N - 1, n === N - 1 ? face : null)}</g>) : box(lo, hi, mine, face)}
    {rows.map(z => <path key={z} d={line([[lo[0], hi[1], z], [hi[0], hi[1], z], [hi[0], lo[1], z]])} fill="none" stroke="var(--surface)" strokeWidth={.8} opacity={.42} />)}
  </g>
}

function Block({ cut, open, narrow, len, servers }: { cut: Cut; open: number; narrow: boolean; len: number; servers: boolean }) {
  const a = AXIS[cut], x0 = 195 - len / 2, from: V3 = [x0, 0, 0], to: V3 = [x0 + len, WIDTH, HEIGHT], gap = GAP[a] * open, wide = WIDE[a] * open
  const slabs = Array.from({ length: N }, (_, i) => {
    const lo: V3 = [...from], hi: V3 = [...to], shift = i * gap + (i > MINE ? wide - gap : 0) - ((N - 2) * gap + wide) / 2
    lo[a] = from[a] + (to[a] - from[a]) * i / N + shift; hi[a] = from[a] + (to[a] - from[a]) * (i + 1) / N + shift
    return { lo, hi }
  })
  const lo: V3 = [...from], hi: V3 = [...to]; lo[a] = slabs[0].lo[a]; hi[a] = slabs[N - 1].hi[a]
  const at = (p: V3, dx: number, dy: number) => { const [x, y] = iso(p); return { x: x + dx, y: y + dy } }
  // Edge names lie along the edges they describe.
  const T = at([(lo[0] + hi[0]) / 2, hi[1], lo[2]], narrow ? -16 : -13, narrow ? 31 : 22), M = at([hi[0], (lo[1] + hi[1]) / 2, lo[2]], narrow ? 16 : 13, narrow ? 31 : 22), Y = at([lo[0], hi[1], (lo[2] + hi[2]) / 2], narrow ? -23 : -16, 0)
  const names = [['Text', T, 30], ['Matrix width', M, -30], ['Layers', Y, 0]] as const
  return <svg viewBox="-290 -262 740 628" width="100%" role="img" aria-label={`The work of one step as a block with sides text, matrix width and layers, cut into eight slabs along ${cut === 'text' ? 'the text' : cut === 'matrix' ? 'the matrix width' : 'the layers'}. The surface one slab shares with the next is orange.`}>
    {slabs.map((s, i) => <Slab key={i} {...s} cut={cut} i={i} servers={servers} />)}
    {names.map(([t, p, r]) => <text key={t} className="dt-h" style={{ fontSize: narrow ? 31 : 20, writingMode: t === 'Layers' ? 'vertical-rl' : undefined }} transform={`translate(${p.x},${p.y}) rotate(${r})`} textAnchor="middle">{t}</text>)}
  </svg>
}

const ROWS: { cut: Cut; name: string; what: string }[] = [
  { cut: 'text', name: 'Text', what: 'weights and gradients' },
  { cut: 'matrix', name: 'Matrices', what: 'every layer’s results' },
  { cut: 'layer', name: 'Layers', what: 'activations, once each way' },
]
const TICKS = [[1, '1 GB'], [10, '10'], [100, '100'], [1000, '1,000']] as const, along = (v: number) => `${100 * Math.log10(v / .1) / Math.log10(5000 / .1)}%`

export function CutTheBlock() {
  const [cut, setCut] = useState<Cut>('text'), [share, setShare] = useState<number>(8), [k, setK] = useState(3), [re, setRe] = useState(false)
  const [shown, setShown] = useState<Cut>('text'), [open, setOpen] = useState(1), anim = useRef<{ stop: () => void } | null>(null)
  useEffect(() => {
    if (cut === shown) return
    if (prefersReducedMotion()) { setShown(cut); setOpen(1); return }
    let live = true
    const run = async () => {
      const shut = animate(open, 0, { duration: .28, ease: 'easeIn', onUpdate: setOpen }); anim.current = shut; await shut
      if (!live) return
      setShown(cut); anim.current = animate(0, 1, { duration: .6, ease: [.2, .8, .2, 1], onUpdate: setOpen })
    }
    run()
    return () => { live = false; if (shown !== cut) anim.current?.stop() }
  }, [cut]) // eslint-disable-line
  const [len, setLen] = useState(length(3))
  useEffect(() => {
    if (prefersReducedMotion()) { setLen(length(k)); return }
    const run = animate(len, length(k), { duration: .3, ease: 'easeOut', onUpdate: setLen }); return () => run.stop()
  }, [k]) // eslint-disable-line
  const [box, W] = useWidth(), held = cut === 'text' ? share : 8
  const T = 1024 * 2 ** k, st = state(held), ac = activations(T, re), total = st + ac, chips = Math.ceil(total / CHIP - 1e-9), fits = total <= CHIP
  const part = (i: number, from: number, to: number) => `${100 * Math.max(0, Math.min(to, (i + 1) * CHIP) - Math.max(from, i * CHIP)) / CHIP}%`
  const fill = (i: number) => <><i style={{ width: part(i, 0, st), background: STATE }} /><i style={{ width: part(i, st, total), background: ACTS }} /></>
  const slab = cut === 'matrix' ? 'one GPU, with an eighth of every matrix' : cut === 'layer' ? 'one GPU, with eight of the 64 layers' : share === 1 ? 'one GPU, with a full copy of the state' : share === 8 ? 'one GPU, storing an eighth of the state' : 'one GPU. Each slab is a server of eight'
  return <Figure title="Three ways to cut one model across GPUs" illustrative="Computed estimates"
    caption="Orange marks the surfaces where GPUs must exchange data. Keep 8,192 tokens and make Olmo fit in two different ways. Then slide the tokens: the text cut's surface and traffic stay put. (Text length is not to scale.)"
    controls={<>
      <Segmented label="Cut along" value={cut} onChange={setCut} options={[{ value: 'text', label: 'Text' }, { value: 'matrix', label: 'Matrices' }, { value: 'layer', label: 'Layers' }]} />
      <fieldset className="dt-held" disabled={cut !== 'text'}><Segmented label="Each copy of the state is held by" value={held} onChange={setShare} options={[{ value: 1, label: '1 GPU' }, { value: 8, label: '8 GPUs' }, { value: 64, label: '64 GPUs' }]} /></fieldset>
      <Slider label="Tokens per GPU" value={k} onChange={setK} min={0} max={6} format={v => tokens(1024 * 2 ** v)} />
      <Toggle label="Recompute activations" checked={re} onChange={setRe} />
    </>}>
    <div className="dt-cut" ref={box}>
      <div style={{ maxWidth: W < 700 ? 420 : undefined, width: '100%', margin: '0 auto' }}>
        <Block cut={shown} open={open} narrow={W < 700} len={len} servers={shown === 'text' && share === 64} />
        <p className="dt-mine"><i />{slab}</p>
      </div>
      <div className="dt-side">
        <h5>Memory needed on each GPU</h5>
        <div className="dt-mem" role="img" aria-label={`${gb(total)} needed, ${CHIP} GB available`}>
          <div>{fill(0)}</div>
          <div>{Array.from({ length: 12 }, (_, i) => <span key={i} className={i + 1 < chips ? 'on' : ''}>{fill(i + 1)}</span>)}</div>
        </div>
        <p className="dt-verdict" aria-live="polite"><b>{gb(total)}</b><span className={fits ? 'yes' : 'no'}>{fits ? `fits in ${CHIP} GB` : `does not fit in ${CHIP} GB`}</span></p>
        <div className="dt-key"><div><i style={{ background: STATE }} />Training state<b>{gb(st)}</b></div><div><i style={{ background: ACTS }} />Activations<b>{gb(ac)}</b></div></div>
        <div className="dt-sent"><h5>Exchanged by each GPU per step</h5>
          {ROWS.map(r => { const v = traffic(r.cut, T, held, re); return <div key={r.cut} className={r.cut === cut ? 'on' : ''}>
            <p><b>{r.name}</b><span>{r.what}</span><em>{gb(v)}</em></p><div className="dt-track">{TICKS.map(([t]) => <u key={t} style={{ left: along(t) }} />)}<s style={{ width: along(v) }} /><i style={{ left: along(v) }} /></div></div> })}
          <div className="dt-ticks" aria-hidden>{TICKS.map(([t, l]) => <span key={t} style={{ left: along(t) }}>{l}</span>)}</div>
        </div>
      </div>
    </div>
  </Figure>
}
