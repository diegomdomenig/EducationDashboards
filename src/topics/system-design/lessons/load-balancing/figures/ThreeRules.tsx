import { useState } from 'react'
import { Figure, Player, Segmented, Slider, useWidth } from '@/ui'
import { mean, quantile, Sim, timeOf, type Route } from '../../../shared/queue/engine'
import { ServerBars, speedText, usePlayback } from '../../../shared/queue/views'
import './lb.css'

const N = 6, SLOW = 2, PACE = .5, START = 21.4, END = 60, RATE = 1150, WINDOW = .25
const RULES: { value: Route; label: string }[] = [{ value: 'turns', label: 'Take turns' }, { value: 'fewest', label: 'Fewest in progress' }, { value: 'two', label: 'Better of two' }]
const time = (s: number) => s >= .9995 ? `${s.toFixed(1)} s` : s < .2 ? `${Math.round(s * 200) * 5} ms` : `${Math.round(s * 100) * 10} ms`

/** How many requests each server has been sent so far: `now()` counts those begun and those waiting, `past` keeps the last quarter second. */
type Log = { now: () => number[]; past: { t: number; sent: number[] }[] }
const logs = new WeakMap<Sim, Log>()
function note(sim: Sim) {
  const { now, past } = logs.get(sim)!
  past.push({ t: sim.t, sent: now() })
  while (past.length > 2 && past[1].t <= sim.t - WINDOW) past.shift()
}
/** Share of the latest requests that went to each server. */
function stream(sim: Sim) {
  const { now, past } = logs.get(sim)!, got = now().map((n, i) => n - past[0].sent[i]), all = got.reduce((a, b) => a + b, 0)
  return got.map(n => all ? n / all : 0)
}

/** Same arrivals and same work under every rule. */
function lane(route: Route, speed: number, countAge: number) {
  const begun = Array<number>(N).fill(0)
  const sim: Sim = new Sim({ workers: 16, rate: RATE, size: { exp: .05 }, route, countAge, seed: 7, keep: 10, servers: Array.from({ length: N }, (_, i) => i === SLOW ? { speed: speed / 100 } : {}), serviceTime: (_, server, usual) => { begun[server]++; return usual } })
  logs.set(sim, { now: () => begun.map((n, i) => n + sim.servers[i].waiting), past: [] })
  sim.runTo(START - WINDOW); note(sim); sim.runTo(START); return sim
}
/** One scale for the whole run, so a growing line is always drawn growing: what server 3 collects under turns by the end. */
const longest = (speed: number) => Math.max(2000, Math.ceil((RATE / N - 320 * speed / 100) * END * 1.02 / 500) * 500)

/** Where the latest requests went: one stem that divides, each branch as thick as its share. */
function Stream({ share, row, width }: { share: number[]; row: number; width: number }) {
  const full = row - 2, H = N * row, bend = width / 2
  let from = H / 2 - full / 2
  return <svg className="lb-stream" width={width} height={H} role="img" aria-label={`Share of the latest requests: ${share.map((s, i) => `server ${i + 1} ${Math.round(s * 100)}%`).join(', ')}`}>
    {share.map((s, i) => { const h = s * full, a = from, b = (i + .5) * row - h / 2; from += h
      return h > .05 && <path key={i} d={`M0,${a}C${bend},${a} ${bend},${b} ${width},${b}V${b + h}C${bend},${b + h} ${bend},${a + h} 0,${a + h}Z`} fill="color-mix(in oklab, var(--s2) 50%, var(--surface))" /> })}
  </svg>
}

export function ThreeRules() {
  const [speed, setSpeed] = useState(50), [age, setAge] = useState(0), [box, W] = useWidth(), small = W < 620, row = small ? 18 : 24
  const play = usePlayback(() => RULES.map(r => lane(r.value, speed, age)), [speed, age], { speed: PACE, until: END, onStep: sims => sims.forEach(note) }), scale = longest(speed), t = play.sim[0].t
  const scene = speed === 50 && age === 0 ? 'fresh' : speed === 50 && age === 1 ? 'old' : ''
  return <Figure title="One slow server, three rules, the same requests" illustrative="Simulated in your browser"
    controls={<><Segmented label="Start from" options={[{ value: 'fresh', label: 'Fresh counts' }, { value: 'old', label: 'Counts up to 1 s old' }]} value={scene} onChange={v => { setSpeed(50); setAge(v === 'old' ? 1 : 0) }} />
      <Player playing={play.playing} onPlaying={play.setPlaying} onReset={play.reset} />
      <div className="lb-sliders"><Slider label="Speed of server 3" value={speed} min={20} max={100} step={5} format={v => `${v}%`} onChange={setSpeed} />
      <Slider label="Counts are refreshed every" value={age} min={0} max={2} step={.25} format={v => v ? `${v} s` : 'always fresh'} onChange={setAge} /></div></>}
    caption="The stream on the left shows where the latest requests went. Choose counts up to 1 s old and press play. Under fewest in progress the whole stream swings to one server after another; under better of two it stays divided.">
    <div ref={box}><div ref={play.ref}>
      <p className="lb-clock"><span><b>{Math.floor(t)} s</b> after server 3 slowed down</span><span>{age ? <>counts refreshed <b>{(t % age).toFixed(1)} s</b> ago</> : 'counts always fresh'}</span></p>
      {RULES.map((r, i) => { const sim = play.sim[i], sent = logs.get(sim)!.now()[SLOW], recent = sim.recent(10).map(timeOf)
        return <div className="lb-lane" key={r.value}><div className="head"><h5>{r.label}</h5><div className="lb-big">{time(mean(recent))}<small>{small ? 'average' : 'average, last 10 s'}</small></div>
          <p>1 in 100 takes longer than <b>{time(quantile(recent, .99))}</b><br /><b>{Math.round(100 * sent / sim.totals.sent)}%</b> of all requests went to server 3</p></div>
          <div className="lb-flow"><Stream share={stream(sim)} row={row} width={small ? 40 : 76} /><ServerBars sim={sim} play={play} scale={scale} rowHeight={row} marked={{ server: SLOW, note: '' }} /></div></div> })}
      <div className="lb-key"><span><i style={{ background: 'color-mix(in oklab, var(--s2) 50%, var(--surface))' }} />requests being sent</span><span><i style={{ background: 'var(--s1)' }} />cores in use, 16 per server</span><span><i style={{ background: 'var(--s2)' }} />requests waiting</span><span><i style={{ boxShadow: 'inset 0 0 0 1.6px var(--ink)' }} />server 3, at {speed}% speed</span></div>
      <span className="qs-speed">{speedText(PACE)}.</span>
    </div></div>
  </Figure>
}
