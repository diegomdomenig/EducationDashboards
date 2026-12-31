import { useEffect, useMemo, useRef, useState } from 'react'
import { Figure, Segmented, useWidth } from '@/ui'
import { Lanes, PlayBar, usePlay } from '../../../shared/lanes'
import { scene, type Mode, type Trouble } from './scene'
import './events.css'

const MODES = [{ value: 'dbFirst', label: 'database, then search' }, { value: 'searchFirst', label: 'search, then database' }, { value: 'outbox', label: 'outbox and relay' }] as const
const TWO = [{ value: 'cross', label: 'Two changes, one slow message' }, { value: 'crash', label: 'Server crashes in between' }, { value: 'none', label: 'All goes well' }] as const
const BOX = [{ value: 'cross', label: 'Two changes, one slow message' }, { value: 'crash', label: 'Server crashes after saving' }, { value: 'relay', label: 'Relay crashes after sending' }] as const

export function TwoWrites() {
  const [mode, setMode] = useState<Mode>('dbFirst'), [trouble, setTrouble] = useState<Trouble>('cross')
  const [ref, width] = useWidth(860), narrow = width < 560
  const { run, at } = useMemo(() => scene(mode, trouble, narrow), [mode, trouble, narrow]), play = usePlay(run), box = useRef<HTMLDivElement>(null), { atEnd } = play
  // A finished run shows its last moments on a narrow screen. While stepping, Lanes scrolls by itself.
  useEffect(() => {
    if (!atEnd) return
    let live = true
    document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => { const v = box.current?.querySelector('.ln-scroll'); if (live && v) v.scrollLeft = v.scrollWidth })))
    return () => { live = false }
  }, [run, atEnd])
  const choose = (m: Mode, t: Trouble) => { setMode(m); setTrouble(m === 'outbox' ? t === 'none' ? 'cross' : t : t === 'relay' ? 'crash' : t); play.end() }
  const db = at('db', play.now), search = at('search', play.now), same = db === search, words = (v: string) => v === '0' ? 'none left' : '1 left'
  return <Figure title="Two systems, one number" illustrative="Computed; only the order of events counts"
    caption="Replay Tuesday evening and follow the slow message. Then try the other order, and the crash. The third setting, the outbox, is explained in the next section."
    controls={<>
      <Segmented label="How a change reaches both" value={mode} onChange={m => choose(m, trouble)} options={MODES} />
      <Segmented label="What happens" value={trouble} onChange={t => choose(mode, t)} options={mode === 'outbox' ? BOX : TWO} />
    </>}>
    <div ref={ref}>{narrow && <p className="ev-swipe">Swipe the drawing sideways to see its start.</p>}<div ref={box}><Lanes run={run} play={play} /></div></div>
    <PlayBar play={play} idle={trouble === 'cross' || trouble === 'none' ? 'S-58 is full, and both systems say so.' : 'S-58 has one place left, and both systems say so.'} />
    <div className="ev-end" data-tone={!play.atEnd ? 'plain' : same ? 'good' : 'bad'} aria-live="polite">
      <div><span>Orders database</span><b>{words(db)}</b></div><i aria-hidden>{same ? '=' : '≠'}</i><div><span>Search</span><b>{words(search)}</b></div>
      <p>{!play.atEnd ? 'Step or play to the end for the outcome.' : same ? <><strong>They agree.</strong> {mode === 'outbox' ? 'Search was behind for a while and has caught up.' : 'This is what every test shows.'}</> : <><strong>They will differ until somebody notices.</strong> {trouble === 'cross' ? mode === 'dbFirst' ? 'Every write succeeded and no error was reported.' : 'Order 9004 was refused, and the free place is hidden.' : 'The restarted server does not know that a step is owed.'}</>}</p>
    </div>
  </Figure>
}
