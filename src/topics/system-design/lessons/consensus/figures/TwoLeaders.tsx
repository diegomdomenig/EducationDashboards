import { useEffect, useMemo, useRef, useState } from 'react'
import { Button, Figure, Segmented } from '@/ui'
import { Facts, Lanes, latest, PlayBar, usePlay } from '../../../shared/lanes'
import { scene, termTone, type Fault, type Setup } from './group'
import './consensus.css'

const IDLE: Record<Fault, string> = {
  cut: 'N1 leads term 7. All five logs end at entry 512.', freeze: 'N1 leads term 7. All five logs end at entry 512.',
  crash2: 'N1 leads term 7. Its link to N4 and N5 is about to lose messages.', crash3: 'N1 leads term 7. All five logs end at entry 512.',
}

/** The waiting times that the text describes. Every scenario opens on them. */
const FIRST = 802

export function TwoLeaders() {
  const [setup, setSetup] = useState<Setup>({ fault: 'cut', below: 2, seed: FIRST }), s = useMemo(() => scene(setup), [setup])
  const play = usePlay(s.run, { start: s.key }), f = latest(s.facts, play.now) ?? s.facts[0], box = useRef<HTMLDivElement>(null)
  const change = (c: Partial<Setup>) => { const next = { ...setup, seed: FIRST, ...c }; setSetup(next); play.goTo(scene(next).key) }
  // Lanes opens at the left edge. Bring the moment shown into view, at first and whenever another story begins.
  useEffect(() => {
    let live = true
    document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
      const view = box.current?.querySelector('.ln-scroll'), now = view?.querySelector('.ln-now'), heads = view?.querySelector('.ln-heads')
      if (!live || !view || !now || !heads) return
      const at = now.getBoundingClientRect().right - view.getBoundingClientRect().left + view.scrollLeft
      view.scrollLeft = Math.max(0, at - view.clientWidth + 130) // room for the label of the last message
    })))
    return () => { live = false }
  }, [s])
  return <Figure title="Try to sell seat 14C twice" illustrative="Simulated in your browser"
    caption="Choose a fault and step through it. Two machines can believe that they lead. No choice, and no roll of the waiting times, makes two of them able to confirm."
    controls={<>
      <Segmented label="What goes wrong" value={setup.fault} onChange={fault => change({ fault })} options={[{ value: 'cut', label: 'Network cut' }, { value: 'freeze', label: 'N1 freezes' }, { value: 'crash2', label: 'Two crash' }, { value: 'crash3', label: 'Three crash' }]} />
      {setup.fault === 'cut' && <Segmented label="Cut below" value={setup.below} onChange={below => change({ below })} options={([1, 2, 3, 4] as const).map(value => ({ value, label: `N${value}` }))} />}
      <Button className="cs-roll" onClick={() => change({ seed: setup.seed + 1 })}>Other waiting times</Button>
    </>}>
    <div className="cs-key"><span><i className="solid" />settled entry</span><span><i className="hollow" />not settled, may be dropped</span><span className="terms">Term {s.terms.map(t => <b key={t} style={{ ['--c' as string]: termTone(t) }}>{t}</b>)}</span>
      <button type="button" className="cs-first" style={{ visibility: setup.seed === FIRST ? 'hidden' : undefined }} onClick={() => change({})}>First waiting times</button></div>
    <div ref={box} className="cs-lanes"><Lanes run={s.run} play={play} /></div>
    <div className="cs-two"><PlayBar play={play} idle={IDLE[setup.fault]} /></div>
    <Facts items={[
      { label: 'Believe that they lead', value: f.leaders.join(', ') || 'nobody' },
      { label: 'Can confirm a purchase', value: f.able ?? 'nobody' },
      { label: '14C has been confirmed to', value: f.sold.join(' and ') || 'nobody yet', tone: 'var(--accent)', strong: true },
      { label: 'Time with nobody able to confirm', value: `${f.gap} ms` },
    ]} />
  </Figure>
}
