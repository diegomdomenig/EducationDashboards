import { useState } from 'react'
import { Figure, Segmented, Slider } from '@/ui'
import './consensus.css'

const C = 190, R = 132, A = 'var(--s1)', B = 'var(--s2)'
type Which = 'a' | 'b'

export function SharedMember() {
  const [n, setN] = useState(5), [need, setNeed] = useState(3), [turn, setTurn] = useState<Which>('b'), [pick, setPick] = useState<Record<Which, number[]>>({ a: [1, 2, 3], b: [3, 4, 5] })
  const place = (i: number) => { const t = (i - 1) / n * 2 * Math.PI - Math.PI / 2; return [C + R * Math.cos(t), C + R * Math.sin(t)] as const }
  // the second group starts as far from the first as it can
  const fresh = (n: number, k: number) => ({ a: Array.from({ length: k }, (_, i) => i + 1), b: Array.from({ length: k }, (_, i) => n - k + 1 + i) })
  const resize = (n: number) => { const k = Math.floor(n / 2) + 1; setN(n); setNeed(k); setPick(fresh(n, k)) }
  const choose = (i: number) => setPick(p => { const g = p[turn]; return { ...p, [turn]: g.includes(i) ? g.filter(x => x !== i) : [...g.slice(g.length < need ? 0 : 1), i] } })
  const both = pick.a.filter(i => pick.b.includes(i)), forced = 2 * need - n, words = both.map(i => `N${i}`), short = (['a', 'b'] as const).find(w => pick[w].length < need), lack = short ? need - pick[short].length : 0
  const list = both.length === n ? `All ${n} machines` : words.length > 3 ? `${words.length} machines` : words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0]
  const spokes = (g: number[], tone: string, off: number) => g.map(i => { const [x, y] = place(i), dx = x - C, dy = y - C, d = Math.hypot(dx, dy), ox = -dy / d * off, oy = dx / d * off; return <line key={i} x1={C + dx * .2 + ox} y1={C + dy * .2 + oy} x2={x + ox} y2={y + oy} stroke={tone} strokeWidth={7} strokeLinecap="round" /> })
  return <Figure title="Two groups that try not to touch" 
    caption="Press a machine to take it out of the orange group or put it in. (A full group drops its earliest choice.) Look for two groups of three with nobody in common. Then lower the votes needed to two."
    controls={<>
      <Segmented label="Move" value={turn} onChange={setTurn} options={[{ value: 'a', label: 'Blue group' }, { value: 'b', label: 'Orange group' }]} />
      <Slider label="Machines" value={n} min={2} max={7} onChange={resize} />
      <Slider label="Votes needed" value={need} min={1} max={n} onChange={k => { setNeed(k); setPick(fresh(n, k)) }} />
    </>}>
    <div className="cs-share">
      <svg viewBox="0 0 380 380" role="group" aria-label={`${n} machines. Blue group: ${pick.a.map(i => `N${i}`).join(', ')}. Orange group: ${pick.b.map(i => `N${i}`).join(', ')}.`}>
        <circle cx={C} cy={C} r={R} fill="none" stroke="var(--line)" strokeWidth={1.5} />
        {spokes(pick.a, A, 4.5)}{spokes(pick.b, B, -4.5)}
        {Array.from({ length: n }, (_, k) => k + 1).map(i => {
          const [x, y] = place(i), a = pick.a.includes(i), b = pick.b.includes(i), r = a && b ? 40 : 31
          return <g key={i} className="cs-node" role="button" tabIndex={0} aria-pressed={pick[turn].includes(i)} aria-label={`N${i}: ${a && b ? 'in both groups' : a ? 'blue' : b ? 'orange' : 'in no group'}`} onClick={() => choose(i)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(i) } }}>
            <circle className="halo" cx={x} cy={y} r={r + 6} />
            <circle cx={x} cy={y} r={r} fill={a ? A : b ? B : 'var(--surface)'} stroke={a || b ? 'none' : 'var(--line-2)'} strokeWidth={2} />
            {a && b && <path d={`M${x} ${y - r}A${r} ${r} 0 0 1 ${x} ${y + r}Z`} fill={B} />}
            <circle cx={x} cy={y} r={r - 9} fill="var(--surface)" /><text x={x} y={y + 6} textAnchor="middle">N{i}</text>
          </g>
        })}
      </svg>
      <div className="cs-count">
        <b>{short ? `${short === 'a' ? 'Blue' : 'Orange'} needs ${lack} more` : both.length ? `${list} ${both.length > 1 ? 'are' : 'is'} in both groups` : 'Nobody is in both groups'}</b>
        <p>{short ? `It has ${pick[short].length} of the ${need} votes it needs to win.` : both.length ? forced > 0 ? 'A machine votes once, so only one of these groups can win.' : 'These two groups meet, but two others need not.' : 'Both groups can win. Two decisions are possible.'}</p>
        <div className="cs-slots" style={{ ['--n' as string]: Math.max(n, need) }}>
          <span className="lab">Votes for two winners: {need} + {need} = {2 * need}</span>
          <div>{Array.from({ length: 2 * need }, (_, k) => <i key={k} data-extra={k >= n} style={{ ['--c' as string]: k < need ? A : B }}>{k >= n && !short ? words[k - n] : ''}</i>)}</div>
          <span className="lab">Machines, one vote each: {n}</span>
          <div>{Array.from({ length: n }, (_, k) => <i key={k} className="m" />)}</div>
        </div>
        <p className="end">{forced > 0 ? `${forced} vote${forced > 1 ? 's' : ''} too many. Any two groups of ${need} share at least ${forced === 1 ? 'one machine' : `${forced} machines`}.` : 'There are enough machines for two separate groups.'}{need > n / 2 && ` The group can still decide with ${n - need === 0 ? 'no machine' : n - need === 1 ? 'one machine' : `${n - need} machines`} missing.`}</p>
      </div>
    </div>
  </Figure>
}
