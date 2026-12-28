import { Figure, useWidth } from '@/ui'
import './rlvr.css'

const RIGHT = 3, G = 8, UNIT = 62, MID = 78, H = 128, mean = RIGHT / G
const ROWS = [
  { name: 'Copy a teacher', text: 'Needs a stronger model. The text pushed up is the teacher’s.', w: () => null },
  { name: 'Copy your own right answers', text: 'Needs a checker. Wrong attempts are thrown away.', w: (ok: boolean) => ok ? 1 : 0 },
  { name: 'Compare your own attempts', text: 'Needs a checker and several attempts at the same problem. This is RL.', w: (ok: boolean) => +ok - mean },
] as const

function Row({ k }: { k: number }) {
  const [ref, W] = useWidth(), col = W / G, w = Math.min(46, col - 7)
  const Sheet = ({ x, tone, ghost }: { x: number; tone: string; ghost?: boolean }) => <g transform={`translate(${x - w / 2},${MID - 14})`} opacity={ghost ? .45 : 1}>
    <rect width={w} height={28} rx={3} fill={ghost ? 'none' : `color-mix(in oklab, ${tone} 22%, var(--surface))`} stroke={tone} strokeWidth={1.5} strokeDasharray={ghost ? '3 3' : undefined} />
    {[9, 15, 21].map((y, i) => <line key={y} x1={6} x2={w - (i === 2 ? 14 : 6)} y1={y} y2={y} stroke={tone} strokeWidth={1.5} />)}</g>
  const Push = ({ x, v, tone }: { x: number; v: number; tone: string }) => { const up = v > 0, y0 = MID + (up ? -18 : 18), y1 = y0 - v * UNIT * .82, a = up ? 7 : -7
    return <path d={`M${x},${y0}L${x},${y1 + a * .6}M${x - 6},${y1 + a}L${x},${y1}L${x + 6},${y1 + a}`} fill="none" stroke={tone} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" /> }
  return <div ref={ref}><svg width={W} height={H} role="img" aria-label={['One teacher solution is pushed up. The model’s own attempts are not used.', 'Three right attempts are pushed up by 1. Five wrong attempts are unused.', 'Three right attempts are pushed up strongly. Five wrong attempts are pushed down less strongly.'][k]}>
    {k === 0 ? <><Sheet x={col / 2} tone="var(--s2)" /><Push x={col / 2} v={1} tone="var(--s2)" /><text className="ds" x={col + 6} y={MID + 5}>one solution, written elsewhere</text></>
      : Array.from({ length: G }, (_, i) => { const ok = i < RIGHT, v = ROWS[k].w(ok)!, x = col * (i + .5), tone = ok ? 'var(--s1)' : 'var(--ink-3)'
        return <g key={i}><Sheet x={x} tone={tone} ghost={v === 0} />{v !== 0 && <Push x={x} v={v} tone={tone} />}</g> })}
    {k === 1 && <text className="ds" x={col * (RIGHT + (G - RIGHT) / 2)} y={MID + 36} textAnchor="middle">not used</text>}
  </svg></div>
}
export function ThreeSources() {
  return <Figure title="Three ways to learn from solutions to one problem" illustrative="Schematic"
    caption="Eight attempts, three of them right (blue). An arrow shows how hard training pushes the probability of that text, and in which direction. Only in the last row do the wrong attempts take part.">
    <div className="rv-three">{ROWS.map((r, k) => <div key={r.name}><div><h5>{r.name}</h5><p>{r.text}</p></div><Row k={k} /></div>)}</div>
  </Figure>
}
