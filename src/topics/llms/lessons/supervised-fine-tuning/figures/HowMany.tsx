import { Figure, useWidth } from '@/ui'
import './sft.css'

/** Largest first. `y` is where the label sits, as a share of the drawing height. */
const SETS = [
  { n: 2253916, label: '2,253,916', lines: ['Olmo 3 Think 32B, 2025', 'Reasoning on many subjects'] },
  { n: 939344, label: '939,344', lines: ['Tülu 3, 2024', 'A broad range of skills'] },
  { n: 13000, label: 'About 13,000', lines: ['InstructGPT, 2022', 'Following instructions'] },
  { n: 1000, label: '1,000', lines: ['LIMA, 2023: a style', 's1, 2025: competition maths'] },
  { n: 30, label: '30', lines: ['LIMA’s added dialogues', 'Holding a conversation'] },
]
const STEP = 70
export function HowMany() {
  const [ref, width] = useWidth(1000), wide = width >= 620, S = wide ? 350 : width - 8, x0 = wide ? 60 : 0, right = x0 + S, bottom = S + 2
  const label = (i: number) => {
    const s = SETS[i], a = S * Math.sqrt(s.n / SETS[0].n)
    if (wide) { // a column on the right, each with a leader
      const tx = right + 90, y = 22 + i * STEP, last = i === 4
      return { x: tx, y, end: false, d: `M${last ? right + 4.4 : right},${last ? bottom - .6 : bottom - a + Math.min(a / 2, i < 2 ? 14 : 99)}L${tx - 8},${y - 6}` }
    }
    if (i < 2) return { x: right - a + 12, y: bottom - a + 28, end: false, d: '' } // written inside the two large squares
    const lx = right - [20, 8.5, .6][i - 2], y = bottom + 34 + (i - 2) * 62
    return { x: right - 32, y, end: true, d: `M${lx},${i === 4 ? bottom + 4.4 : bottom}V${y - 6}H${right - 26}` }
  }
  return <Figure title="Fine-tuning sets, drawn to the same scale"
    caption="Area is the number of examples, and all five squares share the bottom right corner. The base models and goals differ, so this is not a controlled comparison. InstructGPT and Tülu count prompts. Olmo counts examples, and many share a prompt.">
    <div ref={ref}><svg className="sf-nest" width={width} height={bottom + (wide ? 14 : 200)} role="img" aria-label={SETS.map(s => `${s.label}: ${s.lines.join(', ')}`).join('. ')}>
      {SETS.map((s, i) => { const a = S * Math.sqrt(s.n / SETS[0].n); return <rect key={s.n} x={right - a} y={bottom - a} width={a} height={a} style={{ fill: `color-mix(in oklab, var(--s3) ${[22, 48, 100, 45, 0][i]}%, ${i < 2 ? 'var(--surface)' : 'var(--ink)'})` }} /> })}
      <circle cx={right - .6} cy={bottom - .6} r={5} />
      {SETS.map((s, i) => { const { x, y, end, d } = label(i); return <g key={s.n} textAnchor={end ? 'end' : 'start'}>
        {d && <path d={d} />}
        <text className="n" x={x} y={y}>{s.label}</text>{s.lines.map((l, k) => <text key={k} x={x} y={y + 19 + 16 * k}>{l}</text>)}</g> })}
    </svg></div>
  </Figure>
}
