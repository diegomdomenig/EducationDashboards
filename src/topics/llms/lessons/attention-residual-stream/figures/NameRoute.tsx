import { Figure, Stepper, useWidth } from '@/ui'
import { JOHN, MARY, SENTENCE } from './shared'
import './ars.css'

// Heads and roles from Wang et al. (2022), figure 2. from/to are token positions.
const HOPS = [
  { step: 0, layer: 0, from: 3, to: 9, c: JOHN, heads: ['0.1', '0.10'] }, { step: 0, layer: 3, from: 3, to: 9, c: JOHN, heads: ['3.0'] },
  { step: 1, layer: 7, from: 9, to: 13, c: JOHN, heads: ['7.3', '7.9'] }, { step: 1, layer: 8, from: 9, to: 13, c: JOHN, heads: ['8.6', '8.10'] },
  { step: 2, layer: 9, from: 1, to: 13, c: MARY, heads: ['9.6', '9.9'] }, { step: 2, layer: 10, from: 1, to: 13, c: MARY, heads: ['10.0'] },
]
const STEPS = [
  { title: 'Notice the repetition', text: 'At the second “John”, heads in early layers read the first one and write a note: this name has appeared before. Other heads reach the same conclusion by a longer route, not drawn here.' },
  { title: 'Pass the note to the last position', text: 'At “to”, four heads read the second “John” and write a signal there: avoid John.' },
  { title: 'Fetch the other name', text: 'The note is still in the stream at “to”, so the queries computed from that stream point away from John. These heads read “Mary” and add her name beside the note. The output step then finds it.' },
]
const TOP = 48, LH = 34, y = (l: number) => TOP + 20 + l * LH, END = y(12) - 4
/** How far down the layers each step has got. */
const FRONT = [y(4) - 8, y(9) - 8, END]

function Lanes({ step }: { step: number }) {
  const [ref, w] = useWidth(), small = w < 620, L = small ? 34 : 72, x = (i: number) => L + 16 + i * (w - L - 40) / 13, front = FRONT[step]
  /** A strand of the stream: thin for the token's own name, thick for something a head wrote. Once there, it stays. */
  const strand = (cx: number, from: number, width: number, c: string, on: boolean) => <rect x={cx - width / 2} y={from} width={width} rx={width / 2} fill={c} style={{ height: on ? Math.max(0, front - from) : 0, transition: 'height .6s ease' }} />
  // Notes sit to the right of a stream's centre line, the fetched name to its left.
  const start = (h: typeof HOPS[number]) => x(h.from) + (h.from === 9 ? 5 : 0), end = (h: typeof HOPS[number]) => x(h.to) + (h.c === MARY ? -6 : 3)
  return <div ref={ref}><svg width={w} height={END + 44} className="ars-svg" style={{ display: 'block' }} role="img" aria-label={`Streams of fourteen tokens through twelve layers. Step ${step + 1}: ${STEPS[step].title}`}>
    {small && <text x={2} y={TOP - 20} fontSize={12.5} fill="var(--ink-2)">Layer</text>}
    {Array.from({ length: 12 }, (_, l) => <g key={l}>{l % 2 === 0 && <rect x={L - 8} y={y(l) - 8} width={w - L + 8} height={LH} fill="var(--sunken)" opacity={.6} />}<text x={small ? 18 : 56} y={y(l) + 13} textAnchor="end" fontSize={12.5} fill="var(--ink-2)">{small ? l : `Layer ${l}`}</text></g>)}
    {SENTENCE.map((t, i) => { const key = [1, 3, 9, 13].includes(i); return <g key={i}><line x1={x(i)} x2={x(i)} y1={TOP - 8} y2={END} stroke="var(--line-2)" strokeWidth={2} />{(!small || key) && <text x={x(i)} y={TOP - 20} textAnchor="middle" fontSize={small ? 14 : key ? 16 : 13.5} fontWeight={key ? 650 : 400} fill={key ? 'var(--ink)' : 'var(--ink-2)'}>{t}</text>}</g> })}
    {strand(x(3), TOP - 8, 3, JOHN, true)}{strand(x(9), TOP - 8, 3, JOHN, true)}{strand(x(1), TOP - 8, 3, MARY, step === 2)}
    {strand(x(9) + 5, y(0) + 14, 7, JOHN, true)}{strand(x(13) + 5, y(7) + 14, 7, JOHN, step >= 1)}{strand(x(13) - 5, y(9) + 14, 7, MARY, step === 2)}
    {HOPS.map(h => { const on = step >= h.step, now = step === h.step, a = start(h), b = end(h), y0 = y(h.layer) + 4, y1 = y0 + 14, m = (a + b) / 2, c = on ? h.c : 'var(--line-2)'
      const first = h.layer === 0, label = small ? `${first ? 'heads ' : ''}${h.heads.join(', ')}` : `${h.heads.length > 1 ? 'heads' : 'head'} ${h.heads.join(' and ')}`
      return <g key={h.layer}><path d={`M${a},${y0}C${m},${y0} ${m},${y1} ${b - 7},${y1}`} fill="none" stroke={c} strokeWidth={now ? 6 : on ? 4 : 2} strokeLinecap="round" style={{ transition: 'stroke .35s, stroke-width .35s' }} />
        <circle cx={a} cy={y0} r={on ? 5.5 : 3} fill={c} /><path d={`M${b - 12},${y1 - 8}L${b},${y1}L${b - 12},${y1 + 8}Z`} fill={c} />
        {on && <text x={a + (b - a) * (h.from === 1 && !small ? .27 : .5)} y={y0 - 6} textAnchor="middle" fontSize={13} fontWeight={now ? 650 : 500} fill="var(--ink)" className="ars-halo">{label}</text>}</g> })}
    <text x={x(9) + 15} y={y(1) + 16} fontSize={13} fontWeight={600} fill="var(--ink)" className="ars-halo">{small ? <>“John is<tspan x={x(9) + 15} dy={16}>repeated”</tspan></> : '“John is repeated”'}</text>
    {step === 1 && <text x={x(13) - 8} y={y(9) + 7} textAnchor="end" fontSize={13} fontWeight={600} fill="var(--ink)" className="ars-halo">“avoid John”</text>}
    {step === 2 && <g><g fill="var(--surface)" stroke="var(--ink)" strokeWidth={2}>{[9, 10].map(l => <circle key={l} cx={x(13) + 5} cy={y(l) + 3} r={5} />)}<circle cx={x(13) - 192} cy={END + 23} r={5} /></g>
      <text x={x(13) - 60} y={END + 28} textAnchor="end" fontSize={13} fontWeight={600} fill="var(--ink)" className="ars-halo">query uses the note</text></g>}
    <text x={x(13) + 12} y={END + 28} textAnchor="end" fontSize={step === 2 ? 20 : 14} fontWeight={650} fill={step === 2 ? 'var(--ink)' : 'var(--ink-3)'}>{step === 2 ? 'Mary' : 'prediction'}</text>
  </svg></div>
}

export function NameRoute() {
  return <Figure title="How GPT-2 small finds Mary" source={{ label: 'Wang et al., 2022', url: 'https://arxiv.org/abs/2211.00593' }}
    caption="Each vertical line is one token's stream, running down through the layers. Arrows show which way information moves. A thick strand is something a head has added, and it stays. Notice that each step uses what the one above it wrote.">
    <Stepper steps={STEPS}>{i => <Lanes step={i} />}</Stepper>
  </Figure>
}
