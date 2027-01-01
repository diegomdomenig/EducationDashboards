import { useState, type ReactNode } from 'react'
import { Figure, Segmented, Slider } from '@/ui'
import './security.css'

const TICKETS = 20000, FANS = 450000, BOTS = 50000, EACH = 50
/** Standard normal distribution function (Abramowitz and Stegun 7.1.26, error below 1e-7). */
const phi = (x: number) => {
  const z = Math.abs(x) / Math.SQRT2, t = 1 / (1 + .3275911 * z), e = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-z * z)
  return x < 0 ? (1 - e) / 2 : (1 + e) / 2
}
const toBots = (limit: number, accounts: number, cut: number) => {
  const fans = FANS * phi(cut) * (.8 * 2 + .2 * Math.min(4, limit)), bots = BOTS * accounts * phi(cut - 2) * limit
  return TICKETS * bots / (fans + bots)
}
const fmt = (n: number) => Math.round(n).toLocaleString('en-US')

/** Seats in curved rows round a stage, numbered from the left, one for every 50 tickets. */
const SEATS = (() => {
  const rows = 10, radius = (r: number) => 64 + r * 14.4, sum = Array.from({ length: rows }, (_, r) => radius(r)).reduce((a, b) => a + b), want = TICKETS / EACH
  const counts = Array.from({ length: rows }, (_, r) => Math.round(want * radius(r) / sum)); counts[rows - 1] += want - counts.reduce((a, b) => a + b)
  return counts.flatMap((n, r) => Array.from({ length: n }, (_, i) => { const a = Math.PI * (1 - (i + .5) / n); return { a, x: 204 + radius(r) * Math.cos(a), y: 200 - radius(r) * Math.sin(a) } })).sort((p, q) => q.a - p.a)
})()

/** The edge of the bots' block at the start: limit of four, one account each, no check. */
const START = toBots(4, 1, 99), EDGE = Math.PI * (1 - START / TICKETS), at = (r: number) => [204 + r * Math.cos(EDGE), 200 - r * Math.sin(EDGE)]

function Hall({ limit, bots, children }: { limit: number; bots: number; children?: ReactNode }) {
  const k = Math.round(bots / EACH), [x1, y1] = at(54), [x2, y2] = at(206), gap = Math.round(bots) - Math.round(START)
  return <section className="se-hall"><h5>At most {limit} tickets per account</h5>
    <svg viewBox="-12 0 420 222" role="img" aria-label={`Limit of ${limit}: bots hold ${fmt(bots)} of 20,000 tickets.`}>
      {SEATS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={4.7} className={i < k ? 'bot' : ''} />)}
      <path d={`M${x1} ${y1}L${x2} ${y2}`} className="edge" /><text x={x2 + 1} y={y2 - 8} textAnchor="end">Start</text>
      <path d="M160 214a44 44 0 0 1 88 0z" className="stage" /><text x={204} y={204} textAnchor="middle">Stage</text>
    </svg>
    <p><b>{fmt(bots)}</b> tickets to bots<span>{gap === 0 ? 'the starting point' : `${fmt(Math.abs(gap))} ${gap > 0 ? 'more' : 'fewer'} than the ${fmt(START)} at the start`}</span></p>{children}</section>
}

export function MoreAccounts() {
  const [accounts, setAccounts] = useState(1), [cut, setCut] = useState(99), none = cut === 99
  const fans = FANS * (1 - phi(cut)), bots = BOTS * accounts * (1 - phi(cut - 2)), share = fans / (fans + bots || 1)
  const moved = toBots(4, accounts, 99) - toBots(4, accounts, cut), served = fans * TICKETS / (FANS * 2.4 + BOTS * accounts * 4)
  return <Figure title="A stricter limit, and more accounts" illustrative="Simplified model, illustrative"
    caption="Give each bot three accounts, and even under the limit of two they pass the starting mark. Then add the check, and see how many of those it refuses are real fans."
    controls={<><Slider label="Accounts per bot" value={accounts} onChange={setAccounts} min={1} max={5} /><Segmented label="Check for suspicious accounts" value={cut} onChange={setCut} options={[{ value: 99, label: 'None' }, { value: 3, label: 'Mild' }, { value: 2, label: 'Middle' }, { value: 1, label: 'Strict' }]} /></>}>
    <ul className="se-dots"><li><i className="bot" />Bots</li><li><i />Fans</li><li>One dot is 50 tickets</li><li><i className="edge" />Start: limit of 4, one account each, no check</li></ul>
    <div className="se-halls"><Hall limit={4} bots={toBots(4, accounts, cut)} /><Hall limit={2} bots={toBots(2, accounts, cut)}><p className="se-foot">{fmt(FANS * .2)} fans wanted four and may ask for only two.</p></Hall></div>
    <div className="se-refused"><h5>Accounts refused by the check</h5>
      <div className="se-split" data-none={none || undefined}>{!none && <><i className="fan" style={{ width: `${share * 100}%` }} /><i className="bot" /></>}</div>
      {none ? <p>No check, so nobody is refused.</p> : <><p className="se-ends"><span><b>{fmt(fans)}</b> real fans</span><span><b>{fmt(bots)}</b> bot accounts</span></p>
        <p>At the limit of four, the check moves {fmt(moved)} tickets from bots to fans. Without it, about {fmt(served)} of the refused fans would have got tickets.</p></>}</div>
  </Figure>
}
