import { useEffect, useState } from 'react'
import { Button, Figure, Legend, Player, Toggle } from '@/ui'
import { SENTENCE } from './shared'
import './ars.css'

const N = 8, T = SENTENCE.slice(0, N + 1)
/** Row = the position that predicts, column = a position it reads. `made` rows exist so far; `fresh` marks the row computed in this pass. */
function Grid({ made, mask, fresh, label }: { made: number; mask: boolean; fresh?: number; label: string }) {
  return <div className="ars-grid" role="img" aria-label={label}>
    <span />{T.slice(0, N).map((t, c) => <span key={c} className={`h ${c > made - 1 ? 'hide' : ''}`}>{t}</span>)}<span />
    {T.slice(0, N).map((t, r) => { const on = r < made; return [<span key={`l${r}`} className={`l ${on ? '' : 'hide'}`}>{t}</span>,
      ...T.slice(0, N).map((_, c) => <i key={`${r}-${c}`} className={`c ${!on ? '' : c <= r ? fresh === undefined || fresh === r ? 'new' : 'read' : mask ? '' : c === r + 1 ? 'leak' : 'ahead'}`} />),
      <span key={`t${r}`} className={`t ${on ? '' : 'hide'}`}>→ {T[r + 1]}</span>] })}
  </div>
}

export function MaskPasses() {
  const [pass, setPass] = useState(3), [playing, setPlaying] = useState(false), [mask, setMask] = useState(true)
  useEffect(() => { if (!playing) return; const id = setInterval(() => setPass(p => Math.min(N, p + 1)), 750); return () => clearInterval(id) }, [playing])
  useEffect(() => { if (pass === N) setPlaying(false) }, [pass])
  return <Figure title="Training fills the triangle in one pass, writing fills it row by row" illustrative="Schematic"
    caption="Each row is a position, its filled cells are what it reads, and the word on the right is what it must predict. Step through the passes. Then switch the mask off and find where each answer leaks into its own row.">
    <div className="ars-legend"><Legend items={[{ label: 'computed in this pass', color: 'var(--accent)' }, { label: 'computed in an earlier pass', color: 'color-mix(in oklab, var(--accent) 30%, var(--surface))' }]} />
      <div style={{ visibility: mask ? 'hidden' : 'visible' }}><Legend items={[{ label: 'the answer itself', color: 'var(--bad)' }, { label: 'a later word', color: 'var(--neutral)' }]} /></div></div>
    <div className="ars-two">
      <div><h5>Training on a known text</h5><div className="ars-ctl"><Toggle label="Causal mask" checked={mask} onChange={setMask} /></div><p className="count"><b>1 pass</b>, {mask ? <><b>8</b> fair predictions</> : <><b>{1}</b> fair prediction, 7 copied</>}</p><Grid made={N} mask={mask} label="Training: all eight positions computed together" /></div>
      <div><h5>Writing the same text</h5><div className="ars-ctl"><Player playing={playing} onPlaying={p => { if (p && pass === N) setPass(1); setPlaying(p) }} onReset={() => { setPlaying(false); setPass(1) }} /><Button disabled={pass === N} onClick={() => { setPlaying(false); setPass(pass + 1) }}>Next pass</Button></div><p className="count"><b>{pass} {pass === 1 ? 'pass' : 'passes'}</b>, <b>{pass}</b> {pass === 1 ? 'word' : 'words'} written</p><Grid made={pass} mask fresh={pass - 1} label={`Writing: ${pass} positions computed so far`} /></div>
    </div>
  </Figure>
}
