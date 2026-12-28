import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { Figure, Player, Button, rng, Segmented, Slider, Toggle, useFrameLoop, useWidth } from '@/ui'
import './eval.css'

const ROUNDS = 10, REAL = .3, FLIP = .02
type Round = { tries: { pub: number; real: number }[]; pub: number; real: number; win: number }
/** Every round, each team changes the record. The best public result is kept if it beats the record. */
function history(r: ReturnType<typeof rng>, teams: number, items: number, rho: number) {
  const luck = 100 * Math.sqrt(FLIP / items), own = Math.sqrt(1 - rho), shared = Math.sqrt(rho), out: Round[] = []; let pub = 0, real = 0
  for (let k = 0; k < ROUNDS; k++) {
    const e = r.normal(), l = r.normal()
    const tries = d3.range(teams).map(() => { const d = REAL * (shared * e + own * r.normal()); return { real: real + d, pub: pub + d + luck * (shared * l + own * r.normal()) } })
    const i = d3.maxIndex(tries, t => t.pub), up = tries[i].pub > pub; if (up) { pub = tries[i].pub; real = tries[i].real }
    out.push({ tries, pub, real, win: up ? i : -1 })
  }
  return out
}
export function Ratchet() {
  const [teams, setTeams] = useState(10), [items, setItems] = useState(500), [alike, setAlike] = useState(false), [seed, setSeed] = useState(3), [n, setN] = useState(ROUNDS), [playing, setPlaying] = useState(false), [clock] = useState({ t: 0 }), [box, W] = useWidth()
  const rho = alike ? .9 : 0, run = useMemo(() => history(rng(seed), teams, items, rho), [seed, teams, items, rho])
  const avg = useMemo(() => { const r = rng(99), h = d3.range(400).map(() => history(r, teams, items, rho)[ROUNDS - 1]); return { pub: d3.mean(h, v => v.pub)!, real: d3.mean(h, v => v.real)! } }, [teams, items, rho])
  const loop = useFrameLoop(dt => { clock.t += dt; if (clock.t > .55) { clock.t = 0; if (n >= ROUNDS - 1) setPlaying(false); setN(Math.min(n + 1, ROUNDS)) } }, playing)
  const small = W < 560, H = small ? 360 : 440, L = 34, R = small ? 66 : 150, top = Math.max(12, Math.ceil(run[ROUNDS - 1].pub + 1)), x = d3.scaleLinear([0, ROUNDS], [L, W - R]), y = d3.scaleLinear([-2, top], [H - 44, 14])
  const pts = [{ pub: 0, real: 0 }, ...run].slice(0, n + 1), end = pts[pts.length - 1], tight = y(end.real) - y(end.pub) < 46
  const step = (k: 'pub' | 'real') => d3.line<{ pub: number; real: number }>((_, i) => x(i), p => y(p[k]))(pts)!
  return <Figure title="Nobody saw the test, and the public score still ran ahead" illustrative="Simulated in your browser"
    caption="Each dot is one team’s attempt; the best is published and becomes the next starting point. Press play. Then compare 500 items with 10,000, and give the teams similar ideas."
    controls={<><Player playing={playing} onPlaying={p => { if (p && n === ROUNDS) setN(0); clock.t = 0; setPlaying(p) }} /><Button onClick={() => { setSeed(seed + 1); setN(ROUNDS) }}>Another history</Button>
      <Segmented label="Test items" options={[{ value: 100, label: '100' }, { value: 500, label: '500' }, { value: 10000, label: '10,000' }]} value={items} onChange={setItems} />
      <Slider label="Teams" value={teams} onChange={setTeams} min={1} max={40} /><Toggle label="Teams have similar ideas" checked={alike} onChange={setAlike} /></>}>
    <div className="ev" ref={loop}><div ref={box}><svg width={W} height={H} role="img" aria-label={`After ${n} rounds the public score has gained ${end.pub.toFixed(1)} points, of which ${end.real.toFixed(1)} are real`}>
      {y.ticks(6).map(v => <g key={v}><line className="grid" x1={L} x2={W - R} y1={y(v)} y2={y(v)} /><text className="tick" x={L - 9} y={y(v) + 4} textAnchor="end">{v > 0 ? `+${v}` : v}</text></g>)}
      {d3.range(0, ROUNDS + 1, 2).map(v => <text key={v} className="tick" x={x(v)} y={H - 24} textAnchor="middle">{v}</text>)}
      <text className="axis-label" x={(L + W - R) / 2} y={H - 4} textAnchor="middle">Rounds of publication</text>
      <path d={d3.area<{ pub: number; real: number }>((_, i) => x(i), p => y(p.real), p => y(p.pub))(pts)!} fill="var(--s2)" opacity={.17} />
      {run.slice(0, n).map((r, k) => r.tries.map((t, i) => <circle key={`${k}-${i}`} cx={x(k + 1) + (teams > 1 ? ((i * 7) % 11 - 5) * (small ? .9 : 1.7) : 0)} cy={Math.min(y(t.pub), H - 44)} r={small ? 2.6 : 3.6} fill="var(--s2)" opacity={i === r.win ? 0 : .38} />))}
      <path d={step('real')} fill="none" stroke="var(--s1)" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" /><path d={step('pub')} fill="none" stroke="var(--s2)" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.pub)} r={small ? 5 : 7} fill="var(--s2)" stroke="var(--surface)" strokeWidth={2.5} />)}
      {([['pub', 'Public score', 'var(--s2)', tight ? -16 : 0], ['real', 'On fresh items', 'var(--s1)', tight ? 30 : 0]] as const).map(([k, t, c, dy]) => <g key={k} transform={`translate(${x(n) + (small ? 13 : 24)},${y(end[k]) + dy})`}><circle cx={0} r={0} fill={c} />
        <text className="ev-huge" y={small ? 2 : 6} style={{ fontSize: small ? 21 : 32 }}>{end[k] < 0 ? '−' : '+'}{Math.abs(end[k]).toFixed(1)}</text><text className="ev-sub" y={small ? 18 : 24} style={{ fontSize: small ? 12 : 13.5 }}>{small ? (k === 'pub' ? 'Public' : 'Fresh') : t}</text></g>)}
    </svg></div>
      <div className="ev-avg"><span>Average of 400 such histories</span><b>{avg.pub.toFixed(1)} public points</b><b>{avg.real.toFixed(1)} real points</b></div></div>
  </Figure>
}
