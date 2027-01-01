import { useState } from 'react'
import { Figure, Segmented, useWidth } from '@/ui'
import './feed.css'

const PHOTO = 20, END = 30, DUE = 5, H = 216, TOP = 44

export function BehindThePhoto() {
  const [own, setOwn] = useState(false), [box, W] = useWidth(860), small = W < 560
  const share = own ? .8 : 1, done = PHOTO / share, school = own ? 0 : PHOTO
  const x = (s: number) => s / END * (W - 2), laneTop = TOP + H * (1 - share), due = DUE * share
  return <Figure title="The school post and the photo, by the second" illustrative
    controls={<Segmented label="Queues" value={own ? 1 : 0} onChange={v => setOwn(v === 1)} options={[{ value: 0, label: 'One for everything' }, { value: 1, label: 'Large jobs have their own' }]} />}
    caption="The full height is all the workers, a million list changes a second. Switch to two queues: the school post no longer waits, and the photo moves even further past the five-second line.">
    <div className="df-nums two">
      <div><b>{school ? `${school} s` : 'at once'}</b><span><i style={{ background: 'var(--s7)' }} />school post, 160 followers</span></div>
      <div><b>{done} s</b><span><i style={{ background: 'var(--s1)' }} />photo, until the last of 20 million followers has it</span></div>
    </div>
    <div ref={box}><svg className="df-svg" width={W} height={TOP + H + 46} role="img" aria-label={`The photo occupies ${share * 100}% of the workers from 0 to ${done} seconds. The school post is delivered ${school ? 'after 20 seconds' : 'at once'}. Posts should arrive within 5 seconds.`}>
      <rect x={0} y={TOP} width={W - 2} height={H} fill="var(--sunken)" opacity={.55} />
      <g className="df-move">
        <rect x={0} y={laneTop} width={x(DUE)} height={H * share} fill="var(--s1)" />
        <rect x={x(DUE)} y={laneTop} width={x(done) - x(DUE)} height={H * share} fill="color-mix(in oklab, var(--s1) 26%, var(--surface))" />
      </g>
      {(small ? [`${PHOTO - due} million`, 'arrive late'] : [`${PHOTO - due} million arrive late`]).map((t, i) => <text key={i} className="df-big" x={x(DUE) + 16} y={laneTop + 34 + 22 * i}>{t}</text>)}
      <text className="df-small" x={x(DUE) + 16} y={laneTop + (small ? 77 : 54)}>the photo</text>
      {own && <><line x1={0} x2={W - 2} y1={laneTop} y2={laneTop} stroke="var(--surface)" strokeWidth={3} /><text className="df-small" x={x(DUE) + 16} y={TOP + 27}>{small ? 'school post, then free' : '20% of the workers, free for small jobs'}</text></>}
      <rect className="df-move" x={own ? 0 : x(school)} y={TOP} width={6} height={own ? H * .2 - 2 : H} fill="var(--s7)" />
      {!(small && own) && <text className="df-mid" x={own ? 12 : x(school) + 14} y={own ? TOP + 27 : TOP + H / 2 + 4}>school post</text>}
      <line x1={x(DUE)} x2={x(DUE)} y1={TOP - 16} y2={TOP + H} stroke="var(--ink)" strokeWidth={1.75} />
      <text className="df-mid" x={x(DUE)} y={TOP - 24}>{small ? 'due after 5 s' : 'new posts are due after 5 seconds'}</text>
      <line x1={0} x2={W - 2} y1={TOP + H} y2={TOP + H} stroke="var(--line-2)" />
      {[0, 5, 10, 15, 20, 25, 30].map(s => <text key={s} className="df-small" x={x(s)} y={TOP + H + 20} textAnchor={s === 0 ? 'start' : s === END ? 'end' : 'middle'}>{s}</text>)}
      <text className="df-small" x={W / 2} y={TOP + H + 40} textAnchor="middle">seconds after both were posted</text>
    </svg></div>
  </Figure>
}
