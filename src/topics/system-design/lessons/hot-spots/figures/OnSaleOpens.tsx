import { useState } from 'react'
import { Button, Figure, Segmented, useFrameLoop, useWidth } from '@/ui'
import { HOT, SHARDS, Skyline, useGlide } from './Skyline'

const CAP = 20000, REST = 870, CROWD = 250000, n = (v: number) => Math.round(v).toLocaleString('en-US')

export function OnSaleOpens() {
  const [box, W] = useWidth(820), [sec, setSec] = useState(60), [run, setRun] = useState(false), [view, setView] = useState<'line' | 'full'>('full')
  const loop = useFrameLoop((dt) => setSec(s => { const v = Math.min(60, s + dt * 12); if (v >= 60) setRun(false); return v }), run)
  const [max] = useGlide([view === 'full' ? 13 : 1.2], 1.1)
  const hot = CROWD * sec / 60, load = REST + hot, offered = (REST * SHARDS + hot) / SHARDS, lost = Math.max(0, load - CAP)
  const hots = Array.from({ length: SHARDS }, (_, i) => i === HOT ? hot / CAP : 0)
  return <Figure title="One minute after the on-sale opens" illustrative
    controls={<><Button primary style={{ minWidth: 190, justifyContent: 'center' }} onClick={() => { if (!run && sec >= 60) setSec(0); setRun(!run) }}>{run ? 'Pause' : sec < 60 ? 'Continue' : 'Replay the first minute'}</Button>
      <Segmented label="Height of the figure" options={[{ value: 'full', label: 'All of shard 37' }, { value: 'line', label: 'Up to the limit' }]} value={view} onChange={setView} /></>}
    caption="Each column is one shard, and its height is the traffic sent to it. Switch to “Up to the limit” and look for a shard near the average. The unevenness of ordinary days is left out, so that the famous event stands alone.">
    <div ref={loop}><div className="hs-nums three">
      <div><b className={load > CAP ? 'over' : ''}>{(load / CAP).toFixed(1)}×</b><span>what it can take is sent to shard 37</span></div>
      <div><b>{Math.round(100 * offered / CAP)}%</b><span>of what it can take is sent to the average shard</span></div>
      <div><b className={lost > 0 ? 'over' : ''}>{n(lost)}</b><span>records turned away each second</span></div></div>
      <div ref={box}><Skyline width={W} rest={REST / CAP} hotA={hots} hotB={hots} gap={0} max={max} wide={W < 500 ? 7 : 20} note={`after ${Math.floor(sec)} seconds`}
        average={max < 1.5 ? { at: offered / CAP, text: `average: ${n(offered)}${W < 500 ? '/s' : ` a second, ${Math.round(100 * offered / CAP)}% of the limit`}` } : undefined} line={W < 500 ? 'one shard’s limit: 20,000/s' : 'what one shard can take: 20,000 a second'}
        mark={{ big: n(load), small: 'a second to shard 37' }} label={`One hundred shards. Shard 37 is sent ${n(load)} records a second, the others 870 each. One shard can take 20,000.`} /></div>
      <div className="hs-key"><span><i style={{ background: 'var(--s2)' }} />the famous event</span><span><i style={{ background: 'var(--hs-over)' }} />turned away</span><span><i style={{ background: 'var(--hs-rest)' }} />all other events, 870 a second per shard</span></div></div>
  </Figure>
}
