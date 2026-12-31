import { useState } from 'react'
import { Figure, Toggle } from '@/ui'
import './sharding.css'

const REMEDIES = [
  { id: 'batch', name: 'Batches of 100', does: 'One commit covers a hundred records.', cost: 'A crash can lose the batch being filled.' },
  { id: 'big', name: 'A machine twice as large', does: 'Doubles both limits, at best.', cost: 'The price rises too.' },
  { id: 'pack', name: 'Compress to a fifth', does: 'Leaves 54 TB of a year’s 270. The ratio is assumed.', cost: 'Changing old rows becomes slow.' },
  { id: 'files', name: 'Old months to files', does: 'Keeps 30 days on the leader and the rest in file storage.', cost: 'Questions about old months become slow.' },
  { id: 'del', name: 'Delete after 30 days', does: 'Keeps a twelfth of the data.', cost: 'Last year is gone for good.' },
] as const
type Id = (typeof REMEDIES)[number]['id']

function Pressure({ name, value, limit, max, text, limitText }: { name: string; value: number; limit: number; max: number; text: string; limitText: string }) {
  const over = value > limit, p = (v: number) => `${100 * v / max}%`, right = limit / max > .5
  return <div className="sh-press"><p><b>{name}</b><span>{text}</span><em className={over ? 'bad' : 'good'}>{over ? 'too much' : 'fits'}</em></p>
    <div className="sh-track"><i style={{ width: p(Math.min(value, limit)) }} /><i className="over" style={{ left: p(limit), width: over ? p(value - limit) : 0 }} /><s style={{ left: p(limit) }} /></div>
    <small style={right ? { right: `${100 - 100 * limit / max}%`, textAlign: 'right' } : { left: p(limit) }}>{limitText}</small></div>
}

export function ShortOfASplit() {
  const [on, setOn] = useState<Record<Id, boolean>>({ batch: false, big: false, pack: false, files: false, del: false }), m = on.big ? 2 : 1
  const commits = on.batch ? 870 : 87_000, tb = (on.del || on.files ? 22.5 : 270) / (on.pack ? 5 : 1), okW = commits <= 26_000 * m, okS = tb <= 100 * m
  const hours = Math.round(tb / 3.6), price = on.del ? 'Last year can no longer be compared with this one.' : on.files ? 'Questions about older months have to search files, and wait.' : `One copy takes ${hours} hours, and the data keeps growing.`
  return <Figure title="Remedies short of a split, applied to one year of activity" illustrative="Illustrative loads, rough limits"
    caption="Switch on one remedy at a time, then combine them. Several pairs make both bars fit. Compare what each pair gives up.">
    <div className="sh-short">
      <Pressure name="Commits a second" value={commits} limit={26_000 * m} max={90_000} text={commits.toLocaleString('en')} limitText={on.big ? 'about 52,000, doubled' : 'about 26,000, best in the test above'} />
      <Pressure name="Stored on one leader" value={tb} limit={100 * m} max={280} text={`${tb} TB`} limitText={`${100 * m} TB, ${on.big ? 'with twice the machine' : 'more than a day to copy'}`} />
      <div className="sh-remedies">{REMEDIES.map(r => <div key={r.id}><Toggle label={r.name} checked={on[r.id]} onChange={v => setOn({ ...on, [r.id]: v })} /><p>{r.does}</p><p>{r.cost}</p></div>)}</div>
      <p className="sh-line" aria-live="polite">{okW && okS ? <><b>It fits on one leader.</b> {price}</> : okW ? <><b>The writes fit and the size does not.</b> {on.big ? 'Even twice the machine is too small for a year.' : 'Batches do not make the data smaller.'}</> : okS ? <><b>The size fits and the writes do not.</b> Each record is still committed on its own.</> : <><b>Neither fits.</b> Each record is committed on its own, and a year of them is kept.</>}</p>
    </div>
  </Figure>
}
