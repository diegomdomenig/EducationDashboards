import { useEffect, useRef, useState } from 'react'
import { Figure, rng, useColors, useWidth } from '@/ui'
import './replication.css'

/** 10,000 purchases. Each follower is slow for exactly 1 in 100 of them, and both for 1 in 10,000: the expected counts for two independent followers. */
const TOTAL = 10000, SLOW = (() => {
  // Slow purchases are kept a few places apart, in the wide and in the narrow arrangement, so that every one can be seen.
  const r = rng(8), seen: number[] = [], near = (a: number, b: number) => [100, 200].some(c => Math.abs(a % c - b % c) < 3 && Math.abs(Math.floor(a / c) - Math.floor(b / c)) < 3)
  while (seen.length < 199) { const i = Math.floor(r() * TOTAL); if (!seen.some(k => near(i, k))) seen.push(i) }
  return seen.map((i, k) => ({ i, n2: k < 100, n3: k >= 99 }))
})()
const RATE = 12, LAG = .5
type Rule = 'none' | 'n2' | 'either' | 'both'
const felt = (rule: Rule, d: { n2: boolean; n3: boolean }) => rule === 'none' ? false : rule === 'n2' ? d.n2 : rule === 'either' ? d.n2 && d.n3 : d.n2 || d.n3
const RULES: { id: Rule; name: string; stops: boolean }[] = [{ id: 'none', name: 'Nobody', stops: false }, { id: 'n2', name: 'N2, by name', stops: true }, { id: 'either', name: 'Either one', stops: false }, { id: 'both', name: 'Both', stops: true }]

/** Left half: N2 was slow. Right half: N3 was slow. Whole disc: both. */
const shape = (d: { n2: boolean; n3: boolean }, x: number, y: number, r: number) => d.n2 && d.n3 ? `M${x} ${y - r}a${r} ${r} 0 1 0 .01 0Z` : `M${x} ${y - r}a${r} ${r} 0 0 ${d.n2 ? 0 : 1} 0 ${2 * r}Z`
const Key = ({ n2 = false, n3 = false }) => <svg width="15" height="15" aria-hidden="true"><path d={shape({ n2, n3 }, 7.5, 7.5, 6)} /></svg>

export function WhomToWaitFor() {
  const [rule, setRule] = useState<Rule>('n2'), [box, w] = useWidth(), c = useColors(), cv = useRef<HTMLCanvasElement>(null)
  const cols = w < 600 ? 100 : 200, s = w / cols, H = TOTAL / cols * s, xy = (i: number) => [(i % cols + .5) * s, (Math.floor(i / cols) + .5) * s] as const
  useEffect(() => {
    const el = cv.current!, k = devicePixelRatio || 1, g = el.getContext('2d')!; el.width = w * k; el.height = H * k; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, H); g.fillStyle = c.neutral
    for (let i = 0; i < TOTAL; i++) { const [x, y] = xy(i); g.beginPath(); g.arc(x, y, s * .3, 0, 7); g.fill() }
  }, [w, cols, c])
  const n = SLOW.filter(d => felt(rule, d)).length, one = n === 1
  return <Figure title="Whose slowness does the buyer feel?" illustrative="Illustrative; expected counts from the stated chances"
    caption="Each grey dot is a purchase. Choose a row and see which slow moments reach the buyer. Waiting for either follower is the only rule here that keeps every order, is almost never slow, and survives the loss of N2.">
    <div ref={box} className="ww-field"><canvas ref={cv} style={{ width: w, height: H }} aria-hidden="true" />
      <svg width={w} height={H} role="img" aria-label={`${n} of 10,000 purchases are slow`}>{SLOW.map(d => { const [x, y] = xy(d.i), on = felt(rule, d), big = w < 600 ? 4.8 : 5.8; return <path key={d.i} d={shape(d, x, y, on ? one ? 9 : big : big - 1.4)} className={on ? 'on' : 'off'} /> })}</svg></div>
    <ul className="ww-key"><li><Key n2 />N2 was slow</li><li><Key n3 />N3 was slow</li><li><Key n2 n3 />both were</li><li><i className="on" />filled: the buyer waited 100 ms</li><li><i className="off" />outline: the buyer did not notice</li></ul>
    <table className="ww"><thead><tr><th>N1 waits for</th><th>Slow, of 10,000</th><th>If N2 stops, sales</th><th>Confirmed orders lost if N1 dies</th></tr></thead>
      <tbody>{RULES.map(r => { const k = SLOW.filter(d => felt(r.id, d)).length, risk = r.id === 'none' ? RATE * LAG : 0
        return <tr key={r.id} data-on={r.id === rule} onClick={() => setRule(r.id)}><td><button type="button" aria-pressed={r.id === rule} onClick={() => setRule(r.id)}>{r.name}</button></td><td>{k}</td><td className={r.stops ? 'bad' : ''}>{r.stops ? 'stop' : 'go on'}</td><td className={risk ? 'bad' : ''}>{risk ? `about ${risk}` : '0'}</td></tr> })}</tbody></table>
    <p className="rp-fine">Last column: a bad moment, with 12 orders a second, both followers half a second behind, and the more complete one promoted. The other three rules would then make every buyer wait half a second. At the normal 2 ms, waiting for nobody would rarely lose even one order.</p>
  </Figure>
}
