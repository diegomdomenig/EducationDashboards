import { useState } from 'react'
import { Figure, Segmented, Slider } from '@/ui'
import { N2, outcomes, told, TRIP, type Promise_, type Route } from './reads'
import './consistency.css'

const MEANS: Record<Promise_, string> = {
  none: 'Any copy may answer with whatever it has.',
  own: 'A person’s reads include what that person changed.',
  back: 'A person is never shown an earlier state than one they have seen.',
  one: 'Once a sale is confirmed, every later read by anyone includes it.',
}
export function WhatPromisesCost() {
  const [promise, setPromise] = useState<Promise_>('own'), [route, setRoute] = useState<Route>('wait'), [n3, setN3] = useState(900)
  const rows = outcomes(promise, route, n3), end = 1650, x = (t: number) => `${100 * t / end}%`, step = 250
  const wait = rows.reduce((a, r) => a + r.done - r.read.at, 0), fixed = rows.filter(r => r.forbidden).length, still = rows.filter(r => !r.sold).length
  return <Figure title="What each promise changes, and what it charges" illustrative="Computed; illustrative times"
    caption="Start at None and go through the promises one by one. Watch which answers change and which reads have to wait. Then send those reads to the leader, 50 ms away, and make N3 slower."
    controls={<><Segmented label="Promise" value={promise} onChange={setPromise} options={[{ value: 'none', label: 'None' }, { value: 'own', label: 'Your own writes' }, { value: 'back', label: 'Never backwards' }, { value: 'one', label: 'One copy' }]} />
      <Segmented label="A read that cannot be answered yet" value={route} onChange={setRoute} options={[{ value: 'wait', label: 'waits at its copy' }, { value: 'leader', label: 'goes to the leader' }]} />
      <Slider label="N3 is late by" value={n3} min={100} max={1500} step={50} onChange={setN3} format={v => `${v} ms`} /></>}>
    <p className="wc-means">{MEANS[promise]}</p>
    <div className="wc">
      {rows.map(({ read: r, before, sold, done, asks, forbidden, by }) => {
        const lag = r.copy === 'N2' ? N2 : n3, w = done - r.at, q = asks ? TRIP : 0
        return <div className="wc-row" key={r.id}>
          <div className="wc-who"><b>{r.who}, {r.at} ms</b><span>asks {r.copy}</span></div>
          <div className="wc-track">
            <i className="wc-old" style={{ width: x(lag) }}>{lag >= 250 && <span>free</span>}</i><i className="wc-new" style={{ left: x(lag) }}>{end - lag >= 250 && <span>sold</span>}</i>
            {q > 0 && <i className="wc-ask" style={{ left: x(r.at), width: x(q) }} />}
            {w > q && <i className={by === 'N1' ? 'wc-ask' : 'wc-wait'} style={{ left: x(r.at + q), width: x(w - q) }} />}
            <i className="wc-asked" style={{ left: x(r.at) }} />
            <i className="wc-dot" data-sold={sold} style={{ left: x(done) }} />
          </div>
          <div className="wc-got"><b>{forbidden && <s>{told(r.who, before)}</s>} {told(r.who, sold)}</b><span>{w ? `${w} ms later${by === 'N1' ? ', from N1' : ''}` : 'at once'}</span></div>
        </div>
      })}
      <div className="wc-row wc-axis" aria-hidden><div /><div className="wc-ticks">{Array.from({ length: Math.floor(end / step) + 1 }, (_, i) => <span key={i} style={{ left: x(i * step) }}>{i * step}{i ? '' : ' ms'}</span>)}</div><div /></div>
    </div>
    <ul className="wc-key"><li><i className="wc-asked" />asked</li><li><i className="wc-wait" />waiting for the copy to catch up</li><li><i className="wc-ask" />round trip to the leader</li><li><i className="wc-dot" />answered, sale missing</li><li><i className="wc-dot" data-sold />answered, sale included</li></ul>
    <p className="wc-sum">{fixed + still ? <span>Answers put right <b>{fixed} of {fixed + still}</b></span> : <span>No answer was out of date</span>}<span>Waiting added <b>{wait} ms</b></span></p>
  </Figure>
}
