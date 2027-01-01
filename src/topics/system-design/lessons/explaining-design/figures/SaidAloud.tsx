import { motion, MotionConfig } from 'motion/react'
import { MessageCircleQuestion } from 'lucide-react'
import { Figure, useWidth } from '@/ui'
import { BLOCKS, claim, CLAIMS, STAGES } from './document'
import { Beside, Key, Reason, tone, useSteadyPick } from './parts'
import './explaining.css'

const MIN = 20, ROW = 30, TOTAL = 45 * MIN, LABEL = 84, PAGE = 96, GAP = 74, RIGHT = LABEL + PAGE
const SHORT: Record<string, string> = { 'The simplest version': 'Simplest', 'What was rejected': 'Rejected', 'Risks and open questions': 'Risks' }
/** Where each claim sits on the page in miniature. */
const SPOTS = (() => {
  const gaps = BLOCKS.length - 1, step = (TOTAL - 34 - gaps * 20) / CLAIMS.length
  return Object.fromEntries(CLAIMS.map((c, i) => [c.id, { y: 34 + i * step + c.block * 20 + step / 2, w: 42 + Math.min(1, c.text.length / 95) * (PAGE - 62) }]))
})()
/** Height of each spoken line on the ruler: lines are centred in the time of their stage. */
const SAID = Object.fromEntries(STAGES.flatMap(s => { const pitch = Math.min(ROW + 4, (s.to - s.from) * MIN / s.lines.length); return s.lines.map((l, i) => [l.id, s.from * MIN + (s.to - s.from) * MIN / 2 + (i - (s.lines.length - 1) / 2) * Math.min(pitch, s.to - s.from === 5 ? 24 : pitch)]) }))
const ASKED = new Set(STAGES.flatMap(s => s.lines.filter(l => l.ask).map(l => l.id)))

export function SaidAloud() {
  const [pick, choose] = useSteadyPick('qBots'), [ref, width] = useWidth(860), wide = width >= 720
  const line = (l: (typeof STAGES)[number]['lines'][number]) => <button type="button" data-claim={l.id} data-ask={!!l.ask} aria-pressed={pick === l.id} style={tone(claim(l.id).kind)} onClick={e => choose(l.id, e.currentTarget)}>{l.ask ? <MessageCircleQuestion size={15} aria-label="Only if asked:" /> : <i />}<span>{l.ask ?? l.say}</span></button>
  const small = () => <div className="ed-talk small">{STAGES.map(s => <section key={s.name} style={{ minHeight: (s.to - s.from) * 15 }}><header><b>{s.name}</b><span>{s.from} to {s.to} min</span></header><div>{s.lines.map(l => <div key={l.id}>{line(l)}{pick === l.id && <Reason id={l.id} />}</div>)}</div></section>)}</div>
  const large = () => <Beside pick={pick}><div className="ed-talk" style={{ height: TOTAL }}>
    <svg width={RIGHT + GAP} height={TOTAL} aria-hidden>
      <rect x={LABEL + .5} y={.5} width={PAGE} height={TOTAL - 1} rx={6} className="sheet" /><rect x={LABEL + 12} y={14} width={62} height={6} rx={2} className="head" />
      {BLOCKS.map(b => <text key={b.title} x={LABEL - 9} y={SPOTS[b.parts[0].claims[0].id].y + 4.5} textAnchor="end">{SHORT[b.title] ?? b.title}</text>)}
      {CLAIMS.slice().sort((a, b) => Number(a.id === pick) - Number(b.id === pick)).map(c => { const a = SPOTS[c.id], to = SAID[c.id], on = pick === c.id, asked = ASKED.has(c.id), end = RIGHT + GAP
        return <g key={c.id} style={tone(c.kind)}>
          <rect x={LABEL + 12} y={a.y - 4} width={a.w - 4} height={8} rx={2} className={to === undefined ? 'unsaid' : 'said'} data-on={on} />
          {to !== undefined && <motion.path {...(asked ? { initial: { strokeOpacity: 0 }, whileInView: { strokeOpacity: 1 }, transition: { duration: .5, delay: .9 } } : { initial: { pathLength: 0 }, whileInView: { pathLength: 1 }, transition: { duration: .9, delay: c.block * .06, ease: 'easeInOut' } })} viewport={{ once: true }} className="tie" data-on={on} data-ask={asked}
            d={`M${LABEL + a.w + 12} ${a.y}C${RIGHT + GAP * .55} ${a.y} ${RIGHT + GAP * .4} ${to} ${end - 2} ${to}`} />}</g> })}
    </svg>
    <div className="ruler">{STAGES.map(s => <section key={s.name} style={{ top: s.from * MIN, height: (s.to - s.from) * MIN }}><span className="t">{s.from}</span><b>{s.name}</b></section>)}
      {STAGES.flatMap(s => s.lines.map(l => <div className="say" key={l.id} style={{ top: SAID[l.id] }}>{line(l)}</div>))}</div>
  </div></Beside>
  return <MotionConfig reducedMotion="user"><Figure title="The same claims in a 45-minute conversation" illustrative="Illustrative; the minutes are a simplification"
    caption={wide ? 'Left, the document in miniature. Dashed curves are claims said only if someone asks, and pale bars are never said. Follow the curves from “Risks”: each ends beside the part it concerns. Choose a line to see its reason.' : 'The claims in the order in which they would be said. Lines with a question mark are said only if someone asks. Notice that risks come up beside the part they concern. Choose a line to see its reason.'}>
    <div ref={ref}><Key><li><MessageCircleQuestion size={15} />only if asked</li></Key>{wide ? large() : small()}</div>
  </Figure></MotionConfig>
}
