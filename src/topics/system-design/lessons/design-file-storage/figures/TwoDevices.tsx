import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Play, RotateCcw } from 'lucide-react'
import { Button, Figure, prefersReducedMotion, Segmented, Toggle, useWidth } from '@/ui'
import { EXAMPLE, NAME, replay, type Act, type Dev, type File, type Policy } from './journal'
import './files.css'

const TONE: Record<Dev, string> = { L: 'var(--lap)', P: 'var(--pho)' }, tone = (d?: Dev) => ({ '--c': d ? TONE[d] : 'var(--line-2)' }) as CSSProperties
const Squares = ({ of }: { of: File['blocks'] }) => <div className="fs-sq" aria-hidden>{of.map((b, i) => <i key={i} className={b} />)}</div>

export function TwoDevices() {
  const [acts, setActs] = useState<Act[]>(EXAMPLE.slice(0, 6)), [policy, setPolicy] = useState<Policy>('both'), [own, setOwn] = useState(false)
  const [playing, setPlaying] = useState(false), [ref, width] = useWidth(780)
  const s = useMemo(() => replay(acts, policy), [acts, policy])
  useEffect(() => {
    if (!playing) return
    if (acts.length >= EXAMPLE.length) { setPlaying(false); return }
    const id = setTimeout(() => setActs(EXAMPLE.slice(0, acts.length + 1)), acts.length ? 1900 : 900); return () => clearTimeout(id)
  }, [playing, acts])
  const act = (a: Act) => { setPlaying(false); setActs(o => [...o, a]) }

  const slim = width < 700, slots = width < 540 ? 3 : 6, w = (width - 16 - 4 * (slots - 1)) / slots, log = s.log.slice(-slots), first = log[0].pos, last = log[log.length - 1].pos
  const pin = (d: Dev) => {
    const p = s.dev[d].pos, out = p < first, x = out ? 15 : 8 + (p - first) * (w + 4) + w / 2, text = `${NAME[d]} at ${p}${out ? ', further back' : ''}`, size = text.length * 7
    return <div className={`fs-pin ${d === 'L' ? 'top' : 'bot'}`} style={tone(d)}><motion.i initial={false} animate={{ left: x }} transition={{ duration: prefersReducedMotion() ? 0 : .5 }} /><span style={{ left: x + 12 + size > width ? x - 12 - size : x + 12 }}>{text}</span></div>
  }
  const lane = (d: Dev) => {
    const v = s.dev[d], behind = last - v.pos
    return <div className="fs-lane" style={tone(d)}>
      <div className={`who ${v.online ? '' : 'off'}`}>{NAME[d]}<span><i />{v.online ? 'connected' : 'no network'}</span></div>
      <div className={`fs-card ${v.dirty ? 'ghost' : ''}`}><b>season-plan</b>{v.dirty ? `version ${v.base}, edited` : `version ${v.base}`}<Squares of={v.blocks} /></div>
      <p className="fs-knows">{v.dirty ? <>Its edit began at <b>version {v.base}</b>. {v.base === s.main.ver ? 'That is still the current one.' : <>In the folder the file is now at <b>version {s.main.ver}</b>.</>}</> : v.refused && !v.online ? <b>Edit refused: no answer from the lock service.</b> : behind ? `${behind} ${behind > 1 ? 'entries' : 'entry'} behind.` : v.replaced && v.online ? <b className="bad">Its own edit was replaced by version {v.replaced}.</b> : v.online ? 'Has every entry.' : 'Has missed nothing yet.'}</p>
      {(!slim || own) && <div className="fs-acts"><Button primary={!v.online && v.dirty} onClick={() => act({ do: 'toggle', dev: d })}>{v.online ? 'Disconnect' : 'Reconnect'}</Button><Button onClick={() => act({ do: 'edit', dev: d })}>Edit season-plan</Button></div>}
    </div>
  }
  const current = [s.main, ...s.copies], seen = new Set(current.flatMap(f => f.holds)), waiting = Object.values(s.dev).flatMap(d => d.dirty ? d.holds.filter(h => !seen.has(h)) : []).length, lost = s.edits - seen.size - waiting, refused = s.dev.L.refused + s.dev.P.refused
  const lanes = <>
      {lane('L')}{pin('L')}
      <div className="fs-tape"><p className="fs-cap">The folder’s journal</p><div className="fs-cells" style={{ '--w': `${w}px` } as CSSProperties}><AnimatePresence initial={false} mode="popLayout">
        {log.map(e => <motion.div className="fs-cell" key={`${e.pos}${e.file.name}${e.file.ver}`} style={tone(e.by)} initial={prefersReducedMotion() ? false : { y: e.by === 'L' ? -70 : e.by === 'P' ? 70 : 0, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0, transition: { duration: .1 } }} transition={{ duration: .5 }}>
          <span>{e.pos}</span><div title={e.file.name}><b>{e.file.name.split(' ')[0]}</b>{e.file.name.includes('copy') ? 'second file' : `version ${e.file.ver}`}<Squares of={e.file.blocks} /></div></motion.div>)}
      </AnimatePresence></div></div>
      {pin('P')}{lane('P')}
  </>
  const say = <p className={`fs-say ${s.tone ?? ''}`} aria-live="polite">{s.say}</p>
  const folder = <div className="fs-folder"><div><h5>What the folder shows now</h5><div className="fs-files">{[...current, s.budget].map(f => <div className="fs-card" key={f.name}><div><b>{f.name}</b>version {f.ver}</div><Squares of={f.blocks} /></div>)}</div></div>
        <div className="fs-score"><span>Edits to season-plan in the folder</span><b>{seen.size} of {s.edits + refused}</b>{lost > 0 && <span className="bad">{lost} in no current file. </span>}{waiting > 0 && `${waiting} still waiting on a device. `}{refused > 0 && <span className="bad">{refused} refused while offline. </span>}</div></div>
  return <Figure title="Two edits that began from the same version" illustrative="Invented folder, rules computed"
    caption="Reconnect the phone, then switch the rule: the same day is replayed under the new one. When the laptop’s save goes through, it does so although the position has moved, because season-plan itself has not changed."
    controls={<><Segmented label="Rule for the folder" value={policy} onChange={v => { setPlaying(false); setPolicy(v) }} options={[{ value: 'both', label: 'Keep both' }, { value: 'last', label: 'Last arrival wins' }, { value: 'refuse', label: 'Lock, no offline edits' }, { value: 'anyway', label: 'Lock, edit offline anyway' }]} />
      <div className="fs-btns">{slim && <Button primary={!s.dev.P.online} disabled={s.dev.P.online} onClick={() => act({ do: 'toggle', dev: 'P' })}>Reconnect the phone</Button>}<Button onClick={() => { setActs([]); setPlaying(true) }}><Play size={15} />Play the day</Button>{(!slim || own) && <><Button onClick={() => { setPlaying(false); setActs([]) }}><RotateCcw size={15} />Start fresh</Button><Button onClick={() => act({ do: 'budget' })}>Someone edits budget</Button></>}{slim && <Toggle label="Try your own order" checked={own} onChange={setOwn} />}</div></>}>
    <div className="fs"><div ref={ref}>
      {slim ? <>{folder}{say}{lanes}</> : <>{lanes}{say}{folder}</>}
    </div></div>
  </Figure>
}
