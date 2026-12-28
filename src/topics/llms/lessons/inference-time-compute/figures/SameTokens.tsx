import { useMemo, useState } from 'react'
import { Shuffle } from 'lucide-react'
import { Button, Figure, Legend, rng, Segmented, useWidth } from '@/ui'
import './itc.css'

const BUDGET = 32
/** good: share of attempts that pick a workable method. need: median thousands of tokens to finish with it, log-normal with this spread. */
const PROBLEMS = { long: { good: .9, need: 16, spread: .35 }, both: { good: .35, need: 4, spread: .5 }, dead: { good: .12, need: 1.5, spread: .5 } }
type Kind = keyof typeof PROBLEMS
const OPTIONS: { value: Kind; label: string }[] = [{ value: 'long', label: 'Long, clear method' }, { value: 'both', label: 'Some of each' }, { value: 'dead', label: 'Short, many dead ends' }]
/** Normal CDF. */
function phi(z: number) { const t = 1 / (1 + .2316419 * Math.abs(z)), q = .39894228 * Math.exp(-z * z / 2) * t * (.31938153 + t * (-.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? 1 - q : q }
/** Chance that at least one of m chains, each of BUDGET / m tokens, picks a workable method and finishes. */
const success = (k: Kind, m: number) => { const { good, need, spread } = PROBLEMS[k]; return 1 - (1 - good * phi(Math.log(BUDGET / m / need) / spread)) ** m }
const PALE = 'color-mix(in oklab, var(--s1) 30%, var(--surface))', ALL = [1, 2, 4, 8, 16], LH = 16, H = 16 * LH + 34, PAD = 14

export function SameTokens() {
  const [kind, setKind] = useState<Kind>('both'), [seed, setSeed] = useState(2361), [ref, W] = useWidth()
  const wide = W > 600, splits = wide ? ALL : [1, 4, 16], gap = wide ? 40 : 34
  const unit = (W - PAD - gap * (splits.length - 1)) / splits.reduce((a, m) => a + BUDGET / m, 0), p = PROBLEMS[kind]
  const draws = useMemo(() => { const r = rng(seed * 37); return ALL.map(m => Array.from({ length: m }, () => ({ u: r(), z: r.normal() }))) }, [seed])
  const shown = (m: number) => Math.round(100 * success(kind, m)), best = Math.max(...splits.map(shown))
  let x = 0
  const shapes = splits.map(m => { const len = BUDGET / m, s = { m, x, len, w: len * unit, lanes: draws[Math.log2(m)].map(l => { const need = p.need * Math.exp(p.spread * l.z), good = l.u < p.good; return { need, good, done: good && need <= len } }) }; x += s.w + gap; return s })
  const last = shapes[shapes.length - 1]
  return <Figure title="The same 32,000 tokens, spent differently" illustrative="Toy model computed in your browser"
    caption="Every shape has the same area and costs the same. The percentage is the chance that at least one chain succeeds, over many draws. The bars show one draw. Change the problem and the best shape changes with it."
    controls={<><Segmented label="Problem" options={OPTIONS} value={kind} onChange={setKind} /><Button onClick={() => setSeed(s => s + 1)}><Shuffle size={15} />Draw other chains</Button></>}>
    <div className="itc-same">
      <Legend items={[{ label: 'Reaches the answer', color: 'var(--s1)' }, { label: 'Good method, out of tokens', color: PALE }, { label: 'Dead end', color: 'var(--neutral)' }]} />
      <div ref={ref}><svg width={W} height={H + 66} role="img" aria-label={splits.map(m => `${m} chains: ${shown(m)} percent`).join(', ')} style={{ display: 'block', overflow: 'visible' }}>
        <text className="tick" x={last.x - 10} y={H - 16 * LH + 14} textAnchor="end">height = chains at once</text>
        <text className="tick" x={shapes[0].w} y={H + 20} textAnchor="end">{wide ? 'width = how long the user waits' : 'width = wait'}</text>
        {shapes.map(({ m, x, w, len, lanes }) => { const one = m === 1, mid = one ? 0 : x + w / 2, anchor = one ? 'start' : 'middle', hit = lanes.some(l => l.done)
          return <g key={m}>
            {lanes.map(({ need, good, done }, i) => { const y = H - (i + 1) * LH + 1
              return <g key={i}><rect x={x} y={y} width={w} height={LH - 2} rx={2} fill="var(--sunken)" />
                <rect className="itc-lane" x={x + .75} y={y + .75} height={LH - 3.5} rx={2} style={{ width: (done ? need : len) * unit - 1.5 }} fill={done ? 'var(--s1)' : good ? PALE : 'var(--neutral)'} stroke={good ? 'var(--s1)' : 'var(--neutral)'} strokeWidth={1.5} /></g> })}
            <text className={`itc-mid ${shown(m) === best ? 'on' : ''}`} x={mid} y={H - m * LH - 9} textAnchor={anchor}>{shown(m)}%{one && <tspan className="itc-of"> chance of success</tspan>}</text>
            <text className="mark-label" x={mid} y={H + 20} textAnchor={anchor}>{m}{one ? ' chain' : ''}</text><text className="tick" x={mid} y={H + 38} textAnchor={anchor}>{one ? 'of 32,000 tokens' : `of ${len}K`}</text>
            <text className="tick" x={mid} y={H + 58} textAnchor={anchor}>{one ? 'This draw: ' : ''}<tspan style={{ fontWeight: 700, fill: 'var(--ink)' }}>{hit ? '✓' : '✗'}</tspan></text></g> })}
      </svg></div>
    </div>
  </Figure>
}
