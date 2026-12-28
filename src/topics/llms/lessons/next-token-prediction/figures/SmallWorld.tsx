import { useMemo, useState } from 'react'
import { Button, Figure, Slider, Toggle, rng } from '@/ui'
import { shade } from './shared'

const NOUNS = ['gate', 'barn', 'dog', 'field', 'jug', 'stone', 'tree', 'coat', 'pond', 'cart', 'loaf', 'bell'], COLORS = ['red', 'green', 'blue', 'white']
const CODE = Math.log2(10), HUE = 2
// The predictor is told whether the code will be asked for, so that choice is free and the floor does not depend on it.
/** Entropy of the 12 words when the speaker is unknown: a sum over the number of times "big" appears. */
const WORDS = (() => { let h = 0, c = 1; for (let k = 0; k <= 12; k++) { const p = .5 * .8 ** k * .2 ** (12 - k) + .5 * .2 ** k * .8 ** (12 - k); h -= c * p * Math.log2(p); c = c * (12 - k) / (k + 1) } return h })()
const FLOOR = CODE + HUE + WORDS, SPEAKER = 12 - WORDS, MAX = FLOOR + CODE + SPEAKER

const SEED = 13
function sample(seed: number) {
  const r = rng(seed), code = Math.floor(r() * 10), color = COLORS[Math.floor(r() * 4)], fan = r() < .5 ? .8 : .2
  return { code, color, words: NOUNS.map(() => r() < fan), u: r() }
}
const Priced = ({ text, bits }: { text: string; bits: number }) => <span className="c"><b style={shade(bits, CODE)}>{text}</b><small>{bits.toFixed(2)}</small></span>

export function SmallWorld() {
  const [code, setCode] = useState(false), [speaker, setSpeaker] = useState(true), [color, setColor] = useState(false), [f, setF] = useState(.5), [seed, setSeed] = useState(SEED)
  const s = useMemo(() => sample(seed), [seed]), asks = s.u < f
  // Posterior over the two speakers, updated after each word; the prediction averages over it.
  let a = .5, b = .5
  const costs = s.words.map(big => {
    if (!speaker) return 1
    const p = (a * (big ? .8 : .2) + b * (big ? .2 : .8)) / (a + b); a *= big ? .8 : .2; b *= big ? .2 : .8; return -Math.log2(p)
  })
  const rows = [
    { key: 'code', c: 'var(--s2)', on: code, set: setCode, label: 'Tracks the code', worth: f * CODE, text: `Needed again in ${Math.round(100 * f)}% of passages.` },
    { key: 'speaker', c: 'var(--s7)', on: speaker, set: setSpeaker, label: 'Tracks the speaker', worth: SPEAKER, text: 'Never named, but each “big” or “large” is a clue.' },
    { key: 'color', c: 'var(--s3)', on: color, set: setColor, label: 'Tracks the colour', worth: 0, text: 'Stated once and never used again.' },
  ]
  const error = rows.reduce((a, r) => a + (r.on ? 0 : r.worth), 0), saved = (c: string) => `repeating-linear-gradient(135deg, ${c} 0 1.5px, transparent 1.5px 6px)`
  return <Figure title="What it costs to ignore something" illustrative="Exact calculation on an invented source"
    controls={<Slider label="How often the code is needed again" value={f} onChange={setF} min={0} max={1} step={.05} format={v => `${Math.round(100 * v)}%`} />}
    caption="Switch each fact on and off and watch the bar. Then lower the slider until the code hardly ever returns. The bar averages over all passages, so a new passage does not move it.">
    <div className="ntp-total"><span><b>{(FLOOR + error).toFixed(2)}</b> bits per passage, on average</span><span className="ntp-key"><i className="ntp-sw hatch" />saved by tracking</span></div>
    <div className="ntp-stack" role="img" aria-label={`Floor ${FLOOR.toFixed(2)} bits, model error ${error.toFixed(2)} bits`}><i style={{ width: `${100 * FLOOR / MAX}%`, background: 'var(--neutral)' }} />{rows.map(r => r.worth > 0 && <i key={r.key} style={{ width: `${100 * r.worth / MAX}%`, background: r.on ? saved(r.c) : r.c, boxShadow: r.on ? `inset 0 0 0 1.5px ${r.c}` : undefined }} />)}</div>
    <p className="ntp-floor">Floor: {FLOOR.toFixed(2)} bits of real uncertainty, which every predictor pays</p>
    <div className="ntp-facts">{rows.map(r => <div key={r.key} style={{ borderColor: r.c }}><Toggle label={r.label} checked={r.on} onChange={r.set} /><strong className={r.on || !r.worth ? 'off' : ''}>{!r.worth ? '0.00 either way' : `${r.on ? 'saves' : 'costs'} ${r.worth.toFixed(2)}`}</strong><p>{r.text}</p></div>)}</div>
    <div className="ntp-one"><div className="ntp-row"><span>One passage, with the bits paid for each uncertain word</span><Button onClick={() => setSeed(seed + 1)}>New passage</Button></div>
    <div className="ntp-pass"><span>The code is</span><Priced text={String(s.code)} bits={CODE} /><span>and the box is</span><Priced text={s.color} bits={HUE} /><span className="pt">.</span><span>The speaker saw</span>
      {s.words.map((big, i) => [<span key={`a${i}`}>a</span>, <Priced key={i} text={big ? 'big' : 'large'} bits={costs[i]} />, <span key={`n${i}`}>{NOUNS[i]}{i < 11 ? ',' : '.'}</span>])}
      {asks ? <><span>The code again:</span><Priced text={String(s.code)} bits={code ? 0 : CODE} /></> : <span>That is all.</span>}</div></div>
  </Figure>
}
