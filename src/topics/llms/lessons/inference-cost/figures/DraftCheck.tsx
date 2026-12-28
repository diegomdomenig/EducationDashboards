import { useMemo, useRef, useState } from 'react'
import { Figure, Player, rng, Segmented, Slider, useFrameLoop, useWidth } from '@/ui'
import './ic.css'

const WORDS = ['24', '(', '4', 'just', 'twenty', '12'], P = [.52, .2, .11, .08, .05, .04], BAD = [.05, .05, .15, .12, .08, .55], RUNS = 5000
const KEPT = 'var(--s3)', SWAP = 'var(--s4)'
const pick = (w: number[], u: number) => { let i = 0, s = w.reduce((a, b) => a + b) * u; while (i < w.length - 1 && (s -= w[i]) > 0) i++; return i }
export function DraftCheck() {
  const [match, setMatch] = useState(50), [len, setLen] = useState(3), [n, setN] = useState(RUNS), [playing, setPlaying] = useState(false), [ref, W] = useWidth(), clock = useRef(0)
  const q = P.map((p, i) => p * match / 100 + BAD[i] * (1 - match / 100)), a = P.reduce((s, p, i) => s + Math.min(p, q[i]), 0)
  const draws = useMemo(() => { const r = rng(360), rest = P.map((p, i) => Math.max(0, p - q[i])); return Array.from({ length: RUNS }, () => { const x = pick(q, r()), u = r(), v = r(); return u * q[x] <= P[x] ? [x, 1] : [pick(rest, v), 0] }) }, [match])
  const kept = WORDS.map(() => 0), swap = WORDS.map(() => 0); for (let i = 0; i < n; i++) (draws[i][1] ? kept : swap)[draws[i][0]]++
  const loop = useFrameLoop(dt => { clock.current += dt; setN(m => { const x = Math.min(RUNS, Math.ceil(m + Math.max(1, m * dt * 1.6 + dt * 30))); if (x === RUNS) setPlaying(false); return x }) }, playing)
  const per = a > .9999 ? len + 1 : (1 - a ** (len + 1)) / (1 - a), H = 300, slot = W / WORDS.length, bw = Math.min(84, slot * .62), over = W < 500 ? 3 : 7, y = (v: number) => H - v / .58 * (H - 8), tot = Math.max(1, n)
  return <Figure title="A poor drafter gets corrected more often, and the output stays the same" illustrative="Simulated in your browser"
    caption="Press play, then make the drafter worse. Fewer drafts are kept and more are replaced, but the stacks still fill the large model's outline. Only the tokens per pass fall."
    controls={<><Slider label="How well the drafter matches" value={match} min={0} max={100} step={5} onChange={setMatch} format={v => v === 0 ? 'poorly' : v === 100 ? 'perfectly' : v < 40 ? 'weakly' : v < 75 ? 'fairly well' : 'closely'} /><Segmented label="Tokens drafted per pass" value={len} onChange={setLen} options={[1, 3, 7].map(v => ({ value: v, label: `${v}` }))} /><Player playing={playing} onPlaying={p => { if (p && n >= RUNS) setN(0); setPlaying(p) }} onReset={() => { setPlaying(false); setN(0) }} /></>}>
    <div ref={loop}>
      <p className="ic-prompt">360 = 2³ × 3² × 5, so the number of divisors is <span>next token</span></p>
      <div className="ic-key"><span><i style={{ background: KEPT }} />draft kept</span><span><i style={{ background: SWAP }} />rejected and replaced</span><span><i className="want" />large model's probability</span><span><i className="drafter" />drafter's probability</span></div>
      <div ref={ref}><svg className="ic-draft" width={W} height={H + 50} role="img" aria-label={`After ${n} draws: ${WORDS.map((w, i) => `${w} ${(100 * (kept[i] + swap[i]) / tot).toFixed(1)}%, wanted ${100 * P[i]}%`).join('; ')}`}>
        <line className="axis" x2={W} y1={H} y2={H} />
        {WORDS.map((w, i) => { const cx = slot * (i + .5), k = kept[i] / tot, s = swap[i] / tot, L = cx - bw / 2
          return <g key={w}>
            <path d={`M${L - over},${H}V${y(q[i])}H${L + bw + over}V${H}`} fill="none" stroke="var(--ink-3)" strokeWidth={1.5} strokeDasharray="4 4" />
            <rect x={L} width={bw} y={y(k)} height={H - y(k)} fill={KEPT} />
            <rect x={L} width={bw} y={y(k + s)} height={Math.max(0, y(k) - y(k + s))} fill={SWAP} />
            <path d={`M${L},${H}V${y(P[i])}H${L + bw}V${H}`} fill="none" stroke="var(--ink)" strokeWidth={2.5} />
            <text className="ic-word" x={cx} y={H + 21} textAnchor="middle">{w}</text><text className="tick" x={cx} y={H + 41} textAnchor="middle">{(100 * (k + s)).toFixed(W < 500 ? 0 : 1)}%</text>
          </g> })}
      </svg></div>
      <dl className="ic-stats"><div><dt>Tokens chosen so far</dt><dd>{int(n)}</dd></div><div><dt>Drafts accepted</dt><dd>{Math.round(100 * a)}%</dd></div><div className="hot"><dt>Tokens per pass, if every position were like this one</dt><dd>{per.toFixed(1)}</dd></div></dl>
    </div>
  </Figure>
}
const int = (v: number) => v.toLocaleString('en-US')
