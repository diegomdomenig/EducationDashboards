import { useEffect, useMemo, useRef, useState } from 'react'
import { Figure, Slider, Toggle } from '@/ui'
import { Facts, Lanes, latest, PlayBar, usePlay } from '../../../shared/lanes'
import { clock, scene } from './hold'
import './workflows.css'

export function HoldRunsOut() {
  const [delay, setDelay] = useState(20), [extend, setExtend] = useState(false), [check, setCheck] = useState(false), [lost, setLost] = useState(false)
  const s = useMemo(() => scene({ delay, extend, check, lost }), [delay, extend, check, lost]), play = usePlay(s.run), f = latest(s.facts, play.now) ?? s.facts[0], box = useRef<HTMLDivElement>(null), over = play.atEnd
  // Lanes opens at its left edge. When the end is shown, start the view shortly before the moment that matters.
  useEffect(() => {
    if (!over) return
    let live = true
    document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => { const v = box.current?.querySelector('.ln-scroll'), tick = [...(v?.querySelectorAll('.ln-tick') ?? [])].find(e => e.textContent === clock(s.open)); if (live && v && tick) v.scrollLeft = +tick.getAttribute('x')! - 20 })))
    return () => { live = false }
  }, [over, s])
  const twice = f.sold.length > 1
  return <Figure title="Ana’s hold ends at 19:10:00, and the provider is slow" illustrative="Computed; illustrative times"
    caption="Turn on each protection alone, then set the provider to 150 seconds. The extension makes a double sale rarer. Only the check rules it out at every delay."
    controls={<><Slider label="The provider answers after" value={delay} min={4} max={180} step={2} format={v => `${v} s, at ${clock(590 + v)}`} onChange={setDelay} />
      <Toggle label="Paying extends the hold by 2 minutes" checked={extend} onChange={setExtend} /><Toggle label="Mark sold only if the hold is still Ana’s" checked={check} onChange={setCheck} /><Toggle label="The first answer is lost" checked={lost} onChange={setLost} /></>}>
    <div ref={box}><Lanes run={s.run} play={play} /></div>
    <PlayBar play={play} idle="Seat 14C is held for Ana until 19:10:00." />
    <Facts items={[{ label: 'Seat 14C is sold to', value: f.sold.length ? f.sold.join(' and ') : 'nobody yet', tone: twice ? 'var(--bad)' : f.sold[0] === 'Ana' ? 'var(--s1)' : f.sold[0] ? 'var(--s2)' : undefined, note: twice ? 'sold twice' : f.sold.length ? 'sold once' : 'not sold' }, { label: 'Reserved on Ana’s card', value: `£${f.reserved}` }, { label: 'Ana has been told', value: f.ana }, { label: 'Ben has been told', value: f.ben }]} />
  </Figure>
}
