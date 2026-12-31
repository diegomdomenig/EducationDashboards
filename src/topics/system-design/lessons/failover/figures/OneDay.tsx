import { Figure, useWidth } from '@/ui'
import './failover.css'

const SQUARE = 43, SPAN = 24 * 3600 + 11 * 60, COUNT = Math.ceil(SPAN / SQUARE), h = (a: number, b: number) => a * 3600 + b * 60
const shade = (p: number) => `color-mix(in oklab, var(--seq-hi) ${p}%, var(--seq-lo))`
/** Lengths are taken from the times in GitHub's report: 22:52, 00:05, 11:12, 16:24 and 23:03 UTC. */
const PHASES = [
  { length: h(1, 13), time: '1 h 13 min', color: shade(100), text: 'Finding out what had happened, and stopping further changes' },
  { length: h(11, 7), time: '11 h 7 min', color: shade(66), text: 'Restoring databases from backups, with the leaders still in the West' },
  { length: h(5, 12), time: '5 h 12 min', color: shade(36), text: 'Leaders back in the East, many copies hours behind' },
  { length: h(6, 39), time: '6 h 39 min', color: shade(12), text: 'Copies in step again, paused jobs being worked off' },
]
const at = (k: number) => { let t = k * SQUARE; for (const p of PHASES) { if (t < p.length) return p; t -= p.length } return PHASES[3] }

export function OneDay() {
  const [ref, W] = useWidth(), cols = W > 600 ? 75 : 45, s = W / cols, gap = s > 9 ? 2 : 1.2
  return <Figure title="One square is 43 seconds. The disruption lasted 2,025 of them." source={{ label: 'GitHub, October 21 post-incident analysis', url: 'https://blog.github.com/news-insights/company-news/oct21-post-incident-analysis/' }}
    caption="Read it line by line. The red square is the break in the network, and the rest is the 24 hours and 11 minutes of degraded service, divided at times given in the report.">
    <div className="fo-first"><i />43 seconds without a connection</div>
    <div ref={ref}><svg width={W} height={Math.ceil(COUNT / cols) * s} style={{ display: 'block' }} role="img" aria-label="A field of 2,025 squares, each standing for 43 seconds. One is red, the network break. The others are the recovery.">
      {Array.from({ length: COUNT }, (_, k) => <rect key={k} x={k % cols * s + gap / 2} y={Math.floor(k / cols) * s + gap / 2} width={s - gap} height={s - gap} rx={s > 9 ? 2 : 1} fill={k ? at(k).color : 'var(--bad)'} />)}
    </svg></div>
    <ol className="fo-phases">{PHASES.map(p => <li key={p.time} style={{ ['--c' as string]: p.color }}><b>{p.time}</b>{p.text}</li>)}</ol>
  </Figure>
}
