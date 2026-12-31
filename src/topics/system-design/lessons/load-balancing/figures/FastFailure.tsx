import { useMemo, useState } from 'react'
import { Figure, rng, Slider, Toggle } from '@/ui'
import './lb.css'

const N = 6, CORES = 16, RATE = 1150, WORK = .05, HOLD = 1, FROM = 4, UNTIL = 16
const TIMES = [1, 2, 5, 10, 20, 50, 100, 200, 500]
const RULES = [{ id: 'turns', name: 'Take turns' }, { id: 'two', name: 'Better of two' }, { id: 'fewest', name: 'Fewest in progress' }] as const
type Rule = typeof RULES[number]['id']

/** Share of requests sent to each server. Server 0 answers every request with an error after `fail` seconds.
 *  With `remember`, an error counts as a request in progress for one more second. Equal counts are settled at random. */
function shares(rule: Rule, fail: number, remember: boolean) {
  const r = rng(11), pick = rng(5), free = Array.from({ length: N }, () => Array<number>(CORES).fill(0)), count = Array<number>(N).fill(0), sent = Array<number>(N).fill(0)
  const ends: number[][] = Array.from({ length: N }, () => []) // times at which a request stops counting, earliest last
  let turn = 0
  for (let t = 0; t < UNTIL;) {
    t -= Math.log(1 - r()) / RATE
    const work = -WORK * Math.log(1 - r())
    for (let i = 0; i < N; i++) { const e = ends[i]; while (e.length && e[e.length - 1] <= t) { e.pop(); count[i]-- } }
    let to = 0
    if (rule === 'turns') to = turn++ % N
    else if (rule === 'two') { const a = Math.floor(pick() * N), b = (a + 1 + Math.floor(pick() * (N - 1))) % N; to = count[b] < count[a] ? b : a }
    else for (let i = 1, ties = 1; i < N; i++) { if (count[i] < count[to]) { to = i; ties = 1 } else if (count[i] === count[to] && pick() * ++ties < 1) to = i }
    const f = free[to]; let core = 0; for (let k = 1; k < CORES; k++) if (f[k] < f[core]) core = k
    const end = Math.max(t, f[core]) + (to ? work : fail), until = end + (!to && remember ? HOLD : 0), e = ends[to]
    f[core] = end; count[to]++
    let at = e.length; while (at && e[at - 1] < until) at--
    e.splice(at, 0, until)
    if (t > FROM) sent[to]++
  }
  const all = sent.reduce((a, b) => a + b, 0)
  return sent.map(s => s / all)
}

export function FastFailure() {
  const [at, setAt] = useState(0), [remember, setRemember] = useState(false), ms = TIMES[at]
  const rows = useMemo(() => RULES.map(r => ({ ...r, share: shares(r.id, ms / 1000, remember) })), [ms, remember])
  const pct = (v: number) => v < .01 ? 'under 1%' : `${Math.round(v * 100)}%`
  return <Figure title="How much traffic a broken server attracts" illustrative="Simulated in your browser"
    controls={<><Slider label="Time the broken server takes to fail" value={at} min={0} max={TIMES.length - 1} format={v => `${TIMES[v]} ms`} onChange={setAt} /><Toggle label="Count an error as in progress for 1 s more" checked={remember} onChange={setRemember} /></>}
    caption="Each bar is all of the site’s traffic, divided among six servers. Healthy ones need 50 ms on average. Let the broken server fail more slowly, and the two counting rules begin to avoid it.">
    {rows.map(r => <div className="lb-share" key={r.id}><div className="head"><div><h5>{r.name}</h5></div><div className="lb-big">{pct(r.share[0])}<small>get an error</small></div></div>
      <div className="lb-bar" role="img" aria-label={`${r.name}: ${pct(r.share[0])} of requests go to the broken server`}>{r.share.map((s, i) => <i key={i} className={i ? '' : 'broken'} style={{ width: `${s * 100}%` }}>{i ? (s > .06 ? i + 1 : '') : s > .25 ? '1, broken' : s > .06 ? '1' : ''}</i>)}</div></div>)}
    <div className="lb-key"><span><i style={{ background: 'var(--bad)' }} />sent to server 1, which is broken</span><span><i style={{ background: 'color-mix(in oklab, var(--ink-3) 24%, var(--surface))' }} />sent to a healthy server</span></div>
  </Figure>
}
