import { useState } from 'react'
import { Figure, Segmented, useWidth } from '@/ui'
import { HOT, SHARDS, Skyline, useGlide } from './Skyline'

type Fix = 'none' | 'more' | 'merge' | 'split'
type Crowd = 'write' | 'read'
const PARTS = 25, HOMES = new Set([0, 3, 5, 8, 11, 13, 16, 19, 21, 24, 27, 29, 32, 34, HOT, 39, 42, 44, 47, 49, 52, 55, 58, 60, 63]), // the table may put the parts anywhere; the right side stays free for the label
   n = (v: number) => Math.round(v).toLocaleString('en-US'), idx = Array.from({ length: SHARDS }, (_, i) => i)
const crowds = { write: { cap: 20000, max: 1.2, rest: 870, hot: 250000, what: 'records' }, read: { cap: 500, max: 4.6, rest: 20, hot: 2000, what: 'questions' } }

function outcome(crowd: Crowd, fix: Fix) {
  const c = crowds[crowd], shards = fix === 'more' ? 200 : 100, rest = c.rest * 100 / shards
  // a reader has to visit every part, so dividing the key repeats its question; merging leaves one question a second
  const each = fix === 'split' ? (crowd === 'write' ? c.hot / PARTS : c.hot) : fix === 'merge' && crowd === 'read' ? 1 : c.hot
  const places = fix === 'split' ? PARTS : 1
  return { ...c, shards, rest, each, places, busiest: (rest + each) / c.cap, average: rest + each * places / shards, lost: places * Math.max(0, rest + each - c.cap) }
}
const words: Record<Crowd, Record<Fix, [string, string]>> = {
  write: {
    none: ['One key takes everything.', 'Shard 37 can store 20,000 of the 250,870 records it is sent each second.'],
    more: ['It does not help.', 'The other shards were nearly idle already. The event is one key, so it still goes to one shard.'],
    merge: ['There is nothing to merge.', 'Every record says something different, and each one has to be stored.'],
    split: ['It works.', 'Twenty-five shards are a little over half full. The price is paid by the live screen, which now has to ask all 25.'],
  },
  read: {
    none: ['One key takes everything.', '2,000 pages a second ask the same question, and one shard can answer 500.'],
    more: ['It does not help.', 'The other shards were nearly idle already. The records to be counted are still in one place.'],
    merge: ['It works.', 'One question a second goes to the shard, and its answer is handed to everyone who asked. The answer may be a second old.'],
    split: ['It makes things worse.', 'The records are now in 25 parts, so each reader’s question becomes 25 requests, 50,000 a second in all. Every one of the 25 shards is sent four times what it can answer.'],
  },
}

export function ThreeRemedies() {
  const [box, W] = useWidth(820), [crowd, setCrowd] = useState<Crowd>('write'), [fix, setFix] = useState<Fix>('none'), o = outcome(crowd, fix)
  const hot = (b: number) => idx.map(i => { if (fix === 'more') return b || i !== HOT ? 0 : o.each / o.cap; return (fix === 'split' ? HOMES.has(i) : i === HOT) ? o.each / o.cap : 0 })
  const now = useGlide([o.max, o.rest / o.cap, fix === 'more' ? 1 : 0, ...hot(0), ...hot(1)]), over = o.busiest > 1, what = crowd === 'read' && fix === 'split' ? 'requests' : o.what
  const [head, rest] = words[crowd][fix]
  return <Figure title="Each remedy works for one kind of crowd" illustrative
    controls={<><Segmented label="What the crowd is doing" options={[{ value: 'write', label: 'Writing records' }, { value: 'read', label: 'Reading one number' }]} value={crowd} onChange={setCrowd} />
      <Segmented label="Remedy" options={[{ value: 'none', label: 'None' }, { value: 'more', label: '200 shards' }, { value: 'merge', label: 'Merge requests' }, { value: 'split', label: 'Divide the key by 25' }]} value={fix} onChange={setFix} /></>}
    caption="Find the remedy that saves the writers. Keep it, switch the crowd to reading, and see what it does there. Then find the one that saves the readers. (The two crowds are drawn to different scales.)">
    <div className="hs-nums">
      <div><b className={over ? 'over' : ''}>{o.busiest < .1 ? o.busiest.toFixed(2) : o.busiest.toFixed(o.busiest < 1 ? 2 : 1)}×</b><span>what it can take is sent to the busiest shard</span></div>
      <div><b>{n(o.average)}</b><span>{what} a second sent to the average shard</span></div>
      <div><b>{o.places}</b><span>{o.places > 1 ? 'shards asked' : 'shard asked'} to read about this event</span></div>
      <div><b className={over ? 'over' : ''}>{n(o.lost)}</b><span>{what === 'requests' ? 'requests to single shards' : what} turned away each second</span></div></div>
    <div ref={box}><Skyline width={W} rest={now[1]} gap={now[2]} hotA={now.slice(3, 103)} hotB={now.slice(103)} max={now[0]} line={W < 500 ? `limit: ${n(o.cap)}/s` : `what one shard can take: ${n(o.cap)} a second`}
      mark={over ? { big: `${n(o.rest + o.each)} a second`, small: fix === 'split' ? 'to each of 25 shards' : 'to one shard', top: fix === 'split' } : undefined} label={`${o.shards} shards. The busiest is sent ${o.busiest.toFixed(2)} times its limit. ${head} ${rest}`} /></div>
    <div className="hs-key"><span><i style={{ background: 'var(--s2)' }} />the famous event</span><span><i style={{ background: 'var(--hs-over)' }} />turned away</span><span><i style={{ background: 'var(--hs-rest)' }} />all other events</span></div>
    <div className="hs-say" aria-live="polite"><b>{head}</b> {rest}</div>
  </Figure>
}
