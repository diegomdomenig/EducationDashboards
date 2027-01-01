import { Armchair, FileText, Link2, Mail, Search } from 'lucide-react'
import { Figure } from '@/ui'
import './boundaries.css'

type S = 'ok' | 'dead' | 'late' | 'never'
const ICONS = [Search, FileText, Armchair, Mail], STEPS = ['find a show', 'open its page', 'buy a ticket', 'get the confirmation']
const WORD: Record<S, string> = { ok: 'works', dead: 'stops', late: 'comes later', never: 'never reached' }
const GROUPS: { title: string; items: { name: string; s: S[]; note: string }[] }[] = [
  { title: 'services can fail and tickets still sell', items: [
    { name: 'Activity', s: ['ok', 'ok', 'ok', 'ok'], note: 'Organizers lose their live chart' },
    { name: 'Search', s: ['dead', 'ok', 'ok', 'ok'], note: 'A link to the show still works' },
    { name: 'Notifications', s: ['ok', 'ok', 'ok', 'late'], note: 'The email comes later' } ] },
  { title: 'services stop all sales when they fail', items: [
    { name: 'Events', s: ['ok', 'dead', 'dead', 'never'], note: 'No page, and no sale' },
    { name: 'Seats', s: ['ok', 'ok', 'dead', 'never'], note: 'No seat can be marked sold' },
    { name: 'Holds', s: ['ok', 'ok', 'dead', 'never'], note: 'No seat can be kept' },
    { name: 'Orders', s: ['ok', 'ok', 'dead', 'never'], note: 'Nothing to coordinate the sale' },
    { name: 'Pricing', s: ['ok', 'ok', 'dead', 'never'], note: 'No amount to charge' },
    { name: 'Payments', s: ['ok', 'ok', 'dead', 'never'], note: 'No money can be reserved' } ] },
]
const X = [26, 88, 150, 212]

function Path({ s }: { s: S[] }) {
  return <svg viewBox="0 0 238 58" role="img" aria-label={s.map((v, i) => `${STEPS[i]}: ${WORD[v]}`).join(', ')}>
    {[0, 1, 2].map(i => { const bad = s[i] === 'dead' || s[i + 1] === 'dead' || s[i + 1] === 'never'
      return !(s[0] === 'dead' && i === 0) && <line key={i} x1={X[i] + 17} x2={X[i + 1] - 17} y1={38} y2={38} className={`bs-leg ${bad ? 'off' : ''} ${s[i + 1] === 'late' ? 'late' : ''}`} /> })}
    {s[0] === 'dead' && <><Link2 x={17} y={-1} width={18} height={18} color="var(--ink)" /><path d="M42 8H68Q88 8 88 20" className="bs-leg" /></>}
    {s.map((v, i) => { const I = ICONS[i]; return <g key={i} className={`bs-stop ${v}`}><circle cx={X[i]} cy={38} r={16} /><I x={X[i] - 8.5} y={29.5} width={17} height={17} strokeWidth={2} />{v === 'dead' && <path d={`M${X[i] - 12} ${50}L${X[i] + 12} ${26}`} className="cut" />}</g> })}
  </svg>
}

export function OneDead() {
  return <Figure title="What a buyer can still do when one service is dead" illustrative="Illustrative"
    caption="A separate service contains its own failure only where the buyer can do without it. For six of the nine, being separate saves no sale.">
    <p className="bs-steps">{STEPS.map((t, i) => { const I = ICONS[i]; return <span key={t}><I size={17} aria-hidden />{t}</span> })}</p>
    {GROUPS.map((g, k) => <section key={g.title} className="bs-group"><h5><b className={k ? 'bad' : ''}>{g.items.length}</b>{g.title}</h5>
      <div>{g.items.map(d => <div key={d.name} className="bs-dead"><h6>No {d.name}</h6><Path s={d.s} /><p>{d.note}</p></div>)}</div></section>)}
  </Figure>
}
