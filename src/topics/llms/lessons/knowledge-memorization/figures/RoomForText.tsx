import { useEffect, useMemo, useRef, useState } from 'react'
import { Figure, Segmented, Slider, compact, rng, useColors, useWidth } from '@/ui'
import './km.css'

const CAPACITY = 3.6, SURPRISE = 2.3 // bits per parameter; bits per token (Olmo 3 32B's final training loss, 1.59 nats)
const MODELS = [{ name: 'Llama 3.1 8B', p: 8e9, t: 15e12 }, { name: 'Olmo 3 32B', p: 32e9, t: 5.5e12 }, { name: 'Llama 3.1 405B', p: 405e9, t: 15.6e12 }]
const LINE = 13, MIN = 10, MAX = 14
const bytes = (bits: number) => { const b = bits / 8; return b >= 1e12 ? `${(b / 1e12).toPrecision(3)} TB` : `${(b / 1e9).toPrecision(3)} GB` }
const percent = (v: number) => v > .1 ? `${(100 * v).toFixed(0)}%` : `${(100 * v).toPrecision(2)}%`

export function RoomForText() {
  const [m, setM] = useState(1), [log, setLog] = useState(Math.log10(MODELS[1].t)), [ref, w] = useWidth(), canvas = useRef<HTMLCanvasElement>(null), c = useColors()
  const model = MODELS[m], real = Math.log10(model.t), tokens = 10 ** log, text = tokens * SURPRISE, room = model.p * CAPACITY, share = room / text, fits = share >= 1, h = w < 560 ? 330 : 410
  // A page of word-shaped marks. The total ink length stands for the larger of text and room; the blue part is the text that the weights hold.
  const page = useMemo(() => {
    const r = rng(7), words: [number, number, number][] = []; let total = 0
    for (let y = 0; y + 7 <= h; y += LINE) for (let x = 0; x < w;) { const l = Math.min(w - x, 7 + Math.floor(r() * 27)); if (l > 3) { words.push([x, y, l]); total += l } x += l + 5 }
    return { words, total }
  }, [w, h])
  useEffect(() => {
    const el = canvas.current!, k = devicePixelRatio || 1; el.width = w * k; el.height = h * k
    const g = el.getContext('2d')!; g.scale(k, k); g.strokeStyle = c['ink-3']; g.lineWidth = 1
    let left = Math.min(share, 1 / share) * page.total
    for (const [x, y, l] of page.words) {
      const on = Math.min(l, left), rest = l - on; left -= on
      if (rest > 0) { if (!fits) { g.fillStyle = c['line-2']; g.fillRect(x + on, y + 1, rest, 5) } else if (rest > 2) g.strokeRect(x + on + .5, y + .5, rest - 1, 6) }
      if (on > 0) { g.fillStyle = c.s1; g.fillRect(x, y, Math.max(on, 1.5), 7) }
    }
  }, [page, share, fits, w, h, c])
  return <Figure title="A training set, and the part of it the weights could hold" illustrative="Estimate"
    controls={<><Segmented label="Model" value={m} onChange={v => { setM(v); setLog(Math.log10(MODELS[v].t)) }} options={MODELS.map((x, i) => ({ value: i, label: x.name }))} />
      <div className="km-slide"><Slider label="Tokens it reads" value={log} onChange={setLog} min={MIN} max={MAX} step={.01} format={v => compact(10 ** v)} />
        <button type="button" onClick={() => setLog(real)} style={{ left: `calc(9px + (100% - 18px) * ${(real - MIN) / (MAX - MIN)})` }} aria-label={`Back to the ${compact(model.t)} tokens it really read`}>really read {compact(model.t)}</button></div></>}
    caption="The page is the text at 2.3 bits per token, Olmo's final loss, used here for all three models. The blue marks are what fits at 3.6 bits per parameter. Drag the token count down until everything fits, and see how far that is from what the model really read.">
    <div className="km-read km-room"><div><b>{bytes(text)}</b><span><i className={fits ? 'blue' : 'grey'} />{fits ? 'the text, all of it held' : 'the text'}</span></div><div><b>{bytes(room)}</b><span><i className={fits ? 'open' : 'blue'} />{fits ? `room, ${percent(1 - 1 / share)} spare` : 'room in the weights'}</span></div>
      <div><b>{fits ? 'It all fits' : percent(share)}</b><span>{fits ? `at 1/${Math.round(model.t / tokens).toLocaleString('en-US')} of what it really read` : 'of the text would fit'}</span></div></div>
    <div ref={ref}><canvas ref={canvas} className="km-canvas" style={{ height: h }} role="img" aria-label={fits ? `${bytes(text)} of text fits in ${bytes(room)} of room` : `A page of ${bytes(text)} of text in which ${percent(share)} is coloured as fitting in the weights`} /></div>
  </Figure>
}
