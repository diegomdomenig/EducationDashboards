import { useCallback, useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play as PlayIcon, RotateCcw, SkipForward } from 'lucide-react'
import { Button, Rich } from '@/ui'
import { moments } from './helpers'
import type { Run, Time } from './types'

export type Play = {
  /** the moment shown: -Infinity before anything happened, Infinity when finished */
  now: Time
  /** the moment as a number inside the run, for "kill it now" */
  time: Time
  index: number; count: number
  atStart: boolean; atEnd: boolean; playing: boolean
  step: () => void; back: () => void; play: () => void; pause: () => void
  reset: () => void; end: () => void
  goTo: (t: Time) => void
  /** jump to `t` and play on from there */
  playFrom: (t: Time) => void
  /** the sentences of the latest moment that has any */
  say: string[]
  /** whether the run has any sentences at all */
  talks: boolean
}
type Options = {
  /** where to begin: finished (default), before anything, or at a moment */
  start?: 'end' | 'start' | Time
  /** milliseconds between events */
  pace?: number
}
/**
 * Moves through a run from event to event. When the run changes, the position stays where it was in time,
 * and a finished run stays finished.
 */
export function usePlay(run: Run, { start = 'end', pace = 850 }: Options = {}): Play {
  const at = useMemo(() => moments(run), [run]), last = at.length - 1
  const [now, setNow] = useState<Time>(start === 'end' ? Infinity : start === 'start' ? -Infinity : start), [on, setOn] = useState(false)
  const index = now === Infinity ? last : at.findLastIndex(t => t <= now), atEnd = index >= last
  const playing = on && !atEnd
  const go = useCallback((k: number) => setNow(k < 0 ? -Infinity : k >= last ? Infinity : at[k]), [at, last])
  const say = useMemo(() => { const said = run.items.filter(i => i.say && index >= 0 && i.at <= at[index]), t = Math.max(...said.map(i => i.at)); return said.filter(i => i.at === t).map(i => i.say!) }, [run, at, index])
  useEffect(() => {
    if (!playing) { if (on && atEnd) setOn(false); return }
    const id = setTimeout(() => go(index + 1), pace + 14 * say.join(' ').length)
    return () => clearTimeout(id)
  }, [playing, on, atEnd, index, go, pace, say])
  const stop = (f: () => void) => () => { setOn(false); f() }
  return {
    now: atEnd ? Infinity : now, time: atEnd ? at[last] ?? 0 : Math.max(now, at[0] ?? 0), index, count: at.length, atStart: index < 0, atEnd, playing, say, talks: run.items.some(i => i.say),
    step: stop(() => go(index + 1)), back: stop(() => go(index - 1)), pause: () => setOn(false),
    play: () => { if (atEnd) setNow(-Infinity); setOn(true) },
    reset: stop(() => setNow(-Infinity)), end: stop(() => setNow(Infinity)),
    goTo: t => { setOn(false); setNow(t) }, playFrom: t => { setNow(t); setOn(true) },
  }
}

/** Reset, back, step, play and jump to end, the position, and what happens at this moment. Arrow keys step too. */
export function PlayBar({ play, idle, finished }: {
  play: Play
  /** text shown before the first event */
  idle?: string
  /** text shown when the run is over; without it the last sentence stays */
  finished?: string
}) {
  const text = play.atStart ? idle : play.atEnd && finished ? finished : play.say.join(' ')
  return <div className="ln-play" onKeyDown={e => { if (e.key === 'ArrowRight' && !play.atEnd) { e.preventDefault(); play.step() } if (e.key === 'ArrowLeft' && !play.atStart) { e.preventDefault(); play.back() } }}>
    <div className="ln-buttons">
      <Button aria-label="Back to the start" title="Back to the start" disabled={play.atStart} onClick={play.reset}><RotateCcw size={15} /></Button>
      <Button aria-label="One event back" title="One event back" disabled={play.atStart} onClick={play.back}><ChevronLeft size={16} /></Button>
      <Button disabled={play.atEnd} onClick={play.step}>Step<ChevronRight size={16} /></Button>
      <Button onClick={play.playing ? play.pause : play.play}>{play.playing ? <Pause size={15} /> : <PlayIcon size={15} />}{play.playing ? 'Pause' : play.atEnd ? 'Replay' : 'Play'}</Button>
      <Button aria-label="Jump to the end" title="Jump to the end" disabled={play.atEnd} onClick={play.end}><SkipForward size={15} /></Button>
      <span className="ln-count" aria-hidden><i style={{ width: `${100 * (play.index + 1) / Math.max(1, play.count)}%` }} /></span>
    </div>
    {(play.talks || idle || finished) && <p className="ln-say" aria-live="polite">{text ? <Rich text={text} /> : '\u00a0'}</p>}
  </div>
}
