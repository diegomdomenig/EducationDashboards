import { useState, type CSSProperties } from 'react'
import { Figure, Segmented } from '@/ui'
import './events.css'

type Keep = 'week' | 'snap' | 'all'
const DAYS = 365, PER_DAY = 600_000, KB = 1000, SPEED = 10_000
const RULES: Record<Keep, { days: number }> = { week: { days: 7 }, snap: { days: 7 }, all: { days: DAYS } }
/** Each wish needs the entries from `from` to `to`, counted in days before today. `state`: only the result of the older ones counts. */
const WISHES = [
  { name: 'Undo Tuesday’s accounting bug', why: 'Monday’s total is right, later ones are not', from: 3, to: 0, state: false },
  { name: 'Rebuild the search index', why: 'Shows on sale opened up to ten months ago', from: 300, to: 0, state: true },
  { name: 'Count last spring’s refunds by day', why: 'The order rows only say “refunded”', from: 290, to: 200, state: false },
]
/** The last week would be a sliver on a year's scale, so it gets a quarter of the width. */
const x = (d: number) => d <= 7 ? 100 - d / 7 * 25 : 75 * (1 - (d - 7) / (DAYS - 7))
const time = (s: number) => s < 3600 ? `${Math.round(s / 60)} minutes` : `${Math.round(s / 3600)} hours`

export function HowFarBack() {
  const [keep, setKeep] = useState<Keep>('week'), n = RULES[keep].days, events = n * PER_DAY, gb = events * KB / 1e9
  return <Figure title="What each choice lets you do later" illustrative="Illustrative; the last week is drawn larger"
    caption="Seven days is Kafka’s default. With a copy of search’s numbers beside it, the index can be rebuilt too. The third wish asks about the past itself, and only the old entries can grant it."
    source={{ label: 'Kafka broker settings (168 hours)', url: 'https://kafka.apache.org/42/configuration/broker-configs/' }}
    controls={<Segmented label="Balcony keeps" value={keep} onChange={setKeep} options={[{ value: 'week', label: 'seven days' }, { value: 'snap', label: 'a copy of the numbers and seven days' }, { value: 'all', label: 'everything' }]} />}>
    <div className="ev-back">
      <div className="axis"><span style={{ left: 0 }}>a year ago</span><span className="mid" style={{ left: '75%' }}>7 days ago</span><span style={{ right: 0 }}>today</span></div>
      <div className="kept"><i style={{ left: `${x(n)}%` }} />{keep === 'snap' && <u style={{ left: `${x(7)}%` }} />}{keep === 'snap' && <b style={{ right: 'calc(25% + 14px)' }}>copy of the numbers</b>}<b style={{ left: keep === 'all' ? 12 : 'calc(75% + 12px)' }}>the log</b></div>
      {WISHES.map(w => { const have = w.from <= n, ok = have || (w.state && keep === 'snap'), cut = Math.min(w.from, Math.max(n, w.to))
        return <div className="wish" key={w.name} data-ok={ok}>
          <h5>{w.name}<span>{w.why}</span></h5><strong>{ok ? 'possible' : 'not possible'}</strong>
          <div className="need" style={{ '--a': `${x(w.from)}%`, '--b': `${x(w.to)}%`, '--c': `${x(cut)}%` } as CSSProperties}><i className={ok && !have ? 'covered' : 'gone'} /><i className="have" />{ok && !have && <em style={{ right: 'calc(25% + 14px)' }}>its result is in the copy</em>}</div>
        </div> })}
      <dl className="ev-verdict two"><div><dt>Storage for the log</dt><dd>{gb < 10 ? gb.toFixed(1) : Math.round(gb)} GB</dd><small>{keep === 'snap' ? 'plus one row per show' : `${+(events / 1e6).toFixed(1)} million events of 1 KB`}</small></div><div><dt>Time to read all of it</dt><dd>{time(events / SPEED)}</dd><small>at 10,000 events a second</small></div></dl>
      <ul className="key"><li><i className="have" />needed, and in the log</li><li><i className="gone" />needed, and gone</li></ul>
    </div>
  </Figure>
}
