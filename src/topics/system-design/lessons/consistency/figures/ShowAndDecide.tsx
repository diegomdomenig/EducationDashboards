import { useMemo, useState } from 'react'
import { Figure, Player, rng, Segmented, Slider, useFrameLoop } from '@/ui'
import { Facts } from '../../../shared/lanes'
import './consistency.css'

const SEATS = 200, RATE = 20, LAST = 15
type Try = { t: number; seat: number | null; ok: boolean }
/** Buyers arrive evenly; each picks at random among the seats that look free on a map `age` seconds old. */
function rush(age: number, leader: boolean): Try[] {
  const r = rng(812), firstSold = new Array<number>(SEATS).fill(Infinity), out: Try[] = []
  for (let k = 0; k < RATE * LAST; k++) {
    const t = (k + 1) / RATE, free = firstSold.flatMap((s, i) => s > t - age || (age === 0 && s === t) ? [i] : []), u = r()
    if (!free.length) { out.push({ t, seat: null, ok: false }); continue }
    const seat = free[Math.floor(u * free.length)], taken = firstSold[seat] < t
    out.push({ t, seat, ok: !leader || !taken }); if (!taken) firstSold[seat] = t
  }
  return out
}
export function ShowAndDecide() {
  const [age, setAge] = useState(5), [by, setBy] = useState<'leader' | 'map'>('leader'), [now, setNow] = useState(8), [on, setOn] = useState(false)
  const tries = useMemo(() => rush(age, by === 'leader'), [age, by])
  const loop = useFrameLoop<HTMLDivElement>(dt => setNow(n => { if (n + dt * 1.5 >= LAST) { setOn(false); return LAST } return n + dt * 1.5 }), on)
  const sales = new Array<number>(SEATS).fill(0), looks = new Array<boolean>(SEATS).fill(false); let refused = 0, empty = 0
  for (const a of tries) { if (a.t > now) continue; if (a.seat === null) { empty++; continue } if (a.ok) sales[a.seat]++; else refused++; if (a.ok && a.t <= now - age) looks[a.seat] = true }
  const once = sales.filter(s => s === 1).length, twice = sales.filter(s => s > 1).length
  return <Figure title="An old map, and who decides" illustrative="Simulated in your browser"
    caption="200 seats, 20 buyers a second, each picking a seat that looks free. Play it, change the age of the map, then let the map decide."
    controls={<><Segmented label="The sale is decided" value={by} onChange={setBy} options={[{ value: 'leader', label: 'on the leader' }, { value: 'map', label: 'from the map' }]} />
      <Slider label="Age of the map" value={age} min={0} max={10} onChange={setAge} format={v => `${v} s`} /></>}>
    <div ref={loop} className="sd">
      <div><h5>What buyers see</h5><ul className="sd-key"><li><i />free</li><li><i className="sold" />sold</li><li><i className="trap" />looks free, already sold</li></ul><div className="sd-hall" role="img" aria-label={`Map: ${looks.filter(l => !l).length} seats look free`}>{sales.map((s, i) => <i key={i} className={looks[i] ? 'sold' : s ? 'trap' : ''} />)}</div></div>
      <div><h5>What the leader has recorded</h5><ul className="sd-key"><li><i />free</li><li><i className="sold" />sold once</li><li><i className="twice" />sold more than once</li></ul><div className="sd-hall" role="img" aria-label={`Leader: ${once} seats sold once, ${twice} sold more than once`}>{sales.map((s, i) => <i key={i} className={s > 1 ? 'twice' : s ? 'sold' : ''}>{s > 1 ? s : ''}</i>)}</div></div>
    </div>
    <div className="sd-time"><Player playing={on} onPlaying={p => { if (p && now >= LAST) setNow(0); setOn(p) }} onReset={() => { setOn(false); setNow(0) }} />
      <Slider label="Since sales opened" value={Math.round(now * 10) / 10} min={0} max={LAST} step={.1} onChange={v => { setOn(false); setNow(v) }} format={v => `${v.toFixed(1)} s`} /></div>
    <Facts items={[{ label: 'Seats sold once', value: String(once), tone: 'var(--s1)' }, { label: 'Buyers refused', value: String(refused) }, { label: 'Found no free seat', value: String(empty) }, { label: 'Seats sold more than once', value: String(twice), tone: twice ? 'var(--bad)' : undefined }]} />
  </Figure>
}
