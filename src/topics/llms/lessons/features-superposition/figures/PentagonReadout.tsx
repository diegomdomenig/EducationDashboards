import { useState } from 'react'
import { motion } from 'motion/react'
import { Button, Figure, useWidth } from '@/ui'
import { hidden, hue, N, readout, size, TRAINED } from './toy'
import './superposition.css'

const W = TRAINED.rare, DIR = Array.from({ length: N }, (_, i) => [W[i] / size(W, i), -W[N + i] / size(W, i)] as const)
const PRESETS = [{ name: 'One feature', on: [0] }, { name: 'Two neighbours', on: [0, 1] }, { name: 'Two apart', on: [0, 2] }], REACH = 2

export function PentagonReadout() {
  const [on, setOn] = useState<number[]>([0, 2]), [ref, width] = useWidth(), side = Math.min(width > 700 ? width - 306 : width, 560), k = (side / 2 - 54) / REACH, half = Math.max(17, side * .036)
  const x = Array.from({ length: N }, (_, i) => +on.includes(i)), read = readout(W, x), h = hidden(W, x), flip = (i: number) => setOn(on.includes(i) ? on.filter(j => j !== i) : [...on, i].sort())
  const same = (a: number[]) => a.length === on.length && a.every(i => on.includes(i))
  const petal = (len: number) => { const l = Math.max(0, len) * k + 26; return `M${-half},-26V${-l + half}A${half},${half} 0 0 1 ${half},${-l + half}V-26z` }
  const wrong = read.map((r, i) => x[i] ? r < .5 : r > .5)
  return <Figure title="Two features on, and the model reports a third" illustrative="Computed from the trained pentagon"
    caption="Outlines mark the features that are on, at their true strength of 1. The fill is what the model reads back. Select an arm to switch it. Neighbours are both read, though too strongly. With two apart, both vanish and the one between them appears."
    controls={<>{PRESETS.map(q => <Button key={q.name} aria-pressed={same(q.on)} className={same(q.on) ? 'sp-on' : ''} onClick={() => setOn(q.on)}>{q.name}</Button>)}</>}>
    <div ref={ref} className="sp-petals"><svg width={side} height={side} viewBox={`${-side / 2} ${-side / 2} ${side} ${side}`} role="group" aria-label="Read-out of five features stored as a pentagon">
      {DIR.map(([a, b], i) => { const turn = Math.atan2(a, -b) * 180 / Math.PI, at = (l: number) => [a * l, b * l], tip = at((x[i] ? Math.max(1, read[i]) : read[i]) * k + 26 + 24), far = at(REACH * k + 36)
        return <g key={i} className="sp-arm" role="button" tabIndex={0} aria-pressed={!!x[i]} aria-label={`Feature ${i + 1}, ${x[i] ? 'on' : 'off'}, reads ${read[i].toFixed(2)}`} onClick={() => flip(i)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(i) } }}>
          <g transform={`rotate(${turn})`}><rect x={-half - 6} y={-REACH * k - 30} width={2 * half + 12} height={REACH * k} fill="transparent" /><path d={petal(REACH - .05)} fill="var(--sunken)" />
            <motion.path initial={false} animate={{ d: petal(read[i]), opacity: read[i] > .02 ? 1 : 0 }} transition={{ duration: .35 }} fill={hue(i)} />
            {!!x[i] && <path d={petal(1)} fill="none" stroke="var(--ink)" strokeWidth={2.5} />}</g>
          <text className="sp-num" x={far[0]} y={far[1]} dy=".35em" textAnchor="middle">{i + 1}</text>
          {side > 420 && (x[i] || read[i] > .02) && <text className="sp-val" x={tip[0]} y={tip[1]} dy=".35em" textAnchor="middle">{read[i].toFixed(2)}</text>}
        </g> })}
      <circle r={22} fill="var(--surface)" /><motion.line initial={false} animate={{ x2: h[0] * k, y2: -h[1] * k }} transition={{ duration: .35 }} stroke="var(--surface)" strokeWidth={8} strokeLinecap="round" /><motion.line initial={false} animate={{ x2: h[0] * k, y2: -h[1] * k }} transition={{ duration: .35 }} stroke="var(--ink)" strokeWidth={4} strokeLinecap="round" />
      <motion.circle initial={false} animate={{ cx: h[0] * k, cy: -h[1] * k }} transition={{ duration: .35 }} r={8} fill="var(--ink)" stroke="var(--surface)" strokeWidth={2.5} /><circle r={5} fill="var(--ink)" />
    </svg>
      <ul>{read.map((r, i) => <li key={i} className={wrong[i] ? 'bad' : ''}><i style={{ background: hue(i) }} /><span>Feature {i + 1}</span><span>{x[i] ? 'on' : 'off'}</span><b>{r.toFixed(2)}</b><em>{wrong[i] ? x[i] ? 'missed' : 'false' : ''}</em></li>)}
        <li className="key"><i className="dot" />What the model stores: the sum of the active directions</li></ul></div>
  </Figure>
}
