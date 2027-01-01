import { useEffect, useMemo, useRef, useState } from 'react'
import { Button, Figure, prefersReducedMotion, Segmented, Toggle } from '@/ui'
import { Facts, Lanes, latest, PlayBar, statusAt, usePlay } from '../../../shared/lanes'
import { DELAY, LOOP, MODEL, scene, type Key, type Line, type Stop } from './case'
import './agent.css'

const WHAT = [{ value: 'none', label: 'Nothing' }, { value: 'workspace', label: 'Workspace, while reading' }, { value: 'loop', label: 'Loop, after the payment' }] as const
const INSIDE = ['loop', 'record', 'workspace']
type Box = { top: number; height: number }

export function CaseInterrupted() {
  const [outside, setOutside] = useState(false), [key, setKey] = useState<Key>('none'), [stop, setStop] = useState<Stop>({ what: 'loop', at: 'default' })
  const s = useMemo(() => scene(outside, key, stop), [outside, key, stop]), play = usePlay(s.run, { start: s.first + DELAY }), now = play.now, box = useRef<HTMLDivElement>(null)
  // Lanes opens at its left edge and ends at its right. Show the opening moment instead, and at the end both the crash and what loop 2 paid, where they fit.
  useEffect(() => {
    let live = true, tries = 0
    const look = () => {
      const v = box.current?.querySelector('.ln-scroll'); if (!live || !v) return
      if (play.atEnd && v.querySelector('.ln-now') && tries++ < 150) { requestAnimationFrame(look); return } // the drawing is still being uncovered
      const view = v.getBoundingClientRect(), head = v.querySelector('.ln-heads')!.getBoundingClientRect().width, line = v.querySelector('.ln-now'), behavior = prefersReducedMotion() ? 'auto' as const : 'smooth' as const
      if (!play.atEnd) { if (line) v.scrollLeft += line.getBoundingClientRect().right - view.right + 60; return }
      const words = [...v.querySelectorAll('.ln-label')], find = (t: string) => words.filter(e => e.querySelector('text')?.textContent === t).map(e => e.getBoundingClientRect())
      const lost = find('lost')[0], pays = find('refund £90').at(-1); if (!pays) return
      const from = (lost ?? pays).left - 30, to = pays.right + 12, room = view.width - head
      v.scrollTo({ left: v.scrollLeft + (to - from <= room ? from - view.left - head : to - view.right), behavior })
    }
    document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(look)))
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, play.atEnd])
  // The frames that show what shares a container, measured from the lanes' headings
  const [at, setAt] = useState<Box[]>([])
  useEffect(() => {
    const inner = box.current?.querySelector('.ln-in'); if (!inner) return
    const measure = () => { const heads = [...inner.querySelectorAll<HTMLElement>('.ln-head')].slice(1, 4).map(h => ({ y: parseFloat(h.style.top), half: Math.max(22, h.offsetHeight / 2 + 3) })); setAt(heads.map(h => ({ top: h.y - h.half, height: h.half * 2 }))) }
    measure(); const o = new MutationObserver(measure), z = new ResizeObserver(measure)
    o.observe(inner, { attributes: true, attributeFilter: ['style'], subtree: true }); z.observe(inner)
    return () => { o.disconnect(); z.disconnect() }
  }, [s])
  const status = INSIDE.map(l => statusAt(s.run, l, now)), crashed = s.lines.some(l => l.gone <= now), last = at[2]
  const frames = at.length < 3 ? [] : outside ? at.map((b, i) => ({ ...b, down: status[i] === 'crashed', name: '' })) : [{ top: at[0].top + at[0].height / 2 - 20, height: last.top + last.height - at[0].top - at[0].height / 2 + 26, down: status[0] === 'crashed', name: status[0] === 'crashed' ? 'One container, lost' : crashed ? 'A new container' : 'One container' }]

  const shown = s.lines.filter(l => l.at <= now && (l.gone === Infinity || l.gone > now)), ghosts = s.lines.filter(l => l.gone <= now && l.at <= now), gone = !shown.length && ghosts.length > 0, list: Line[] = gone ? ghosts : shown
  const paid = latest(s.paid, now)!.n, asked = latest(s.asked, now)!.n, done = s.replied <= now, first = new Set<number>(), asks = s.asks.filter(x => x.at <= now); let twice = 0
  for (const l of s.lines) if (l.kind === 'decision' && l.at <= now && l.step !== 4) { if (first.has(l.step)) twice++; first.add(l.step) }
  const custom = stop.what !== 'none' && stop.at !== 'default', after = stop.what === 'loop' && play.time >= (stop.at === 'default' ? s.first + DELAY : stop.at), can = !play.atEnd && !play.atStart && !after
  return <Figure title="Case 611, interrupted" illustrative="Computed; only the order of events counts"
    caption="Play on to see what the second loop does. Then move the record outside and try each key: which decisions are asked for again, and how much is paid? At any other moment, you can stop the loop yourself."
    controls={<div className="ag-controls"><Toggle label="Record outside the container" checked={outside} onChange={setOutside} />
      <Segmented label="Idempotency key for the refund" value={key} onChange={setKey} options={[{ value: 'none', label: 'None' }, { value: 'model', label: 'Written by the model' }, { value: 'order', label: 'Made from the order' }]} />
      <Segmented<string> label="What stops" value={custom ? '' : stop.what} onChange={v => setStop(v === 'none' ? { what: 'none' } : { what: v as 'loop', at: 'default' })} options={WHAT} /></div>}>
    <div className="ag-lanes" ref={box}><Lanes run={s.run} play={play} />{frames.map((f, i) => <div key={i} className="ag-frame" data-down={f.down || undefined} style={{ top: f.top, height: f.height }}>{f.name && <span>{f.name}</span>}</div>)}</div>
    <PlayBar play={play} idle="Case 611 is waiting. Nothing has been done yet." />
    <div className="ag-now">{can ? <Button onClick={() => { const t = play.time + .01; setStop({ what: 'loop', at: t }); play.playFrom(t) }}>Stop the loop at this moment</Button> : <span>{play.atStart ? 'Once the case is under way, you can stop the loop at any moment.' : 'To stop the loop at another moment, step back to it.'}</span>}</div>
    <div className="ag-under">
      <section className="ag-record" aria-label="What the record says"><h5>{gone ? 'Lost with the container' : 'What the record says'}</h5>
        <ol data-gone={gone || undefined}>{list.map((l, i) => <li key={`${l.loop}-${i}`} data-kind={l.kind} data-reused={(l.reused < Infinity && l.reused <= now) || undefined}><i>{l.loop}</i><span>{l.kind}</span><b>{l.text}</b></li>)}
          {!list.length && <li className="none">Empty.</li>}</ol>
        <p><i>1</i> number of the loop{shown.some(l => l.reused < Infinity && l.reused <= now) && '. Pale lines were read and reused by loop 2'}</p></section>
      <div className="ag-side">
        <section className="ag-asks" data-bad={paid > 1 || undefined}><h5>Money sent <b>£{paid * 90}</b></h5>
          <ol>{[0, 1].map(i => { const x = asks[i]; return x ? <li key={i} data-bad={(x.paid && i > 0) || undefined}><i>{x.loop}</i><span>{x.key ? `key “${x.key}”` : 'no key'}</span><b>{x.paid ? '£90' : '£0, already done'}</b></li> : <li key={i} className="none">{i ? '\u00a0' : 'No request yet'}</li> })}</ol></section>
        <Facts items={[
          { label: 'Decisions asked of the model', value: String(asked), note: twice ? `${twice} of them a second time` : 'none of them twice', tone: MODEL },
          { label: 'The customer', value: done ? 'Has an answer' : 'Is waiting', tone: LOOP }]} />
      </div>
    </div>
  </Figure>
}
