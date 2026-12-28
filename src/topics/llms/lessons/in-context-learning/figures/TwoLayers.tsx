import { useState } from 'react'
import { motion } from 'motion/react'
import { Shuffle } from 'lucide-react'
import { Button, Figure, prefersReducedMotion, rng, Segmented, Toggle, useWidth } from '@/ui'
import './icl.css'

const WORDS = ['vek', 'tor', 'lim', 'osk', 'pru', 'dax', 'nib', 'yul'], N = 8, BETA = 8
const tone = (w: number) => `var(--s${w + 1})`
const START = [0, 1, 2, 3, 4, 0, 1, 2], TWO = [1, 2, 0, 1, 3, 4, 0, 1]

/** Two idealized heads on one-hot slots. Head 1 writes the previous token into slot 2; head 2 matches its own token against slot 2 and copies slot 1. */
function heads(seq: number[], layer1: boolean) {
  const last = N - 1, before = seq.map((_, i) => layer1 && i ? seq[i - 1] : null)
  const e = seq.slice(0, last).map((_, j) => Math.exp(BETA * +(before[j] === seq[last]))), z = e.reduce((a, b) => a + b)
  const w = e.map(v => v / z), out = WORDS.map((_, k) => w.reduce((s, v, j) => s + (seq[j] === k ? v : 0), 0))
  return { before, w, out }
}
const STAGES = [{ value: 0, label: 'Input' }, { value: 1, label: 'Mark' }, { value: 2, label: 'Match' }, { value: 3, label: 'Copy' }] as const

export function TwoLayers() {
  const [seq, setSeq] = useState(START), [stage, setStage] = useState<number>(3), [layer1, setLayer1] = useState(true), [seed, setSeed] = useState(3), [box, W] = useWidth()
  const { before, w, out } = heads(seq, layer1), last = N - 1, name = (i: number) => WORDS[seq[i]]
  const small = W < 620, left = small ? 24 : 128, cw = (W - left) / N, x = (i: number) => left + cw * (i + .5)
  const yOut = small ? 74 : 54, y2 = yOut + 180, H = y2 + 262, yTok = H - 36, y1 = H - 128, yNote = H - 196, bw = small ? 13 : 22, sw = small ? 5 : 7, off = bw / 2 + sw / 2 + 2
  const hits = w.map((v, j) => ({ v, j })).filter(d => before[d.j] === seq[last]), ranked = out.map((p, k) => ({ p, k })).filter(d => d.p > .02).sort((a, b) => b.p - a.p)
  const top = stage === 0 ? y1 + 34 : stage === 1 ? yNote - 34 : y2, still = prefersReducedMotion()
  const draw = { initial: still ? false as const : { pathLength: 0 }, animate: { pathLength: 1 }, transition: { duration: still ? 0 : .8 } }
  // Each strong ribbon gets its own lane in the trunk, as wide as its share. Equal words sit together, in the order of the chips.
  const trunk = small ? 15 : 24, chips = [...ranked].reverse(), strong = w.map((v, j) => ({ v, j })).filter(d => d.v > .05)
  const lanes = [...strong].sort((a, b) => chips.findIndex(d => d.k === seq[a.j]) - chips.findIndex(d => d.k === seq[b.j]) || a.j - b.j), slots = strong.map(d => d.j)
  const place = (j: number) => { const k = lanes.findIndex(d => d.j === j); return k < 0 ? { dx: 0, slot: j } : { dx: trunk * (lanes.slice(0, k).reduce((s, d) => s + d.v, 0) + w[j] / 2 - .5), slot: slots[k] } }
  const arc = (j: number, from: number, dx: number, slot: number) => { const up = y2 - 34 - (last - slot) * 14, a = from, b = x(last) + dx, r = Math.min(30, cw * .45)
    return `M${a},${y2} L${a},${up + r} Q${a},${up} ${a + r},${up} L${b - r},${up} Q${b},${up} ${b},${up - r} L${b},${yOut}` }
  // Once a match exists, only the path that carries it keeps full strength.
  const focus = stage > 1 && layer1 && hits.length > 0, hit = new Set(hits.map(d => d.j)), dim = (on: boolean) => ({ opacity: !focus || on ? 1 : .22 })
  const say = [
    `Each position holds one fact: which word it is. The last one, “${name(last)}”, has to predict what comes next.`,
    layer1 ? 'At every position, a head reads the word just before and adds it to the stream as a second, thin strand.' : 'The first head is off. No position knows what came before it.',
    layer1 ? hits.length ? `The last position asks: who comes after “${name(last)}”? It compares that with every thin strand. ${hits.length > 1 ? `${hits.length} positions match equally well.` : `Only “${name(hits[0].j)}” matches.`}` : `The last position asks who comes after “${name(last)}”. Nobody does, so all positions score the same.` : 'The question finds nothing to match. All seven earlier positions score the same.',
    !layer1 ? 'With no match, attention spreads evenly. The output is only a count of the words so far.' : hits.length > 1 ? 'The matching positions share the attention, and the prediction is split between what followed each time.' : hits.length ? `The matching position sends its own word up into the prediction. The answer is “${name(hits[0].j)}”.` : 'With no match, attention spreads evenly. The output is only a count of the words so far.',
  ][stage]
  return <Figure title="Layer 1 leaves a mark, and layer 2 follows it" illustrative="Idealized heads, computed exactly"
    caption="Each colour is a word. A thin strand is the note “I come after…”. Switch off layer 1 and the second head loses its target. Then try “Two successors”, or press a word to change it."
    controls={<>
      <Segmented label="Stage" value={stage} onChange={setStage} options={STAGES} />
      <Toggle label="Layer 1 on" checked={layer1} onChange={setLayer1} />
      <Button onClick={() => { const r = rng(seed), p = WORDS.map((_, i) => [r(), i]).sort((a, b) => a[0] - b[0]).map(a => a[1]); setSeed(seed + 1); setSeq([0, 1, 2, 3, 4, 0, 1, 2].map(i => p[i])) }}><Shuffle size={15} />New words</Button>
      <Button onClick={() => setSeq(TWO)}>Two successors</Button></>}>
    <div className="icl-net" ref={box} style={{ height: H }}>
      <svg width={W} height={H} role="img" aria-label={`Words: ${seq.map(k => WORDS[k]).join(' ')}. ${say} ${stage === 3 ? `Prediction: ${ranked.map(d => `${WORDS[d.k]} ${(100 * d.p).toFixed(0)}%`).join(', ')}.` : ''}`}>
        {[[y1, 'Layer 1', 'reads the word', 'just before'], [y2, 'Layer 2', 'matches the note,', 'copies the word']].map(([y, a, b, c], k) => <g key={k} opacity={stage > k ? 1 : .55}>
          <rect className="band" x={0} width={W} y={+y - 31} height={62} rx={12} />
          {small ? <text className="side2" x={9} y={+y} textAnchor="middle" style={{ writingMode: 'vertical-rl' }}>{a}</text> : <><text className="side" x={14} y={+y - 11}>{a}</text><text className="side2" x={14} y={+y + 6}>{b}</text><text className="side2" x={14} y={+y + 22}>{c}</text></>}</g>)}
        {seq.map((k, i) => <line key={`g${i}`} x1={x(i)} x2={x(i)} y1={yTok} y2={y2} stroke="var(--line)" strokeWidth={2} opacity={stage > 1 ? 0 : 1} />)}
        <line x1={x(last)} x2={x(last)} y1={y2} y2={yOut} stroke="var(--ink-3)" strokeWidth={1.5} strokeDasharray={stage < 2 ? '2 6' : undefined} opacity={stage < 2 ? .7 : 1} />
        {seq.map((k, i) => <motion.line key={`r${i}`} className="ribbon" style={dim(i === last || hit.has(i))} x1={x(i)} x2={x(i)} y1={yTok} stroke={tone(k)} strokeWidth={bw} initial={false} animate={{ y2: top }} transition={{ duration: still ? 0 : .5 }} />)}
        {focus && seq.map((k, i) => hit.has(i + 1) && !hit.has(i) && <line key={`s${i}`} className="ribbon" x1={x(i)} x2={x(i)} y1={yTok} y2={y1 + 26} stroke={tone(k)} strokeWidth={bw} />)}
        {stage > 0 && layer1 && seq.slice(1).map((_, i) => { const a = x(i), b = x(i + 1) + off
          return <g key={`${i}-${seq[i]}`} style={{ ...dim(hit.has(i + 1)), transition: 'opacity .35s' }}><motion.path className="ribbon" {...draw} stroke={tone(seq[i])} strokeWidth={sw} d={`M${a},${y1 + 26} C${a},${y1 - 6} ${b},${y1 + 12} ${b},${y1 - 24} L${b},${stage === 1 ? yNote - 34 : y2}`} /></g> })}
        {stage === 2 && [...w.keys()].map(j => { const on = focus && hit.has(j), X = x(j) + off
          return <g key={`q${j}`}><path className="ribbon" d={arc(j, X, 0, j)} stroke={on ? 'var(--ink)' : 'var(--ink-3)'} strokeWidth={on ? 3 : 1.5} strokeDasharray="2 7" opacity={on ? 1 : .55} />
            <circle cx={X} cy={y2} r={on ? 9 : 5} fill={on ? tone(seq[last]) : 'var(--surface)'} stroke={on ? 'var(--ink)' : 'var(--ink-3)'} strokeWidth={on ? 3 : 1.5} /></g> })}
        {stage === 3 && [...w.keys()].sort((a, b) => w[a] - w[b]).map(j => { const on = w[j] > .05, { dx, slot } = place(j)
          return <motion.path key={`${j}-${seq[j]}-${on}-${strong.length}`} fill="none" strokeLinecap="butt" {...draw} d={arc(j, x(j), dx, slot)} stroke={tone(seq[j])} strokeWidth={on ? Math.max(1.5, trunk * w[j] - (strong.length > 1 ? .6 : 0)) : 1.5} opacity={on ? 1 : .22} /> })}
      </svg>
      {stage > 0 && layer1 && seq.slice(1).map((_, i) => <span key={i} className={`icl-note ${stage > 1 && seq[i] === seq[last] && i + 1 < N ? 'hit' : ''}`} style={{ left: x(i + 1), top: yNote, ['--c' as string]: tone(seq[i]) }}>after{small ? <br /> : ' '}{name(i)}</span>)}
      {seq.map((k, i) => <button type="button" key={i} className="icl-word" aria-label={`Word ${i + 1}: ${WORDS[k]}. Press to change`} style={{ left: x(i), top: yTok, width: Math.min(74, cw - 5), ['--c' as string]: tone(k) }} onClick={() => setSeq(seq.map((v, j) => j === i ? (v + 1) % 8 : v))}>{WORDS[k]}</button>)}
      <div className="icl-out" aria-hidden style={{ height: yOut - 10 }}>{stage === 3 ? chips.map(d => <span key={d.k} className={d.p > .4 ? 'top' : ''} style={{ ['--c' as string]: tone(d.k) }}>{WORDS[d.k]} {(100 * d.p).toFixed(d.p > .99 ? 1 : 0)}%</span>) : stage === 2 ? <span className="top" style={{ ['--c' as string]: tone(seq[last]) }}>after {name(last)}?</span> : <span className="goal">next word?</span>}</div>
    </div>
    <p className="icl-say" aria-live="polite">{say}</p>
  </Figure>
}
