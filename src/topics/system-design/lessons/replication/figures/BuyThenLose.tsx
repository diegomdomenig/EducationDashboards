import { useEffect, useMemo, useRef, useState } from 'react'
import { Figure, Segmented } from '@/ui'
import { Lanes, PlayBar, usePlay } from '../../../shared/lanes'
import { scene, type Copy, type Mode, type Read, type Trouble } from './scene'
import './replication.css'

const MODES = [{ value: 'now', label: 'N1 has it' }, { value: 'any', label: 'one follower has it' }, { value: 'both', label: 'both have it' }] as const
const TROUBLES = [{ value: 'none', label: 'Nothing' }, { value: 'd10', label: 'N1 dies at 10 ms' }, { value: 'd100', label: 'at 100 ms' }, { value: 'd1000', label: 'at 1 s' }, { value: 'n2', label: 'N2 is off' }] as const

export function BuyThenLose() {
  const [mode, setMode] = useState<Mode>('now'), [trouble, setTrouble] = useState<Trouble>('d10'), [promote, setPromote] = useState<'n2' | 'n3'>('n2'), [read, setRead] = useState<Read>({ lane: 'n3', at: 300 })
  const { run, end } = useMemo(() => scene(mode, trouble, promote, read), [mode, trouble, promote, read]), play = usePlay(run), dead = trouble.startsWith('d'), box = useRef<HTMLDivElement>(null), { atEnd } = play
  // On a narrow screen a finished run shows its outcome: the takeover, or Ana's read. While stepping, Lanes scrolls by itself.
  useEffect(() => {
    if (!atEnd) return
    let live = true
    document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
      const view = box.current?.querySelector('.ln-scroll'), pin = view?.querySelector('.ln-drag')
      if (!live || !view) return
      if (!pin) { view.scrollLeft = view.scrollWidth; return }
      const v = view.getBoundingClientRect(), p = pin.getBoundingClientRect(), left = v.left + view.querySelector('.ln-heads')!.clientWidth
      if (p.right > v.right - 8) view.scrollLeft += p.right - v.right + 24
      else if (p.left < left) view.scrollLeft -= left - p.left + 24
    })))
    return () => { live = false }
  }, [run, atEnd])
  const change = <T,>(f: (v: T) => void) => (v: T) => { f(v); play.end() }
  return <Figure title="One purchase, three machines and a crash" illustrative="Illustrative times"
    caption="Colour shows which machines know that 14C is sold. Set the crash to 100 ms and wait for one follower: the order is kept. Then let N3 take over. With nothing going wrong, drag “my tickets?” to another moment or machine."
    controls={<>
      <Segmented label="Tell Ana “bought” once" value={mode} onChange={change(setMode)} options={MODES} />
      <Segmented label="What goes wrong" value={trouble} onChange={change((t: Trouble) => { setTrouble(t); if (t === 'n2' && read.lane === 'n2') setRead({ lane: 'n3', at: read.at }) })} options={TROUBLES} />
      <div className="rp-who" data-off={!dead} inert={!dead}><Segmented label="Who takes over" value={promote} onChange={change(setPromote)} options={[{ value: 'n2', label: 'N2' }, { value: 'n3', label: 'N3' }]} /></div></>}>
    <div ref={box}><Lanes run={run} play={play} onPinMove={(_, to) => setRead({ lane: to.lane as Copy, at: Math.max(0, to.at) })} snap={t => Math.round(t / 10) * 10} /></div>
    <div className="rp-play"><PlayBar play={play} idle="Nothing has been sold yet. Every log ends at entry 511." /></div>
    <div className="rp-end" data-tone={play.atEnd ? end.tone : 'plain'} aria-live="polite">{play.atEnd ? <><b>{end.head}</b><span>{end.text}</span></> : <span>Step or play to the end for the outcome.</span>}</div>
    <p className="rp-fine">One delay per follower stands for sending, storing and showing the entry. An entry still on its way when N1 dies is lost.</p>
  </Figure>
}
