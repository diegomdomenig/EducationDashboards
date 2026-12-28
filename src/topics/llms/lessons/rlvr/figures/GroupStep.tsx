import { useRef, useState } from 'react'
import { Button, Figure, Legend, prefersReducedMotion, Segmented, Slider, useFrameLoop, useWidth } from '@/ui'
import { RotateCcw } from 'lucide-react'
import { type Card, draw, G, NAMES, start, update } from './shared'
import './rlvr.css'

const SEED = 7, D = 124, RUN = 20, pct = (v: number) => v < .095 && v > 0 ? `${(100 * v).toFixed(1)}%` : v > .995 ? '>99%' : `${Math.round(100 * v)}%`
type State = { pi: number[]; cards: Card[]; n: number; hist: number[]; mixed: boolean[] }
const begin = (p: number): State => { const pi = start(p); return { pi, cards: draw(pi, SEED), n: 0, hist: [p], mixed: [] } }
const isMixed = (cards: Card[]) => cards.some(c => !c.a) && cards.some(c => c.a)
const advance = (s: State): State => { const pi = update(s.pi, s.cards); return { pi, cards: draw(pi, SEED + 101 * (s.n + 1)), n: s.n + 1, hist: [...s.hist, pi[0]], mixed: [...s.mixed, isMixed(s.cards)] } }
const STAGES = [{ value: 0, label: 'Sample' }, { value: 1, label: 'Check' }, { value: 2, label: 'Compare' }, { value: 3, label: 'Update' }] as const
const NEXT = ['Check the answers', 'Compare with the average', 'Update the model', 'Sample a new group']
const fill = (a: number) => a ? `color-mix(in oklab, var(--neutral) ${[0, 100, 66, 84, 50][a]}%, var(--surface))` : 'var(--s1)'

export function GroupStep() {
  const [p0, setP0] = useState(.3), [s, setS] = useState(() => begin(.3)), [stage, setStage] = useState(2), [left, setLeft] = useState(0), [box, W] = useWidth(), clock = useRef(0)
  const small = W < 520, right = s.cards.filter(c => !c.a).length, m = right / G, after = update(s.pi, s.cards), shown = stage === 3 ? after : s.pi
  const col = W / G, cw = col - (small ? 2 : W < 760 ? 8 : 12), ch = small ? 40 : 92, BAND = 108, BH = 54, TOP = BAND + BH + (small ? 48 : 62), one = TOP + ch, zero = one + D, avg = zero - m * D, H = zero + ch + 6
  const mixed = stage === 3 ? [...s.mixed, isMixed(s.cards)] : s.mixed, taught = mixed.filter(Boolean).length, running = left > 0
  const hist = stage === 3 ? [...s.hist, after[0]] : s.hist, hw = small ? 120 : 230, hx = W - hw - 34, hs = (i: number) => hx + hw * i / Math.max(20, hist.length - 1), hy = (v: number) => 56 - 46 * v
  const loop = useFrameLoop(dt => { clock.current += dt; if (clock.current < .11) return; clock.current = 0; setS(advance(s)); setLeft(left - 1) }, running)
  const next = () => { setLeft(0); if (stage < 3) setStage(stage + 1); else { setS(advance(s)); setStage(0) } }
  const many = () => { const from = stage === 3 ? advance(s) : s; setStage(2)
    if (prefersReducedMotion()) { let t = from; for (let i = 0; i < RUN; i++) t = advance(t); setS(t) } else { setS(from); clock.current = 0; setLeft(RUN) } }
  const reset = (p: number) => { setLeft(0); setP0(p); setS(begin(p)); setStage(2) }
  const w = (v: number) => `${v > 0 ? '+' : '−'}${small ? String(Math.abs(v)).replace(/^0/, '') : Math.abs(v)}`
  const flat = m === 0 || m === 1, all = m ? 'right' : 'wrong'
  const say = [
    `Eight attempts are drawn from the band. Each thread starts where its attempt was drawn, so likely answers get more threads.`,
    `Each final answer is compared with 960. ${right} of 8 match and earn 1. The others earn 0.`,
    flat ? `All eight are ${all}, so the average is ${m} and no attempt differs from it. Every weight is zero.` : `The group average is ${m}. Right attempts are above it by ${1 - m} and wrong ones below it by ${m}. The eight weights sum to zero.`,
    flat ? `No weights, no update. The model is exactly what it was: 960 stays at ${pct(s.pi[0])}.` : `960 goes from ${pct(s.pi[0])} to ${pct(after[0])}. The wrong answers that were sampled shrink the most. The eight attempts are then thrown away.`,
  ][stage]
  // 960 comes first in the band, so right cards are on the left and the space above wrong ones and below right ones is free.
  const above = right <= 4, name = col > 105 ? 'group average' : 'average', lx = above ? 7 * col : col
  let acc = 0
  const segs = shown.map((p, i) => { const x = acc * W; acc += p; return { i, p, x, w: p * W } })
  const cardY = (c: Card) => stage === 0 ? one + D / 2 - ch / 2 : c.a ? zero : one - ch
  return <Figure title="One training step on eight attempts" illustrative="Attempts written by hand; the update is computed"
    caption="Go through the four steps, then take 20. Set the starting rate to 1% and take 20 again: most groups are eight wrong answers, and those leave the model where it was."
    controls={<><Segmented label="Step" options={STAGES} value={stage} onChange={v => { setLeft(0); setStage(v) }} />
      <Slider label="Starting rate of 960" value={p0} onChange={reset} min={.01} max={.9} step={.01} format={pct} /></>}>
    <div className="fig-controls" style={{ alignItems: 'center', gap: 10 }}><Button primary onClick={next}>{NEXT[stage]}</Button><Button onClick={many} disabled={running}>Take 20 steps</Button><Button aria-label="Reset" onClick={() => reset(p0)}><RotateCcw size={15} /></Button></div>
    <div ref={loop}><div ref={box}><svg key={small ? 'phone' : 'wide'} className="rv-svg" width={W} height={H} role="img" aria-label={`${say} Weights: ${s.cards.map(c => `${NAMES[c.a]} ${+!c.a - m}`).join(', ')}.`}>
      <text className="rv-huge" x={-3} y={60}>{pct(shown[0])}</text><text className="rv-sub" x={0} y={84}>{small ? 'answers 960' : 'chance that the model answers 960'}</text>
      <g><path d={`M${hx},${hy(0)}H${hx + hw}M${hx},${hy(1)}H${hx + hw}`} className="grid" /><text className="rv-sub" x={hx + hw + 34} y={hy(1) + 5} textAnchor="end" style={{ fontSize: 12 }}>100%</text><text className="rv-sub" x={hx + hw + 34} y={hy(0) + 4} textAnchor="end" style={{ fontSize: 12 }}>0%</text>
        <path d={hist.map((v, i) => `${i ? 'L' : 'M'}${hs(i)},${hy(v)}`).join('')} fill="none" stroke="var(--s1)" strokeWidth={2} strokeLinejoin="round" /><circle cx={hs(hist.length - 1)} cy={hy(hist[hist.length - 1])} r={5} fill="var(--s1)" stroke="var(--surface)" strokeWidth={2} />
        <text className="rv-sub" x={hx + hw} y={90} textAnchor="end">{mixed.length ? `${taught} of ${mixed.length} ${mixed.length === 1 ? 'group' : 'groups'} ${small ? 'useful' : 'taught something'}` : 'no steps taken yet'}</text>
        {mixed.map((on, i) => { const tw = hw / Math.max(20, mixed.length); return <rect key={i} x={hx + i * tw + .5} y={64} width={Math.max(1, tw - 2)} height={9} rx={1.5} fill={on ? 'var(--s1)' : 'none'} stroke={on ? 'var(--s1)' : 'var(--ink-3)'} strokeWidth={1} /> })}</g>
      <g className="rv-cards" opacity={running ? .3 : 1}>
      {s.cards.map((c, i) => { const x0 = c.u * W, x1 = (i + .5) * col, y1 = cardY(c)
        return <path key={i} className="rv-move" d={`M${x0},${BAND + BH}C${x0},${BAND + BH + 40} ${x1},${TOP - 40} ${x1},${stage === 0 ? y1 : TOP}${stage && c.a ? `V${stage === 1 ? zero - 46 : zero}` : ''}`} fill="none" stroke={c.a || !stage ? 'var(--line-2)' : 'var(--s1)'} strokeWidth={2} opacity={stage === 3 || (small && stage) ? 0 : c.a || !stage ? 1 : .7} /> })}
      </g>
      {segs.map(g => <rect key={g.i} className="rv-seg" y={BAND} height={BH} rx={4} style={{ x: g.x, width: Math.max(0, g.w - 2) } as React.CSSProperties} fill={fill(g.i)} />)}
      {segs.map(g => g.w > (small ? 42 : 58) && <g key={g.i} className="rv-move" style={{ transform: `translate(${g.x + g.w / 2}px, ${BAND}px)` }}><text className="rv-strong" y={24} textAnchor="middle" style={g.i ? undefined : { fill: 'var(--surface)' }}>{NAMES[g.i]}</text><text className="rv-sub" y={43} textAnchor="middle" style={{ fontSize: 13, fill: g.i ? 'var(--ink)' : 'var(--surface)' }}>{pct(g.p)}</text></g>)}
      {stage === 3 && !flat && <g><line x1={s.pi[0] * W - 1} x2={s.pi[0] * W - 1} y1={BAND - 7} y2={BAND + BH + 7} stroke="var(--ink)" strokeWidth={2} strokeDasharray="3 3" /><text className="rv-sub" x={Math.max(s.pi[0] * W, 24)} y={BAND + BH + 25} textAnchor="middle">960 ended here before</text></g>}
      <g className="rv-cards" opacity={running ? .3 : 1}>
      {stage > 0 && <path d={`M0,${one}H${W}M0,${zero}H${W}`} className="grid" />}
      {s.cards.map((c, i) => { const x = i * col + (col - cw) / 2, v = +!c.a - m, on = stage >= 2 && v !== 0, h = Math.abs(v) * D, y = c.a ? avg : one
        return <g key={i}><rect className="rv-bar" x={x} width={cw} style={{ y: on ? y : c.a ? zero : one, height: on ? h : 0 } as React.CSSProperties} fill={c.a ? 'color-mix(in oklab, var(--neutral) 60%, var(--surface))' : 'color-mix(in oklab, var(--s1) 26%, var(--surface))'} />
          {on && <text className="rv-val" x={x + cw / 2} y={y + h / 2 + 5} textAnchor="middle" style={{ letterSpacing: small ? '-.03em' : undefined, fontSize: small ? 12 : h < 20 ? 13.5 : 15 }}>{w(v)}</text>}
          {stage === 1 && <text className="rv-reward1" x={x + cw / 2} y={c.a ? zero - 14 : one + 38} textAnchor="middle">{+!c.a}</text>}
          <g className="rv-move" style={{ transform: `translate(${x}px, ${cardY(c)}px)` }}><rect width={cw} height={ch} rx={5} fill="var(--surface)" stroke={c.a || !stage ? 'var(--ink-3)' : 'var(--s1)'} strokeWidth={c.a || !stage ? 1.25 : 2.5} />
            {!small && c.work.map((t, k) => <text key={k} className="rv-sub" x={cw / 2} y={23 + k * 18} textAnchor="middle" style={{ fontSize: col < 90 ? 12 : 13 }}>{t}</text>)}
            <text className="rv-strong" x={cw / 2} y={small ? 25 : 74} textAnchor="middle" style={{ fontSize: small ? 12 : col < 90 ? 16 : 18, letterSpacing: small ? '-.04em' : undefined }}>{small ? NAMES[c.a].replace(',', '') : NAMES[c.a]}</text></g></g> })}
      {stage >= 2 && <line x1={0} x2={W} y1={avg} y2={avg} stroke="var(--ink)" strokeWidth={2} />}
      {stage > 0 && right < 7 && <text className="rv-sub" x={7 * col} y={one - 8} textAnchor="middle" style={{ fontSize: 13 }}>reward 1</text>}
      {stage > 0 && right > 1 && <text className="rv-sub" x={col} y={zero + 19} textAnchor="middle" style={{ fontSize: 13 }}>reward 0</text>}
      {stage >= 2 && <text className="rv-strong" x={lx} y={above ? avg - 27 : avg + 20} textAnchor="middle"><tspan x={lx} style={{ fontSize: 13 }}>{name}</tspan><tspan x={lx} dy={18} style={{ fontSize: 16 }}>{m}</tspan></text>}
      </g>
    </svg></div>
    {small && <Legend items={NAMES.map((label, i) => ({ label, color: fill(i) }))} />}</div>
    <p className="rv-say" aria-live={running ? 'off' : 'polite'}>{running ? `Taking 20 steps, ${left} to go. A filled mark under the curve is a group with both right and wrong attempts.` : say}</p>
  </Figure>
}
