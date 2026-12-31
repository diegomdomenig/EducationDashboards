import { useState } from 'react'
import { Figure, Slider, Toggle } from '@/ui'
import './queues.css'

const END = 68, PX = 6, SHORT = 4
/** `quiet`: when worker 1 stops renewing. `done`: when it finishes, if ever. All seconds. */
const FATES = [
  { name: 'It dies', note: 'after 3 s', works: [[0, 3]], quiet: 3, done: Infinity },
  { name: 'It is slow', note: 'done after 45 s', works: [[0, 45]], quiet: 45, done: 45 },
  { name: 'It freezes', note: 'from 5 to 45 s', works: [[0, 5], [45, 48]], quiet: 5, done: 48 },
]
type Fate = typeof FATES[number]
function follow(f: Fate, claim: number, renew: boolean) {
  const gap = claim / 3, renewals: number[] = []
  if (renew) for (let t = gap; t < f.quiet - 1e-9; t += gap) renewals.push(t)
  let until = (renewals.at(-1) ?? 0) + claim
  if (renew && f.done < Infinity && until > f.works.at(-1)![0]) until = Infinity // awake again in time, or never quiet: it keeps the claim
  const again = until < f.done
  return { renewals, until, again, closed: again ? Math.min(until + SHORT, f.done) : f.done, twice: again && f.done < Infinity }
}
const y = (t: number) => t * PX

export function SilentWorker() {
  const [claim, setClaim] = useState(30), [renew, setRenew] = useState(false)
  const all = FATES.map(f => ({ f, ...follow(f, claim, renew) }))
  return <Figure title="Three fates that look the same to the table" illustrative="Illustrative times"
    controls={<><Slider label="Length of a claim" value={claim} min={5} max={60} step={5} format={v => `${v} s`} onChange={setClaim} /><Toggle label="Worker renews its claim while it works" checked={renew} onChange={setRenew} /></>}
    caption="Look for a claim length that makes every file once and never leaves the job lying. Then let the worker renew its claim, and see which column improves.">
    <ul className="qj-key first"><li><i className="in" />worker 1</li><li><i className="two" />worker 2</li><li><i className="file" />the file is made</li><li><i className="file bad" />made a second time</li><li><i className="frozen" />frozen</li>{renew && <li><i className="renew" />claim renewed</li>}</ul>
    <div className="qj-fates">
      <div className="axis" style={{ height: y(END) }}>{[0, 15, 30, 45, 60].map(t => <span key={t} style={{ top: y(t) }}>{t}{t === 0 && ' s'}</span>)}</div>
      {all.map(({ f, renewals, until, again, closed, twice }) => <section key={f.name} aria-label={`${f.name}: file made ${twice ? 'twice' : 'once'}`}>
        <header><b>{f.name}</b><span>{f.note}</span></header>
        <div className="lanes-h"><span><em>worker </em>1</span><span><em>the </em>table<em> says</em></span><span><em>worker </em>2</span></div>
        <div className="field" style={{ height: y(END) }}>
          {[15, 30, 45, 60].map(t => <hr key={t} style={{ top: y(t) }} />)}
          <div className="w">{f.works.map(([a, b]) => <i key={a} className="one" style={{ top: y(a), height: y(b - a) }} />)}
            {f.done === Infinity ? <em className="x" style={{ top: y(3) }}>×</em> : f.works.length > 1 && <u style={{ top: y(5), height: y(40) }} />}
            {f.done < Infinity && <em className={`file ${twice && f.done >= until + SHORT ? 'bad' : ''}`} style={{ top: y(f.done) }} title="ticket file made" />}</div>
          <div className="t">
            <i className="one" style={{ top: 0, height: y(Math.min(until, closed)) }}>{y(Math.min(until, closed)) >= 20 && <span><em>taken </em>by 1</span>}</i>
            {renewals.filter(t => t < closed).map(t => <s key={t} style={{ top: y(t) }} />)}
            {again && <i className="two" style={{ top: y(until), height: y(closed - until) }}><span style={{ lineHeight: `${y(closed - until)}px` }}><em>taken </em>by 2</span></i>}
            <i className="done" style={{ top: y(closed), height: y(END - closed) }}>{END - closed > 5 && <span>done</span>}</i>
          </div>
          <div className="w">{again && <><i className="two" style={{ top: y(until), height: y(SHORT) }} /><em className={`file ${f.done < until + SHORT ? 'bad' : ''}`} style={{ top: y(until + SHORT) }} title="ticket file made" /></>}</div>
        </div>
        <footer className={twice ? 'bad' : ''}><b>{twice ? 'Made twice' : 'Made once'}</b><span>{f.done === Infinity ? `after lying idle for ${Math.round(until - 3)} s` : twice ? 'worker 1 was still going to finish' : `finished by worker ${again ? 2 : 1}`}</span></footer>
      </section>)}
    </div>
  </Figure>
}
