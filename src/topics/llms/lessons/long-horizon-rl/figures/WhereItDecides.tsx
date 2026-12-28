import { useState } from 'react'
import { Figure, useWidth } from '@/ui'
import './horizon.css'

/** Written for the lesson. Each piece is one token (roughly); a trailing |p gives its probability, .998 if absent. */
const P = .998
type Turn = { who: string; env?: string; toks?: string }
const TURNS: Turn[] = [
  { who: 'Model', toks: 'Not|.42~ this|.88~ case|.93~.|.95~ I|.66~ will|.9~ run|.64~ the|.96~ reported|.58~ one|.94~.|.99~\n~run|.96~:~ python|.9~ -|.99~c~ "~from|.86~ div~isors~ import~ *|.9~;~ print~(~count~_~div~isors~(~36|.97~))~"' },
  { who: 'Tool output', env: '10' },
  { who: 'Model', toks: '36|.6~ is|.95~ a|.97~ square|.55~,|.92~ so|.86~ the|.9~ loop|.68~ reaches|.75~ i|.94~ =~ 6~ and|.95~ counts|.85~ it|.96~ twice|.98~.|.98~\n~Stopping|.42~ before|.72~ the|.98~ root|.88~ fixes|.74~ that|.92~.~\n~edit|.96~:~ while~ i~ *~ i~ <|.93~ n~:' },
  { who: 'Tool output', env: 'OK. 1 replacement in divisors.py' },
  { who: 'Model', toks: 'This|.55~ should|.95~ now|.88~ print|.82~ 9|.98~.~\n~run|.97~:~ python~ -~c~ "~from~ div~isors~ import~ *~;~ print~(~count~_~div~isors~(~36~))~"' },
  { who: 'Tool output', env: '8' },
]
const parsed = TURNS.map(t => t.toks?.split('~').map(s => { const [text, p] = s.split('|'); return { text, p: p ? +p : P } }))
const all = parsed.flatMap(t => t ?? []).filter(t => t.text.trim()), weigh = (p: number) => 4 * p * (1 - p)
const count = all.length, worth = all.reduce((a, t) => a + weigh(t.p), 0), open = all.filter(t => t.p < .8).length

type At = { i: number; text: string; p: number; x: number; y: number }

export function WhereItDecides() {
  const [at, setAt] = useState<At | null>(null), [box, W] = useWidth()
  const show = (e: React.SyntheticEvent<HTMLElement>, i: number, t: { text: string; p: number }) => {
    const r = e.currentTarget.getClientRects()[0], o = e.currentTarget.closest('.lh-script')!.getBoundingClientRect()
    setAt({ i, ...t, x: r.left - o.left + r.width / 2, y: r.bottom - o.top })
  }
  let n = 0
  return <Figure title="A few words carry the decisions" illustrative="Probabilities written for this example"
    caption="Point at or tap a token to see its probability. Compare *Stopping* with the long commands, which hold almost no choices.">
    <div className="lh-ramp">certain<i />open choice</div>
    <div ref={box} className="lh-script">
      {TURNS.map((t, i) => <div className="lh-turn" key={i}><span>{t.who}{t.env && <><br />not trained on</>}</span>
        <p className="lh-text">{t.env ? <span className="env">{t.env}</span> : parsed[i]!.map((k, j) => {
          if (k.text === '\n') return <br key={j} />
          const id = n++, token = <button type="button" key={j} className={at?.i === id ? 'on' : ''} style={{ ['--u' as string]: `${85 * weigh(k.p)}%` }} aria-label={`${k.text.trim()}, probability ${k.p}`}
            onPointerEnter={e => show(e, id, k)} onClick={e => show(e, id, k)} onFocus={e => show(e, id, k)} onPointerLeave={e => { if (e.pointerType === 'mouse') setAt(null) }} onBlur={() => setAt(null)}>{k.text}</button>
          return k.text === 'Stopping' ? <span className="lh-key-token" key={j}><em>commits to the wrong repair, 42%</em>{token}</span> : token
        })}</p></div>)}
      {at && <div className="tip" role="status" style={{ left: Math.max(0, Math.min(W - 230, at.x - 115)), top: at.y + 7 }}><b>{at.p === P ? 'Over 99%' : `${Math.round(100 * at.p)}%`} probable</b><span>Noise of {weigh(at.p) < .01 ? 'under 0.01' : weigh(at.p).toFixed(2)} fifty-fifty choices</span></div>}
    </div>
    <p className="lh-read"><b>{count} tokens</b> written by the model. {open} had a probability below 80%. Together they add as much noise as <b>{Math.round(worth)} fifty-fifty choices</b>.</p>
  </Figure>
}
