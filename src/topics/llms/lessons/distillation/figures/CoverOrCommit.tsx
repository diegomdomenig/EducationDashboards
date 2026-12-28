import { useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import { RotateCcw } from 'lucide-react'
import { Button, Figure, Segmented, Slider, prefersReducedMotion, useColors, useFrameLoop, useWidth } from '@/ui'
import { DX, GRID, HI, LO, SHIFT, descend, kl, mass, start, student, teacher, type Direction } from './fit'
import './dist.css'

// Orange starts where the other one is 5 times rarer and is full at 50 times.
const FROM = Math.log(5), FULL = Math.log(50), hot = (logRatio: number) => Math.max(0, Math.min(1, (logRatio - FROM) / (FULL - FROM)))
const num = (v: number) => v < .005 && v > -.005 ? '0.00' : v.toFixed(2), pct = (v: number) => `${Math.round(100 * v)}%`

export function CoverOrCommit() {
  const [dir, setDir] = useState<Direction>('forward'), [bumps, setBumps] = useState(1), [side, setSide] = useState(-3), [gap, setGap] = useState(4.2)
  const [frame, setFrame] = useState(1e4), [playing, setPlaying] = useState(false), [box, W] = useWidth(), canvas = useRef<HTMLCanvasElement>(null), c = useColors()
  const p = useMemo(() => teacher(gap), [gap])
  const path = useMemo(() => descend(p, start(bumps === 2 ? Math.sign(side) : side, bumps), dir), [p, dir, bumps, side])
  const q = useMemo(() => student(path[Math.min(Math.floor(frame), path.length - 1)]), [path, frame])
  const replay = () => { if (prefersReducedMotion()) return setFrame(1e4); setFrame(0); setPlaying(true) }
  const loop = useFrameLoop(dt => setFrame(f => { const n = f + dt * (50 + f * .9); if (n >= path.length - 1) { setPlaying(false); return path.length - 1 } return n }), playing)
  const fwd = kl(p, q), rev = kl(q, p)

  // What to notice, stated on the drawing once the student has settled.
  const left = SHIFT - gap / 2, right = SHIFT + gap / 2, inS = mass(q, SHIFT - gap / 4, SHIFT + gap / 4), inT = mass(p, SHIFT - gap / 4, SHIFT + gap / 4)
  const valley = !playing && inS > .15 && inS > 3 * inT, onLeft = mass(q, -99, SHIFT), lost = playing ? 0 : onLeft < .03 ? -1 : onLeft > .97 ? 1 : 0

  const small = W < 560, unit = small ? 260 : 330, top = small ? 92 : 62, shore = Math.round(top + unit * .44), H = shore + Math.round(unit * .68) + 26
  useEffect(() => {
    const el = canvas.current; if (!el) return
    const r = Math.min(2, devicePixelRatio || 1); el.width = W * r; el.height = H * r
    const g = el.getContext('2d')!; g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H)
    const x = (v: number) => (v - LO) / (HI - LO) * W, at = (a: number[], v: number) => { const i = Math.max(0, Math.min(GRID.length - 1.001, (v - GRID[0]) / DX)), k = Math.floor(i); return a[k] + (i - k) * (a[k + 1] - a[k]) }
    const calmT = d3.interpolateLab(c.surface, c.s1)(.72), calmS = d3.interpolateLab(c.surface, c.s3)(.85)
    // Teacher: a solid mountain, one slice per pixel pair.
    for (let px = 0; px < W; px += 2) { const v = LO + (px + 1) / W * (HI - LO), P = at(p, v), h = Math.exp(P) * unit; if (h < .4) continue; g.fillStyle = calmT; g.fillRect(px, shore - h, 2, h); g.globalAlpha = hot(P - at(q, v)); g.fillStyle = c.s2; g.fillRect(px, shore - h, 2, h); g.globalAlpha = 1 }
    g.beginPath(); GRID.forEach((v, i) => g.lineTo(x(v), shore - Math.exp(p[i]) * unit)); g.strokeStyle = c.ink; g.lineWidth = 2; g.lineJoin = 'round'; g.stroke()
    // Student: its reflection, built from dots so that the area reads as a number of answers.
    const cell = small ? 6 : 8, cols = Math.floor(W / cell), off = (W - cols * cell) / 2
    for (let k = 0; k < cols; k++) {
      const cx = off + (k + .5) * cell, v = LO + cx / W * (HI - LO), Q = at(q, v), rows = Math.exp(Q) * unit / cell
      const heat = hot(Q - at(p, v)) * Math.min(1, rows / 3) // quiet where almost nothing is done
      for (let j = 0; j < rows; j++) {
        const f = Math.min(1, rows - j); if (f < .12) break
        g.beginPath(); g.arc(cx, shore + 6 + (j + .5) * cell, cell * .42 * Math.sqrt(f), 0, 7)
        g.fillStyle = calmS; g.fill(); if (heat) { g.globalAlpha = heat; g.fillStyle = c.s2; g.fill(); g.globalAlpha = 1 }
      }
    }
    g.fillStyle = c['ink-3']; g.fillRect(0, shore + 1, W, 1)
  }, [p, q, W, H, c, small, shore, unit])

  const pick = <T,>(set: (v: T) => void) => (v: T) => { set(v); replay() }
  const px = (v: number) => (v - LO) / (HI - LO) * W, peak = (v: number) => Math.exp(p.reduce((m, l, i) => Math.abs(GRID[i] - v) < .1 ? Math.max(m, l) : m, -99)) * unit
  const settle = (v: number) => { setGap(v); setPlaying(false); setFrame(1e4) }
  return <Figure title="The student must be wrong somewhere, and the direction decides where" illustrative="Computed in your browser on a one-dimensional toy"
    controls={<>
      <Segmented label="Train the student to minimize" value={dir} onChange={pick(setDir)} options={[{ value: 'forward', label: 'Forward KL' }, { value: 'reverse', label: 'Reverse KL' }]} />
      <Segmented label="Student starts" value={side} onChange={pick(setSide)} options={[{ value: -3, label: 'Left' }, { value: 3, label: 'Right' }]} />
      <Segmented label="Student can form" value={bumps} onChange={pick(setBumps)} options={[{ value: 1, label: 'One hill' }, { value: 2, label: 'Two hills' }]} />
      <Slider label="Distance between the peaks" value={gap} onChange={settle} min={1} max={5} step={.1} format={v => v.toFixed(1)} />
    </>}
    caption="Switch to reverse KL and watch the reflection. Then start the student on the right. Allow two hills to see what a student with enough capacity does. Last, go back to one hill and bring the peaks together.">
    <div ref={box}><div ref={loop} className="di-land" style={{ height: H }}>
      <canvas ref={canvas} style={{ height: H }} role="img" aria-label={`Teacher with two peaks above, student below. Forward KL ${num(fwd)}, reverse KL ${num(rev)}.`} />
      <div className={dir === 'forward' ? '' : 'dim'} style={{ right: 0, top: 0, textAlign: 'right' }}><b>{num(fwd)}</b><strong>Forward KL</strong><br />average over the teacher</div>
      <div className={dir === 'reverse' ? '' : 'dim'} style={{ right: 0, bottom: 0, textAlign: 'right' }}><b>{num(rev)}</b><strong>Reverse KL</strong><br />average over the student</div>
      <div style={{ left: 0, top: 0 }}><strong>Teacher</strong></div><div style={{ left: 0, bottom: 0 }}><strong>Student</strong></div>
      {valley && <div className="say" style={{ left: px(SHIFT), top: shore + 16 + unit * Math.exp(Math.max(...q)) }}><b>{pct(inS)}</b>of the student is in the valley,<br />{pct(inT)} of the teacher</div>}
      {lost !== 0 && <div className="say" style={{ left: px(lost < 0 ? left : right), bottom: H - shore + peak(lost < 0 ? left : right) + 6 }}><strong>Lost</strong><br />{lost < 0 ? '65%' : '35%'} of the teacher</div>}
    </div></div>
    <div className="di-ramp"><span>Up to 5 times rarer in the other</span><i style={{ background: 'linear-gradient(to right, var(--line-2), var(--s2))' }} /><span>50 times or more</span><Button onClick={replay}><RotateCcw size={15} />Replay the fit</Button></div>
  </Figure>
}
