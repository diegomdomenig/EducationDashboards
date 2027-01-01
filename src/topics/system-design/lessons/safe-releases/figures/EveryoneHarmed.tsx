import { useEffect, useMemo, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { Button, Figure, prefersReducedMotion, Slider, useColors, useFrameLoop, useWidth } from '@/ui'
import { SERVERS, VISITS } from './release'
import './releases.css'

const FAULT = .2, SPAN = 5, SECONDS = 4
const people = (share: number, minutes: number) => Math.round(VISITS * share * minutes * FAULT)
const say = (n: number) => n.toLocaleString('en-US')
/** Exactly n dots, spread evenly over a rectangle that starts at the bottom left. */
function grid(n: number, w: number, h: number) {
  const rows = Math.max(1, Math.round(Math.sqrt(n * h / w))), out: [number, number][] = []
  for (let r = 0, left = n; r < rows; r++) { const k = Math.round(left / (rows - r)); left -= k; for (let i = 0; i < k; i++) out.push([(i + .5) * w / k, (r + .5) * h / rows]) }
  return out
}

export function EveryoneHarmed() {
  const [percent, setPercent] = useState(1), [minutes, setMinutes] = useState(3), [time, setTime] = useState(SPAN), [playing, setPlaying] = useState(false)
  const [box, W] = useWidth(), canvas = useRef<HTMLCanvasElement>(null), c = useColors(), small = W < 560
  const M = { l: small ? 42 : 52, r: 10, t: 36, b: 48 }, H = small ? 354 : 424, w = W - M.l - M.r, h = H - M.t - M.b
  const share = percent / 100, end = w * minutes / SPAN, harmed = people(share, minutes), wall = people(1, minutes), soFar = Math.min(time, minutes), harmedNow = people(share, soFar), wallNow = people(1, soFar)
  const loop = useFrameLoop(dt => { const next = time + dt * SPAN / SECONDS; if (next >= SPAN) { setTime(SPAN); setPlaying(false) } else setTime(next) }, playing)
  const dots = useMemo(() => ({ own: grid(harmed, end, Math.max(h * share, 3)), all: grid(wall, end, h) }), [harmed, wall, end, h, share])
  const change = (f: () => void) => { f(); setPlaying(false); setTime(SPAN) }
  useEffect(() => {
    const el = canvas.current!, k = devicePixelRatio || 1, g = el.getContext('2d')!
    el.width = W * k; el.height = H * k; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.translate(M.l, M.t)
    const now = w * time / SPAN, pitch = Math.sqrt(w * h / people(1, SPAN)), r = Math.max(.8, pitch * .36)
    const draw = (list: [number, number][], size: number, limit: number) => { g.beginPath(); for (const [x, y] of list) if (x <= limit) { g.moveTo(x + size, h - y); g.arc(x, h - y, size, 0, 7) } g.fill() }
    g.fillStyle = c['ink-3']; g.globalAlpha = .45; draw(dots.all, r * .8, now)
    g.globalAlpha = 1; g.fillStyle = c.surface; g.fillRect(0, h - Math.max(h * share, 4) - 1, Math.min(now, end), Math.max(h * share, 4) + 1)
    g.fillStyle = c.bad; draw(dots.own, Math.max(r, percent < 3 ? 2.1 : 0), now)
    if (time < SPAN) { g.fillStyle = c.ink; g.fillRect(now - .75, 0, 1.5, h) }
  }, [dots, W, H, time, c])
  const fresh = Math.max(1, Math.round(SERVERS * share)), back = time >= minutes && time < SPAN
  return <Figure title="Every dot is a person who met the fault" illustrative
    controls={<><div className="sr-wide"><Slider label="Visits sent to the new version" value={percent} min={1} max={100} onChange={v => change(() => setPercent(v))} format={v => `${v}%`} /></div>
      <div className="sr-wide"><Slider label="Until the old version is back" value={minutes} min={1} max={SPAN} step={.5} onChange={v => change(() => setMinutes(v))} format={v => `${v} min`} /></div>
      <Button onClick={() => { if (playing) setPlaying(false); else if (prefersReducedMotion()) setTime(SPAN); else { if (time >= SPAN) setTime(0); setPlaying(true) } }}>{playing ? <Pause size={15} /> : <Play size={15} />}{playing ? 'Pause' : 'Play the five minutes'}</Button></>}
    caption="Red dots are the people harmed by this release, at first one thin row. Grey dots are those whom a release to everyone would have added. Play it, then widen the group and lengthen the time.">
    <div ref={loop}>
      <div className="sr-count" aria-live={playing ? 'off' : 'polite'}><div><b className="bad" style={{ minWidth: `${say(harmed).length}ch` }}>{say(harmedNow)}</b><span>{harmed === 1 ? 'person' : 'people'} harmed by this release</span></div><div><b style={{ minWidth: `${say(wall).length}ch` }}>{say(wallNow)}</b><span>if everyone had got it at once</span></div></div>
      <div className="sr-fleet" role="img" aria-label={`${fresh} of ${SERVERS} servers run the new version`}>{[0, 1, 2].map(b => <div key={b}><span>Building {'ABC'[b]}</span><div>{Array.from({ length: 28 }, (_, i) => <i key={i} className={b * 28 + i < fresh && !back ? 'new' : ''} />)}</div></div>)}</div>
      <p className="sr-fleetkey"><i className="new" />{back ? 'The old version is back on all 84 servers' : `${fresh} of ${SERVERS} servers ${fresh === 1 ? 'runs' : 'run'} the new version`}</p>
      <div ref={box} className="sr-area" style={{ height: H }}><canvas ref={canvas} style={{ width: W, height: H }} aria-hidden />
        <svg width={W} height={H} role="img" aria-label={`Share of visits against time. ${say(harmed)} red dots fill ${percent}% of the height for ${minutes} minutes. ${say(wall)} would fill the full height.`}><g transform={`translate(${M.l},${M.t})`}>
          <line x2={w} y1={h} y2={h} className="sr-axis" />
          <text className="axis-label" x={-M.l + 2} y={-18}>Share of visits on the new version</text>
          {[0, 25, 50, 75, 100].map(v => <text key={v} className="tick" x={-9} y={h * (1 - v / 100) + 4} textAnchor="end">{v}%</text>)}
          {[0, 1, 2, 3, 4, 5].map(v => <text key={v} className="tick" x={w * v / SPAN} y={h + 19} textAnchor={v === SPAN ? 'end' : 'middle'}>{v}</text>)}
          <text className="axis-label" x={w / 2} y={h + 42} textAnchor="middle">Minutes since the release</text>
          <line x1={end} x2={end} y2={h} className="sr-end" />
          {minutes < 4 && <><text className="mark-label" x={end + 10} y={16}>{small ? 'old version' : 'the old version is back'}</text><text className="sr-note" x={end + 10} y={35}>{small ? 'is back' : 'nobody else is harmed'}</text></>}
        </g></svg></div>
      <p className="sr-under">The fault breaks one visit in five.</p>
    </div>
  </Figure>
}
