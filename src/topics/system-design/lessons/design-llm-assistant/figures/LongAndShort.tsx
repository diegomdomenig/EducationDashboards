import { useEffect, useMemo, useRef, useState } from 'react'
import { Figure, Player, Segmented, Slider } from '@/ui'
import { quantile, Sim, waitOf, type Config } from '../../../shared/queue/engine'
import { QueueScene, SceneKey, speedText, usePlayback } from '../../../shared/queue/views'
import './assistant.css'

const RATE = 2.2, SHORT = 10000, LONG = 200000, READ = 20000, CAP = 4 * READ, SPEED = 2, HOURS = 6, TOP = 160000
type Rule = 'count' | 'tokens' | 'kept'
const RULES: [Rule, string, string][] = [['count', 'requests: 20 inside', 'Requests'], ['tokens', 'tokens: 600,000 inside', 'Tokens'], ['kept', 'tokens, for long ones only, one place kept', 'Tokens of long ones, one place kept']]
function make(rule: Rule, p: number, keep = 60): Sim {
  const short = { rate: RATE * (1 - p), size: SHORT }, long = { rate: RATE * p, size: LONG }, base: Config = { speed: READ, seed: 3, keep }
  if (rule === 'count') return new Sim({ ...base, workers: 4, limit: { jobs: 20 }, classes: { short, long } })
  if (rule === 'tokens') return new Sim({ ...base, workers: 4, limit: { work: 600000 }, classes: { short, long } })
  return new Sim({ ...base, pools: [{ workers: 3, for: ['short', 'long'] }, { workers: 1, for: ['short'] }], classes: { short: { ...short, priority: 1 }, long: { ...long, limit: { work: 600000 } } } })
}
const refusedIn = (s: Sim) => s.finished.filter(j => j.state === 'refused')
/** A run stopped at a moment that is typical of its setting: line, busy places and refusals close to their averages over an hour. */
function typical(rule: Rule, p: number): Sim {
  const scan = make(rule, p), seen: number[][] = []
  for (let t = 1; t <= 3600; t++) { scan.runTo(t); seen.push([scan.waiting, scan.running, refusedIn(scan).length]) }
  const mean = [0, 1, 2].map(i => seen.reduce((s, v) => s + v[i], 0) / seen.length), off = (v: number[]) => 3 * Math.abs(v[0] - mean[0]) / (1 + mean[0]) + .4 * Math.abs(v[1] - mean[1]) + Math.abs(v[2] - mean[2]) / (2 + mean[2])
  let best = 120; for (let t = 120; t < 3600; t++) if (off(seen[t - 1]) < off(seen[best - 1])) best = t
  return make(rule, p).runTo(best)
}
type Far = { wait: number; short: number; long: number | null }
const known = new Map<number, Far[]>()
function far(pct: number): Far[] {
  if (!known.has(pct)) known.set(pct, RULES.map(([rule]) => { const s = make(rule, pct / 100, Infinity).runTo(HOURS * 3600), a = s.of('short'), b = s.of('long'), waits = s.finished.filter(j => j.cls === 'short' && j.state === 'done').map(waitOf); return { wait: quantile(waits, .95), short: a.refused / a.sent, long: b.sent ? b.refused / b.sent : null } }))
  return known.get(pct)!
}
const share = (v: number | null) => v === null ? 'none sent' : v === 0 ? '0%' : v < .01 ? 'under 1%' : `${Math.round(100 * v)}%`

export function LongAndShort() {
  const [pct, setPct] = useState(10), [rule, setRule] = useState<Rule>('count'), p = pct / 100, wanted = useRef(false)
  const play = usePlayback(() => typical(rule, p), [rule, p], { speed: SPEED }), { sim } = play
  useEffect(() => { if (wanted.current) play.setPlaying(true) }, [sim])
  const rows = useMemo(() => far(pct), [pct]), away = refusedIn(sim), small = innerWidth < 600
  const text = RATE * ((1 - p) * SHORT + p * LONG), ofLong = RATE * p * LONG, w = (v: number) => `${100 * v / TOP}%`
  const cell = (label: string, value: string, part: number, color: string) => <div><span className="lab">{label}</span><b>{value}</b><div className="bar"><i style={{ width: `${100 * Math.min(1, part)}%`, background: color }} /></div></div>
  return <Figure title="The request count stays level while the text grows" illustrative="Simulated in your browser"
    controls={<><Slider label="Long documents among the requests" value={pct} min={0} max={25} step={1} format={v => `${v}%`} onChange={setPct} />
      <Player playing={play.playing} onPlaying={v => { wanted.current = v; play.setPlaying(v) }} onReset={() => { wanted.current = false; setPct(10); setRule('count'); play.reset() }} />
      <Segmented label="At the door, count" options={RULES.map(([value, label]) => ({ value, label }))} value={rule} onChange={setRule} /></>}
    caption="Move the share from 10% to 20%. The requests stay at 2.2 a second, and the text passes what four places can read. Then change the rule at the door and compare who waits and who is refused.">
    <div className="la-load"><div className="la-sub"><b>{RATE} requests a second</b>, at every setting. They bring <b>{Math.round(text).toLocaleString('en-US')} tokens a second</b>, <b>{Math.round(100 * text / CAP)}%</b> of what four places can read (upright line).</div>
      <div className="la-track"><i style={{ left: 0, width: w(text - ofLong), background: 'var(--s1)' }} /><i style={{ left: `calc(${w(text - ofLong)} + 1px)`, width: w(ofLong), background: 'var(--s2)' }} /><u style={{ left: w(CAP) }} /></div></div>
    <div ref={play.ref} className="la-queue">
      <SceneKey items={[{ label: 'short question, 10,000 tokens', color: 'var(--s1)' }, { label: 'long document, 200,000 tokens', color: 'var(--s2)' }, { label: 'turned away', color: 'var(--bad)' }]} />
      <QueueScene sim={sim} play={play} height={small ? 200 : 236} tile={74} dot={small ? 10 : 13} colors={{ short: 's1', long: 's2' }} length={j => j.cls === 'long' ? 5 : 1} workersShare={small ? .5 : .36} workersLabel={rule === 'kept' ? ['either kind', 'kept for short'] : 'being read'} />
      <div className="la-away"><span className="la-sub"><b>{away.length}</b> turned away in the last minute</span><div>{away.map(j => <i key={j.id} className={j.cls === 'long' ? 'long' : ''} />)}</div></div>
      <div className="la-sub">{speedText(SPEED)}. A square fills as the model reads. Writing adds about 9 seconds to each answer and is left out.</div>
    </div>
    <div className="la-rules">
      <div className="top la-sub"><span>Over six simulated hours, by what is counted</span><span>95 of 100 short questions wait less than</span><span>short questions refused</span><span>long documents refused</span></div>
      {RULES.map(([r, , name], i) => <div key={r} className={r === rule ? 'on' : ''} aria-current={r === rule || undefined}><strong>{name}</strong>
        {cell('short wait', `${rows[i].wait.toFixed(1)} s`, rows[i].wait / 20, 'var(--s1)')}{cell('short refused', share(rows[i].short), rows[i].short / .65, 'var(--s1)')}{cell('long refused', share(rows[i].long), (rows[i].long ?? 0) / .65, 'var(--s2)')}</div>)}
    </div>
  </Figure>
}
