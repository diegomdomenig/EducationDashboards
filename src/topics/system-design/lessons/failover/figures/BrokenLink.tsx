import { useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { Button, Figure, Segmented, Slider, useFrameLoop, useWidth } from '@/ui'
import { Facts } from '../../../shared/lanes'
import './failover.css'

type Cause = 'link' | 'dead'
type Rule = 'none' | 'one'
type Keep = 'hand' | 'east' | 'west'
const FROM = -10, TO = 70, BREAK = 43, RATE = 2, H = 372, EAST = 112, WEST = 232, SPREAD = 24, THICK = 22
const smooth = (v: number) => { const u = Math.max(0, Math.min(1, v)); return u * u * (3 - 2 * u) }

/** Model: copying takes one second, so when N1 dies its last second of orders has reached nobody. What each side holds and whether its buyers can buy. Buyers near each side place RATE orders a second. */
function outcome(cause: Cause, rule: Rule, wait: number) {
  const promoted = cause === 'dead' || wait < BREAK, takeover = promoted ? wait : null, fork = cause === 'link' && promoted
  const east = cause === 'dead' ? 0 : BREAK * RATE, west = fork ? (BREAK - wait) * RATE : 0
  return {
    takeover, fork, rival: fork && rule === 'none',
    eastOnly: rule === 'none' ? east : 0, westOnly: west, lost: cause === 'dead' && rule === 'none' ? RATE : 0,
    eastBlocked: cause === 'dead' ? wait : rule === 'one' ? BREAK : 0, westBlocked: cause === 'dead' ? wait : Math.min(wait, BREAK),
  }
}

export function BrokenLink() {
  const [wait, setWait] = useState(10), [cause, setCause] = useState<Cause>('link'), [rule, setRule] = useState<Rule>('none'), [keep, setKeep] = useState<Keep>('hand')
  const [head, setHead] = useState(TO), [on, setOn] = useState(false), playing = on && head < TO
  const loop = useFrameLoop<HTMLDivElement>(dt => setHead(t => Math.min(TO, t + dt * 11)), playing)
  const [box, W] = useWidth(), small = W < 560, x = (t: number) => (t - FROM) / (TO - FROM) * W
  const o = outcome(cause, rule, wait), { fork, rival, takeover } = o, paused = rival && keep === 'hand', dead = cause === 'dead'
  const shut = Math.max(0, Math.min(BREAK, Math.floor(head))), back = head >= (dead ? 0 : BREAK), led = takeover !== null && head >= takeover, soFar = (n: number) => Math.max(0, Math.min(n, Math.floor(head)))
  const westLeads = fork && (rule === 'one' || keep === 'west')

  const bend = (t: number) => fork ? SPREAD * smooth((t - takeover!) / 6) * (paused ? 1 : 1 - smooth((t - BREAK) / 6)) : 0
  const yE = (t: number) => EAST - bend(t), yW = (t: number) => WEST + bend(t)
  const gap = small ? .25 : .9
  const cell = (side: 'e' | 'w', t: number, look: string) => { const y = side === 'e' ? yE : yW, a = x(t) + gap, b = x(t + 1) - gap, r = THICK / 2
    return <path key={side + t} className={`fo-cell ${look}`} d={`M${a} ${y(t) - r}L${b} ${y(t + 1) - r}L${b} ${y(t + 1) + r}L${a} ${y(t) + r}Z`} /> }
  const cells = []
  for (let t = FROM; t < TO; t++) {
    const cut = t >= 0 && t < BREAK, after = t >= BREAK
    if (!dead || t < 0) if (!(after && paused)) cells.push(cell('e', t, dead && t === -1 ? rule === 'one' ? 'open' : 'east' : !cut ? 'both' : rule === 'one' ? fork && back ? 'open gone' : 'open' : back && rival && keep === 'west' ? 'east gone' : 'east'))
    if (dead) { if (t < -1 || t >= wait) cells.push(cell('w', t, 'both')) }
    else if (t < 0 || (after && !paused)) cells.push(cell('w', t, 'both'))
    else if (cut && fork && t >= wait) cells.push(cell('w', t, back && rival && keep === 'east' ? 'west gone' : 'west'))
  }
  const strands = [], r = THICK / 2 + 3
  for (let t = FROM + 1; t < TO - 2; t += small ? 5 : 2.5) {
    if (t < -2) strands.push(<line key={t} className="fo-strand" x1={x(t)} y1={EAST + r} x2={x(t + 1)} y2={WEST - r} />)
    else if (!dead && t >= 0 && t < BREAK) strands.push(<g key={t} className="fo-stub"><line x1={x(t)} y1={yE(t) + r} x2={x(t + .3)} y2={yE(t) + r + 20} /><circle cx={x(t + .3)} cy={yE(t) + r + 20} r={2} /></g>)
    else if (!dead && t > BREAK && !paused) strands.push(<line key={t} className="fo-strand" x1={x(t)} y1={(westLeads ? yW(t) - r : yE(t) + r)} x2={x(t + 1)} y2={westLeads ? yE(t + 1) + r : yW(t + 1) - r} />)
  }
  const fan = !dead && !fork ? Array.from({ length: small ? 11 : 22 }, (_, k) => k * BREAK / (small ? 11 : 22) + .8) : []
  if (dead) strands.push(<g key="last" className="fo-stub"><line x1={x(-.6)} y1={EAST + r} x2={x(-.3)} y2={EAST + r + 24} /><circle cx={x(-.3)} cy={EAST + r + 24} r={2.5} /></g>)
  const pinText = small ? 'N2 leads' : 'N2 takes over', pinRight = takeover !== null && x(takeover) + 9 + (small ? 62 : 94) < (dead ? W : x(BREAK))
  const buyers = (name: string, total: number, y: number) => { const blocked = soFar(total); return <g>
    <text className="mark-label halo" x={0} y={y - 9}>{`${small ? name.replace('Buyers near the ', '') + ' buyers' : name}: ${total ? `cannot buy for ${blocked} ${small ? 's' : 'seconds'}` : paused ? small ? 'can buy' : 'can buy during the break' : 'can buy all the time'}`}</text>
    {paused && back && <text className="mark-label halo" x={W} y={y - 9} textAnchor="end">{small ? 'then closed' : 'closed to compare'}</text>}
    <rect x={0} y={y} width={W} height={7} rx={3.5} fill="var(--line)" />{blocked > 0 && <rect x={x(0)} y={y} width={x(blocked) - x(0)} height={7} rx={3.5} fill="var(--bad)" clipPath="url(#fo-head)" />}{paused && <rect x={x(BREAK)} y={y} width={W - x(BREAK)} height={7} rx={3.5} fill="url(#fo-hatch)" clipPath="url(#fo-head)" />}</g> }
  const set = <T,>(f: (v: T) => void) => (v: T) => { f(v); setOn(false); setHead(TO) }

  const verdict = dead ? `Only one history exists. ${rule === 'none' ? `The ${o.lost} orders that N1 confirmed in its last second had not been copied yet. They are lost with it.` : 'Every confirmed order is also on N2 or N3.'}`
    : !fork ? `N2 did not take over, so there is one history. ${rule === 'none' ? `The ${o.eastOnly} orders of the break are copied to the West when the link returns.` : 'What N1 wrote during the break is copied, and confirmed, when the link returns.'}`
    : !rival ? `N1 wrote orders and confirmed none of them. They are dropped, N1 becomes a follower of N2, and nobody was promised anything that is taken back.`
    : keep === 'east' ? `${o.westOnly} confirmed orders from the West are thrown away. Their buyers hold a confirmation for nothing.` : keep === 'west' ? `${o.eastOnly} confirmed orders from the East are thrown away. Their buyers hold a confirmation for nothing.`
    : `Nothing is thrown away. Sales stay closed while people compare ${o.eastOnly + o.westOnly} orders, and a seat sold on both sides still has two owners.`

  return <Figure title="A break of 43 seconds, or a dead leader: N2 cannot tell which" illustrative="Simplified model, invented rates"
    controls={<><Segmented label="What really happened at second 0" value={cause} onChange={set(setCause)} options={[{ value: 'link', label: 'The link broke' }, { value: 'dead', label: 'N1 died' }]} />
      <Slider label="N2 takes over after" value={wait} min={5} max={60} step={5} format={v => `${v} seconds`} onChange={set(setWait)} />
      <Segmented label="N1 confirms an order" value={rule} onChange={set(setRule)} options={[{ value: 'none', label: 'Without waiting for a copy' }, { value: 'one', label: 'Once a follower has it' }]} /></>}
    caption="Each cell is one second of orders. Raise the timeout past 43 seconds, then let N1 die with the same setting. Then make N1 wait for a follower, and see the second history lose its confirmed orders.">
    <div ref={loop}><div ref={box} className="fo-link">
      <svg width={W} height={H} role="img" aria-label={`Logs of the East and the West over time. ${takeover === null ? 'No takeover.' : `N2 takes over at second ${takeover}.`} ${verdict}`}>
        <defs><pattern id="fo-hatch" width={7} height={7} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width={7} height={7} fill="var(--line)" /><rect width={3} height={7} fill="var(--bad)" /></pattern>
          <clipPath id="fo-head"><rect x={-4} y={0} width={x(head) + (head >= TO ? 20 : 4)} height={H} /></clipPath></defs>
        <g clipPath="url(#fo-head)">
          {!dead && <path className="fo-void" d={`M${x(0)} ${EAST + r}${Array.from({ length: 44 }, (_, t) => `L${x(t)} ${yE(t) + r}`).join('')}${Array.from({ length: 44 }, (_, k) => `L${x(43 - k)} ${yW(43 - k) - r}`).join('')}Z`} />}
          {strands}{fan.map(t => <line key={t} className="fo-fan" x1={x(t)} y1={EAST + r} x2={x(BREAK + .6)} y2={WEST - r} />)}
          {!fork && <line x1={x(dead ? -1 : 0) + 4} x2={x(takeover ?? BREAK) - 4} y1={WEST} y2={WEST} className="fo-rail" />}{cells}
          {dead && <g stroke="var(--bad)" strokeWidth={3} strokeLinecap="round"><path d={`M${x(0) + 5} ${EAST - 8}l16 16m0 -16l-16 16`} /></g>}
          {takeover !== null && <g><line x1={x(takeover)} x2={x(takeover)} y1={WEST - 34} y2={WEST + 15} stroke="var(--ink)" strokeWidth={2} /><circle cx={x(takeover)} cy={WEST - 34} r={4.5} fill="var(--ink)" /></g>}
          {paused && <><line x1={x(BREAK)} x2={W} y1={yE(BREAK)} y2={yE(BREAK)} className="fo-rail" /><line x1={x(BREAK)} x2={W} y1={yW(BREAK)} y2={yW(BREAK)} className="fo-rail" /></>}
          {!dead && <text className="mark-label" x={x(fork ? 21.5 : small ? 12 : 9)} y={fork ? 168 : WEST - 26} textAnchor="middle">link broken</text>}
          {dead && <text className="mark-label" x={x(0) + 30} y={EAST + 5}>N1 is dead</text>}
          {dead && <text className="mark-label" x={x(0) + 6} y={EAST + r + 30}>{rule === 'none' ? 'confirmed, never copied' : 'written, never confirmed'}</text>}
          {takeover !== null && <text className="mark-label" x={x(takeover) + (pinRight ? 9 : -9)} y={WEST - 30} textAnchor={pinRight ? 'start' : 'end'}>{pinText}</text>}
        </g>
        {head < TO && <line x1={x(head)} x2={x(head)} y1={40} y2={H - 28} stroke="var(--accent)" strokeWidth={1.5} />}
        {buyers('Buyers near the East', o.eastBlocked, 22)}
        <text className="mark-label strong halo" x={0} y={EAST - SPREAD - THICK / 2 - 9}>{dead ? 'N1, leader until second 0' : fork && led ? small ? 'N1 leads, unaware of N2' : 'N1 leads and does not know that it was replaced' : 'N1, leader'}</text>
        <text className="mark-label strong halo" x={0} y={WEST + SPREAD + THICK / 2 + 20}>{!led ? `N2 and N3, followers${takeover === null && head >= TO ? ' throughout' : ''}` : `N2 and N3. N2 leads from second ${takeover}`}</text>
        {buyers('Buyers near the West', o.westBlocked, 326)}
        {[0, 20, 43, 60].map(t => <text key={t} className="tick" x={x(t)} y={358} textAnchor="middle">{t === 0 ? '0' : `${t} s`}</text>)}
      </svg>
    </div></div>
    <div className="fo-key"><Button onClick={() => playing ? setOn(false) : (head >= TO && setHead(FROM), setOn(true))}>{playing ? <Pause size={15} /> : <Play size={15} />}{playing ? 'Pause' : 'Play'}</Button>
      <span><i className="both" />part of the one history</span><span><i className="east" />East only</span><span><i className="west" />West only</span><span><i className="open" />written, never or not yet confirmed</span></div>
    <Facts items={dead ? [
      { label: 'Confirmed, lost with N1', value: String(head >= 0 ? o.lost : 0), note: rule === 'one' ? 'N1 confirms only what is copied' : 'its last second of orders', tone: 'var(--s1)', strong: true }, { label: 'Nobody could buy for', value: `${soFar(wait)} s`, note: 'until N2 took over', tone: 'var(--bad)', strong: true },
    ] : [
      { label: small ? 'Confirmed, East only' : 'Confirmed, only in the East', value: String(rule === 'none' ? shut * RATE : 0), note: back ? 'when the link returned' : 'so far', tone: 'var(--s1)', strong: true }, { label: small ? 'Confirmed, West only' : 'Confirmed, only in the West', value: String(fork ? Math.max(0, shut - wait) * RATE : 0), note: back ? 'when the link returned' : 'so far', tone: 'var(--s2)', strong: true }]} />
    <div className="fo-after" data-wait={back ? undefined : dead ? 'N1 is still leading.' : head < 0 ? 'The link still holds.' : 'The link is still cut, so nobody can compare the two sides.'}>{rival ? <Segmented label="The link is back, and each side has orders the other lacks" value={keep} onChange={setKeep} options={[{ value: 'hand', label: 'Compare by hand' }, { value: 'east', label: 'Keep the East' }, { value: 'west', label: 'Keep the West' }]} /> : <span className="seg-label">Afterwards</span>}<p>{verdict}</p></div>
  </Figure>
}
