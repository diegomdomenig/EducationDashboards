import { useState } from 'react'
import { Figure, Segmented, useWidth } from '@/ui'
import './rip.css'

const GROUP = [{ n: 700, ok: true }, { n: 1200, ok: true }, { n: 2400, ok: true }, { n: 400, ok: false }, { n: 1500, ok: false }, { n: 6000, ok: false }]
const TOTAL = GROUP.reduce((a, g) => a + g.n, 0), TOKENS_PER_ANSWER = TOTAL / GROUP.length, MEAN = 1 / 2
type Mode = 'divide' | 'even'
/** Push per token: advantage / own length, or advantage / a common length. */
const push = (g: typeof GROUP[number], mode: Mode) => (+g.ok - MEAN) / (mode === 'divide' ? g.n : TOKENS_PER_ANSWER)
export function PushSkyline() {
  const [mode, setMode] = useState<Mode>('divide'), [ref, W] = useWidth(), other = mode === 'divide' ? 'even' : 'divide'
  const wide = W > 600, gap = wide ? 6 : 3, DOWN = wide ? 230 : 190, k = DOWN / (MEAN / 400), UP = MEAN / 700 * k, base = UP + 46, H = base + DOWN + 26, scale = (W - gap * (GROUP.length - 1)) / TOTAL
  const tall = (g: typeof GROUP[number], m: Mode) => Math.abs(push(g, m)) * k
  let x = 0
  return <Figure title="Divide by length, and long wrong answers barely feel it" illustrative="Invented lengths, exact arithmetic"
    caption="Width is a response's length, height the push on each of its tokens. With division every response has the same area, so the longest is a sliver. Switch the loss: outlines keep the previous heights for comparison."
    controls={<Segmented label="Loss" options={[{ value: 'divide', label: 'Averaged within each response' }, { value: 'even', label: 'Every token weighted alike' }]} value={mode} onChange={setMode} />}>
    <div ref={ref}><svg className="rip-sky" width={W} height={H} role="img" aria-label={GROUP.map(g => `${g.ok ? 'Right' : 'Wrong'} response of ${g.n} tokens, push per token ${(1000 * push(g, mode)).toFixed(2)} thousandths`).join('. ')}>
      {GROUP.map(g => { const w = g.n * scale, full = g.ok ? UP : DOWN, h = tall(g, mode), was = tall(g, other), x0 = x, dir = g.ok ? -1 : 1; x += w + gap
        return <g key={g.n}>
          <rect x={x0} width={w} y={g.ok ? base - full : base} height={full} fill={g.ok ? 'var(--good)' : 'var(--bad)'} style={{ transform: `scaleY(${h / full})`, transformOrigin: `0 ${base}px` }} />
          <path d={`M${x0 + .75},${base} v${dir * was} h${w - 1.5} v${-dir * was}`} fill="none" stroke="var(--ink-3)" strokeWidth={1.5} strokeDasharray="4 3" />
          <text className="tick" x={x0 + w / 2} y={g.ok ? base - Math.max(h, was) - 7 : base + Math.max(h, was) + 18} textAnchor="middle">{g.n.toLocaleString('en-US')}</text></g> })}
      <line x2={W} y1={base} y2={base} stroke="var(--ink)" strokeWidth={1.5} />
      <text className="mark-label" x={0} y={14}>{wide ? 'Three right responses, pushed up' : 'Right, pushed up'}</text>
      <text className="mark-label" x={W} y={base - 12} textAnchor="end">{wide ? 'Three wrong responses, pushed down' : 'Wrong, pushed down'}</text>
      <text className="mark-label" x={W} y={base + tall(GROUP[5], 'even') + 46} textAnchor="end">{mode === 'divide' ? (wide ? '15 times less push per token than the 400' : '15 times less than 400') : (wide ? 'The same push per token as the 400' : 'Same push as 400')}</text>
      <text className="axis-label" x={0} y={H - 6}>Length in tokens</text>
    </svg></div>
  </Figure>
}
