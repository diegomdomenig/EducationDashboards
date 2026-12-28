import { FileText, FlaskConical, MessageSquare, Pencil, Play } from 'lucide-react'
import { Figure, Legend } from '@/ui'
import { countDivisors, MODEL, WORLD, type Version } from './shared'
import './agents.css'

const ICON = { read: FileText, test: FlaskConical, run: Play, edit: Pencil, say: MessageSquare }
type Step = [keyof typeof ICON, string, 'cut'?]
const c = (v: Version, n = 36) => String(countDivisors(n, v)), TURNS = 10
const full: Step[] = [['read', 'read'], ['test', 'pass'], ['run', c('original')], ['edit', 'edit'], ['run', c('dropped')], ['edit', 'edit'], ['run', c('fixed')], ['edit', 'tests'], ['test', 'pass'], ['say', 'report']]
const lanes: { name: string; rule: string; steps: Step[]; end: Version; says: string; stopped?: boolean }[] = [
  { name: 'Full harness', rule: 'Read, edit and run', steps: full, end: 'fixed', says: 'Reports a fix, correctly' },
  { name: 'No way to run code', rule: 'Read and edit only', steps: [['read', 'read'], ['edit', 'edit'], ['say', 'report']], end: 'dropped', says: 'Reports a fix that is wrong' },
  { name: 'Results cut to three lines', rule: 'The loop is never shown', steps: [['read', 'cut', 'cut'], ['run', c('original')], ['read', 'cut', 'cut'], ['say', 'report']], end: 'original', says: 'Gives up. Nothing changed' },
  { name: 'Four turns at most', rule: 'Faint: the turns it lost', steps: full.slice(0, 4), end: 'dropped', says: 'Stopped before it could check', stopped: true },
]
export function FourHarnesses() {
  return <Figure title="Same model, four harnesses, three outcomes" illustrative="Scripted runs, computed outputs"
    caption="The large number is what count_divisors(36) returns when the run ends. It should be 9. In two of the four runs the same wrong edit is left in place, for different reasons.">
    <Legend items={[{ label: 'Changes or reports something', color: MODEL }, { label: 'Brings back an observation', color: WORLD }]} />
    <div className="ag-cq"><div className="ag-lanes">
      <div className="ag-lane head" aria-hidden><h5>Turn</h5><ol className="ag-steps">{full.map((_, i) => <li key={i}>{i + 1}</li>)}</ol></div>
      {lanes.map(l => <div className="ag-lane" key={l.name}><h5>{l.name}<small>{l.rule}</small></h5>
        <ol className="ag-steps">{Array.from({ length: TURNS }, (_, i) => {
          const lost = i >= l.steps.length, s = lost ? (l.stopped ? full[i] : null) : l.steps[i]
          if (!s) return <li key={i} className="none" aria-hidden><b /></li>
          const [k, label, cut] = s, I = ICON[k]
          return <li key={i} aria-hidden={lost || undefined} className={`${cut ?? ''} ${lost ? 'lost' : ''} ${l.stopped && i === l.steps.length ? 'stop' : ''}`} style={{ ['--c' as string]: k === 'edit' || k === 'say' ? MODEL : WORLD }}><b><I size={17} /></b>{label}</li>
        })}</ol>
        <div className="ag-end" style={{ ['--c' as string]: l.end === 'fixed' ? 'var(--good)' : 'var(--bad)' }}><strong>{c(l.end)}</strong><span>{l.says}</span></div></div>)}
    </div></div>
  </Figure>
}
